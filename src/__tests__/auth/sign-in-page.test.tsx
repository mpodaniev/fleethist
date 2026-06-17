/**
 * @jest-environment jsdom
 *
 * Unit tests for sign-in page UI (T5).
 * Tests rendering logic based on URL search params.
 */

import React from 'react'
import { render, screen } from '@testing-library/react'
import '@testing-library/jest-dom'
import SignInPage from '@/app/(auth)/sign-in/page'

// Mock Supabase browser client used for OAuth initiation
jest.mock('@/lib/supabase/client', () => ({
  createClient: jest.fn(() => ({
    auth: {
      signInWithOAuth: jest.fn().mockResolvedValue({ error: null }),
    },
  })),
}))

// Next.js server components receive searchParams as a prop
function renderPage(params: Record<string, string> = {}) {
  return render(<SignInPage searchParams={params} />)
}

describe('T5: sign-in page UI', () => {
  it('AC-01/02: renders "Sign in with Google" button in clean state', () => {
    renderPage()
    expect(screen.getByRole('button', { name: /sign in with google/i })).toBeInTheDocument()
  })

  it('AC-02: ?error=oauth_failed shows error alert', () => {
    renderPage({ error: 'oauth_failed' })
    expect(screen.getByRole('alert')).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent(/sign.?in.*not completed|could not.*sign.?in|failed/i)
  })

  it('AC-06: ?notice=session_ended shows notice alert', () => {
    renderPage({ notice: 'session_ended' })
    expect(screen.getByRole('alert')).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent(/session.*ended|signed out/i)
  })

  it('clean state renders only the button — no alerts', () => {
    renderPage()
    expect(screen.queryByRole('alert')).toBeNull()
  })
})
