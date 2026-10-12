'use client'

import { useState } from 'react'
import type { Link } from '@/types'

interface LinkCardProps {
  link: Link
}

function CopyIcon() {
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
      <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </svg>
  )
}

function CheckIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <polyline points="20 6 9 17 4 12" />
    </svg>
  )
}

function safeHref(url: string): string {
  return url.startsWith('http://') || url.startsWith('https://') ? url : '#'
}

interface EnvRowProps {
  label: string
  url: string
  variant: 'hml' | 'prod'
}

function EnvRow({ label, url, variant }: EnvRowProps) {
  const [copied, setCopied] = useState(false)

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      // clipboard unavailable or permission denied — leave button in default state
    }
  }

  return (
    <div className="system-card__env-row">
      <div className="system-card__env-header">
        <span className={`env-badge env-badge--${variant}`}>
          <span className="env-badge__dot" aria-hidden="true" />
          {label}
        </span>
      </div>
      <p className="system-card__url" title={url}>
        {url}
      </p>
      <div className="system-card__actions">
        <a
          href={safeHref(url)}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-filled system-card__open-btn"
        >
          Abrir
        </a>
        <button
          type="button"
          className="btn-ghost copy-btn"
          onClick={handleCopy}
          aria-label={copied ? 'URL copiada' : 'Copiar URL'}
        >
          {copied ? <CheckIcon /> : <CopyIcon />}
          <span>{copied ? 'Copiado' : 'Copiar URL'}</span>
        </button>
      </div>
    </div>
  )
}

export function LinkCard({ link }: LinkCardProps) {
  const hasHml = Boolean(link.hmlUrl)
  const hasProd = Boolean(link.prodUrl)

  return (
    <article className="link-card">
      <h3 className="link-card__name">{link.name}</h3>
      <div className="system-card__envs">
        {hasHml && (
          <EnvRow label="Homologação" url={link.hmlUrl} variant="hml" />
        )}
        {hasProd && (
          <EnvRow label="Produção" url={link.prodUrl} variant="prod" />
        )}
      </div>
    </article>
  )
}
