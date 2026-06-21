/**
 * Owner-scoped data-access helper for vehicles (T4).
 *
 * Every query carries an explicit `.eq('user_id', owner)` filter — defence in
 * depth on top of the RLS policies (ADR-0002). The Owner id is always resolved
 * server-side from the session and passed in here; it is never taken from
 * client input. The list is ordered created_at DESC (most recently added first,
 * served by idx_vehicles_user_created).
 */

import type { SupabaseClient } from '@supabase/supabase-js'
import type { Vehicle } from './types'
import type { ValidVehicleCreate, ValidVehicleUpdate } from './validation'

const TABLE = 'vehicles'
// Columns of the response DTO — user_id is never selected back to the client.
const COLUMNS = 'id, name, type, notes, created_at'

// A thrown query error is an infrastructure fault, not a domain outcome.
function unwrap<T>(data: T, error: unknown): T {
  if (error) {
    throw error
  }
  return data
}

export async function listVehicles(
  supabase: SupabaseClient,
  ownerId: string,
): Promise<Vehicle[]> {
  const { data, error } = await supabase
    .from(TABLE)
    .select(COLUMNS)
    .eq('user_id', ownerId)
    .order('created_at', { ascending: false })
  return unwrap((data ?? []) as Vehicle[], error)
}

export async function createVehicle(
  supabase: SupabaseClient,
  ownerId: string,
  input: ValidVehicleCreate,
): Promise<Vehicle> {
  const { data, error } = await supabase
    .from(TABLE)
    .insert({ ...input, user_id: ownerId })
    .select(COLUMNS)
    .single()
  return unwrap(data as Vehicle, error)
}

// Returns the updated Vehicle, or null when no row owned by this Owner matched
// the id (missing OR owned by another Owner — both yield 404 upstream, AC-08).
export async function updateVehicle(
  supabase: SupabaseClient,
  ownerId: string,
  id: string,
  patch: ValidVehicleUpdate,
): Promise<Vehicle | null> {
  const { data, error } = await supabase
    .from(TABLE)
    .update(patch)
    .eq('user_id', ownerId)
    .eq('id', id)
    .select(COLUMNS)
    .maybeSingle()
  return unwrap((data as Vehicle | null) ?? null, error)
}

// Returns true when a row owned by this Owner was removed, false otherwise
// (missing OR owned by another Owner — both yield 404 upstream, AC-08).
export async function deleteVehicle(
  supabase: SupabaseClient,
  ownerId: string,
  id: string,
): Promise<boolean> {
  const { data, error } = await supabase
    .from(TABLE)
    .delete()
    .eq('user_id', ownerId)
    .eq('id', id)
    .select('id')
  const removed = unwrap((data as unknown[] | null) ?? [], error)
  return removed.length > 0
}
