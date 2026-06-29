/**
 * T10 — cross-Owner isolation integration test (AC-08).
 *
 * Proves the §6 data-isolation-correctness boundary against a REAL Supabase
 * instance with RLS enabled: Owner B cannot read, edit, or delete Owner A's
 * Vehicle — each attempt is indistinguishable from a non-existent Vehicle. This
 * also closes auth AC-01 (a session maps to exactly one Owner's data).
 *
 * This is the authoritative proof that RLS (ADR-0002) holds — the unit tests in
 * queries.test.ts only pin the explicit .eq('user_id', owner) filter; the real
 * row-level guarantee can only be exercised against Postgres.
 *
 * Requires a live test database + two seeded Owner sessions, provided via env:
 *   VEHICLES_IT_URL              Supabase URL
 *   VEHICLES_IT_OWNER_A_TOKEN    Owner A access token (JWT)
 *   VEHICLES_IT_OWNER_B_TOKEN    Owner B access token (JWT)
 *   VEHICLES_IT_ANON_KEY         Supabase anon key
 * When these are absent (e.g. no Docker locally) the suite is SKIPPED — it runs
 * as a proving-run in CI against an ephemeral Postgres. NON-red, not a pass.
 */

import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import {
  listVehicles,
  createVehicle,
  updateVehicle,
  deleteVehicle,
} from '@/lib/vehicles/queries'

const URL = process.env.VEHICLES_IT_URL
const ANON = process.env.VEHICLES_IT_ANON_KEY
const TOKEN_A = process.env.VEHICLES_IT_OWNER_A_TOKEN
const TOKEN_B = process.env.VEHICLES_IT_OWNER_B_TOKEN

const CONFIGURED = Boolean(URL && ANON && TOKEN_A && TOKEN_B)

function ownerClient(token: string): SupabaseClient {
  return createClient(URL!, ANON!, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  })
}

// describe.skip when the integration DB isn't configured → NON-red locally.
const suite = CONFIGURED ? describe : describe.skip

suite('T10: cross-Owner isolation (RLS)', () => {
  let ownerA: SupabaseClient
  let ownerB: SupabaseClient
  let createdId: string
  const ownerAId = (TOKEN_A && JSON.parse(Buffer.from(TOKEN_A.split('.')[1], 'base64').toString()).sub) as string
  const ownerBId = (TOKEN_B && JSON.parse(Buffer.from(TOKEN_B.split('.')[1], 'base64').toString()).sub) as string

  beforeAll(async () => {
    ownerA = ownerClient(TOKEN_A!)
    ownerB = ownerClient(TOKEN_B!)
    const v = await createVehicle(ownerA, ownerAId, { name: 'A-only Bike', type: 'bicycle', notes: null })
    createdId = v.id
  })

  afterAll(async () => {
    // Best-effort cleanup as the owner.
    if (createdId) await deleteVehicle(ownerA, ownerAId, createdId).catch(() => {})
  })

  it('AC-08: Owner B cannot READ Owner A\'s vehicle', async () => {
    const bList = await listVehicles(ownerB, ownerBId)
    expect(bList.find((v) => v.id === createdId)).toBeUndefined()
  })

  it('AC-08: Owner B cannot EDIT Owner A\'s vehicle (no row → null)', async () => {
    const result = await updateVehicle(ownerB, ownerBId, createdId, { name: 'hijacked' })
    expect(result).toBeNull()
    // And Owner A's vehicle is unchanged.
    const aList = await listVehicles(ownerA, ownerAId)
    expect(aList.find((v) => v.id === createdId)?.name).toBe('A-only Bike')
  })

  it('AC-08: Owner B cannot DELETE Owner A\'s vehicle (no row → false)', async () => {
    const removed = await deleteVehicle(ownerB, ownerBId, createdId)
    expect(removed).toBe(false)
    const aList = await listVehicles(ownerA, ownerAId)
    expect(aList.find((v) => v.id === createdId)).toBeDefined()
  })
})
