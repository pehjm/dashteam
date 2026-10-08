import { NextResponse, type NextRequest } from 'next/server'
import { auth } from '@/lib/auth'

export const config = {
  matcher: ['/admin', '/admin/:path*', '/times/:slug*/editar'],
}

export default async function middleware(request: NextRequest) {
  let session: Awaited<ReturnType<typeof auth.api.getSession>>
  try {
    session = await auth.api.getSession({ headers: request.headers })
  } catch {
    return NextResponse.next()
  }

  if (!session) {
    const url = new URL('/login', request.url)
    url.searchParams.set('callbackUrl', request.nextUrl.pathname)
    return NextResponse.redirect(url)
  }

  // Role guard: only admins may access /admin/*
  const isAdminRoute = request.nextUrl.pathname === '/admin' ||
    request.nextUrl.pathname.startsWith('/admin/')

  if (isAdminRoute && session.user.role !== 'admin') {
    return NextResponse.redirect(new URL('/', request.url))
  }

  return NextResponse.next()
}
