
import { redirect } from 'next/navigation'
import { NameForm } from '@/components/NameForm'
import { createClient } from '@/utils/supabase/server'

export default async function OnboardingPage() {
  const supabase = await createClient()

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser()

  if (error || !user) redirect('/login')

  const { data: profile } = await supabase
    .from('profiles')
    .select('name')
    .eq('id', user.id)
    .maybeSingle()

  if (profile?.name?.trim()) redirect('/')

  return <NameForm email={user.email ?? ''} />
}

