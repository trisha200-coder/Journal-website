import { redirect } from 'next/navigation'
import { AuthForm } from '@/components/AuthForm'
import { createClient } from '@/utils/supabase/server'

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>
}) {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (user) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('name')
      .eq('id', user.id)
      .maybeSingle()

    redirect(profile?.name?.trim() ? '/' : '/onboarding')
  }

  const params = await searchParams
  const initialError =
    params.error === 'verification_failed'
      ? 'That verification link is invalid or expired. Please sign in or request a new one.'
      : undefined

  return <AuthForm initialError={initialError} />
}
