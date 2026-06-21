'use client'

import { useState } from 'react'
import { Badge, Button, Card, Group, Modal, Stack, Text } from '@mantine/core'
import type { Vehicle } from '@/lib/vehicles/types'
import { VehicleForm } from './VehicleForm'
import { DeleteVehicleConfirm } from './DeleteVehicleConfirm'

interface VehicleListProps {
  vehicles: Vehicle[]
}

type FormState = { mode: 'create' } | { mode: 'edit'; vehicle: Vehicle } | null

// Renders the Owner's vehicles in the order given (the page supplies them
// most-recently-added first) and owns the add/edit/delete interactions: each row
// shows name + type and offers edit/delete; an empty fleet shows the invitation
// to add the first vehicle (AC-04). Edit opens the form (AC-05); delete opens an
// explicit confirm (AC-06/AC-07).
export function VehicleList({ vehicles }: VehicleListProps) {
  const [form, setForm] = useState<FormState>(null)
  const [deleting, setDeleting] = useState<Vehicle | null>(null)

  const closeForm = () => setForm(null)

  const addButton = (
    <Button onClick={() => setForm({ mode: 'create' })}>Add vehicle</Button>
  )

  return (
    <Stack>
      {vehicles.length === 0 ? (
        <Stack align="center" py="xl" gap="xs">
          <Text c="dimmed">No vehicles yet.</Text>
          <Text>Add your first vehicle to start tracking its service history.</Text>
          {addButton}
        </Stack>
      ) : (
        <>
          <Group justify="flex-end">{addButton}</Group>
          {vehicles.map((vehicle) => (
            <Card key={vehicle.id} withBorder padding="md">
              <Group justify="space-between" wrap="nowrap">
                <Group gap="sm" wrap="nowrap">
                  <Text fw={500} data-testid="vehicle-name">
                    {vehicle.name}
                  </Text>
                  <Badge variant="light" data-testid="vehicle-type">
                    {vehicle.type}
                  </Badge>
                </Group>
                <Group gap="xs" wrap="nowrap">
                  <Button
                    variant="subtle"
                    size="xs"
                    aria-label={`Edit ${vehicle.name}`}
                    onClick={() => setForm({ mode: 'edit', vehicle })}
                  >
                    Edit
                  </Button>
                  <Button
                    variant="subtle"
                    color="red"
                    size="xs"
                    aria-label={`Delete ${vehicle.name}`}
                    onClick={() => setDeleting(vehicle)}
                  >
                    Delete
                  </Button>
                </Group>
              </Group>
            </Card>
          ))}
        </>
      )}

      <Modal
        opened={form !== null}
        onClose={closeForm}
        title={form?.mode === 'edit' ? 'Edit vehicle' : 'Add vehicle'}
        centered
      >
        {form !== null && (
          <VehicleForm
            mode={form.mode}
            vehicle={form.mode === 'edit' ? form.vehicle : undefined}
            onSuccess={closeForm}
            onCancel={closeForm}
          />
        )}
      </Modal>

      {deleting && (
        <DeleteVehicleConfirm
          vehicle={deleting}
          opened={deleting !== null}
          onClose={() => setDeleting(null)}
          onDeleted={() => setDeleting(null)}
        />
      )}
    </Stack>
  )
}
