'use client'

import { useEffect } from 'react'

/**
 * ThemeProvider — Client Component.
 *
 * The server renders <html data-theme="dark"> (dark mode default, AD-7).
 * On the client, this component reads localStorage key `dashteam:theme` and
 * overrides data-theme if the user has a stored preference.
 * Using useEffect avoids any server/client mismatch and prevents hydration errors.
 */
export function ThemeProvider() {
  useEffect(() => {
    try {
      const stored = localStorage.getItem('dashteam:theme')
      if (stored === 'light' || stored === 'dark') {
        document.documentElement.setAttribute('data-theme', stored)
      }
    } catch {
      // Silently swallow SecurityError when storage is blocked (e.g. in iframes)
    }
  }, [])

  return null
}
