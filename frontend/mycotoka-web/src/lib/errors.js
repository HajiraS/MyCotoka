// Pulls a readable message out of an ASP.NET Core error response.
export function extractErrorMessage(err, fallback) {
  // no response at all = the API is unreachable (offline, server asleep, CORS)
  if (err?.request && !err?.response) {
    return 'Can\u2019t reach the server. Check your connection and try again.'
  }
  const data = err?.response?.data
  if (!data) return fallback
  if (typeof data === 'string') {
    const text = data.trim()
    // a proxy / host error page is HTML, not a message for people
    return text && !text.startsWith('<') && text.length <= 300 ? text : fallback
  }
  if (data.message) return data.message
  if (data.errors) {
    const firstKey = Object.keys(data.errors)[0]
    if (firstKey && data.errors[firstKey]?.[0]) return data.errors[firstKey][0]
  }
  return fallback
}
