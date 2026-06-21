/**
 * @jest-environment jsdom
 *
 * T7 — vehicles list page + empty state (AC-04).
 * VehicleList renders each Vehicle (name + type) with edit/delete actions in the
 * order it is given (the page supplies created_at DESC); empty → invitation.
 */

jest.mock('@/lib/supabase/server', () => ({ createClient: jest.fn() }))
jest.mock('next/navigation', () => ({ redirect: jest.fn() }))
jest.mock('@/lib/vehicles/queries')

import React from 'react'
import { render, screen, within } from '@testing-library/react'
import '@testing-library/jest-dom'
import { MantineProvider } from '@mantine/core'
import { createClient } from '@/lib/supabase/server'
import * as queries from '@/lib/vehicles/queries'
import VehiclesPage from '@/app/(protected)/vehicles/page'
import { VehicleList } from '@/app/(protected)/vehicles/components/VehicleList'
import type { Vehicle } from '@/lib/vehicles/types'

const mockCreateClient = createClient as jest.MockedFunction<typeof createClient>
const mockList = queries.listVehicles as jest.MockedFunction<typeof queries.listVehicles>

const bike: Vehicle = {
  id: 'v1', name: 'Test Bike', type: 'bicycle', notes: null, created_at: '2026-06-21T10:15:00Z',
}
const car: Vehicle = {
  id: 'v2', name: 'Test Car', type: 'car', notes: 'Winter tyres', created_at: '2026-06-20T08:00:00Z',
}

function ui(node: React.ReactElement) {
  return render(<MantineProvider>{node}</MantineProvider>)
}

function signedIn(ownerId = 'owner-1') {
  mockCreateClient.mockResolvedValue({
    auth: { getUser: jest.fn().mockResolvedValue({ data: { user: { id: ownerId, email: 'o@e.com' } }, error: null }) },
  } as never)
}

afterEach(() => jest.clearAllMocks())

describe('T7: VehicleList component', () => {
  it('AC-04: renders each vehicle name + type with edit and delete actions', () => {
    ui(<VehicleList vehicles={[bike, car]} />)
    expect(screen.getByText('Test Bike')).toBeInTheDocument()
    expect(screen.getByText('Test Car')).toBeInTheDocument()
    const types = screen.getAllByTestId('vehicle-type').map((n) => n.textContent?.toLowerCase())
    expect(types).toEqual(['bicycle', 'car'])
    expect(screen.getByRole('button', { name: /edit test bike/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /delete test bike/i })).toBeInTheDocument()
  })

  it('AC-04: preserves the given order (most recently added first)', () => {
    ui(<VehicleList vehicles={[bike, car]} />)
    const names = screen.getAllByTestId('vehicle-name').map((n) => n.textContent)
    expect(names).toEqual(['Test Bike', 'Test Car'])
  })

  it('AC-04: shows the empty-state invitation when there are no vehicles', () => {
    ui(<VehicleList vehicles={[]} />)
    expect(screen.getByText(/add your first vehicle/i)).toBeInTheDocument()
    expect(screen.queryByTestId('vehicle-name')).not.toBeInTheDocument()
  })
})

describe('T7: vehicles page', () => {
  it('AC-04: renders the Owner\'s vehicles fetched server-side', async () => {
    signedIn('owner-1')
    mockList.mockResolvedValue([bike, car])
    const el = await VehiclesPage()
    ui(el)
    expect(mockList).toHaveBeenCalledWith(expect.anything(), 'owner-1')
    expect(screen.getByText('Test Bike')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /vehicles/i })).toBeInTheDocument()
  })

  it('AC-04: shows the empty state when the Owner has none', async () => {
    signedIn('owner-1')
    mockList.mockResolvedValue([])
    const el = await VehiclesPage()
    ui(el)
    expect(screen.getByText(/add your first vehicle/i)).toBeInTheDocument()
  })
})
