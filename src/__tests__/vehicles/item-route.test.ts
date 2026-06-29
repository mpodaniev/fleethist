/**
 * Route Handler tests for a single vehicle — PATCH edit + DELETE (T6).
 * Matches contracts/openapi.yaml: 200/400 on patch, 204 on delete, and a 404
 * that is indistinguishable for a missing OR cross-Owner vehicle (AC-08).
 */

jest.mock('@/lib/supabase/server', () => ({ createClient: jest.fn() }))
jest.mock('@/lib/vehicles/queries')

import { PATCH, DELETE } from '@/app/api/vehicles/[id]/route'
import { createClient } from '@/lib/supabase/server'
import * as queries from '@/lib/vehicles/queries'

const mockCreateClient = createClient as jest.MockedFunction<typeof createClient>
const mockUpdate = queries.updateVehicle as jest.MockedFunction<typeof queries.updateVehicle>
const mockDelete = queries.deleteVehicle as jest.MockedFunction<typeof queries.deleteVehicle>

const row = {
  id: '5b1d2c3e-0000-4000-8000-000000000001',
  name: 'Renamed',
  type: 'scooter' as const,
  notes: null,
  created_at: '2026-06-21T10:15:00Z',
}
const ctx = { params: { id: row.id } }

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
function patchReq(body: unknown) {
  return new Request('http://localhost/api/vehicles/' + row.id, {
    method: 'PATCH',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
}

afterEach(() => jest.clearAllMocks())

describe('T6: PATCH /api/vehicles/{id}', () => {
  it('AC-05: updates supplied fields and returns 200 with the Vehicle', async () => {
    signedIn('owner-1')
    mockUpdate.mockResolvedValue(row)
    const res = await PATCH(patchReq({ name: 'Renamed', type: ' Scooter ' }), ctx)
    expect(res.status).toBe(200)
    await expect(res.json()).resolves.toEqual(row)
    expect(mockUpdate).toHaveBeenCalledWith(expect.anything(), 'owner-1', row.id, {
      name: 'Renamed',
      type: 'scooter',
    })
  })

  it('AC-09: empty name → 400 name_required, no update', async () => {
    signedIn('owner-1')
    const res = await PATCH(patchReq({ name: '  ' }), ctx)
    expect(res.status).toBe(400)
    await expect(res.json()).resolves.toMatchObject({ code: 'vehicle.name_required' })
    expect(mockUpdate).not.toHaveBeenCalled()
  })

  it('AC-10: unrecognized type → 400 type_not_recognized', async () => {
    signedIn('owner-1')
    const res = await PATCH(patchReq({ type: 'rocket' }), ctx)
    expect(res.status).toBe(400)
    await expect(res.json()).resolves.toMatchObject({ code: 'vehicle.type_not_recognized' })
  })

  it('AC-08: missing OR cross-Owner vehicle → 404', async () => {
    signedIn('owner-1')
    mockUpdate.mockResolvedValue(null)
    const res = await PATCH(patchReq({ name: 'X' }), ctx)
    expect(res.status).toBe(404)
    await expect(res.json()).resolves.toMatchObject({ code: 'vehicle.not_found' })
  })

  it('401 with no Owner session', async () => {
    visitor()
    const res = await PATCH(patchReq({ name: 'X' }), ctx)
    expect(res.status).toBe(401)
    expect(mockUpdate).not.toHaveBeenCalled()
  })
})

describe('T6: DELETE /api/vehicles/{id}', () => {
  it('AC-06: returns 204 when the owned vehicle is removed', async () => {
    signedIn('owner-1')
    mockDelete.mockResolvedValue(true)
    const res = await DELETE(new Request('http://localhost/api/vehicles/' + row.id, { method: 'DELETE' }), ctx)
    expect(res.status).toBe(204)
    expect(mockDelete).toHaveBeenCalledWith(expect.anything(), 'owner-1', row.id)
  })

  it('AC-08: missing OR cross-Owner vehicle → 404', async () => {
    signedIn('owner-1')
    mockDelete.mockResolvedValue(false)
    const res = await DELETE(new Request('http://localhost/api/vehicles/' + row.id, { method: 'DELETE' }), ctx)
    expect(res.status).toBe(404)
    await expect(res.json()).resolves.toMatchObject({ code: 'vehicle.not_found' })
  })

  it('401 with no Owner session', async () => {
    visitor()
    const res = await DELETE(new Request('http://localhost/api/vehicles/' + row.id, { method: 'DELETE' }), ctx)
    expect(res.status).toBe(401)
    expect(mockDelete).not.toHaveBeenCalled()
  })
})
