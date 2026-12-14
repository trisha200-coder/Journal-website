'use server'

import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { resolveTrustedSiteUrl } from '@/lib/site-url'
import { createClient } from '@/utils/supabase/server'

export type AuthFormState = {
  error?: string
  success?: string
}

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function readCredentials(formData: FormData) {
  const email = String(formData.get('email') ?? '').trim().toLowerCase()
  const password = String(formData.get('password') ?? '')

  if (!email || email.length > 254 || !emailPattern.test(email)) {
    return { error: 'Enter a valid email address.' }
  }

  if (password.length < 8 || password.length > 128 || !password.trim()) {
    return { error: 'Your password must be 8 to 128 characters.' }
  }

  return { email, password }
}

async function getTrustedSiteUrl(): Promise<string> {
  const headerList = await headers()
  return resolveTrustedSiteUrl({
    originHeader: headerList.get('origin'),
    forwardedHost: headerList.get('x-forwarded-host'),
    forwardedProto: headerList.get('x-forwarded-proto'),
    hostHeader: headerList.get('host'),
  })
}

export async function loginAction(
  _state: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const credentials = readCredentials(formData)
  if ('error' in credentials) return { error: credentials.error }

  const supabase = await createClient()

  const { data, error } = await supabase.auth.signInWithPassword({
    email: credentials.email,
    password: credentials.password,
  })

  if (error) {
    return { error: 'Unable to sign in. Check your credentials and verify your email.' }
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('name')
    .eq('id', data.user.id)
    .maybeSingle()

  redirect(profile?.name?.trim() ? '/' : '/onboarding')
}

export async function signupAction(
  _state: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const credentials = readCredentials(formData)
  if ('error' in credentials) return { error: credentials.error }

  const supabase = await createClient()
  const siteUrl = await getTrustedSiteUrl()

  const { data, error } = await supabase.auth.signUp({
    email: credentials.email,
    password: credentials.password,
    options: {
      emailRedirectTo: `${siteUrl}/auth/callback`,
    },
  })

  if (error) {
    // Avoid disclosing whether an email address is already registered.
    return { error: 'Unable to create your account. Please check your details and try again.' }
  }

  if (data.session && data.user) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('name')
      .eq('id', data.user.id)
      .maybeSingle()

    redirect(profile?.name?.trim() ? '/' : '/onboarding')
  }

  return {
    success: 'Check your email for a verification link to activate your account.',
  }
}

export async function saveNameAction(
  _state: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const supabase = await createClient()

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser()

  if (userError || !user) redirect('/login')

  const name = String(formData.get('name') ?? '').trim()

  if (!name) {
    return { error: 'Tell us what you would like to be called.' }
  }

  if (name.length > 60) {
    return { error: 'Please keep your name under 60 characters.' }
  }

  const { error } = await supabase
    .from('profiles')
    .upsert(
      {
        id: user.id,
        name,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'id' },
    )
    .select('name')
    .single()

  if (error) {
    return { error: 'Unable to save your name. Please try again.' }
  }

  redirect('/')
}

export async function logoutAction() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  redirect('/login')
}
