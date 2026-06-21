/**
 * @jest-environment jsdom
 *
 * T9 — delete-confirmation safeguard (AC-06, AC-07).
 * Deleting requires an explicit confirm; dismissing issues no DELETE and keeps
 * the vehicle; confirming DELETEs and refreshes the list.
 */

class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}
global.ResizeObserver = ResizeObserverStub as unknown as typeof ResizeObserver
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: (query: string) => ({
    matches: false, media: query, onchange: null,
    addListener: () => {}, removeListener: () => {},
    addEventListener: () => {}, removeEventListener: () => {}, dispatchEvent: () => false,
  }),
})

const mockRefresh = jest.fn()
jest.mock('next/navigation', () => ({ useRouter: () => ({ refresh: mockRefresh }) }))

import React from 'react'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import '@testing-library/jest-dom'
import { MantineProvider } from '@mantine/core'
import { DeleteVehicleConfirm } from '@/app/(protected)/vehicles/components/DeleteVehicleConfirm'
import type { Vehicle } from '@/lib/vehicles/types'

const car: Vehicle = {
  id: 'v2', name: 'Test Car', type: 'car', notes: null, created_at: '2026-06-20T08:00:00Z',
}

function ui(node: React.ReactElement) {
  return render(<MantineProvider>{node}</MantineProvider>)
}

beforeEach(() => {
  mockRefresh.mockClear()
  global.fetch = jest.fn().mockResolvedValue({ ok: true, status: 204, json: async () => ({}) } as Response)
})

describe('T9: DeleteVehicleConfirm', () => {
  it('AC-07: dismissing issues no DELETE and keeps the vehicle', async () => {
    const onClose = jest.fn()
    ui(<DeleteVehicleConfirm vehicle={car} opened onClose={onClose} />)

    fireEvent.click(screen.getByRole('button', { name: /cancel/i }))
    expect(global.fetch).not.toHaveBeenCalled()
    expect(onClose).toHaveBeenCalled()
    expect(mockRefresh).not.toHaveBeenCalled()
  })

  it('AC-06: confirming DELETEs the vehicle and refreshes', async () => {
    const onDeleted = jest.fn()
    ui(<DeleteVehicleConfirm vehicle={car} opened onClose={jest.fn()} onDeleted={onDeleted} />)

    fireEvent.click(screen.getByRole('button', { name: /delete/i }))

    await waitFor(() => expect(global.fetch).toHaveBeenCalled())
    const [url, init] = (global.fetch as jest.Mock).mock.calls[0]
    expect(url).toBe('/api/vehicles/v2')
    expect(init.method).toBe('DELETE')
    await waitFor(() => expect(mockRefresh).toHaveBeenCalled())
    expect(onDeleted).toHaveBeenCalled()
  })

  it('AC-07: shows the vehicle name in the confirmation prompt', () => {
    ui(<DeleteVehicleConfirm vehicle={car} opened onClose={jest.fn()} />)
    expect(screen.getByText(/test car/i)).toBeInTheDocument()
  })
})
