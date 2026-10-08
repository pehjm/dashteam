import Link from 'next/link'
import { db } from '@/lib/db'
import { PendingTeamRow } from '@/components/features/pending-team-row'

// ---------------------------------------------------------------------------
// Admin Panel — RSC
// Reads searchParams.section (default: 'aprovacoes') and renders the
// matching section. Reads Prisma directly (AD-6 — RSC reads DB directly).
// ---------------------------------------------------------------------------

interface AdminPageProps {
  searchParams?: Promise<{ section?: string }>
}

export default async function AdminPage({ searchParams }: AdminPageProps) {
  const resolved = await searchParams
  const KNOWN_SECTIONS = ['aprovacoes', 'times', 'usuarios', 'configuracoes']
  const section = KNOWN_SECTIONS.includes(resolved?.section ?? '')
    ? resolved!.section!
    : 'aprovacoes'

  return (
    <div className="admin-page">
      {section === 'aprovacoes' && <ApprovalSection />}
      {section === 'times' && <TeamsSection />}
      {section === 'usuarios' && <StubSection title="Usuários" />}
      {section === 'configuracoes' && <StubSection title="Configurações" />}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Aprovações section
// ---------------------------------------------------------------------------

async function ApprovalSection() {
  const pending = await db.team.findMany({
    where: { status: 'pending' },
    orderBy: { createdAt: 'desc' },
    include: {
      _count: { select: { members: true } },
    },
  })

  return (
    <section>
      <header className="page-header">
        <h1 className="page-title">Aprovações</h1>
        <p className="page-subtitle">Times aguardando aprovação para aparecer na Home.</p>
      </header>

      {pending.length === 0 ? (
        <p className="admin-empty">Nenhuma solicitação pendente.</p>
      ) : (
        <div className="pending-team-list">
          {pending.map((team) => (
            <PendingTeamRow
              key={team.id}
              team={{
                id: team.id,
                name: team.name,
                color: team.color,
                description: team.description,
                createdAt: team.createdAt.toISOString(),
                _count: { members: team._count.members },
              }}
            />
          ))}
        </div>
      )}
    </section>
  )
}

// ---------------------------------------------------------------------------
// Times section — lists approved teams
// ---------------------------------------------------------------------------

async function TeamsSection() {
  const teams = await db.team.findMany({
    where: { status: 'approved' },
    orderBy: { createdAt: 'desc' },
    include: {
      _count: { select: { members: true } },
    },
  })

  return (
    <section>
      <header className="page-header">
        <h1 className="page-title">Times</h1>
        <p className="page-subtitle">Times aprovados e visíveis na Home.</p>
      </header>

      {teams.length === 0 ? (
        <p className="admin-empty">Nenhum time aprovado ainda.</p>
      ) : (
        <div className="pending-team-list">
          {teams.map((team) => {
            const createdAt = team.createdAt.toLocaleDateString('pt-BR', {
              day: '2-digit',
              month: '2-digit',
              year: 'numeric',
            })
            return (
              <div key={team.id} className="pending-team-row">
                <div
                  className="pending-team-row__accent"
                  style={{ backgroundColor: team.color }}
                />
                <div className="pending-team-row__info">
                  <span className="pending-team-row__name">{team.name}</span>
                  {team.description && (
                    <span className="pending-team-row__description">
                      {team.description}
                    </span>
                  )}
                  <span className="pending-team-row__meta">
                    {team._count.members}{' '}
                    {team._count.members === 1 ? 'membro' : 'membros'} · Criado em{' '}
                    {createdAt}
                  </span>
                </div>
                <div className="pending-team-row__actions">
                  <Link
                    href={`/times/${team.slug}`}
                    className="btn-ghost"
                  >
                    Ver dashboard
                  </Link>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}

// ---------------------------------------------------------------------------
// Stub section for Usuários / Configurações
// ---------------------------------------------------------------------------

function StubSection({ title }: { title: string }) {
  return (
    <section>
      <header className="page-header">
        <h1 className="page-title">{title}</h1>
      </header>
      <p className="admin-empty">Em breve.</p>
    </section>
  )
}
