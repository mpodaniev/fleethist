/**
 * Unit tests for the recognized vehicle type set + Vehicle DTO (T2).
 * Source of truth: contracts/openapi.yaml VehicleType enum + Vehicle schema.
 */

import {
  RECOGNIZED_VEHICLE_TYPES,
  type Vehicle,
  type VehicleType,
} from '@/lib/vehicles/types'

describe('T2: recognized vehicle type set', () => {
  it('AC-03/AC-10: exports the 7 canonical codes in contract order', () => {
    expect(RECOGNIZED_VEHICLE_TYPES).toEqual([
      'car',
      'motorcycle',
      'bicycle',
      'scooter',
      'atv',
      'boat',
      'other',
    ])
  })

  it('AC-03: the set is lowercase canonical codes only', () => {
    for (const t of RECOGNIZED_VEHICLE_TYPES) {
      expect(t).toBe(t.toLowerCase())
    }
  })

  it('AC-10: Vehicle DTO shape matches openapi (no user_id leak)', () => {
    const v: Vehicle = {
      id: '5b1d2c3e-0000-4000-8000-000000000001',
      name: 'Test Bike',
      type: 'bicycle',
      notes: null,
      created_at: '2026-06-21T10:15:00Z',
    }
    // user_id must NOT be part of the response DTO.
    expect('user_id' in v).toBe(false)
    const t: VehicleType = 'car'
    expect(RECOGNIZED_VEHICLE_TYPES).toContain(t)
  })
})
