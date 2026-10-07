/**
 * Public routes layout — passthrough.
 * Auth guard is Deferred (proxy.ts, AD-5). This layout handles public routes
 * that require no authentication: Home (/), Team Dashboard (/times/:slug),
 * and Create Team (/times/novo).
 */
export default function PublicLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return <>{children}</>
}
