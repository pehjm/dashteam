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
// PATCH /api/teams/[slug] — updates team data and syncs members (AD-3, AD-5, AD-9)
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
  const existingIds = memberList
    .filter(
      (m): m is Record<string, unknown> =>
        m != null &&
        typeof m === 'object' &&
        typeof (m as Record<string, unknown>).id === 'number' &&
        (m as Record<string, unknown>).id as number > 0,
    )
    .map((m) => m.id as number)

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

    // Delete members in DB not present in body
    await tx.member.deleteMany({
      where: {
        teamId,
        id: { notIn: existingIds },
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
