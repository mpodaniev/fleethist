'use client'

import { createClient } from '@/lib/supabase/client'
import { Alert, Button, Container, Stack, Title } from '@mantine/core'

interface Props {
  error?: string
  notice?: string
  returnTo?: string
  for_uid?: string
}

export default function SignInForm({ error, notice, returnTo, for_uid }: Props) {
  async function handleSignIn() {
    const supabase = createClient()
    const callbackUrl = new URL(`${window.location.origin}/auth/callback`)
    if (returnTo) callbackUrl.searchParams.set('returnTo', returnTo)
    if (for_uid) callbackUrl.searchParams.set('for_uid', for_uid)
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: callbackUrl.toString() },
    })
  }

  return (
    <Container size="xs" pt="xl">
      <Stack gap="md">
        <Title order={1}>Sign in to Fleethist</Title>

        {error === 'oauth_failed' && (
          <Alert role="alert" color="red">
            Sign-in was not completed. Please try again.
          </Alert>
        )}

        {notice === 'session_ended' && (
          <Alert role="alert" color="yellow">
            Your session has ended. Please sign in again.
          </Alert>
        )}

        <Button onClick={handleSignIn}>Sign in with Google</Button>
      </Stack>
    </Container>
  )
}
