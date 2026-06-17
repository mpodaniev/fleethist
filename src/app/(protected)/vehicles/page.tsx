import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'

export default async function VehiclesPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/sign-in')
  }

  const ownerName = user.user_metadata?.full_name ?? user.email ?? 'Owner'

  return (
    <main style={{ padding: '2rem' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <span>{ownerName}</span>
        <form action="/auth/sign-out" method="post">
          <button type="submit">Sign out</button>
        </form>
      </header>

      <h1>Vehicles</h1>
      <p>Your vehicles will appear here.</p>
    </main>
  )
}
