import Link from 'next/link'
import { db } from '@/lib/db'
import { TeamCard } from '@/components/features/team-card'
import type { TeamStatus, ChatPlatform } from '@/types'

/**
 * Home — React Server Component.
 * Reads Prisma directly (AD-6). Only approved teams are shown (AD-4).
 */
export default async function HomePage() {
  const teams = await db.team.findMany({
    where: { status: 'approved' },
    orderBy: { createdAt: 'desc' },
    include: {
      _count: {
        select: {
          members: true,
          systems: true,
        },
      },
    },
  })

  return (
    <>
      <main className="page-main">
        <div className="page-header">
          <h1 className="page-title">DashTeam</h1>
          <p className="page-subtitle">
            Centralize times, sistemas e membros da sua consultoria.
          </p>
        </div>

        {teams.length === 0 ? (
          <section className="empty-state" aria-label="Nenhum time encontrado">
            <div className="empty-state__icon" aria-hidden="true">
              👥
            </div>
            <p className="empty-state__message">
              Nenhum time cadastrado ainda.
            </p>
            <Link href="/times/novo" className="btn-filled">
              + Solicitar novo time
            </Link>
          </section>
        ) : (
          <section className="teams-grid" aria-label="Times aprovados">
            {teams.map((team) => (
              <TeamCard
                key={team.id}
                team={{
                  ...team,
                  status: team.status as TeamStatus,
                  chatPlatform: team.chatPlatform as ChatPlatform | '',
                }}
              />
            ))}
          </section>
        )}
      </main>
    </>
  )
}
