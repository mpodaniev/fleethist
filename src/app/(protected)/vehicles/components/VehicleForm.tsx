'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { Alert, Button, Group, Select, Stack, Textarea, TextInput } from '@mantine/core'
import { RECOGNIZED_VEHICLE_TYPES, type Vehicle, type VehicleType } from '@/lib/vehicles/types'

interface VehicleFormProps {
  mode: 'create' | 'edit'
  vehicle?: Vehicle
  onSuccess?: (vehicle: Vehicle) => void
  onCancel?: () => void
}

const TYPE_OPTIONS = RECOGNIZED_VEHICLE_TYPES.map((t) => ({ value: t, label: t }))

// Create/edit form for a Vehicle. POSTs (create) or PATCHes (edit) the Route
// Handlers, surfaces their coded validation errors, and refreshes the list on
// success (AC-01/AC-05).
export function VehicleForm({ mode, vehicle, onSuccess, onCancel }: VehicleFormProps) {
  const router = useRouter()
  const [name, setName] = useState(vehicle?.name ?? '')
  const [type, setType] = useState<VehicleType>(vehicle?.type ?? RECOGNIZED_VEHICLE_TYPES[0])
  const [notes, setNotes] = useState(vehicle?.notes ?? '')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    setSubmitting(true)

    const url = mode === 'edit' ? `/api/vehicles/${vehicle!.id}` : '/api/vehicles'
    const method = mode === 'edit' ? 'PATCH' : 'POST'

    try {
      const res = await fetch(url, {
        method,
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ name, type, notes: notes.trim() === '' ? null : notes }),
      })

      const body = await res.json()
      if (!res.ok) {
        setError(body?.message ?? 'Something went wrong.')
        return
      }

      onSuccess?.(body as Vehicle)
      router.refresh()
    } catch {
      setError('Could not reach the server. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <Stack>
        {error && (
          <Alert color="red" role="alert">
            {error}
          </Alert>
        )}
        <TextInput
          label="Name"
          required
          value={name}
          onChange={(e) => setName(e.currentTarget.value)}
        />
        <Select
          label="Type"
          data={TYPE_OPTIONS}
          value={type}
          onChange={(value) => value && setType(value as VehicleType)}
          allowDeselect={false}
        />
        <Textarea
          label="Note"
          value={notes}
          onChange={(e) => setNotes(e.currentTarget.value)}
          autosize
          minRows={2}
        />
        <Group justify="flex-end">
          {onCancel && (
            <Button variant="default" type="button" onClick={onCancel}>
              Cancel
            </Button>
          )}
          <Button type="submit" loading={submitting}>
            {mode === 'edit' ? 'Save' : 'Add vehicle'}
          </Button>
        </Group>
      </Stack>
    </form>
  )
}
