import { notFound } from 'next/navigation'
import { db } from '@/lib/db'
import { EditTeamForm } from './EditTeamForm'
import type { ChatPlatform } from '@/types'

interface PageProps {
  params: Promise<{ slug: string }>
}

export default async function EditTeamPage({ params }: PageProps) {
  const { slug } = await params

  const team = await db.team.findUnique({
    where: { slug },
    include: {
      members: { orderBy: { id: 'asc' } },
      sections: {
        where: { type: { in: ['git', 'boards', 'databases', 'docs', 'custom'] } },
        orderBy: { order: 'asc' },
        include: { links: { orderBy: { id: 'asc' } } },
      },
    },
  })

  if (!team || team.status !== 'approved') {
    notFound()
  }

  return (
    <EditTeamForm
      slug={team.slug}
      initialData={{
        name: team.name,
        description: team.description ?? '',
        color: team.color,
        chatPlatform: (team.chatPlatform as ChatPlatform | '') ?? '',
      }}
      initialMembers={team.members.map((m) => ({
        id: m.id,
        localId: String(m.id),
        name: m.name,
        role: m.role,
        chatPlatform: m.chatPlatform,
        chatUrl: m.chatUrl,
      }))}
      initialSections={team.sections.map((s) => ({
        id: s.id,
        localId: String(s.id),
        type: s.type,
        label: s.label,
        description: s.description ?? '',
        links: s.links.map((l) => ({
          id: l.id,
          localId: String(l.id),
          name: l.name,
          hmlUrl: l.hmlUrl,
          prodUrl: l.prodUrl,
        })),
      }))}
    />
  )
}
