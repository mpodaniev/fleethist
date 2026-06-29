/**
 * @jest-environment jsdom
 *
 * Unit tests for protected vehicles page shell (T6).
 */

jest.mock('@/lib/supabase/server', () => ({
  createClient: jest.fn(),
}))

jest.mock('next/navigation', () => ({
  redirect: jest.fn(),
}))

// The page now fetches the Owner's vehicles server-side (vehicles feature, T7);
// this shell test only cares about the auth chrome, so stub the data access.
jest.mock('@/lib/vehicles/queries')

import React from 'react'
import { render, screen } from '@testing-library/react'
import '@testing-library/jest-dom'
import { MantineProvider } from '@mantine/core'
import { createClient } from '@/lib/supabase/server'
import { listVehicles } from '@/lib/vehicles/queries'
import VehiclesPage from '@/app/(protected)/vehicles/page'

const mockCreateClient = createClient as jest.MockedFunction<typeof createClient>
const mockList = listVehicles as jest.MockedFunction<typeof listVehicles>

function mockUser(name: string) {
  mockCreateClient.mockResolvedValue({
    auth: {
      getUser: jest.fn().mockResolvedValue({
        data: { user: { id: 'u1', email: 'owner@example.com', user_metadata: { full_name: name } } },
        error: null,
      }),
    },
  } as any)
}

async function renderPage() {
  const element = await VehiclesPage()
  return render(<MantineProvider>{element}</MantineProvider>)
}

describe('T6: protected vehicles page shell', () => {
  beforeEach(() => mockList.mockResolvedValue([]))
  afterEach(() => jest.clearAllMocks())

  it('AC-04: renders owner name when session is valid', async () => {
    mockUser('Mykhailo Podaniev')
    await renderPage()
    expect(screen.getByText(/mykhailo podaniev/i)).toBeInTheDocument()
  })

  it('AC-01: renders a placeholder vehicles section', async () => {
    mockUser('Test Owner')
    await renderPage()
    expect(screen.getByRole('heading', { name: /vehicles/i })).toBeInTheDocument()
  })

  it('AC-05: renders a sign-out form that POSTs to /auth/sign-out', async () => {
    mockUser('Test Owner')
    await renderPage()
    const form = document.querySelector('form[action="/auth/sign-out"]')
    expect(form).not.toBeNull()
    expect(form?.getAttribute('method')).toBe('post')
    const btn = screen.getByRole('button', { name: /sign out/i })
    expect(btn).toBeInTheDocument()
  })
})
