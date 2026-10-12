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
  id?: number        // present for existing DB members
  localId: string   // crypto.randomUUID() for React key
  name: string
  role: string
  chatPlatform: string
  chatUrl: string
}

interface LinkRow {
  id?: number
  localId: string
  name: string
  hmlUrl: string
  prodUrl: string
}

interface SectionRow {
  id?: number
  localId: string
  type: string   // 'git' | 'boards' | 'databases' | 'docs' | 'custom'
  label: string
  description: string
  links: LinkRow[]
}

interface InitialData {
  name: string
  description: string
  color: string
  chatPlatform: ChatPlatform | ''
}

interface EditTeamFormProps {
  slug: string
  initialData: InitialData
  initialMembers: MemberRow[]
  initialSections: SectionRow[]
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
// Section type display names
// ---------------------------------------------------------------------------

const SECTION_TYPE_LABELS: Record<string, string> = {
  git: 'Git',
  boards: 'Boards',
  databases: 'Databases',
  docs: 'Documentação',
  custom: 'Personalizada',
}

const SECTION_TYPES = ['git', 'boards', 'databases', 'docs', 'custom'] as const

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
// EditTeamForm
// ---------------------------------------------------------------------------

export function EditTeamForm({ slug, initialData, initialMembers, initialSections }: EditTeamFormProps) {
  const router = useRouter()
  const formId = useId()

  const [name, setName] = useState(initialData.name)
  const [description, setDescription] = useState(initialData.description)
  const [color, setColor] = useState<string>(initialData.color)
  const [chatPlatform, setChatPlatform] = useState<ChatPlatform | ''>(initialData.chatPlatform)
  const [members, setMembers] = useState<MemberRow[]>(initialMembers)
  const [sections, setSections] = useState<SectionRow[]>(initialSections)
  const [addSectionKey, setAddSectionKey] = useState(0)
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
      { localId: crypto.randomUUID(), name: '', role: '', chatPlatform: '', chatUrl: '' },
    ])
  }

  function updateMember(localId: string, field: keyof Omit<MemberRow, 'id' | 'localId'>, value: string) {
    setMembers((prev) =>
      prev.map((m) => (m.localId === localId ? { ...m, [field]: value } : m)),
    )
  }

  function removeMember(localId: string) {
    setMembers((prev) => prev.filter((m) => m.localId !== localId))
  }

  // --- Section helpers ---

  function addSection(type: string) {
    setSections((prev) => [
      ...prev,
      {
        localId: crypto.randomUUID(),
        type,
        label: SECTION_TYPE_LABELS[type] ?? type,
        description: '',
        links: [],
      },
    ])
  }

  function updateSection(localId: string, field: keyof Pick<SectionRow, 'label' | 'type' | 'description'>, value: string) {
    setSections((prev) =>
      prev.map((s) => (s.localId === localId ? { ...s, [field]: value } : s)),
    )
  }

  function removeSection(localId: string) {
    setSections((prev) => prev.filter((s) => s.localId !== localId))
  }

  // --- Link helpers ---

  function addLink(sectionLocalId: string) {
    setSections((prev) =>
      prev.map((s) =>
        s.localId === sectionLocalId
          ? {
              ...s,
              links: [
                ...s.links,
                { localId: crypto.randomUUID(), name: '', hmlUrl: '', prodUrl: '' },
              ],
            }
          : s,
      ),
    )
  }

  function updateLink(
    sectionLocalId: string,
    linkLocalId: string,
    field: keyof Omit<LinkRow, 'id' | 'localId'>,
    value: string,
  ) {
    setSections((prev) =>
      prev.map((s) =>
        s.localId === sectionLocalId
          ? {
              ...s,
              links: s.links.map((l) =>
                l.localId === linkLocalId ? { ...l, [field]: value } : l,
              ),
            }
          : s,
      ),
    )
  }

  function removeLink(sectionLocalId: string, linkLocalId: string) {
    setSections((prev) =>
      prev.map((s) =>
        s.localId === sectionLocalId
          ? { ...s, links: s.links.filter((l) => l.localId !== linkLocalId) }
          : s,
      ),
    )
  }

  // --- Submit ---

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!canSubmit) return

    setIsSubmitting(true)
    setSubmitError(null)

    try {
      const res = await fetch(`/api/teams/${slug}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          description: description.trim(),
          color,
          chatPlatform,
          members: members.map(({ id, name: n, role, chatPlatform: cp, chatUrl }) => ({
            ...(id !== undefined ? { id } : {}),
            name: n,
            role,
            chatPlatform: cp,
            chatUrl,
          })),
          sections: sections.map(({ id, type, label, description: sDesc, links }) => ({
            ...(id !== undefined ? { id } : {}),
            type,
            label,
            description: sDesc,
            links: links.map(({ id: lid, name: ln, hmlUrl, prodUrl }) => ({
              ...(lid !== undefined ? { id: lid } : {}),
              name: ln,
              hmlUrl,
              prodUrl,
            })),
          })),
        }),
      })

      if (res.ok) {
        const data = await res.json().catch(() => ({ slug }))
        router.push(`/times/${typeof data.slug === 'string' ? data.slug : slug}`)
        return
      }

      const data = await res.json().catch(() => ({}))
      setSubmitError(
        typeof data.error === 'string'
          ? data.error
          : 'Ocorreu um erro ao salvar as alterações. Tente novamente.',
      )
    } catch {
      setSubmitError('Erro de conexão. Verifique sua rede e tente novamente.')
    } finally {
      if (isMounted.current) setIsSubmitting(false)
    }
  }

  return (
    <main className="create-team-page page-main">
      <div className="page-header">
        <Link href={`/times/${slug}`} className="back-link" aria-label="Voltar para o dashboard do time">
          ← Dashboard
        </Link>
        <h1 className="page-title">Editar time</h1>
        <p className="page-subtitle">
          Atualize os dados do time abaixo e clique em "Salvar alterações".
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
        {/* RIGHT COLUMN — members panel + sections panel                      */}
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
                  <div key={member.localId} className="member-row">
                    <div className="member-row__fields">
                      <input
                        type="text"
                        className="glass-input"
                        placeholder="Nome"
                        value={member.name}
                        onChange={(e) => updateMember(member.localId, 'name', e.target.value)}
                        aria-label="Nome do membro"
                      />
                      <input
                        type="text"
                        className="glass-input"
                        placeholder="Cargo"
                        value={member.role}
                        onChange={(e) => updateMember(member.localId, 'role', e.target.value)}
                        aria-label="Cargo do membro"
                      />
                      <select
                        className="glass-input glass-select"
                        value={member.chatPlatform}
                        onChange={(e) => updateMember(member.localId, 'chatPlatform', e.target.value)}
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
                        onChange={(e) => updateMember(member.localId, 'chatUrl', e.target.value)}
                        aria-label="Link do chat do membro"
                      />
                      <button
                        type="button"
                        className="btn-ghost member-row__delete"
                        onClick={() => removeMember(member.localId)}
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

          {/* ---------------------------------------------------------------- */}
          {/* Sections panel                                                   */}
          {/* ---------------------------------------------------------------- */}
          <section className="create-team__section edit-sections__panel" aria-label="Seções">
            <h2 className="create-team__section-title">
              🔗 Seções
            </h2>

            {sections.length > 0 ? (
              <div className="section-rows">
                {sections.map((sec) => (
                  <div key={sec.localId} className="section-row">
                    {/* Section header row */}
                    <div className="section-row__header">
                      <div className="section-row__header-fields">
                        <div className="form-field">
                          <label className="form-label">Tipo</label>
                          <select
                            className="glass-input glass-select"
                            value={sec.type}
                            onChange={(e) => {
                              updateSection(sec.localId, 'type', e.target.value)
                              // Reset label to default when type changes
                              if (e.target.value !== 'custom') {
                                updateSection(sec.localId, 'label', SECTION_TYPE_LABELS[e.target.value] ?? e.target.value)
                              }
                            }}
                            aria-label="Tipo da seção"
                          >
                            {SECTION_TYPES.map((t) => (
                              <option key={t} value={t}>
                                {SECTION_TYPE_LABELS[t]}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="form-field">
                          <label className="form-label">
                            Nome{sec.type === 'custom' ? ' *' : ''}
                          </label>
                          <input
                            type="text"
                            className="glass-input"
                            placeholder={sec.type === 'custom' ? 'Ex.: Swagger' : SECTION_TYPE_LABELS[sec.type] ?? ''}
                            value={sec.label}
                            onChange={(e) => updateSection(sec.localId, 'label', e.target.value)}
                            aria-label="Nome da seção"
                          />
                        </div>
                      </div>
                      <button
                        type="button"
                        className="btn-ghost member-row__delete section-row__delete"
                        onClick={() => removeSection(sec.localId)}
                        aria-label={`Remover seção${sec.label ? ` ${sec.label}` : ''}`}
                      >
                        ✕
                      </button>
                    </div>
                    <div className="form-field section-row__description-field">
                      <label className="form-label">Descrição</label>
                      <textarea
                        className="glass-input glass-textarea"
                        placeholder="Descrição opcional da seção"
                        value={sec.description}
                        onChange={(e) => updateSection(sec.localId, 'description', e.target.value)}
                        aria-label="Descrição da seção"
                        rows={3}
                      />
                    </div>

                    {/* Links for this section */}
                    {sec.links.length > 0 && (
                      <div className="link-rows">
                        <div className="link-row__header" aria-hidden="true">
                          <span>Nome do link</span>
                          <span>URL Homologação</span>
                          <span>URL Produção</span>
                          <span />
                        </div>
                        {sec.links.map((lnk) => (
                          <div key={lnk.localId} className="link-row">
                            <div className="link-row__fields">
                              <input
                                type="text"
                                className="glass-input"
                                placeholder="Nome"
                                value={lnk.name}
                                onChange={(e) =>
                                  updateLink(sec.localId, lnk.localId, 'name', e.target.value)
                                }
                                aria-label="Nome do link"
                              />
                              <input
                                type="url"
                                className="glass-input"
                                placeholder="https://hml…"
                                value={lnk.hmlUrl}
                                onChange={(e) =>
                                  updateLink(sec.localId, lnk.localId, 'hmlUrl', e.target.value)
                                }
                                aria-label="URL de homologação"
                              />
                              <input
                                type="url"
                                className="glass-input"
                                placeholder="https://prod…"
                                value={lnk.prodUrl}
                                onChange={(e) =>
                                  updateLink(sec.localId, lnk.localId, 'prodUrl', e.target.value)
                                }
                                aria-label="URL de produção"
                              />
                              <button
                                type="button"
                                className="btn-ghost member-row__delete"
                                onClick={() => removeLink(sec.localId, lnk.localId)}
                                aria-label={`Remover link${lnk.name ? ` ${lnk.name}` : ''}`}
                              >
                                ✕
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    <button
                      type="button"
                      className="btn-outline-accent member-add-btn section-row__add-link"
                      onClick={() => addLink(sec.localId)}
                    >
                      + Adicionar link
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="members-empty-note">Nenhuma seção adicionada ainda.</p>
            )}

            {/* Add section control */}
            <div className="edit-sections__add">
              <select
                key={addSectionKey}
                className="glass-input glass-select edit-sections__type-select"
                id={`${formId}-add-section-type`}
                value=""
                onChange={(e) => {
                  if (e.target.value) {
                    addSection(e.target.value)
                    setAddSectionKey((k) => k + 1)
                  }
                }}
                aria-label="Selecionar tipo de seção para adicionar"
              >
                <option value="" disabled>Adicionar seção…</option>
                {SECTION_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {SECTION_TYPE_LABELS[t]}
                  </option>
                ))}
              </select>
            </div>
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
        <Link href={`/times/${slug}`} className="btn-ghost">
          Cancelar
        </Link>
        <button
          type="submit"
          form={formId}
          className={`btn-filled create-team__save${isDirty ? ' create-team__save--dirty' : ''}`}
          disabled={!canSubmit}
          aria-disabled={!canSubmit}
        >
          {isSubmitting ? 'Salvando…' : 'Salvar alterações'}
        </button>
      </div>
    </main>
  )
}
