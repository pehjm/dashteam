// ---------------------------------------------------------------------------
// String unions — domain enums live here as TypeScript types, NOT Prisma enums
// (AD-2, AD-10)
// ---------------------------------------------------------------------------

export type TeamStatus = 'pending' | 'approved' | 'rejected'

export type SectionType =
  | 'members'
  | 'systems'
  | 'git'
  | 'boards'
  | 'databases'
  | 'docs'
  | 'custom'

export type ChatPlatform =
  | 'slack'
  | 'teams'
  | 'discord'
  | 'whatsapp'
  | 'google-chat'
  | 'telegram'

// ---------------------------------------------------------------------------
// Domain interfaces — mirror the Prisma schema but typed with the unions above
// ---------------------------------------------------------------------------

export interface Team {
  id: number
  slug: string
  name: string
  description: string
  color: string
  chatPlatform: ChatPlatform | ''
  status: TeamStatus
  createdAt: Date
}

export interface Member {
  id: number
  teamId: number
  name: string
  role: string
  chatPlatform: ChatPlatform | ''
  chatUrl: string
}

export interface System {
  id: number
  teamId: number
  name: string
  hmlUrl: string
  prodUrl: string
}

export interface Section {
  id: number
  teamId: number
  type: SectionType
  label: string
  description: string
  icon: string
  active: boolean
  order: number
}

export interface Link {
  id: number
  teamId: number
  sectionId: number
  name: string
  hmlUrl: string
  prodUrl: string
}
