export type JournalEntryRecord = {
  entry_date: string
  content: string
  updated_at?: string
}

export function toIsoDate(year: number, monthIndex: number, day: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

export function getLocalIsoDate(date = new Date()): string {
  return toIsoDate(date.getFullYear(), date.getMonth(), date.getDate())
}

export function formatJournalDate(isoDate: string): string {
  const [yearStr, monthStr, dayStr] = isoDate.split('-')
  const year = Number(yearStr)
  const month = Number(monthStr)
  const day = Number(dayStr)

  if (!year || !month || !day) {
    return isoDate
  }

  const date = new Date(year, month - 1, day)
  const weekday = date.toLocaleDateString('en-US', { weekday: 'long' })

  return `${String(day).padStart(2, '0')}/${String(month).padStart(2, '0')}/${year}, ${weekday}`
}
