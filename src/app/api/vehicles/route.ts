import { NextResponse } from 'next/server'
import { listVehicles, createVehicle } from '@/lib/vehicles/queries'
import { validateCreate } from '@/lib/vehicles/validation'
import { resolveOwner, unauthorized, badRequest } from '@/lib/vehicles/http'

// GET /api/vehicles — list the calling Owner's vehicles, most recently added
// first, in the {items} envelope (AC-04).
export async function GET(_request: Request) {
  const { supabase, user } = await resolveOwner()
  if (!user) return unauthorized()

  const items = await listVehicles(supabase, user.id)
  return NextResponse.json({ items }, { status: 200 })
}

// POST /api/vehicles — validate then create a vehicle for the calling Owner
// (AC-01..AC-03).
export async function POST(request: Request) {
  const { supabase, user } = await resolveOwner()
  if (!user) return unauthorized()

  const body = await request.json().catch(() => ({}))
  const result = validateCreate(body)
  if (!result.ok) return badRequest(result.error)

  const vehicle = await createVehicle(supabase, user.id, result.value)
  return NextResponse.json(vehicle, { status: 201 })
}
