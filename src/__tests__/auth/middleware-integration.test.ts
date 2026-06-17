/**
 * Integration tests for middleware redirect flows (T7).
 * Covers all 5 scenarios from the DoD.
 */

jest.mock('@/lib/supabase/server', () => ({
  createClient: jest.fn(),
}))

jest.mock('@supabase/ssr', () => ({
  createServerClient: jest.fn(),
}))

import { NextRequest } from 'next/server'
import { middleware } from '@/middleware'
import { createClient } from '@/lib/supabase/server'

const mockCreateClient = createClient as jest.MockedFunction<typeof createClient>

function makeRequest(pathname: string, search = '') {
  return new NextRequest(`http://localhost:3000${pathname}${search}`)
}

function mockAnonymous() {
  mockCreateClient.mockResolvedValue({
    auth: {
      getUser: jest.fn().mockResolvedValue({ data: { user: null }, error: null }),
    },
  } as any)
}

function mockAuthenticated(user = { id: 'u1', email: 'owner@example.com' }) {
  mockCreateClient.mockResolvedValue({
    auth: {
      getUser: jest.fn().mockResolvedValue({ data: { user }, error: null }),
    },
  } as any)
}

function mockExternallyInvalidated() {
  // Session cookie exists but Supabase returns error (e.g., token revoked via Google)
  mockCreateClient.mockResolvedValue({
    auth: {
      getUser: jest.fn().mockResolvedValue({
        data: { user: null },
        error: { name: 'AuthApiError', message: 'Invalid Refresh Token: Already Used', status: 400 },
      }),
    },
  } as any)
}

describe('T7: middleware redirect flows — all 5 scenarios', () => {
  afterEach(() => jest.clearAllMocks())

  // Scenario 1: unauthenticated redirect (AC-03)
  it('Scenario 1 — anonymous Visitor on /vehicles → 302 /sign-in?returnTo=/vehicles', async () => {
    mockAnonymous()
    const res = await middleware(makeRequest('/vehicles'))
    expect(res.status).toBe(302)
    const loc = new URL(res.headers.get('location')!)
    expect(loc.pathname).toBe('/sign-in')
    expect(loc.searchParams.get('returnTo')).toBe('/vehicles')
    expect(loc.searchParams.get('notice')).toBeNull()
  })

  // Scenario 2: enumeration block (AC-06 / security invariant)
  it('Scenario 2 — anonymous Visitor on /vehicles/any-id → redirected, no record data revealed', async () => {
    mockAnonymous()
    const res = await middleware(makeRequest('/vehicles/secret-uuid'))
    expect(res.status).toBe(302)
    const responseText = await res.text()
    expect(responseText).not.toContain('secret-uuid')
  })

  // Scenario 3: authenticated Owner bypasses sign-in (AC-07)
  it('Scenario 3 — authenticated Owner on /sign-in → 302 /vehicles', async () => {
    mockAuthenticated()
    const res = await middleware(makeRequest('/sign-in'))
    expect(res.status).toBe(302)
    const loc = new URL(res.headers.get('location')!)
    expect(loc.pathname).toBe('/vehicles')
  })

  // Scenario 4: externally invalidated session (AC-06)
  it('Scenario 4 — externally invalidated session on /vehicles → 302 /sign-in?notice=session_ended&returnTo=/vehicles', async () => {
    mockExternallyInvalidated()
    const res = await middleware(makeRequest('/vehicles'))
    expect(res.status).toBe(302)
    const loc = new URL(res.headers.get('location')!)
    expect(loc.pathname).toBe('/sign-in')
    expect(loc.searchParams.get('notice')).toBe('session_ended')
    expect(loc.searchParams.get('returnTo')).toBe('/vehicles')
  })

  // Scenario 5: static passthrough
  it('Scenario 5 — authenticated Owner on a protected route → passes through (not 302)', async () => {
    mockAuthenticated()
    const res = await middleware(makeRequest('/vehicles'))
    expect(res.status).not.toBe(302)
  })
})
