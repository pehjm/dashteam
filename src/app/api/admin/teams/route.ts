import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'

// ---------------------------------------------------------------------------
// GET /api/admin/teams — returns all teams (all statuses) with member count
// Auth: session required + role === 'admin'
// ---------------------------------------------------------------------------

export async function GET(request: NextRequest) {
  const session = await auth.api.getSession({ headers: request.headers })
  if (!session) {
    return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })
  }
  if ((session.user as { role?: string }).role !== 'admin') {
    return NextResponse.json({ error: 'Acesso negado' }, { status: 403 })
  }

  const teams = await db.team.findMany({
    orderBy: { createdAt: 'desc' },
    include: {
      _count: { select: { members: true } },
    },
  })

  return NextResponse.json(teams)
}
