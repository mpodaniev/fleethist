/**
 * Unit tests for vehicle input validation (T3).
 * Covers AC-01 (trim + happy path), AC-02/AC-09 (name required),
 * AC-03/AC-10 (type normalized + recognized), and bounds (name ≤100, notes ≤2000).
 */

import { validateCreate, validateUpdate } from '@/lib/vehicles/validation'
import { RECOGNIZED_VEHICLE_TYPES } from '@/lib/vehicles/types'

describe('T3: validateCreate', () => {
  it('AC-01: trims name, normalizes type, keeps optional note', () => {
    const r = validateCreate({ name: '  Test Bike  ', type: ' Bicycle ', notes: 'spare tube' })
    expect(r.ok).toBe(true)
    if (r.ok) {
      expect(r.value).toEqual({ name: 'Test Bike', type: 'bicycle', notes: 'spare tube' })
    }
  })

  it('AC-01: missing note defaults to null', () => {
    const r = validateCreate({ name: 'Car', type: 'car' })
    expect(r.ok).toBe(true)
    if (r.ok) expect(r.value.notes).toBeNull()
  })

  it('AC-02: empty / whitespace name → vehicle.name_required', () => {
    const r = validateCreate({ name: '   ', type: 'car' })
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.error.code).toBe('vehicle.name_required')
  })

  it('name longer than 100 chars → vehicle.name_too_long', () => {
    const r = validateCreate({ name: 'x'.repeat(101), type: 'car' })
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.error.code).toBe('vehicle.name_too_long')
  })

  it('AC-03: unrecognized type → vehicle.type_not_recognized + recognized list', () => {
    const r = validateCreate({ name: 'Thing', type: 'spaceship' })
    expect(r.ok).toBe(false)
    if (!r.ok) {
      expect(r.error.code).toBe('vehicle.type_not_recognized')
      expect(r.error.details?.recognized).toEqual([...RECOGNIZED_VEHICLE_TYPES])
    }
  })

  it('note longer than 2000 chars → vehicle.notes_too_long', () => {
    const r = validateCreate({ name: 'Car', type: 'car', notes: 'x'.repeat(2001) })
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.error.code).toBe('vehicle.notes_too_long')
  })
})

describe('T3: validateUpdate', () => {
  it('AC-05: partial — only supplied fields are validated and returned', () => {
    const r = validateUpdate({ type: ' Scooter ' })
    expect(r.ok).toBe(true)
    if (r.ok) expect(r.value).toEqual({ type: 'scooter' })
  })

  it('AC-09: supplied empty name → vehicle.name_required', () => {
    const r = validateUpdate({ name: '  ' })
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.error.code).toBe('vehicle.name_required')
  })

  it('AC-10: supplied unrecognized type → vehicle.type_not_recognized', () => {
    const r = validateUpdate({ type: 'rocket' })
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.error.code).toBe('vehicle.type_not_recognized')
  })

  it('empty object (no fields) → vehicle.no_fields', () => {
    const r = validateUpdate({})
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.error.code).toBe('vehicle.no_fields')
  })

  it('explicit null note clears the note', () => {
    const r = validateUpdate({ notes: null })
    expect(r.ok).toBe(true)
    if (r.ok) expect(r.value).toEqual({ notes: null })
  })
})
