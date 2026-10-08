import { hexToRgba } from '@/lib/color-utils'
import type { Member, ChatPlatform } from '@/types'

interface MemberCardProps {
  member: Member
  teamColor: string
}

const PLATFORM_LABELS: Record<ChatPlatform, string> = {
  slack: 'Slack',
  teams: 'Teams',
  discord: 'Discord',
  whatsapp: 'WhatsApp',
  'google-chat': 'Google Chat',
  telegram: 'Telegram',
}

function safeHref(url: string): string {
  return url.startsWith('http://') || url.startsWith('https://') ? url : '#'
}

/** Returns two-letter initials from a full name. */
function getInitials(name: string): string {
  return name
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0] ?? '')
    .filter(Boolean)
    .join('')
    .toUpperCase()
}

/** Minimal inline SVG icons for chat platforms (no external dependency). */
function ChatIcon({ platform }: { platform: ChatPlatform }) {
  // Simple generic link/chat icon — keeps bundle tiny while satisfying "icon + text" requirement
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
    </svg>
  )
}

export function MemberCard({ member, teamColor }: MemberCardProps) {
  const initials = getInitials(member.name)
  const avatarBg = hexToRgba(teamColor, 0.3)
  const hasChatUrl = Boolean(member.chatUrl)
  const platform = member.chatPlatform as ChatPlatform | ''
  const platformLabel = platform ? PLATFORM_LABELS[platform] ?? platform : ''

  return (
    <article className="member-card">
      {/* Avatar */}
      <div
        className="member-card__avatar"
        style={{
          backgroundColor: avatarBg,
          border: `2px solid ${teamColor}`,
          color: teamColor,
        }}
        aria-hidden="true"
      >
        {initials}
      </div>

      {/* Text */}
      <div className="member-card__info">
        <span className="member-card__name">{member.name}</span>
        {member.role && (
          <span className="member-card__role">{member.role}</span>
        )}
      </div>

      {/* Chat button — only if chatUrl is provided */}
      {hasChatUrl && platform && (
        <a
          href={safeHref(member.chatUrl)}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-ghost member-card__chat-btn"
          title={`Abrir ${platformLabel}`}
        >
          <ChatIcon platform={platform} />
          <span>{platformLabel}</span>
        </a>
      )}
    </article>
  )
}
