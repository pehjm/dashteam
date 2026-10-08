'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { authClient } from '@/lib/auth-client'

// ---------------------------------------------------------------------------
// AdminSidebar — navigation sidebar for the admin panel.
// Client Component: uses authClient.signOut() and router for logout (AD-5).
// (AD-6: Client Components never import db.ts)
// ---------------------------------------------------------------------------

interface AdminSidebarProps {
  activeSection: string
}

const NAV_ITEMS = [
  { key: 'aprovacoes', label: 'Aprovações', icon: '✅' },
  { key: 'times', label: 'Times', icon: '🏷️' },
  { key: 'usuarios', label: 'Usuários', icon: '👥' },
  { key: 'configuracoes', label: 'Configurações', icon: '⚙️' },
] as const

export function AdminSidebar({ activeSection }: AdminSidebarProps) {
  const router = useRouter()

  async function handleSignOut() {
    try {
      await authClient.signOut()
    } catch {
      /* ignore */
    } finally {
      router.push('/')
    }
  }

  return (
    <aside className="admin-sidebar">
      <div className="admin-sidebar__header">
        <span className="admin-sidebar__wordmark">DashTeam</span>
        <span className="admin-sidebar__admin-label">Admin</span>
      </div>

      <nav className="admin-sidebar__nav">
        {NAV_ITEMS.map((item) => {
          const isActive = activeSection === item.key
          return (
            <Link
              key={item.key}
              href={`/admin?section=${item.key}`}
              className={`admin-sidebar__link${isActive ? ' admin-sidebar__link--active' : ''}`}
            >
              <span className="admin-sidebar__link-icon">{item.icon}</span>
              {item.label}
            </Link>
          )
        })}
      </nav>

      <div className="admin-sidebar__footer">
        <button className="admin-sidebar__signout btn-ghost" onClick={handleSignOut}>
          Sair
        </button>
      </div>
    </aside>
  )
}
