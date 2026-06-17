/**
 * Unit tests for OAuth callback route handler (T3).
 */

jest.mock('@/lib/supabase/server', () => ({
  createClient: jest.fn(),
}))

import { NextRequest } from 'next/server'
import { GET } from '@/app/(auth)/auth/callback/route'
import { createClient } from '@/lib/supabase/server'

const mockCreateClient = createClient as jest.MockedFunction<typeof createClient>

function makeRequest(search: string) {
  return new NextRequest(`http://localhost:3000/auth/callback${search}`)
}

function mockExchangeCode(error: string | null = null, userId = 'user-1') {
  mockCreateClient.mockResolvedValue({
    auth: {
      exchangeCodeForSession: jest.fn().mockResolvedValue({
        data: error ? null : { session: { access_token: 'tok', user: { id: userId } } },
        error: error ? { message: error } : null,
      }),
    },
  } as any)
}

describe('T3: OAuth callback route handler', () => {
  afterEach(() => jest.clearAllMocks())

  it('AC-01: valid code → exchanges session and redirects to /vehicles', async () => {
    mockExchangeCode(null)
    const req = makeRequest('?code=valid-code')
    const res = await GET(req)
    expect(res.status).toBe(302)
    const loc = new URL(res.headers.get('location')!)
    expect(loc.pathname).toBe('/vehicles')
  })

  it('AC-02: missing code → redirects to /sign-in?error=oauth_failed', async () => {
    const req = makeRequest('')
    const res = await GET(req)
    expect(res.status).toBe(302)
    const loc = new URL(res.headers.get('location')!)
    expect(loc.pathname).toBe('/sign-in')
    expect(loc.searchParams.get('error')).toBe('oauth_failed')
  })

  it('AC-02: exchange error → redirects to /sign-in?error=oauth_failed', async () => {
    mockExchangeCode('Token exchange failed')
    const req = makeRequest('?code=bad-code')
    const res = await GET(req)
    expect(res.status).toBe(302)
    const loc = new URL(res.headers.get('location')!)
    expect(loc.pathname).toBe('/sign-in')
    expect(loc.searchParams.get('error')).toBe('oauth_failed')
  })

  it('AC-06: valid code with safe returnTo preserves the redirect', async () => {
    mockExchangeCode(null)
    const req = makeRequest('?code=valid-code&returnTo=%2Fvehicles%2Fabc')
    const res = await GET(req)
    expect(res.status).toBe(302)
    const loc = new URL(res.headers.get('location')!)
    expect(loc.pathname).toBe('/vehicles/abc')
  })

  it('AC-06: external returnTo is rejected — falls back to /vehicles', async () => {
    mockExchangeCode(null)
    const req = makeRequest('?code=valid-code&returnTo=https%3A%2F%2Fevil.com%2Fsteal')
    const res = await GET(req)
    expect(res.status).toBe(302)
    const loc = new URL(res.headers.get('location')!)
    expect(loc.pathname).toBe('/vehicles')
    expect(loc.origin).toBe('http://localhost:3000')
  })

  // B2: AC-06 identity branches
  it('B2: for_uid matches new user → returnTo is honoured', async () => {
    mockExchangeCode(null, 'user-SAME')
    const req = makeRequest('?code=ok&returnTo=%2Fsome%2Fpage&for_uid=user-SAME')
    const res = await GET(req)
    expect(res.status).toBe(302)
    const loc = new URL(res.headers.get('location')!)
    expect(loc.pathname).toBe('/some/page')
  })

  it('B2: for_uid differs from new user → returnTo discarded, redirects to /vehicles', async () => {
    mockExchangeCode(null, 'user-NEW')
    const req = makeRequest('?code=ok&returnTo=%2Fsome%2Fpage&for_uid=user-OLD')
    const res = await GET(req)
    expect(res.status).toBe(302)
    const loc = new URL(res.headers.get('location')!)
    expect(loc.pathname).toBe('/vehicles')
  })
})
