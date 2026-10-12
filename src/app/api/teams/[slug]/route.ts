import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { isValidTeamColor } from '@/lib/team-colors'
import { toSlug } from '@/lib/slug-utils'

// ---------------------------------------------------------------------------
// Allowed chat platforms
// ---------------------------------------------------------------------------

const VALID_PLATFORMS = ['slack', 'teams', 'discord', 'whatsapp', 'google-chat', 'telegram', '']

// ---------------------------------------------------------------------------
// Section default labels by type
// ---------------------------------------------------------------------------

const SECTION_DEFAULT_LABELS: Record<string, string> = {
  git: 'Git',
  boards: 'Boards',
  databases: 'Databases',
  docs: 'Documentação',
  custom: '',
}

const VALID_SECTION_TYPES = new Set(['git', 'boards', 'databases', 'docs', 'custom'])

// ---------------------------------------------------------------------------
// PATCH /api/teams/[slug] — updates team data, syncs members and sections (AD-3, AD-5, AD-9)
// ---------------------------------------------------------------------------

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  // Verify session (AD-5)
  const session = await auth.api.getSession({ headers: request.headers })
  if (!session) {
    return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })
  }

  const { slug } = await params

  // Resolve teamId from slug (AD-3)
  const existing = await db.team.findUnique({
    where: { slug },
    select: { id: true, status: true },
  })

  if (!existing || existing.status !== 'approved') {
    return NextResponse.json({ error: 'Time não encontrado' }, { status: 404 })
  }

  const teamId = existing.id

  // Parse body
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'JSON inválido' }, { status: 400 })
  }

  if (!body || typeof body !== 'object') {
    return NextResponse.json({ error: 'Body deve ser um objeto' }, { status: 400 })
  }

  const {
    name,
    description = '',
    color,
    chatPlatform = '',
    members = [],
    sections = [],
  } = body as Record<string, unknown>

  // --- Validate required fields ---

  if (typeof name !== 'string' || name.trim() === '') {
    return NextResponse.json(
      { error: 'O campo "name" é obrigatório e não pode ser vazio.' },
      { status: 400 },
    )
  }

  if (name.trim().length > 100) {
    return NextResponse.json(
      { error: 'Nome muito longo. Use no máximo 100 caracteres.' },
      { status: 400 },
    )
  }

  if (typeof color !== 'string' || !isValidTeamColor(color)) {
    return NextResponse.json(
      { error: 'Cor inválida. Selecione uma das cores da paleta pré-definida.' },
      { status: 400 },
    )
  }

  if (typeof chatPlatform !== 'string' || !VALID_PLATFORMS.includes(chatPlatform)) {
    return NextResponse.json(
      { error: 'Plataforma de chat inválida.' },
      { status: 400 },
    )
  }

  // --- Recalculate slug from new name ---
  const newSlug = toSlug(name.trim())

  if (!newSlug) {
    return NextResponse.json(
      { error: 'O nome do time não gera um slug válido.' },
      { status: 400 },
    )
  }

  // Check slug collision only when the slug actually changes
  if (newSlug !== slug) {
    const collision = await db.team.findUnique({ where: { slug: newSlug } })
    if (collision) {
      return NextResponse.json(
        { error: 'Já existe um time com esse nome.' },
        { status: 409 },
      )
    }
  }

  // --- Sync members ---
  const memberList = Array.isArray(members) ? (members as unknown[]) : []

  // IDs present in body with a valid positive existing id
  const existingMemberIds = memberList
    .filter(
      (m): m is Record<string, unknown> =>
        m != null &&
        typeof m === 'object' &&
        typeof (m as Record<string, unknown>).id === 'number' &&
        (m as Record<string, unknown>).id as number > 0,
    )
    .map((m) => m.id as number)

  // --- Sync sections ---
  const sectionList = Array.isArray(sections) ? (sections as unknown[]) : []

  const existingSectionIds = sectionList
    .filter(
      (s): s is Record<string, unknown> =>
        s != null &&
        typeof s === 'object' &&
        typeof (s as Record<string, unknown>).id === 'number' &&
        (s as Record<string, unknown>).id as number > 0,
    )
    .map((s) => s.id as number)

  try {
    await db.$transaction(async (tx) => {
      // Update team (slug may change when name changes)
      await tx.team.update({
        where: { id: teamId },
        data: {
          slug: newSlug,
          name: name.trim(),
          description: typeof description === 'string' ? description.trim() : '',
          color,
          chatPlatform,
        },
      })

      // ---- Members sync ----

      // Delete members in DB not present in body
      await tx.member.deleteMany({
        where: {
          teamId,
          id: { notIn: existingMemberIds },
        },
      })

      // Upsert each member
      for (const m of memberList) {
        if (m == null || typeof m !== 'object') continue
        const member = m as Record<string, unknown>

        const memberName = typeof member.name === 'string' ? member.name.trim() : ''
        if (!memberName) continue // skip members without a name

        const memberRole = typeof member.role === 'string' ? member.role : ''
        const rawChatPlatform = typeof member.chatPlatform === 'string' ? member.chatPlatform : ''
        const memberChatPlatform = VALID_PLATFORMS.includes(rawChatPlatform) ? rawChatPlatform : ''
        const memberChatUrl = typeof member.chatUrl === 'string' ? member.chatUrl : ''

        if (typeof member.id === 'number' && member.id > 0) {
          // Update existing member — scope to teamId to prevent cross-team mutation
          await tx.member.update({
            where: { id: member.id, teamId },
            data: {
              name: memberName,
              role: memberRole,
              chatPlatform: memberChatPlatform,
              chatUrl: memberChatUrl,
            },
          })
        } else {
          // Create new member
          await tx.member.create({
            data: {
              teamId,
              name: memberName,
              role: memberRole,
              chatPlatform: memberChatPlatform,
              chatUrl: memberChatUrl,
            },
          })
        }
      }

      // ---- Sections sync ----

      // Delete sections not present in body — Link cascade handles their links (onDelete: Cascade)
      await tx.section.deleteMany({
        where: {
          teamId,
          type: { in: Array.from(VALID_SECTION_TYPES) },
          id: { notIn: existingSectionIds },
        },
      })

      // Upsert each section and its links
      let sectionOrder = 0
      for (const s of sectionList) {
        if (s == null || typeof s !== 'object') continue
        const section = s as Record<string, unknown>

        const rawType = typeof section.type === 'string' ? section.type : ''
        if (!VALID_SECTION_TYPES.has(rawType)) continue

        const rawLabel = typeof section.label === 'string' ? section.label.trim() : ''
        const label = rawLabel || SECTION_DEFAULT_LABELS[rawType] || ''
        const sectionDescription = typeof section.description === 'string' ? section.description.trim() : ''

        // custom type requires a label; non-custom types fall back to default
        if (rawType === 'custom' && !rawLabel) continue
        if (!label) continue

        const order = sectionOrder++
        let sectionId: number

        if (typeof section.id === 'number' && section.id > 0) {
          // Update existing section — scope to teamId (cross-team guard); persist type changes
          await tx.section.update({
            where: { id: section.id, teamId },
            data: { type: rawType, label, description: sectionDescription, order },
          })
          sectionId = section.id
        } else {
          // Create new section
          const created = await tx.section.create({
            data: { teamId, type: rawType, label, description: sectionDescription, order, active: true },
          })
          sectionId = created.id
        }

        // ---- Links sync for this section ----

        const linkList = Array.isArray(section.links) ? (section.links as unknown[]) : []

        const existingLinkIds = linkList
          .filter(
            (l): l is Record<string, unknown> =>
              l != null &&
              typeof l === 'object' &&
              typeof (l as Record<string, unknown>).id === 'number' &&
              (l as Record<string, unknown>).id as number > 0,
          )
          .map((l) => l.id as number)

        // Delete links in this section not present in body
        await tx.link.deleteMany({
          where: {
            sectionId,
            teamId,
            id: { notIn: existingLinkIds },
          },
        })

        // Upsert each link
        for (const l of linkList) {
          if (l == null || typeof l !== 'object') continue
          const link = l as Record<string, unknown>

          const linkName = typeof link.name === 'string' ? link.name.trim() : ''
          if (!linkName) continue // skip links without a name

          const hmlUrl = typeof link.hmlUrl === 'string' ? link.hmlUrl : ''
          const prodUrl = typeof link.prodUrl === 'string' ? link.prodUrl : ''

          if (typeof link.id === 'number' && link.id > 0) {
            // Update existing link — scope to teamId + sectionId (cross-team and cross-section guard)
            await tx.link.update({
              where: { id: link.id, teamId, sectionId },
              data: { name: linkName, hmlUrl, prodUrl },
            })
          } else {
            // Create new link
            await tx.link.create({
              data: { teamId, sectionId, name: linkName, hmlUrl, prodUrl },
            })
          }
        }
      }
    })
  } catch (err: unknown) {
    if ((err as { code?: string })?.code === 'P2002') {
      return NextResponse.json(
        { error: 'Já existe um time com esse nome.' },
        { status: 409 },
      )
    }
    throw err
  }

  return NextResponse.json({ slug: newSlug }, { status: 200 })
}
