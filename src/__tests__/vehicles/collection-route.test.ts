/**
 * Route Handler tests for the vehicles collection — GET list + POST create (T5).
 * Matches contracts/openapi.yaml: {items} envelope (200), 201 on create,
 * 400 coded error on invalid input, 401 with no Owner session.
 */

jest.mock('@/lib/supabase/server', () => ({ createClient: jest.fn() }))
jest.mock('@/lib/vehicles/queries')

import { GET, POST } from '@/app/api/vehicles/route'
import { createClient } from '@/lib/supabase/server'
import * as queries from '@/lib/vehicles/queries'

const mockCreateClient = createClient as jest.MockedFunction<typeof createClient>
const mockList = queries.listVehicles as jest.MockedFunction<typeof queries.listVehicles>
const mockCreate = queries.createVehicle as jest.MockedFunction<typeof queries.createVehicle>

const row = {
  id: '5b1d2c3e-0000-4000-8000-000000000001',
  name: 'Test Bike',
  type: 'bicycle' as const,
  notes: null,
  created_at: '2026-06-21T10:15:00Z',
}

function signedIn(ownerId = 'owner-1') {
  mockCreateClient.mockResolvedValue({
    auth: { getUser: jest.fn().mockResolvedValue({ data: { user: { id: ownerId } }, error: null }) },
  } as never)
}

function visitor() {
  mockCreateClient.mockResolvedValue({
    auth: { getUser: jest.fn().mockResolvedValue({ data: { user: null }, error: null }) },
  } as never)
}

function postReq(body: unknown) {
  return new Request('http://localhost/api/vehicles', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
}

afterEach(() => jest.clearAllMocks())

describe('T5: GET /api/vehicles', () => {
  it('AC-04: returns the {items} envelope (200) scoped to the Owner', async () => {
    signedIn('owner-1')
    mockList.mockResolvedValue([row])
    const res = await GET(new Request('http://localhost/api/vehicles'))
    expect(res.status).toBe(200)
    await expect(res.json()).resolves.toEqual({ items: [row] })
    expect(mockList).toHaveBeenCalledWith(expect.anything(), 'owner-1')
  })

  it('AC-04: 401 when there is no Owner session', async () => {
    visitor()
    const res = await GET(new Request('http://localhost/api/vehicles'))
    expect(res.status).toBe(401)
    expect(mockList).not.toHaveBeenCalled()
  })
})

describe('T5: POST /api/vehicles', () => {
  it('AC-01: creates and returns 201 with the Vehicle', async () => {
    signedIn('owner-1')
    mockCreate.mockResolvedValue(row)
    const res = await POST(postReq({ name: '  Test Bike  ', type: 'Bicycle' }))
    expect(res.status).toBe(201)
    await expect(res.json()).resolves.toEqual(row)
    expect(mockCreate).toHaveBeenCalledWith(
      expect.anything(),
      'owner-1',
      { name: 'Test Bike', type: 'bicycle', notes: null },
    )
  })

  it('AC-02: invalid input → 400 with the coded error, no create', async () => {
    signedIn('owner-1')
    const res = await POST(postReq({ name: '   ', type: 'car' }))
    expect(res.status).toBe(400)
    await expect(res.json()).resolves.toMatchObject({ code: 'vehicle.name_required' })
    expect(mockCreate).not.toHaveBeenCalled()
  })

  it('AC-03: unrecognized type → 400 type_not_recognized with recognized list', async () => {
    signedIn('owner-1')
    const res = await POST(postReq({ name: 'Thing', type: 'spaceship' }))
    expect(res.status).toBe(400)
    const body = await res.json()
    expect(body.code).toBe('vehicle.type_not_recognized')
    expect(body.details.recognized).toContain('car')
  })

  it('401 when there is no Owner session', async () => {
    visitor()
    const res = await POST(postReq({ name: 'Car', type: 'car' }))
    expect(res.status).toBe(401)
    expect(mockCreate).not.toHaveBeenCalled()
  })
})
