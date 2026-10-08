import { AdminSidebar } from '@/components/features/admin-sidebar'

// ---------------------------------------------------------------------------
// Admin Layout — RSC
// Grid: 240px sidebar + flexible main area (spec Design Notes).
// Reads searchParams.section and passes it to the client sidebar.
// ---------------------------------------------------------------------------

interface AdminLayoutProps {
  children: React.ReactNode
  searchParams?: Promise<{ section?: string }>
}

export default async function AdminLayout({
  children,
  searchParams,
}: AdminLayoutProps) {
  const resolved = await searchParams
  const activeSection = resolved?.section ?? 'aprovacoes'

  return (
    <div className="admin-layout">
      <AdminSidebar activeSection={activeSection} />
      <main className="admin-main">{children}</main>
    </div>
  )
}
