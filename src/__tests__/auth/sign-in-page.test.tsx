/**
 * @jest-environment jsdom
 *
 * Unit tests for sign-in page UI (T5) — Server Component + SignInForm.
 */

import React from 'react'
import { render, screen, fireEvent } from '@testing-library/react'
import '@testing-library/jest-dom'
import { MantineProvider } from '@mantine/core'

// Mock Supabase browser client used for OAuth initiation
const mockSignInWithOAuth = jest.fn().mockResolvedValue({ error: null })
jest.mock('@/lib/supabase/client', () => ({
  createClient: jest.fn(() => ({
    auth: { signInWithOAuth: mockSignInWithOAuth },
  })),
}))

import SignInPage from '@/app/(auth)/sign-in/page'
import SignInForm from '@/app/(auth)/sign-in/SignInForm'

async function renderPage(params: Record<string, string> = {}) {
  const jsx = await SignInPage({ searchParams: params })
  return render(<MantineProvider>{jsx}</MantineProvider>)
}

function renderForm(props: Record<string, string> = {}) {
  return render(<MantineProvider><SignInForm {...props} /></MantineProvider>)
}

describe('T5: sign-in page UI', () => {
  afterEach(() => jest.clearAllMocks())

  it('AC-01/02: renders "Sign in with Google" button in clean state', async () => {
    await renderPage()
    expect(screen.getByRole('button', { name: /sign in with google/i })).toBeInTheDocument()
  })

  it('AC-02: ?error=oauth_failed shows error alert', async () => {
    await renderPage({ error: 'oauth_failed' })
    expect(screen.getByRole('alert')).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent(/sign.?in.*not completed|could not.*sign.?in|failed/i)
  })

  it('AC-06: ?notice=session_ended shows notice alert', async () => {
    await renderPage({ notice: 'session_ended' })
    expect(screen.getByRole('alert')).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent(/session.*ended|signed out/i)
  })

  it('clean state renders only the button — no alerts', async () => {
    await renderPage()
    expect(screen.queryByRole('alert')).toBeNull()
  })

  // B2: returnTo + for_uid are passed through to OAuth redirectTo
  it('B2: sign-in button includes returnTo and for_uid in OAuth redirectTo URL', async () => {
    renderForm({ returnTo: '/vehicles/abc', for_uid: 'user-123' })

    fireEvent.click(screen.getByRole('button', { name: /sign in with google/i }))

    // Flush async microtasks
    await Promise.resolve()

    expect(mockSignInWithOAuth).toHaveBeenCalledWith(
      expect.objectContaining({
        provider: 'google',
        options: expect.objectContaining({
          redirectTo: expect.stringContaining('returnTo=%2Fvehicles%2Fabc'),
        }),
      }),
    )
    expect(mockSignInWithOAuth).toHaveBeenCalledWith(
      expect.objectContaining({
        options: expect.objectContaining({
          redirectTo: expect.stringContaining('for_uid=user-123'),
        }),
      }),
    )
  })

  // M5: sign-in page must be a Server Component (no 'use client' directive on the page file)
  it('M5: SignInPage is an async Server Component that passes props to SignInForm', async () => {
    const jsx = await SignInPage({ searchParams: { error: 'oauth_failed' } })
    expect(jsx).toBeDefined()
    // Verify it renders without errors (M5 fix: async Server Component, not Client Component)
    const { container } = render(<MantineProvider>{jsx}</MantineProvider>)
    expect(container.querySelector('[role="alert"]')).not.toBeNull()
  })
})
