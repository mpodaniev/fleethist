/**
 * @jest-environment jsdom
 *
 * T8 — create/edit vehicle form (AC-01, AC-04, AC-05).
 * The Mantine form POSTs (create) / PATCHes (edit), surfaces the API's coded
 * validation errors, and refreshes the list on success.
 */

// jsdom lacks ResizeObserver / matchMedia that Mantine's Select + Textarea use.
class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}
global.ResizeObserver = ResizeObserverStub as unknown as typeof ResizeObserver
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  }),
})

const mockRefresh = jest.fn()
jest.mock('next/navigation', () => ({ useRouter: () => ({ refresh: mockRefresh }) }))

import React from 'react'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import '@testing-library/jest-dom'
import { MantineProvider } from '@mantine/core'
import { VehicleForm } from '@/app/(protected)/vehicles/components/VehicleForm'
import type { Vehicle } from '@/lib/vehicles/types'

function ui(node: React.ReactElement) {
  return render(<MantineProvider>{node}</MantineProvider>)
}

const car: Vehicle = {
  id: 'v2', name: 'Old Name', type: 'car', notes: 'note', created_at: '2026-06-20T08:00:00Z',
}

function okResponse(status: number, body: unknown): Response {
  return { ok: status >= 200 && status < 300, status, json: async () => body } as Response
}

beforeEach(() => {
  mockRefresh.mockClear()
  global.fetch = jest.fn()
})

describe('T8: VehicleForm — create', () => {
  it('AC-01: POSTs name + type to /api/vehicles and refreshes on success', async () => {
    ;(global.fetch as jest.Mock).mockResolvedValue(okResponse(201, { ...car, id: 'new' }))
    const onSuccess = jest.fn()
    ui(<VehicleForm mode="create" onSuccess={onSuccess} />)

    fireEvent.change(screen.getByLabelText(/name/i), { target: { value: 'Test Bike' } })
    fireEvent.click(screen.getByRole('button', { name: /add|save|create/i }))

    await waitFor(() => expect(global.fetch).toHaveBeenCalled())
    const [url, init] = (global.fetch as jest.Mock).mock.calls[0]
    expect(url).toBe('/api/vehicles')
    expect(init.method).toBe('POST')
    expect(JSON.parse(init.body)).toMatchObject({ name: 'Test Bike' })
    await waitFor(() => expect(onSuccess).toHaveBeenCalled())
    expect(mockRefresh).toHaveBeenCalled()
  })

  it('AC-01: surfaces the API coded validation error', async () => {
    ;(global.fetch as jest.Mock).mockResolvedValue(
      okResponse(400, { code: 'vehicle.name_required', message: 'A name is required.' }),
    )
    ui(<VehicleForm mode="create" onSuccess={jest.fn()} />)

    fireEvent.change(screen.getByLabelText(/name/i), { target: { value: 'x' } })
    fireEvent.click(screen.getByRole('button', { name: /add|save|create/i }))

    expect(await screen.findByText(/a name is required/i)).toBeInTheDocument()
    expect(mockRefresh).not.toHaveBeenCalled()
  })
})

describe('T8: VehicleForm — edit', () => {
  it('AC-05: prefills and PATCHes /api/vehicles/{id}', async () => {
    ;(global.fetch as jest.Mock).mockResolvedValue(okResponse(200, car))
    const onSuccess = jest.fn()
    ui(<VehicleForm mode="edit" vehicle={car} onSuccess={onSuccess} />)

    const nameInput = screen.getByLabelText(/name/i) as HTMLInputElement
    expect(nameInput.value).toBe('Old Name')
    // AC-04: the optional note is shown (prefilled) when editing a vehicle.
    expect((screen.getByLabelText(/note/i) as HTMLTextAreaElement).value).toBe('note')
    fireEvent.change(nameInput, { target: { value: 'New Name' } })
    fireEvent.click(screen.getByRole('button', { name: /save|update/i }))

    await waitFor(() => expect(global.fetch).toHaveBeenCalled())
    const [url, init] = (global.fetch as jest.Mock).mock.calls[0]
    expect(url).toBe('/api/vehicles/v2')
    expect(init.method).toBe('PATCH')
    expect(JSON.parse(init.body)).toMatchObject({ name: 'New Name' })
    await waitFor(() => expect(onSuccess).toHaveBeenCalled())
  })
})
