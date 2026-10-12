'use client'

import { useState, useEffect, useId } from 'react'
import type { SectionType } from '@/types'

interface AccordionSectionProps {
  teamSlug: string
  sectionType: SectionType
  label: string
  description?: string
  icon: string
  count: number
  teamColor?: string
  children: React.ReactNode
}

export function AccordionSection({
  teamSlug,
  sectionType,
  label,
  description,
  icon,
  count,
  teamColor,
  children,
}: AccordionSectionProps) {
  const storageKey = `dashteam:${teamSlug}:${sectionType}`
  const panelId = useId()
  const buttonId = panelId + '-btn'

  // Default: collapsed on first visit. Initialise from localStorage after mount.
  const [isOpen, setIsOpen] = useState(false)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    try {
      const stored = localStorage.getItem(storageKey)
      if (stored !== null) {
        setIsOpen(stored === 'true')
      }
    } catch {
      // localStorage unavailable (private mode, etc.) — stay closed
    }
    setMounted(true)
  }, [storageKey])

  function toggle() {
    const next = !isOpen
    setIsOpen(next)
    try {
      localStorage.setItem(storageKey, String(next))
    } catch {
      // ignore
    }
  }

  return (
    <section
      className="accordion-section"
      style={
        isOpen && teamColor
          ? ({ '--section-team-color': teamColor } as React.CSSProperties)
          : undefined
      }
      data-open={isOpen ? 'true' : 'false'}
    >
      <button
        id={buttonId}
        type="button"
        className="accordion-section__header"
        aria-expanded={isOpen}
        aria-controls={panelId}
        onClick={toggle}
      >
        <span className="accordion-section__icon" aria-hidden="true">
          {icon}
        </span>
        <span className="accordion-section__label">{label}</span>
        <span className="accordion-section__count badge">{count}</span>
        <span
          className="accordion-section__chevron"
          aria-hidden="true"
          style={{ transform: isOpen ? 'rotate(0deg)' : 'rotate(-90deg)' }}
        >
          &#8964;
        </span>
      </button>

      <div
        id={panelId}
        role="region"
        aria-labelledby={buttonId}
        className="accordion-section__content"
        hidden={!isOpen}
      >
        {/* Only render children after mount to avoid SSR/hydration mismatch with localStorage */}
        {mounted && (
          <div className="accordion-section__inner">
            {description && (
              <p className="accordion-section__description">{description}</p>
            )}
            {children}
          </div>
        )}
      </div>
    </section>
  )
}
