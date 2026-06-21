import { NextResponse } from 'next/server'
import { updateVehicle, deleteVehicle } from '@/lib/vehicles/queries'
import { validateUpdate } from '@/lib/vehicles/validation'
import { resolveOwner, unauthorized, badRequest, notFound } from '@/lib/vehicles/http'

interface RouteContext {
  params: { id: string }
}

// PATCH /api/vehicles/{id} — validate then partially update a vehicle the
// calling Owner owns (AC-05/AC-09/AC-10). A missing OR cross-Owner vehicle is
// indistinguishable: both 404 (AC-08).
export async function PATCH(request: Request, { params }: RouteContext) {
  const { supabase, user } = await resolveOwner()
  if (!user) return unauthorized()

  const body = await request.json().catch(() => ({}))
  const result = validateUpdate(body)
  if (!result.ok) return badRequest(result.error)

  const vehicle = await updateVehicle(supabase, user.id, params.id, result.value)
  if (!vehicle) return notFound()

  return NextResponse.json(vehicle, { status: 200 })
}

// DELETE /api/vehicles/{id} — remove a vehicle the calling Owner owns (AC-06).
// A missing OR cross-Owner vehicle returns 404 (AC-08).
export async function DELETE(_request: Request, { params }: RouteContext) {
  const { supabase, user } = await resolveOwner()
  if (!user) return unauthorized()

  const removed = await deleteVehicle(supabase, user.id, params.id)
  if (!removed) return notFound()

  return new NextResponse(null, { status: 204 })
}
