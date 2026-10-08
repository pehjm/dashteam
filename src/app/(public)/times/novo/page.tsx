'use client'

import { useState, useId, useRef, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { TEAM_COLORS } from '@/lib/team-colors'
import { hexToRgba } from '@/lib/color-utils'
import type { ChatPlatform } from '@/types'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface MemberRow {
  id: string
  name: string
  role: string
  chatPlatform: string
  chatUrl: string
}

// ---------------------------------------------------------------------------
// Color labels for accessibility (aria-label)
// ---------------------------------------------------------------------------

const COLOR_LABELS: Record<string, string> = {
  '#00e5ff': 'Ciano Elétrico',
  '#a855f7': 'Violeta',
  '#f43f5e': 'Rosa',
  '#f59e0b': 'Âmbar',
  '#10b981': 'Esmeralda',
  '#3b82f6': 'Azul',
  '#f97316': 'Laranja',
  '#ec4899': 'Rosa Choque',
}

// ---------------------------------------------------------------------------
// Chat platform display names
// ---------------------------------------------------------------------------

const CHAT_PLATFORM_LABELS: Record<string, string> = {
  slack: 'Slack',
  teams: 'Microsoft Teams',
  discord: 'Discord',
  whatsapp: 'WhatsApp',
  'google-chat': 'Google Chat',
  telegram: 'Telegram',
}

// ---------------------------------------------------------------------------
// Inline card preview
// ---------------------------------------------------------------------------

interface CardPreviewProps {
  name: string
  description: string
  color: string
  memberCount: number
}

function CardPreview({ name, description, color, memberCount }: CardPreviewProps) {
  const glow30 = hexToRgba(color, 0.3)
  const glow45 = hexToRgba(color, 0.45)
  const avatarBg = hexToRgba(color, 0.25)

  return (
    <article
      className="card-preview"
      style={
        {
          '--team-color': color,
          '--team-glow': glow30,
          '--team-glow-hover': glow45,
          '--avatar-bg': avatarBg,
        } as React.CSSProperties
      }
      aria-label="Pré-visualização do time"
    >
      <div className="card-preview__accent-bar" />
      <div className="card-preview__body">
        <h3 className="card-preview__name">
          {name.trim() || 'Nome do time'}
        </h3>
        {description.trim() ? (
          <p className="card-preview__description">{description}</p>
        ) : (
          <p className="card-preview__description card-preview__description--placeholder">
            Descrição do time…
          </p>
        )}
        <div className="card-preview__badges">
          <span className="badge">{memberCount} {memberCount === 1 ? 'membro' : 'membros'}</span>
        </div>
      </div>
    </article>
  )
}

// ---------------------------------------------------------------------------
// Main page
// ---------------------------------------------------------------------------

export default function CreateTeamPage() {
  const router = useRouter()
  const formId = useId()

  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [color, setColor] = useState<string>(TEAM_COLORS[0])
  const [chatPlatform, setChatPlatform] = useState<ChatPlatform | ''>('')
  const [members, setMembers] = useState<MemberRow[]>([])
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)

  const isMounted = useRef(true)
  useEffect(() => () => { isMounted.current = false }, [])

  const isDirty = name.trim() !== ''
  const canSubmit = isDirty && !isSubmitting

  // --- Member helpers ---

  function addMember() {
    setMembers((prev) => [
      ...prev,
      { id: crypto.randomUUID(), name: '', role: '', chatPlatform: '', chatUrl: '' },
    ])
  }

  function updateMember(id: string, field: keyof MemberRow, value: string) {
    setMembers((prev) =>
      prev.map((m) => (m.id === id ? { ...m, [field]: value } : m)),
    )
  }

  function removeMember(id: string) {
    setMembers((prev) => prev.filter((m) => m.id !== id))
  }

  // --- Submit ---

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!canSubmit) return

    setIsSubmitting(true)
    setSubmitError(null)

    try {
      const res = await fetch('/api/teams', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          description: description.trim(),
          color,
          chatPlatform,
          members: members.map(({ name: n, role, chatPlatform: cp, chatUrl }) => ({
            name: n,
            role,
            chatPlatform: cp,
            chatUrl,
          })),
        }),
      })

      if (res.ok) {
        router.push('/times/novo/pendente')
        return
      }

      const data = await res.json().catch(() => ({}))
      if (res.status === 409) {
        setSubmitError('Já existe um time com esse nome.')
      } else {
        setSubmitError(
          typeof data.error === 'string'
            ? data.error
            : 'Ocorreu um erro ao criar o time. Tente novamente.',
        )
      }
    } catch {
      setSubmitError('Erro de conexão. Verifique sua rede e tente novamente.')
    } finally {
      if (isMounted.current) setIsSubmitting(false)
    }
  }

  return (
    <main className="create-team-page page-main">
      <div className="page-header">
        <Link href="/" className="back-link" aria-label="Voltar para a Home">
          ← Home
        </Link>
        <h1 className="page-title">Solicitar novo time</h1>
        <p className="page-subtitle">
          Preencha os dados abaixo. Seu time ficará pendente até ser aprovado.
        </p>
      </div>

      <form
        id={formId}
        onSubmit={handleSubmit}
        className="create-team__layout"
        noValidate
      >
        {/* ------------------------------------------------------------------ */}
        {/* LEFT COLUMN — settings + preview                                   */}
        {/* ------------------------------------------------------------------ */}
        <div className="create-team__column create-team__column--left">
          {/* Card preview */}
          <section className="create-team__section" aria-label="Pré-visualização">
            <h2 className="create-team__section-title">Pré-visualização</h2>
            <CardPreview
              name={name}
              description={description}
              color={color}
              memberCount={members.length}
            />
          </section>

          {/* Team name */}
          <div className="form-field">
            <label className="form-label" htmlFor={`${formId}-name`}>
              Nome do time <span aria-hidden="true">*</span>
            </label>
            <input
              id={`${formId}-name`}
              type="text"
              className="glass-input"
              placeholder="Ex.: Squad Alpha"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoComplete="off"
              required
            />
          </div>

          {/* Description */}
          <div className="form-field">
            <label className="form-label" htmlFor={`${formId}-description`}>
              Descrição
            </label>
            <textarea
              id={`${formId}-description`}
              className="glass-input glass-textarea"
              placeholder="Descreva o time em uma ou duas frases."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
            />
          </div>

          {/* Color swatch */}
          <div className="form-field">
            <span className="form-label" id={`${formId}-color-label`}>
              Cor do time
            </span>
            <div
              className="color-swatch-grid"
              role="group"
              aria-labelledby={`${formId}-color-label`}
            >
              {TEAM_COLORS.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  className={`color-swatch${hex === color ? ' color-swatch--selected' : ''}`}
                  style={{ '--swatch-color': hex } as React.CSSProperties}
                  aria-label={COLOR_LABELS[hex] ?? hex}
                  aria-pressed={hex === color}
                  onClick={() => setColor(hex)}
                />
              ))}
            </div>
          </div>

          {/* Chat platform */}
          <div className="form-field">
            <label className="form-label" htmlFor={`${formId}-chat-platform`}>
              Plataforma de chat
            </label>
            <select
              id={`${formId}-chat-platform`}
              className="glass-input glass-select"
              value={chatPlatform}
              onChange={(e) => setChatPlatform(e.target.value as ChatPlatform | '')}
            >
              <option value="">Selecionar…</option>
              {Object.entries(CHAT_PLATFORM_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* ------------------------------------------------------------------ */}
        {/* RIGHT COLUMN — active section panels (MVP: Membros only)           */}
        {/* ------------------------------------------------------------------ */}
        <div className="create-team__column create-team__column--right">
          {/* Members panel */}
          <section className="create-team__section" aria-label="Membros">
            <h2 className="create-team__section-title">
              👥 Membros
            </h2>

            {members.length > 0 ? (
              <div className="member-rows">
                {/* Column headers */}
                <div className="member-row__header" aria-hidden="true">
                  <span>Nome</span>
                  <span>Cargo</span>
                  <span>Plataforma</span>
                  <span>Link do Chat</span>
                  <span />
                </div>

                {members.map((member) => (
                  <div key={member.id} className="member-row">
                    <div className="member-row__fields">
                      <input
                        type="text"
                        className="glass-input"
                        placeholder="Nome"
                        value={member.name}
                        onChange={(e) => updateMember(member.id, 'name', e.target.value)}
                        aria-label="Nome do membro"
                      />
                      <input
                        type="text"
                        className="glass-input"
                        placeholder="Cargo"
                        value={member.role}
                        onChange={(e) => updateMember(member.id, 'role', e.target.value)}
                        aria-label="Cargo do membro"
                      />
                      <select
                        className="glass-input glass-select"
                        value={member.chatPlatform}
                        onChange={(e) => updateMember(member.id, 'chatPlatform', e.target.value)}
                        aria-label="Plataforma de chat do membro"
                      >
                        <option value="">Plataforma…</option>
                        {Object.entries(CHAT_PLATFORM_LABELS).map(([value, label]) => (
                          <option key={value} value={value}>{label}</option>
                        ))}
                      </select>
                      <input
                        type="url"
                        className="glass-input"
                        placeholder="https://…"
                        value={member.chatUrl}
                        onChange={(e) => updateMember(member.id, 'chatUrl', e.target.value)}
                        aria-label="Link do chat do membro"
                      />
                      <button
                        type="button"
                        className="btn-ghost member-row__delete"
                        onClick={() => removeMember(member.id)}
                        aria-label={`Remover membro${member.name ? ` ${member.name}` : ''}`}
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="members-empty-note">Nenhum membro adicionado ainda.</p>
            )}

            <button
              type="button"
              className="btn-outline-accent member-add-btn"
              onClick={addMember}
            >
              + Adicionar membro
            </button>
          </section>
        </div>
      </form>

      {/* -------------------------------------------------------------------- */}
      {/* Action bar (outside the two-column grid, full-width)                 */}
      {/* -------------------------------------------------------------------- */}
      <div className="create-team__actions">
        {submitError && (
          <p className="create-team__error" role="alert">
            {submitError}
          </p>
        )}
        <Link href="/" className="btn-ghost">
          Cancelar
        </Link>
        <button
          type="submit"
          form={formId}
          className={`btn-filled create-team__save${isDirty ? ' create-team__save--dirty' : ''}`}
          disabled={!canSubmit}
          aria-disabled={!canSubmit}
        >
          {isSubmitting ? 'Salvando…' : 'Salvar'}
        </button>
      </div>
    </main>
  )
}
