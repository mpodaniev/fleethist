import { createServerClient, type SetAllCookies } from '@supabase/ssr'
import { NextRequest, NextResponse } from 'next/server'

const SIGN_IN_PATH = '/sign-in'
const VEHICLES_PATH = '/vehicles'

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet: Parameters<SetAllCookies>[0]) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          response = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          )
        },
      },
    },
  )

  const { pathname } = request.nextUrl
  const isSignInPage = pathname === SIGN_IN_PATH || pathname.startsWith('/sign-in')
  const isProtected = pathname.startsWith(VEHICLES_PATH)

  const { data: { user }, error } = await supabase.auth.getUser()

  if (isProtected && !user) {
    const signIn = request.nextUrl.clone()
    signIn.pathname = SIGN_IN_PATH
    signIn.search = ''
    signIn.searchParams.set('returnTo', pathname)

    if (error) {
      signIn.searchParams.set('notice', 'session_ended')
      // Decode stale JWT locally (no server round-trip) to get user ID for AC-06 identity check
      const { data: { session: staleSession } } = await supabase.auth.getSession()
      const staleUserId = staleSession?.user?.id
      if (staleUserId) {
        signIn.searchParams.set('for_uid', staleUserId)
      }
    }

    return NextResponse.redirect(signIn, 302)
  }

  if (isSignInPage && user) {
    const vehicles = request.nextUrl.clone()
    vehicles.pathname = VEHICLES_PATH
    vehicles.search = ''
    return NextResponse.redirect(vehicles, 302)
  }

  return response
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
