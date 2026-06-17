'use client'

import { createClient } from '@/lib/supabase/client'

interface Props {
  searchParams?: Record<string, string>
}

export default function SignInPage({ searchParams = {} }: Props) {
  const error = searchParams.error
  const notice = searchParams.notice

  async function handleSignIn() {
    const supabase = createClient()
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    })
  }

  return (
    <main style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '2rem', gap: '1rem' }}>
      <h1>Sign in to Fleethist</h1>

      {error === 'oauth_failed' && (
        <div role="alert" style={{ color: 'red' }}>
          Sign-in was not completed. Please try again.
        </div>
      )}

      {notice === 'session_ended' && (
        <div role="alert" style={{ color: 'orange' }}>
          Your session has ended. Please sign in again.
        </div>
      )}

      <button type="button" onClick={handleSignIn}>
        Sign in with Google
      </button>
    </main>
  )
}
