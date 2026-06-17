/**
 * Unit tests for Next.js middleware session validation (T2).
 * Tests the redirect logic by mocking Supabase SSR client directly.
 */

jest.mock('@supabase/ssr', () => ({
  createServerClient: jest.fn(),
}))

import { NextRequest } from 'next/server'
import { middleware, config } from '@/middleware'
import { createServerClient } from '@supabase/ssr'

const mockCreateServerClient = createServerClient as jest.MockedFunction<typeof createServerClient>

function makeRequest(pathname: string, search = '') {
  const url = `http://localhost:3000${pathname}${search}`
  return new NextRequest(url)
}

function mockSession(user: object | null, error: any = null) {
  mockCreateServerClient.mockImplementation((_url, _key, _options) => ({
    auth: {
      getUser: jest.fn().mockResolvedValue({ data: { user }, error }),
      getSession: jest.fn().mockResolvedValue({ data: { session: null }, error: null }),
    },
  } as any))
}

describe('T2: middleware — session validation and redirects', () => {
  afterEach(() => jest.clearAllMocks())

  it('AC-03: unauthenticated GET /vehicles → 302 /sign-in?returnTo=%2Fvehicles', async () => {
    mockSession(null)
    const req = makeRequest('/vehicles')
    const res = await middleware(req)
    expect(res.status).toBe(302)
    const loc = new URL(res.headers.get('location')!)
    expect(loc.pathname).toBe('/sign-in')
    expect(loc.searchParams.get('returnTo')).toBe('/vehicles')
  })

  it('AC-06: unauthenticated access blocks enumeration — no data revealed', async () => {
    mockSession(null)
    const req = makeRequest('/vehicles/some-id')
    const res = await middleware(req)
    expect(res.status).toBe(302)
    const body = await res.text()
    expect(body).not.toContain('some-id')
  })

  it('AC-07: authenticated GET /sign-in → 302 /vehicles', async () => {
    mockSession({ id: 'user-1', email: 'owner@example.com' })
    const req = makeRequest('/sign-in')
    const res = await middleware(req)
    expect(res.status).toBe(302)
    const loc = new URL(res.headers.get('location')!)
    expect(loc.pathname).toBe('/vehicles')
  })

  it('AC-04: authenticated request to protected route → passes through (200)', async () => {
    mockSession({ id: 'user-1', email: 'owner@example.com' })
    const req = makeRequest('/vehicles')
    const res = await middleware(req)
    expect(res.status).not.toBe(302)
  })

  it('static files are excluded from middleware (config matcher)', () => {
    expect(config.matcher).toBeDefined()
    const matcherStr = JSON.stringify(config.matcher)
    expect(matcherStr).toContain('_next/static')
  })
})
