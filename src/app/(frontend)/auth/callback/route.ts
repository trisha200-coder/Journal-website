import type { EmailOtpType } from '@supabase/supabase-js'
import { NextResponse } from 'next/server'
import { resolveTrustedSiteUrl } from '@/lib/site-url'
import { createClient } from '@/utils/supabase/server'

const allowedOtpTypes = new Set<EmailOtpType>([
  'signup',
  'invite',
  'magiclink',
  'recovery',
  'email_change',
  'email',
])

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  const tokenHash = searchParams.get('token_hash')
  const typeParam = searchParams.get('type')

  const baseUrl = resolveTrustedSiteUrl({
    originHeader: request.headers.get('origin'),
    forwardedHost: request.headers.get('x-forwarded-host'),
    forwardedProto: request.headers.get('x-forwarded-proto'),
    hostHeader: request.headers.get('host'),
    requestOrigin: origin,
  })

  const supabase = await createClient()
  let verified = false

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    verified = !error
  } else if (tokenHash && typeParam && allowedOtpTypes.has(typeParam as EmailOtpType)) {
    const { error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type: typeParam as EmailOtpType,
    })
    verified = !error
  }

  if (verified) {
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (user) {
      const { data: profile } = await supabase
        .from('profiles')
        .select('name')
        .eq('id', user.id)
        .maybeSingle()

      return NextResponse.redirect(`${baseUrl}${profile?.name?.trim() ? '/' : '/onboarding'}`)
    }

    return NextResponse.redirect(`${baseUrl}/onboarding`)
  }

  return NextResponse.redirect(`${baseUrl}/login?error=verification_failed`)
}
