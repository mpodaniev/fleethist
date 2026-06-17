/**
 * Integration tests for middleware redirect flows (T7).
 * Covers all 5 original scenarios + Scenario 6 (B1 cookie bridge).
 */

jest.mock('@supabase/ssr', () => ({
  createServerClient: jest.fn(),
}))

import { NextRequest } from 'next/server'
import { middleware } from '@/middleware'
import { createServerClient } from '@supabase/ssr'

const mockCreateServerClient = createServerClient as jest.MockedFunction<typeof createServerClient>

function makeRequest(pathname: string, search = '') {
  return new NextRequest(`http://localhost:3000${pathname}${search}`)
}

function mockAnonymous() {
  mockCreateServerClient.mockImplementation((_url, _key, _options) => ({
    auth: {
      getUser: jest.fn().mockResolvedValue({ data: { user: null }, error: null }),
      getSession: jest.fn().mockResolvedValue({ data: { session: null }, error: null }),
    },
  } as any))
}

function mockAuthenticated(user = { id: 'u1', email: 'owner@example.com' }) {
  mockCreateServerClient.mockImplementation((_url, _key, _options) => ({
    auth: {
      getUser: jest.fn().mockResolvedValue({ data: { user }, error: null }),
      getSession: jest.fn().mockResolvedValue({ data: { session: null }, error: null }),
    },
  } as any))
}

function mockExternallyInvalidated() {
  // Session cookie exists but Supabase rejects it (e.g., token revoked via Google)
  mockCreateServerClient.mockImplementation((_url, _key, _options) => ({
    auth: {
      getUser: jest.fn().mockResolvedValue({
        data: { user: null },
        error: { name: 'AuthApiError', message: 'Invalid Refresh Token: Already Used', status: 400 },
      }),
      // getSession returns stale decoded JWT (used for for_uid in AC-06)
      getSession: jest.fn().mockResolvedValue({
        data: { session: { user: { id: 'stale-user-123' } } },
        error: null,
      }),
    },
  } as any))
}

describe('T7: middleware redirect flows — all 5 scenarios + B1 cookie bridge', () => {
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

  // Scenario 4: externally invalidated session (AC-06) + B2 for_uid threading
  it('Scenario 4 — externally invalidated session → 302 /sign-in?notice=session_ended&returnTo=/vehicles&for_uid=stale-user-123', async () => {
    mockExternallyInvalidated()
    const res = await middleware(makeRequest('/vehicles'))
    expect(res.status).toBe(302)
    const loc = new URL(res.headers.get('location')!)
    expect(loc.pathname).toBe('/sign-in')
    expect(loc.searchParams.get('notice')).toBe('session_ended')
    expect(loc.searchParams.get('returnTo')).toBe('/vehicles')
    expect(loc.searchParams.get('for_uid')).toBe('stale-user-123')
  })

  // Scenario 5: static passthrough
  it('Scenario 5 — authenticated Owner on a protected route → passes through (not 302)', async () => {
    mockAuthenticated()
    const res = await middleware(makeRequest('/vehicles'))
    expect(res.status).not.toBe(302)
  })

  // Scenario 6: B1 — cookie bridge (refreshed tokens written to response)
  it('Scenario 6 — B1: session refresh cookies forwarded to response', async () => {
    mockCreateServerClient.mockImplementation((_url, _key, options) => ({
      auth: {
        getUser: jest.fn().mockImplementation(async () => {
          // Simulate Supabase calling setAll when it refreshes the session token
          options.cookies.setAll([
            { name: 'sb-access-token', value: 'refreshed-token', options: { httpOnly: true, path: '/' } },
          ])
          return { data: { user: { id: 'u1' } }, error: null }
        }),
        getSession: jest.fn().mockResolvedValue({ data: { session: null }, error: null }),
      },
    } as any))

    const res = await middleware(makeRequest('/vehicles'))
    expect(res.cookies.get('sb-access-token')?.value).toBe('refreshed-token')
  })
})
