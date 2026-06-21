import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { Button, Container, Group, Text, Title } from '@mantine/core'
import { listVehicles } from '@/lib/vehicles/queries'
import { VehicleList } from './components/VehicleList'

export default async function VehiclesPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/sign-in')
  }

  const ownerName = user.user_metadata?.full_name ?? user.email ?? 'Owner'
  const vehicles = await listVehicles(supabase, user.id)

  return (
    <Container pt="xl">
      <Group justify="space-between" mb="xl">
        <Text>{ownerName}</Text>
        <form action="/auth/sign-out" method="post">
          <Button type="submit" variant="default">Sign out</Button>
        </form>
      </Group>

      <Title order={1} mb="md">Vehicles</Title>
      <VehicleList vehicles={vehicles} />
    </Container>
  )
}
