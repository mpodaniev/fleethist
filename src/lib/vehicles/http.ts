/**
 * Shared HTTP helpers for the vehicles Route Handlers (T5/T6).
 *
 * Owner identity is resolved server-side from the Supabase session on every
 * request and never taken from client input. Error responses use the unified
 * `{ code, message, details? }` envelope from contracts/openapi.yaml.
 */

import { NextResponse } from 'next/server'
import type { User } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/server'
import type { ValidationError } from './validation'

export interface OwnerContext {
  supabase: Awaited<ReturnType<typeof createClient>>
  user: User | null
}

export async function resolveOwner(): Promise<OwnerContext> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  return { supabase, user }
}

export function unauthorized() {
  return NextResponse.json(
    { code: 'auth.required', message: 'Sign in to manage your vehicles.' },
    { status: 401 },
  )
}

export function notFound() {
  return NextResponse.json(
    { code: 'vehicle.not_found', message: 'Vehicle not found.' },
    { status: 404 },
  )
}

export function badRequest(error: ValidationError) {
  return NextResponse.json(error, { status: 400 })
}
