/**
 * Unit tests for Supabase SSR client factory functions (T1).
 * Tests compile-time shape and behaviour in a mocked environment.
 */

// Mock @supabase/ssr before any import
jest.mock('@supabase/ssr', () => ({
  createServerClient: jest.fn(() => ({ auth: {}, from: jest.fn() })),
  createBrowserClient: jest.fn(() => ({ auth: {}, from: jest.fn() })),
}))

// Mock next/headers so server.ts can be imported outside the Next.js runtime
jest.mock('next/headers', () => ({
  cookies: jest.fn(() => ({
    getAll: jest.fn(() => []),
    set: jest.fn(),
  })),
}))

import { createServerClient as mockCreateServerClient, createBrowserClient as mockCreateBrowserClient } from '@supabase/ssr'
import { createClient as createServer } from '@/lib/supabase/server'
import { createClient as createBrowser } from '@/lib/supabase/client'

const OLD_ENV = process.env

beforeEach(() => {
  process.env = {
    ...OLD_ENV,
    NEXT_PUBLIC_SUPABASE_URL: 'https://test.supabase.co',
    NEXT_PUBLIC_SUPABASE_ANON_KEY: 'test-anon-key',
  }
  jest.clearAllMocks()
})

afterEach(() => {
  process.env = OLD_ENV
})

describe('T1: Supabase SSR client factory functions', () => {
  describe('createClient (server)', () => {
    it('calls createServerClient with the correct URL and anon key', async () => {
      await createServer()
      expect(mockCreateServerClient).toHaveBeenCalledWith(
        'https://test.supabase.co',
        'test-anon-key',
        expect.objectContaining({ cookies: expect.any(Object) }),
      )
    })

    it('returns a client object with auth property', async () => {
      const client = await createServer()
      expect(client).toHaveProperty('auth')
    })
  })

  describe('createClient (browser)', () => {
    it('calls createBrowserClient with the correct URL and anon key', () => {
      createBrowser()
      expect(mockCreateBrowserClient).toHaveBeenCalledWith(
        'https://test.supabase.co',
        'test-anon-key',
      )
    })

    it('returns a client object with auth property', () => {
      const client = createBrowser()
      expect(client).toHaveProperty('auth')
    })
  })
})
