import { NextRequest, NextResponse } from 'next/server'
import { Prisma } from '@prisma/client'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'

// ---------------------------------------------------------------------------
// POST /api/admin/teams/[id]/approve — transitions team status to 'approved'
// Auth: session required + role === 'admin' (AD-4, AD-5)
// ---------------------------------------------------------------------------

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  // Verify session
  const session = await auth.api.getSession({ headers: request.headers })
  if (!session) {
    return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })
  }
  if ((session.user as { role?: string }).role !== 'admin') {
    return NextResponse.json({ error: 'Acesso negado' }, { status: 403 })
  }

  const { id } = await params
  const teamId = parseInt(id, 10)
  if (isNaN(teamId)) {
    return NextResponse.json({ error: 'ID inválido' }, { status: 400 })
  }

  // Check team exists
  const existing = await db.team.findUnique({ where: { id: teamId } })
  if (!existing) {
    return NextResponse.json({ error: 'Time não encontrado' }, { status: 404 })
  }

  try {
    const team = await db.team.update({
      where: { id: teamId, status: 'pending' },
      data: { status: 'approved' },
    })
    return NextResponse.json({ slug: team.slug }, { status: 200 })
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2025') {
      return NextResponse.json({ error: 'Time não está pendente.' }, { status: 409 })
    }
    throw err
  }
}
