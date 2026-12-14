'use client'

import { useActionState, useState } from 'react'
import { loginAction, signupAction, type AuthFormState } from '@/app/(frontend)/auth-actions'

function AuthFormFields({
  mode,
  initialError,
}: {
  mode: 'login' | 'signup'
  initialError?: string
}) {
  const action = mode === 'login' ? loginAction : signupAction
  const [state, formAction, pending] = useActionState<AuthFormState, FormData>(
    action,
    initialError ? { error: initialError } : {},
  )

  return (
    <form action={formAction} className="mt-9 space-y-5">
      <label className="block">
        <span className="mb-2 block text-[10px] font-medium uppercase tracking-[0.18em] text-[#68766f]">
          Email address
        </span>
        <input
          className="w-full rounded-2xl border border-[#748078]/25 bg-white/45 px-4 py-3.5 outline-none transition focus:border-[#c87591] focus:ring-4 focus:ring-[#d98ba5]/10"
          type="email"
          name="email"
          maxLength={254}
          autoComplete="email"
          required
        />
      </label>
      <label className="block">
        <span className="mb-2 block text-[10px] font-medium uppercase tracking-[0.18em] text-[#68766f]">
          Password
        </span>
        <input
          className="w-full rounded-2xl border border-[#748078]/25 bg-white/45 px-4 py-3.5 outline-none transition focus:border-[#c87591] focus:ring-4 focus:ring-[#d98ba5]/10"
          type="password"
          name="password"
          autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
          minLength={8}
          maxLength={128}
          required
        />
      </label>

      {state.error && (
        <p className="rounded-xl bg-[#c87591]/10 px-4 py-3 text-sm text-[#9c4965]" role="alert">
          {state.error}
        </p>
      )}

      {state.success && (
        <div
          className="rounded-xl border border-[#8aab91]/30 bg-[#8aab91]/10 px-4 py-4 text-sm leading-6 text-[#526e59]"
          role="status"
        >
          <p className="mb-1 font-medium">Check your email ♡</p>
          <p>{state.success}</p>
        </div>
      )}

      <button
        className="flex w-full items-center justify-center rounded-full bg-[#68786f] px-6 py-4 text-sm text-[#fffaf0] shadow-[0_8px_24px_rgba(66,82,74,.2)] transition hover:-translate-y-0.5 hover:bg-[#bd6d88] disabled:cursor-wait disabled:opacity-60"
        type="submit"
        disabled={pending}
      >
        {pending ? 'One moment…' : mode === 'login' ? 'Enter your journal' : 'Create account'}
      </button>
    </form>
  )
}

export function AuthForm({ initialError }: { initialError?: string }) {
  const [mode, setMode] = useState<'login' | 'signup'>('login')

  return (
    <main className="relative grid min-h-svh overflow-hidden bg-[#f7f0e5] px-6 py-12 text-[#45534d]">
      <div className="pointer-events-none absolute left-1/2 top-[14%] h-[min(70vw,680px)] w-[min(70vw,680px)] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(236,157,182,.34),rgba(236,157,182,.09)_48%,transparent_70%)] blur-sm" />
      <div className="pointer-events-none absolute -bottom-[24%] -left-[12%] h-[48vw] w-[48vw] rounded-full bg-[radial-gradient(circle,rgba(103,157,181,.2),transparent_68%)]" />

      <p className="relative z-10 font-serif text-xl tracking-[-0.04em]">
        <span className="text-[#d887a1]">Being kind towards yourself.</span>
      </p>

      <section className="relative z-10 m-auto w-full max-w-md rounded-[32px] border border-white/60 bg-[#fffaf1]/55 p-7 shadow-[0_24px_80px_rgba(91,72,68,.12)] backdrop-blur-xl sm:p-10">
        <p className="mb-3 text-[10px] font-medium uppercase tracking-[0.26em] text-[#7a867f]">
          Your quiet space
        </p>
        <h1 className="font-serif text-5xl leading-none tracking-[-0.055em] text-[#cc7895] sm:text-6xl">
          {mode === 'login' ? 'Welcome' : 'Begin gently.'}
        </h1>
        <p className="mt-5 max-w-sm font-serif leading-7 text-[#707a75]">
          {mode === 'login'
            ? 'Sign in to return to your journal.'
            : 'Create an account to make this space yours.'}
        </p>

        <AuthFormFields
          key={mode}
          mode={mode}
          initialError={mode === 'login' ? initialError : undefined}
        />

        <button
          className="mx-auto mt-6 block text-xs text-[#68766f] underline decoration-[#d88ea5]/50 underline-offset-4"
          type="button"
          onClick={() => setMode((value) => (value === 'login' ? 'signup' : 'login'))}
        >
          {mode === 'login' ? 'New here? Create an account' : 'Already have an account? Sign in'}
        </button>
      </section>
    </main>
  )
}
