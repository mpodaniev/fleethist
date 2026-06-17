import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

const SIGN_IN_PATH = '/sign-in'
const VEHICLES_PATH = '/vehicles'

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  const supabase = await createClient()
  const { data: { user }, error } = await supabase.auth.getUser()

  const isSignInPage = pathname === SIGN_IN_PATH || pathname.startsWith('/sign-in')
  const isProtected = pathname.startsWith(VEHICLES_PATH)

  if (isProtected && !user) {
    const signIn = request.nextUrl.clone()
    signIn.pathname = SIGN_IN_PATH
    signIn.search = ''
    signIn.searchParams.set('returnTo', pathname)
    // Distinguish externally invalidated sessions (error present) from anonymous visitors
    if (error) {
      signIn.searchParams.set('notice', 'session_ended')
    }
    return NextResponse.redirect(signIn, 302)
  }

  if (isSignInPage && user) {
    const vehicles = request.nextUrl.clone()
    vehicles.pathname = VEHICLES_PATH
    vehicles.search = ''
    return NextResponse.redirect(vehicles, 302)
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
