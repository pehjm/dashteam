'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

// ---------------------------------------------------------------------------
// PendingTeamRow — renders one pending team with Approve/Reject actions.
// Client Component: mutations via fetch → /api/admin/teams/{id}/approve|reject
// (AD-6: Client Components call /api/* — never import db.ts)
// ---------------------------------------------------------------------------

interface PendingTeamRowProps {
  team: {
    id: number
    name: string
    color: string
    description: string
    createdAt: string
    _count: { members: number }
  }
}

export function PendingTeamRow({ team }: PendingTeamRowProps) {
  const router = useRouter()
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const createdAt = new Date(team.createdAt).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })

  async function handleAction(action: 'approve' | 'reject') {
    const label = action === 'approve' ? 'aprovar' : 'rejeitar'
    const confirmed = window.confirm(
      `Tem certeza que deseja ${label} o time "${team.name}"?`,
    )
    if (!confirmed) return

    setLoading(true)
    setError(null)

    try {
      const res = await fetch(`/api/admin/teams/${team.id}/${action}`, {
        method: 'POST',
      })
      if (res.ok) {
        router.refresh()
      } else {
        const data = await res.json().catch(() => ({}))
        setError(
          (data as { error?: string }).error ??
            `Erro ao ${label} time.`,
        )
      }
    } catch {
      setError(`Erro de rede ao ${label} time.`)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="pending-team-row">
      <div className="pending-team-row__accent" style={{ backgroundColor: team.color }} />
      <div className="pending-team-row__info">
        <span className="pending-team-row__name">{team.name}</span>
        {team.description && (
          <span className="pending-team-row__description">{team.description}</span>
        )}
        <span className="pending-team-row__meta">
          {team._count.members} {team._count.members === 1 ? 'membro' : 'membros'} · Criado em {createdAt}
        </span>
        {error && <span className="pending-team-row__error">{error}</span>}
      </div>
      <div className="pending-team-row__actions">
        <button
          className="btn-approve"
          onClick={() => handleAction('approve')}
          disabled={loading}
        >
          Aprovar
        </button>
        <button
          className="btn-reject"
          onClick={() => handleAction('reject')}
          disabled={loading}
        >
          Rejeitar
        </button>
      </div>
    </div>
  )
}
