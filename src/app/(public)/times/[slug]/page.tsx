import { notFound } from 'next/navigation'
import Link from 'next/link'
import { db } from '@/lib/db'
import { getTeamId } from '@/lib/get-team-id'
import { hexToRgba } from '@/lib/color-utils'
import { AccordionSection } from '@/components/features/accordion-section'
import { MemberCard } from '@/components/features/member-card'
import { SystemCard } from '@/components/features/system-card'
import { LinkCard } from '@/components/features/link-card'
import type { ChatPlatform, SectionType } from '@/types'

interface PageProps {
  params: Promise<{ slug: string }>
}

const DEFAULT_SECTIONS = [
  { type: 'members' as SectionType, label: 'Membros', icon: '👥' },
  { type: 'systems' as SectionType, label: 'Sistemas', icon: '💻' },
  { type: 'git' as SectionType, label: 'Repositórios Git', icon: '🔗' },
] satisfies Array<{ type: SectionType; label: string; icon: string }>

export default async function TeamDashboardPage({ params }: PageProps) {
  const { slug } = await params
  const teamId = await getTeamId(slug)

  const team = await db.team.findUnique({
    where: { id: teamId },
    include: {
      members: { orderBy: { id: 'asc' } },
      systems: { orderBy: { id: 'asc' } },
      sections: { orderBy: { order: 'asc' } },
      links: { orderBy: { id: 'asc' } },
      _count: {
        select: {
          members: true,
          systems: true,
        },
      },
    },
  })

  if (!team || team.status !== 'approved') {
    notFound()
  }

  // Use default sections if team has none configured, or filter to only active
  const activeSections =
    team.sections.length === 0
      ? DEFAULT_SECTIONS
      : team.sections.filter((s) => s.active)

  const glowColor = hexToRgba(team.color, 0.3)

  return (
    <>
      {/* Team Header */}
      <main className="page-main">
        <div
          className="team-dashboard"
          style={{ '--team-color': team.color, '--team-glow': glowColor } as React.CSSProperties}
        >
          <header className="team-header">
            <div
              className="team-header__glow"
              style={{ background: glowColor }}
              aria-hidden="true"
            />
            <div className="team-header__accent-bar" style={{ background: team.color }} />
            <div className="team-header__body">
              <div className="team-header__title-row">
                <h1 className="team-header__name">{team.name}</h1>
                <Link
                  href={`/times/${slug}/editar`}
                  className="btn-ghost team-header__edit-link"
                >
                  Editar time
                </Link>
              </div>
              {team.description && (
                <p className="team-header__description">{team.description}</p>
              )}
              <div className="team-header__badges">
                <span className="badge">
                  {team._count.members}{' '}
                  {team._count.members === 1 ? 'membro' : 'membros'}
                </span>
                <span className="badge">
                  {team._count.systems}{' '}
                  {team._count.systems === 1 ? 'sistema' : 'sistemas'}
                </span>
              </div>
            </div>
          </header>

          {/* Accordion sections */}
          <div className="team-dashboard__sections">
            {activeSections.map((section) => {
              const sectionType = section.type as SectionType
              const children = renderSectionContent(sectionType, team, section)
              const count = getSectionCount(sectionType, team)

              return (
                <AccordionSection
                  key={sectionType}
                  teamSlug={slug}
                  sectionType={sectionType}
                  label={section.label}
                  description={'description' in section ? section.description || undefined : undefined}
                  icon={section.icon}
                  count={count}
                  teamColor={team.color}
                >
                  {children}
                </AccordionSection>
              )
            })}
          </div>
        </div>
      </main>
    </>
  )
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function getSectionCount(
  type: SectionType,
  team: Awaited<ReturnType<typeof db.team.findUnique>> & NonNullable<unknown>,
): number {
  if (!team) return 0
  switch (type) {
    case 'members':
      return (team as any).members?.length ?? 0
    case 'systems':
      return (team as any).systems?.length ?? 0
    default: {
      const links: any[] = (team as any).links ?? []
      const section = (team as any).sections?.find((s: any) => s.type === type)
      if (!section) return 0
      return links.filter((l: any) => l.sectionId === section.id).length
    }
  }
}

function renderSectionContent(
  type: SectionType,
  team: any,
  section: any,
): React.ReactNode {
  switch (type) {
    case 'members': {
      const members: any[] = team.members ?? []
      if (members.length === 0) {
        return (
          <p className="section-empty">Nenhum membro adicionado ainda.</p>
        )
      }
      return (
        <div className="members-grid">
          {members.map((member: any) => (
            <MemberCard
              key={member.id}
              member={{
                ...member,
                chatPlatform: member.chatPlatform as ChatPlatform | '',
              }}
              teamColor={team.color}
            />
          ))}
        </div>
      )
    }

    case 'systems': {
      const systems: any[] = team.systems ?? []
      if (systems.length === 0) {
        return (
          <p className="section-empty">Nenhum sistema adicionado ainda.</p>
        )
      }
      return (
        <div className="systems-grid">
          {systems.map((system: any) => (
            <SystemCard key={system.id} system={system} />
          ))}
        </div>
      )
    }

    default: {
      // git, boards, databases, docs, custom — render Links
      const sectionRecord = team.sections?.find((s: any) => s.type === type)
      const links: any[] = sectionRecord
        ? team.links.filter((l: any) => l.sectionId === sectionRecord.id)
        : []

      if (links.length === 0) {
        return (
          <p className="section-empty">Nenhum link adicionado ainda.</p>
        )
      }
      return (
        <div className="links-grid">
          {links.map((link: any) => (
            <LinkCard key={link.id} link={link} />
          ))}
        </div>
      )
    }
  }
}
