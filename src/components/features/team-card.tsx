import Link from 'next/link'
import { hexToRgba } from '@/lib/color-utils'
import type { Team } from '@/types'

interface TeamCardProps {
  team: Team & {
    _count: {
      members: number
      systems: number
    }
  }
}

export function TeamCard({ team }: TeamCardProps) {
  const glowColor = hexToRgba(team.color, 0.3)
  const glowColorHover = hexToRgba(team.color, 0.45)

  return (
    <article
      className="team-card"
      style={
        {
          '--team-color': team.color,
          '--team-glow': glowColor,
          '--team-glow-hover': glowColorHover,
        } as React.CSSProperties
      }
    >
      {/* Top accent bar — 4px, team color */}
      <div className="team-card__accent-bar" />

      {/* Card body */}
      <div className="team-card__body">
        <h2 className="team-card__name">{team.name}</h2>
        {team.description && (
          <p className="team-card__description">{team.description}</p>
        )}

        {/* Badge row */}
        <div className="team-card__badges">
          <span className="badge">
            {team._count.members}{' '}
            {team._count.members === 1 ? 'membro' : 'membros'}
          </span>
          <span className="badge">
            {team._count.systems}{' '}
            {team._count.systems === 1 ? 'sistema' : 'sistemas'}
          </span>
        </div>

        {/* Footer */}
        <div className="team-card__footer">
          <Link href={`/times/${team.slug}`} className="btn-outline-accent">
            Ver dashboard →
          </Link>
        </div>
      </div>
    </article>
  )
}
