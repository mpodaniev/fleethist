'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Alert, Button, Group, Modal, Stack, Text } from '@mantine/core'
import type { Vehicle } from '@/lib/vehicles/types'

interface DeleteVehicleConfirmProps {
  vehicle: Vehicle
  opened: boolean
  onClose: () => void
  onDeleted?: (vehicle: Vehicle) => void
}

// Explicit confirmation safeguard before a destructive delete (AC-07). Only on
// confirm does it issue DELETE and refresh the list; dismissing leaves the
// vehicle untouched. AC-06's event-cascade lands with the events feature (no
// events table yet), so the copy below does not promise event removal.
export function DeleteVehicleConfirm({ vehicle, opened, onClose, onDeleted }: DeleteVehicleConfirmProps) {
  const router = useRouter()
  const [error, setError] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)

  async function handleConfirm() {
    setError(null)
    setDeleting(true)
    try {
      const res = await fetch(`/api/vehicles/${vehicle.id}`, { method: 'DELETE' })
      if (!res.ok) {
        const body = await res.json().catch(() => null)
        setError(body?.message ?? 'Could not delete the vehicle.')
        return
      }
      onDeleted?.(vehicle)
      router.refresh()
      onClose()
    } catch {
      setError('Could not reach the server. Please try again.')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <Modal opened={opened} onClose={onClose} title="Delete vehicle" centered>
      <Stack>
        {error && (
          <Alert color="red" role="alert">
            {error}
          </Alert>
        )}
        <Text>
          Delete <strong>{vehicle.name}</strong>? This cannot be undone.
        </Text>
        <Group justify="flex-end">
          <Button variant="default" onClick={onClose}>
            Cancel
          </Button>
          <Button color="red" onClick={handleConfirm} loading={deleting}>
            Delete
          </Button>
        </Group>
      </Stack>
    </Modal>
  )
}
