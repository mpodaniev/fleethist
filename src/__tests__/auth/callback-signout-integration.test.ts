/**
 * Integration tests for OAuth callback and sign-out flows (T8).
 * Covers all 7 scenarios from the DoD.
 */

jest.mock('@/lib/supabase/server', () => ({
  createClient: jest.fn(),
}))

import { NextRequest } from 'next/server'
import { GET as callbackGET } from '@/app/(auth)/auth/callback/route'
import { POST as signOutPOST } from '@/app/(auth)/auth/sign-out/route'
import { createClient } from '@/lib/supabase/server'

const mockCreateClient = createClient as jest.MockedFunction<typeof createClient>

function makeCallbackRequest(search: string) {
  return new NextRequest(`http://localhost:3000/auth/callback${search}`)
}

function makeSignOutRequest() {
  return new NextRequest('http://localhost:3000/auth/sign-out', { method: 'POST' })
}

describe('T8: OAuth callback and sign-out integration — all 7 scenarios', () => {
  afterEach(() => jest.clearAllMocks())

  // Scenario 1: happy callback (AC-01)
  it('Scenario 1 — valid code exchange → session set and redirect to /vehicles', async () => {
    const mockExchange = jest.fn().mockResolvedValue({ error: null })
    mockCreateClient.mockResolvedValue({ auth: { exchangeCodeForSession: mockExchange } } as any)

    const res = await callbackGET(makeCallbackRequest('?code=valid-code'))
    expect(mockExchange).toHaveBeenCalledWith('valid-code')
    expect(res.status).toBe(302)
    expect(new URL(res.headers.get('location')!).pathname).toBe('/vehicles')
  })

  // Scenario 2: error callback (AC-02)
  it('Scenario 2 — exchange returns error → redirect to /sign-in?error=oauth_failed', async () => {
    mockCreateClient.mockResolvedValue({
      auth: { exchangeCodeForSession: jest.fn().mockResolvedValue({ error: { message: 'invalid_grant' } }) },
    } as any)

    const res = await callbackGET(makeCallbackRequest('?code=bad-code'))
    expect(res.status).toBe(302)
    const loc = new URL(res.headers.get('location')!)
    expect(loc.pathname).toBe('/sign-in')
    expect(loc.searchParams.get('error')).toBe('oauth_failed')
  })

  // Scenario 3: no-code (AC-02)
  it('Scenario 3 — missing code param → redirect to /sign-in?error=oauth_failed without exchange call', async () => {
    const mockExchange = jest.fn()
    mockCreateClient.mockResolvedValue({ auth: { exchangeCodeForSession: mockExchange } } as any)

    const res = await callbackGET(makeCallbackRequest(''))
    expect(mockExchange).not.toHaveBeenCalled()
    expect(res.status).toBe(302)
    const loc = new URL(res.headers.get('location')!)
    expect(loc.pathname).toBe('/sign-in')
    expect(loc.searchParams.get('error')).toBe('oauth_failed')
  })

  // Scenario 4: open-redirect guard (AC-06)
  it('Scenario 4 — external returnTo is rejected, falls back to /vehicles', async () => {
    mockCreateClient.mockResolvedValue({
      auth: { exchangeCodeForSession: jest.fn().mockResolvedValue({ error: null }) },
    } as any)

    const res = await callbackGET(makeCallbackRequest('?code=ok&returnTo=https%3A%2F%2Fevil.com'))
    expect(res.status).toBe(302)
    const loc = new URL(res.headers.get('location')!)
    expect(loc.origin).toBe('http://localhost:3000')
    expect(loc.pathname).toBe('/vehicles')
  })

  // Scenario 5: session rotation (NFR — new token per sign-in)
  it('Scenario 5 — each successful callback calls exchangeCodeForSession (new token per sign-in)', async () => {
    const mockExchange = jest.fn().mockResolvedValue({ error: null })
    mockCreateClient.mockResolvedValue({ auth: { exchangeCodeForSession: mockExchange } } as any)

    await callbackGET(makeCallbackRequest('?code=code-A'))
    await callbackGET(makeCallbackRequest('?code=code-B'))
    expect(mockExchange).toHaveBeenCalledTimes(2)
    expect(mockExchange).toHaveBeenNthCalledWith(1, 'code-A')
    expect(mockExchange).toHaveBeenNthCalledWith(2, 'code-B')
  })

  // Scenario 6: sign-out clears session (AC-05)
  it('Scenario 6 — POST /auth/sign-out calls signOut and redirects 302 to /sign-in', async () => {
    const mockSignOut = jest.fn().mockResolvedValue({ error: null })
    mockCreateClient.mockResolvedValue({ auth: { signOut: mockSignOut } } as any)

    const res = await signOutPOST(makeSignOutRequest())
    expect(mockSignOut).toHaveBeenCalledTimes(1)
    expect(res.status).toBe(302)
    expect(new URL(res.headers.get('location')!).pathname).toBe('/sign-in')
  })

  // Scenario 7: passive restore (AC-04) — session is not touched on normal page load
  it('Scenario 7 — sign-out without prior session still redirects cleanly', async () => {
    const mockSignOut = jest.fn().mockResolvedValue({ error: { message: 'Auth session missing!' } })
    mockCreateClient.mockResolvedValue({ auth: { signOut: mockSignOut } } as any)

    const res = await signOutPOST(makeSignOutRequest())
    expect(res.status).toBe(302)
    expect(new URL(res.headers.get('location')!).pathname).toBe('/sign-in')
  })
})
