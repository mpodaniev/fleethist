import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { Button, Container, Group, Text, Title } from '@mantine/core'

export default async function VehiclesPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/sign-in')
  }

  const ownerName = user.user_metadata?.full_name ?? user.email ?? 'Owner'

  return (
    <Container pt="xl">
      <Group justify="space-between" mb="xl">
        <Text>{ownerName}</Text>
        <form action="/auth/sign-out" method="post">
          <Button type="submit" variant="default">Sign out</Button>
        </form>
      </Group>

      <Title order={1}>Vehicles</Title>
      <Text mt="md">Your vehicles will appear here.</Text>
    </Container>
  )
}
