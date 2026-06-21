'use client'

import { Badge, Button, Card, Group, Stack, Text } from '@mantine/core'
import type { Vehicle } from '@/lib/vehicles/types'

interface VehicleListProps {
  vehicles: Vehicle[]
  onEdit?: (vehicle: Vehicle) => void
  onDelete?: (vehicle: Vehicle) => void
}

// Renders the Owner's vehicles in the order given (the page supplies them
// most-recently-added first). Each row shows name + type and offers edit/delete
// actions; an empty fleet shows the invitation to add the first vehicle (AC-04).
export function VehicleList({ vehicles, onEdit, onDelete }: VehicleListProps) {
  if (vehicles.length === 0) {
    return (
      <Stack align="center" py="xl" gap="xs">
        <Text c="dimmed">No vehicles yet.</Text>
        <Text>Add your first vehicle to start tracking its service history.</Text>
      </Stack>
    )
  }

  return (
    <Stack>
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
                onClick={() => onEdit?.(vehicle)}
              >
                Edit
              </Button>
              <Button
                variant="subtle"
                color="red"
                size="xs"
                aria-label={`Delete ${vehicle.name}`}
                onClick={() => onDelete?.(vehicle)}
              >
                Delete
              </Button>
            </Group>
          </Group>
        </Card>
      ))}
    </Stack>
  )
}
