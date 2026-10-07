import type { NextRequest } from 'next/server'

/**
 * Next.js 16 proxy (renamed from middleware.ts in v<16).
 * Auth guard is Deferred (AD-5). The mechanism (better-auth / iron-session /
 * next-auth v5) is to be decided before implementing write routes.
 *
 * Routes that will require auth protection when implemented:
 *   - /times/novo
 *   - /times/:slug/editar
 *   - /admin
 *   - /admin/*
 *
 * Example matcher config (uncomment when auth is implemented):
 */

// export const config = {
//   matcher: [
//     '/times/novo',
//     '/times/:slug/editar',
//     '/admin',
//     '/admin/:path*',
//   ],
// }

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export default function middleware(_request: NextRequest) {
  // Auth guard: Deferred — no-op for now.
}
