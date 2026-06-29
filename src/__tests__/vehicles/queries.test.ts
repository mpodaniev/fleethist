/**
 * Unit coverage for the Owner-scoped data-access helper (T4).
 *
 * The true cross-Owner isolation guarantee is proven by RLS + the integration
 * test in T10 (NON-red locally, no Docker). These unit tests pin the
 * load-bearing contract of the helper: EVERY query carries an explicit
 * .eq('user_id', owner) filter and the list is ordered created_at DESC — the
 * defence-in-depth the helper owns regardless of RLS (ADR-0002).
 */

import {
  listVehicles,
  createVehicle,
  updateVehicle,
  deleteVehicle,
} from '@/lib/vehicles/queries'

function makeSupabase(result: { data: unknown; error: unknown }) {
  const builder: Record<string, jest.Mock> & { then?: unknown } = {} as never
  const chain = () => builder
  builder.select = jest.fn(chain)
  builder.insert = jest.fn(chain)
  builder.update = jest.fn(chain)
  builder.delete = jest.fn(chain)
  builder.eq = jest.fn(chain)
  builder.order = jest.fn(chain)
  builder.single = jest.fn(chain)
  builder.maybeSingle = jest.fn(chain)
  // The Supabase query builder is thenable — awaiting it resolves {data,error}.
  ;(builder as { then: unknown }).then = (resolve: (v: unknown) => unknown) => resolve(result)
  const from = jest.fn(() => builder)
  return { supabase: { from } as never, from, builder }
}

const OWNER = 'owner-1'
const row = {
  id: '5b1d2c3e-0000-4000-8000-000000000001',
  name: 'Test Bike',
  type: 'bicycle',
  notes: null,
  created_at: '2026-06-21T10:15:00Z',
}

describe('T4: listVehicles', () => {
  it('AC-04/AC-08: filters by user_id and orders created_at DESC', async () => {
    const { supabase, from, builder } = makeSupabase({ data: [row], error: null })
    const result = await listVehicles(supabase, OWNER)
    expect(from).toHaveBeenCalledWith('vehicles')
    expect(builder.eq).toHaveBeenCalledWith('user_id', OWNER)
    expect(builder.order).toHaveBeenCalledWith('created_at', { ascending: false })
    expect(result).toEqual([row])
  })
})

describe('T4: createVehicle', () => {
  it('AC-08: stamps user_id = owner on insert', async () => {
    const { supabase, builder } = makeSupabase({ data: row, error: null })
    const r = await createVehicle(supabase, OWNER, { name: 'Test Bike', type: 'bicycle', notes: null })
    expect(builder.insert).toHaveBeenCalledWith(
      expect.objectContaining({ user_id: OWNER, name: 'Test Bike', type: 'bicycle', notes: null }),
    )
    expect(r).toEqual(row)
  })
})

describe('T4: updateVehicle', () => {
  it('AC-08: scopes update to user_id + id', async () => {
    const { supabase, builder } = makeSupabase({ data: row, error: null })
    await updateVehicle(supabase, OWNER, row.id, { name: 'X' })
    expect(builder.eq).toHaveBeenCalledWith('user_id', OWNER)
    expect(builder.eq).toHaveBeenCalledWith('id', row.id)
  })

  it('AC-08: returns null when no owned row matched (→ 404)', async () => {
    const { supabase } = makeSupabase({ data: null, error: null })
    const r = await updateVehicle(supabase, OWNER, 'missing', { name: 'X' })
    expect(r).toBeNull()
  })
})

describe('T4: deleteVehicle', () => {
  it('AC-08: scopes delete to user_id + id and returns true when removed', async () => {
    const { supabase, builder } = makeSupabase({ data: [{ id: row.id }], error: null })
    const r = await deleteVehicle(supabase, OWNER, row.id)
    expect(builder.eq).toHaveBeenCalledWith('user_id', OWNER)
    expect(builder.eq).toHaveBeenCalledWith('id', row.id)
    expect(r).toBe(true)
  })

  it('AC-08: returns false when no owned row matched (→ 404)', async () => {
    const { supabase } = makeSupabase({ data: [], error: null })
    const r = await deleteVehicle(supabase, OWNER, 'missing')
    expect(r).toBe(false)
  })
})
