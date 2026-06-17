/**
 * Unit tests for sign-out route handler (T4).
 */

jest.mock('@/lib/supabase/server', () => ({
  createClient: jest.fn(),
}))

import { NextRequest } from 'next/server'
import { POST } from '@/app/(auth)/auth/sign-out/route'
import { createClient } from '@/lib/supabase/server'

const mockCreateClient = createClient as jest.MockedFunction<typeof createClient>

function makeRequest() {
  return new NextRequest('http://localhost:3000/auth/sign-out', { method: 'POST' })
}

describe('T4: sign-out route handler', () => {
  afterEach(() => jest.clearAllMocks())

  it('AC-05: POST /auth/sign-out → calls signOut and redirects 302 to /sign-in', async () => {
    const mockSignOut = jest.fn().mockResolvedValue({ error: null })
    mockCreateClient.mockResolvedValue({
      auth: { signOut: mockSignOut },
    } as any)

    const res = await POST(makeRequest())

    expect(mockSignOut).toHaveBeenCalledTimes(1)
    expect(res.status).toBe(302)
    const loc = new URL(res.headers.get('location')!)
    expect(loc.pathname).toBe('/sign-in')
  })

  it('AC-05: redirects to /sign-in even if signOut returns an error', async () => {
    const mockSignOut = jest.fn().mockResolvedValue({ error: { message: 'Already signed out' } })
    mockCreateClient.mockResolvedValue({
      auth: { signOut: mockSignOut },
    } as any)

    const res = await POST(makeRequest())
    expect(res.status).toBe(302)
    const loc = new URL(res.headers.get('location')!)
    expect(loc.pathname).toBe('/sign-in')
  })
})
