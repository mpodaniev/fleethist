/**
 * Vehicle input validation — the single place that enforces the spec's domain
 * rules (AC-01/02/03/09/10) before anything reaches the database. Each failure
 * yields a coded error (`module.error_name`) matching contracts/openapi.yaml.
 */

import { RECOGNIZED_VEHICLE_TYPES, type VehicleType } from './types'

const NAME_MAX = 100
const NOTES_MAX = 2000

export interface ValidationError {
  code: string
  message: string
  details?: Record<string, unknown>
}

export type ValidationResult<T> =
  | { ok: true; value: T }
  | { ok: false; error: ValidationError }

export interface ValidVehicleCreate {
  name: string
  type: VehicleType
  notes: string | null
}

export type ValidVehicleUpdate = Partial<ValidVehicleCreate>

function fail(code: string, message: string, details?: Record<string, unknown>): { ok: false; error: ValidationError } {
  return { ok: false, error: { code, message, details } }
}

// Trim + non-empty + length check. Returns the normalized name or a coded error.
function validateName(raw: unknown): ValidationResult<string> {
  const name = typeof raw === 'string' ? raw.trim() : ''
  if (name.length === 0) {
    return fail('vehicle.name_required', 'A name is required.')
  }
  if (name.length > NAME_MAX) {
    return fail('vehicle.name_too_long', `A name may be at most ${NAME_MAX} characters.`)
  }
  return { ok: true, value: name }
}

// Trim + lowercase, then check against the recognized set.
function validateType(raw: unknown): ValidationResult<VehicleType> {
  const type = typeof raw === 'string' ? raw.trim().toLowerCase() : ''
  if (!(RECOGNIZED_VEHICLE_TYPES as readonly string[]).includes(type)) {
    return fail('vehicle.type_not_recognized', 'That vehicle type is not recognized.', {
      recognized: [...RECOGNIZED_VEHICLE_TYPES],
    })
  }
  return { ok: true, value: type as VehicleType }
}

// notes is optional; null/undefined → null. A string is bounds-checked.
function validateNotes(raw: unknown): ValidationResult<string | null> {
  if (raw === undefined || raw === null) {
    return { ok: true, value: null }
  }
  if (typeof raw !== 'string') {
    return fail('vehicle.notes_too_long', 'A note must be text.')
  }
  if (raw.length > NOTES_MAX) {
    return fail('vehicle.notes_too_long', `A note may be at most ${NOTES_MAX} characters.`)
  }
  return { ok: true, value: raw }
}

export function validateCreate(input: {
  name?: unknown
  type?: unknown
  notes?: unknown
}): ValidationResult<ValidVehicleCreate> {
  const name = validateName(input.name)
  if (!name.ok) return name
  const type = validateType(input.type)
  if (!type.ok) return type
  const notes = validateNotes(input.notes)
  if (!notes.ok) return notes
  return { ok: true, value: { name: name.value, type: type.value, notes: notes.value } }
}

export function validateUpdate(input: {
  name?: unknown
  type?: unknown
  notes?: unknown
}): ValidationResult<ValidVehicleUpdate> {
  const value: ValidVehicleUpdate = {}

  const hasName = 'name' in input
  const hasType = 'type' in input
  const hasNotes = 'notes' in input

  if (!hasName && !hasType && !hasNotes) {
    return fail('vehicle.no_fields', 'Provide at least one field to update.')
  }

  if (hasName) {
    const name = validateName(input.name)
    if (!name.ok) return name
    value.name = name.value
  }
  if (hasType) {
    const type = validateType(input.type)
    if (!type.ok) return type
    value.type = type.value
  }
  if (hasNotes) {
    const notes = validateNotes(input.notes)
    if (!notes.ok) return notes
    value.notes = notes.value
  }

  return { ok: true, value }
}
