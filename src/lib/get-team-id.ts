import { notFound } from 'next/navigation'
import { db } from '@/lib/db'

/**
 * Resolves a team slug to its database id.
 * Throws a 404 (via Next.js notFound()) if no team with the given slug exists.
 * This is the single canonical location for slug → teamId resolution (AD-3).
 */
export async function getTeamId(slug: string): Promise<number> {
  const team = await db.team.findUnique({
    where: { slug },
    select: { id: true },
  })

  if (!team) {
    notFound()
  }

  return team.id
}
