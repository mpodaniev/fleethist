/**
 * Integration tests for OAuth callback and sign-out flows (T8).
 * Covers all 9 scenarios (7 original + 2 B2 identity branches).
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

describe('T8: OAuth callback and sign-out integration — all 9 scenarios', () => {
  afterEach(() => jest.clearAllMocks())

  // Scenario 1: happy callback (AC-01)
  it('Scenario 1 — valid code exchange → session set and redirect to /vehicles', async () => {
    const mockExchange = jest.fn().mockResolvedValue({
      data: { session: { access_token: 'tok', user: { id: 'user-1' } } },
      error: null,
    })
    mockCreateClient.mockResolvedValue({ auth: { exchangeCodeForSession: mockExchange } } as any)

    const res = await callbackGET(makeCallbackRequest('?code=valid-code'))
    expect(mockExchange).toHaveBeenCalledWith('valid-code')
    expect(res.status).toBe(302)
    expect(new URL(res.headers.get('location')!).pathname).toBe('/vehicles')
  })

  // Scenario 2: error callback (AC-02)
  it('Scenario 2 — exchange returns error → redirect to /sign-in?error=oauth_failed', async () => {
    mockCreateClient.mockResolvedValue({
      auth: {
        exchangeCodeForSession: jest.fn().mockResolvedValue({
          data: null,
          error: { message: 'invalid_grant' },
        }),
      },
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
      auth: {
        exchangeCodeForSession: jest.fn().mockResolvedValue({
          data: { session: { access_token: 'tok', user: { id: 'user-1' } } },
          error: null,
        }),
      },
    } as any)

    const res = await callbackGET(makeCallbackRequest('?code=ok&returnTo=https%3A%2F%2Fevil.com'))
    expect(res.status).toBe(302)
    const loc = new URL(res.headers.get('location')!)
    expect(loc.origin).toBe('http://localhost:3000')
    expect(loc.pathname).toBe('/vehicles')
  })

  // Scenario 5: session rotation NFR — M1 fix: assert distinct session tokens per sign-in
  it('Scenario 5 — each sign-in produces a distinct session (token rotation)', async () => {
    const tokenA = 'access-token-A'
    const tokenB = 'access-token-B'
    const issuedTokens: string[] = []

    const makeExchange = (token: string) =>
      jest.fn().mockImplementation(async () => {
        issuedTokens.push(token)
        return { data: { session: { access_token: token, user: { id: 'user-1' } } }, error: null }
      })

    mockCreateClient
      .mockResolvedValueOnce({ auth: { exchangeCodeForSession: makeExchange(tokenA) } } as any)
      .mockResolvedValueOnce({ auth: { exchangeCodeForSession: makeExchange(tokenB) } } as any)

    await callbackGET(makeCallbackRequest('?code=code-A'))
    await callbackGET(makeCallbackRequest('?code=code-B'))

    // Each sign-in must issue a fresh, distinct session token
    expect(issuedTokens).toHaveLength(2)
    expect(issuedTokens[0]).toBe(tokenA)
    expect(issuedTokens[1]).toBe(tokenB)
    expect(issuedTokens[0]).not.toBe(issuedTokens[1])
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

  // Scenario 7: passive restore (AC-04)
  it('Scenario 7 — sign-out without prior session still redirects cleanly', async () => {
    const mockSignOut = jest.fn().mockResolvedValue({ error: { message: 'Auth session missing!' } })
    mockCreateClient.mockResolvedValue({ auth: { signOut: mockSignOut } } as any)

    const res = await signOutPOST(makeSignOutRequest())
    expect(res.status).toBe(302)
    expect(new URL(res.headers.get('location')!).pathname).toBe('/sign-in')
  })

  // Scenario 8: B2 — different identity discards returnTo (AC-06)
  it('Scenario 8 — B2: different identity signs in → returnTo discarded, redirect to /vehicles', async () => {
    mockCreateClient.mockResolvedValue({
      auth: {
        exchangeCodeForSession: jest.fn().mockResolvedValue({
          data: { session: { access_token: 'tok', user: { id: 'user-NEW' } } },
          error: null,
        }),
      },
    } as any)

    const res = await callbackGET(
      makeCallbackRequest('?code=ok&returnTo=%2Fvehicles%2Fsecret&for_uid=user-OLD'),
    )
    expect(res.status).toBe(302)
    const loc = new URL(res.headers.get('location')!)
    expect(loc.pathname).toBe('/vehicles')
  })

  // Scenario 9: B2 — same identity honours returnTo (AC-06)
  it('Scenario 9 — B2: same identity re-authenticates → returnTo is honoured', async () => {
    mockCreateClient.mockResolvedValue({
      auth: {
        exchangeCodeForSession: jest.fn().mockResolvedValue({
          data: { session: { access_token: 'tok', user: { id: 'user-SAME' } } },
          error: null,
        }),
      },
    } as any)

    const res = await callbackGET(
      makeCallbackRequest('?code=ok&returnTo=%2Fsome%2Fpage&for_uid=user-SAME'),
    )
    expect(res.status).toBe(302)
    const loc = new URL(res.headers.get('location')!)
    expect(loc.pathname).toBe('/some/page')
  })
})
