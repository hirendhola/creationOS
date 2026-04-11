import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

export function middleware(request: NextRequest) {
  // Utilizing standard generic cookie checks pointing to our BetterAuth schema
  const token = request.cookies.get('better-auth.session_token')?.value || request.cookies.get('session')?.value
  const { pathname } = request.nextUrl

  const isAuthRoute = pathname.startsWith('/login') || 
                      pathname.startsWith('/register') || 
                      pathname.startsWith('/(auth)')
  
  // Protect all non-auth routes
  if (!token && !isAuthRoute) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  // Prevent logged-in users from seeing the login screen
  if (token && isAuthRoute) {
    return NextResponse.redirect(new URL('/dashboard', request.url))
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico|public).*)'],
}
