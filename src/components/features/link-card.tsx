import type { Link } from '@/types'

interface LinkCardProps {
  link: Link
}

function ExternalLinkIcon() {
  return (
    <svg
      width="13"
      height="13"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
      <polyline points="15 3 21 3 21 9" />
      <line x1="10" y1="14" x2="21" y2="3" />
    </svg>
  )
}

function safeHref(url: string): string {
  return url.startsWith('http://') || url.startsWith('https://') ? url : '#'
}

export function LinkCard({ link }: LinkCardProps) {
  return (
    <article className="link-card">
      <a
        href={safeHref(link.url)}
        target="_blank"
        rel="noopener noreferrer"
        className="link-card__anchor"
      >
        <span className="link-card__name">{link.name}</span>
        <span className="link-card__icon">
          <ExternalLinkIcon />
        </span>
      </a>
      <p className="link-card__url" title={link.url}>
        {link.url}
      </p>
    </article>
  )
}
