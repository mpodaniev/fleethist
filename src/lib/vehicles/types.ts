/**
 * Vehicle domain types — the single source of truth for the recognized vehicle
 * type set and the Vehicle DTO. Mirrors contracts/openapi.yaml (VehicleType enum
 * + Vehicle schema). Types are validated in application logic, not by a DB enum,
 * so the set stays extensible without a migration (data-model.md).
 */

// Canonical lowercase codes, in contract order. Requests are normalized
// (trim + lowercase) before being checked against this set.
export const RECOGNIZED_VEHICLE_TYPES = [
  'car',
  'motorcycle',
  'bicycle',
  'scooter',
  'atv',
  'boat',
  'other',
] as const

export type VehicleType = (typeof RECOGNIZED_VEHICLE_TYPES)[number]

// Response DTO. user_id is intentionally absent — it is always the calling Owner
// and is never returned to or accepted from the client.
export interface Vehicle {
  id: string
  name: string
  type: VehicleType
  notes: string | null
  created_at: string
}
