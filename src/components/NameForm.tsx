'use client'

import { useActionState } from 'react'
import { saveNameAction, type AuthFormState } from '@/app/(frontend)/auth-actions'

const initialState: AuthFormState = {}

export function NameForm({ email }: { email: string }) {
  const [state, formAction, pending] = useActionState(saveNameAction, initialState)

  return (
    <main className="relative grid min-h-svh place-items-center overflow-hidden bg-[#f7f0e5] px-6 py-12 text-center text-[#45534d]">
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-[min(76vw,760px)] w-[min(76vw,760px)] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(237,157,182,.34),rgba(237,157,182,.08)_52%,transparent_71%)] blur-sm" />
      <section className="relative z-10 w-full max-w-2xl">
        <p className="mb-6 text-[10px] font-medium uppercase tracking-[0.27em] text-[#76827c]">
          One last little thing
        </p>
        <h1 className="font-serif text-[clamp(3.2rem,8vw,7rem)] leading-[.98] tracking-[-0.065em] text-[#d4829d] [text-shadow:0_0_28px_rgba(240,167,193,.34)]">
          What should we call you?
        </h1>
        <p className="mt-6 font-serif text-[#707a75]">
          This is how we’ll greet you each morning. Signed in as {email}.
        </p>

        <form action={formAction} className="mx-auto mt-10 max-w-md">
          <label className="sr-only" htmlFor="display-name">
            Your name
          </label>
          <input
            id="display-name"
            className="w-full border-x-0 border-b border-t-0 border-[#7b8981]/35 bg-transparent px-2 py-4 text-center font-serif text-3xl text-[#4c5a54] outline-none placeholder:text-[#9b958e]/55 focus:border-[#c97691]"
            type="text"
            name="name"
            maxLength={60}
            autoComplete="name"
            autoFocus
            placeholder="Your name"
            required
          />
          {state.error && (
            <p className="mt-4 text-sm text-[#9c4965]" role="alert">
              {state.error}
            </p>
          )}
          <button
            className="mt-8 rounded-full bg-[#68786f] px-8 py-3.5 text-sm text-[#fffaf0] shadow-[0_8px_24px_rgba(66,82,74,.2)] transition hover:-translate-y-0.5 hover:bg-[#bd6d88] disabled:cursor-wait disabled:opacity-60"
            type="submit"
            disabled={pending}
          >
            {pending ? 'Saving…' : 'Continue to my journal'}
          </button>
        </form>
      </section>
    </main>
  )
}
