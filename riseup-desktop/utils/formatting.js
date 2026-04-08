export function formatAmount(amount) {
  if (amount === null || amount === undefined) return '—'
  return Math.abs(amount).toLocaleString('he-IL', { maximumFractionDigits: 0 }) + ' ₪'
}

export function formatMonth(yearMonth) {
  // '2026-03' → 'מרץ 2026'
  const [year, month] = yearMonth.split('-')
  const date = new Date(year, parseInt(month) - 1, 1)
  return date.toLocaleDateString('he-IL', { month: 'long', year: 'numeric' })
}

export function formatDate(dateStr) {
  // '2026-03-14' → '14.3.26'
  if (!dateStr) return ''
  const [year, month, day] = dateStr.split('-')
  return `${parseInt(day)}.${parseInt(month)}.${year.slice(2)}`
}
