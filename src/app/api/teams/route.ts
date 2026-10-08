import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { isValidTeamColor } from '@/lib/team-colors'

// ---------------------------------------------------------------------------
// Slug helpers
// ---------------------------------------------------------------------------

function toSlug(name: string): string {
  return name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // strip diacritics
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

// ---------------------------------------------------------------------------
// Allowed chat platforms
// ---------------------------------------------------------------------------

const VALID_PLATFORMS = ['slack', 'teams', 'discord', 'whatsapp', 'google-chat', 'telegram', '']

// ---------------------------------------------------------------------------
// GET /api/teams — returns approved teams (AD-4)
// ---------------------------------------------------------------------------

export async function GET() {
  const teams = await db.team.findMany({
    where: { status: 'approved' },
    orderBy: { createdAt: 'desc' },
    include: {
      _count: { select: { members: true, systems: true } },
    },
  })

  return NextResponse.json(teams)
}

// ---------------------------------------------------------------------------
// POST /api/teams — creates a pending team (AD-4)
// ---------------------------------------------------------------------------

export async function POST(request: NextRequest) {
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json(
      { error: 'Invalid JSON body' },
      { status: 400 },
    )
  }

  if (!body || typeof body !== 'object') {
    return NextResponse.json({ error: 'Body must be an object' }, { status: 400 })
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

  if (typeof chatPlatform !== 'string' || !VALID_PLATFORMS.includes(chatPlatform)) {
    return NextResponse.json(
      { error: 'Plataforma de chat inválida.' },
      { status: 400 },
    )
  }

  if (typeof color !== 'string' || !isValidTeamColor(color)) {
    return NextResponse.json(
      { error: 'Cor inválida. Selecione uma das cores da paleta pré-definida.' },
      { status: 400 },
    )
  }

  // --- Derive and validate slug ---
  const base = toSlug(name.trim())

  if (!base) {
    return NextResponse.json(
      { error: 'O nome do time não gera um slug válido.' },
      { status: 400 },
    )
  }

  // Per spec: if the base slug already exists, return 409 (not a silent suffix)
  const baseExists = await db.team.findUnique({ where: { slug: base } })
  if (baseExists) {
    return NextResponse.json(
      { error: 'Já existe um time com esse nome.' },
      { status: 409 },
    )
  }

  const slug = base

  // --- Filter valid members (name non-empty, guard against null/non-object elements) ---
  const validMembers = Array.isArray(members)
    ? (members as unknown[]).filter(
        (m): m is Record<string, unknown> =>
          m != null && typeof m === 'object' &&
          typeof (m as Record<string, unknown>).name === 'string' &&
          ((m as Record<string, unknown>).name as string).trim() !== '',
      )
    : []

  // --- Persist ---
  let team: { slug: string }
  try {
    team = await db.team.create({
      data: {
        slug,
        name: name.trim(),
        description: typeof description === 'string' ? description : '',
        color,
        chatPlatform,
        status: 'pending',
        members: {
          create: validMembers.map((m) => ({
            name: String(m.name).trim(),
            role: typeof m.role === 'string' ? m.role : '',
            chatPlatform: typeof m.chatPlatform === 'string' ? m.chatPlatform : '',
            chatUrl: typeof m.chatUrl === 'string' ? m.chatUrl : '',
          })),
        },
      },
    })
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code
    if (code === 'P2002') {
      return NextResponse.json(
        { error: 'Já existe um time com esse nome.' },
        { status: 409 },
      )
    }
    throw err
  }

  return NextResponse.json({ slug: team.slug }, { status: 201 })
}
