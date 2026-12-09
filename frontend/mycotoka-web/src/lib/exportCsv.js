function cell(value) {
  const text = value == null ? '' : String(value)
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

// Client-side CSV of every subscription (used by the dashboard's "Export report").
export function downloadSubscriptionsCsv(subscriptions) {
  const header = ['Device serial', 'Model', 'Client', 'Plan', 'Monthly price', 'Status', 'Start date', 'End date']
  const rows = subscriptions.map((s) => [
    s.device?.serialNumber,
    s.device?.model,
    s.client?.companyName,
    s.planName,
    s.monthlyPrice,
    s.status,
    s.startDate ? new Date(s.startDate).toISOString().slice(0, 10) : '',
    s.endDate ? new Date(s.endDate).toISOString().slice(0, 10) : '',
  ])
  const csv = [header, ...rows].map((r) => r.map(cell).join(',')).join('\n')
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = `mycotoka-subscriptions-${new Date().toISOString().slice(0, 10)}.csv`
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}
