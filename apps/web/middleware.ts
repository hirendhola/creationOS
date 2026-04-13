import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

const PUBLIC_PATHS = [
  '/login',
  '/register',
  '/forgot-password',
  '/reset-password',
  '/api/',
  '/_next/',
  '/favicon.ico',
]

function isPublic(pathname: string) {
  return PUBLIC_PATHS.some((p) => pathname.startsWith(p))
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Dev bypass: skip all auth checks
  if (process.env.NEXT_PUBLIC_DEV_BYPASS_AUTH === 'true') {
    // Redirect /login → /dashboard in bypass mode
    if (pathname === '/login' || pathname === '/register') {
      return NextResponse.redirect(new URL('/dashboard', request.url))
    }
    return NextResponse.next()
  }

  // Check for session token (Better Auth uses this cookie name)
  const token =
    request.cookies.get('better-auth.session_token')?.value ??
    request.cookies.get('session')?.value

  if (!token && !isPublic(pathname)) {
    // Not authenticated → send to login
    const loginUrl = new URL('/login', request.url)
    loginUrl.searchParams.set('redirect', pathname)
    return NextResponse.redirect(loginUrl)
  }

  if (token && (pathname === '/login' || pathname === '/register')) {
    // Already authenticated → send to dashboard
    return NextResponse.redirect(new URL('/dashboard', request.url))
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico|public).*)'],
}
