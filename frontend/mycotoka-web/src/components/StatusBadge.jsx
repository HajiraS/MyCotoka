// status (as returned by the API) -> pill colour + the label the mockups use.
//   ''  teal   · m  amber   · r  grey   · b  sky blue
const BADGES = {
  // devices ("Assigned" reads as "Active" in the redesign)
  Assigned: { tone: '', label: 'Active' },
  InStock: { tone: 'b', label: 'In stock' },
  Maintenance: { tone: 'm', label: 'Maintenance' },
  Retired: { tone: 'r', label: 'Retired' },
  // subscriptions
  Active: { tone: '', label: 'Active' },
  Paused: { tone: 'm', label: 'Paused' },
  Cancelled: { tone: 'r', label: 'Cancelled' },
  Expired: { tone: 'r', label: 'Expired' },
  // clients
  Inactive: { tone: 'r', label: 'Inactive' },
}

export default function StatusBadge({ status }) {
  const badge = BADGES[status] || { tone: 'r', label: status }
  return <span className={`p ${badge.tone}`.trim()}>{badge.label}</span>
}
