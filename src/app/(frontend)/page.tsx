import { redirect } from 'next/navigation'
import { JournalApp } from '@/components/JournalApp'
import type { JournalEntryRecord } from '@/lib/journal'
import { createClient } from '@/utils/supabase/server'

export const dynamic = 'force-dynamic'

export default async function HomePage() {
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

  if (!profile?.name?.trim()) redirect('/onboarding')

  const { data: entries } = await supabase
    .from('journal_entries')
    .select('entry_date, content, updated_at')
    .eq('user_id', user.id)
    .order('entry_date', { ascending: false })

  const initialEntries: JournalEntryRecord[] = (entries ?? []).map((entry) => ({
    entry_date: String(entry.entry_date),
    content: entry.content ?? '',
    updated_at: entry.updated_at ?? undefined,
  }))

  return (
    <JournalApp
      initialName={profile.name}
      userId={user.id}
      initialEntries={initialEntries}
    />
  )
}
