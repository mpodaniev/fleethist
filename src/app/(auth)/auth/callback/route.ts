import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

function isSafeReturnTo(returnTo: string | null): boolean {
  if (!returnTo) return false
  try {
    const url = new URL(returnTo, 'http://localhost')
    if (returnTo.startsWith('http://') || returnTo.startsWith('https://') || returnTo.startsWith('//')) {
      return false
    }
    return url.pathname.startsWith('/')
  } catch {
    return false
  }
}

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  const returnTo = searchParams.get('returnTo')
  const forUid = searchParams.get('for_uid')

  if (!code) {
    const url = new URL('/sign-in', origin)
    url.searchParams.set('error', 'oauth_failed')
    return NextResponse.redirect(url, 302)
  }

  const supabase = await createClient()
  const { data, error } = await supabase.auth.exchangeCodeForSession(code)

  if (error) {
    const url = new URL('/sign-in', origin)
    url.searchParams.set('error', 'oauth_failed')
    return NextResponse.redirect(url, 302)
  }

  const newUserId = data?.session?.user?.id

  // AC-06: if for_uid is present and the new user is different, discard returnTo
  const isDifferentIdentity = Boolean(forUid && newUserId && forUid !== newUserId)

  const destination =
    !isDifferentIdentity && isSafeReturnTo(returnTo)
      ? new URL(returnTo!, origin)
      : new URL('/vehicles', origin)

  return NextResponse.redirect(destination, 302)
}
