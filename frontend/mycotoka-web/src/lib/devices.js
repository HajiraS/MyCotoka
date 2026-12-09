// Device status as stored by the API  ->  what the redesign shows.
// Assigned devices read as "Active" in the mockups.
export const FLEET_STATUSES = [
  { key: 'Assigned', label: 'Active', color: '#2E9C97' },
  { key: 'InStock', label: 'In stock', color: '#8FB3C9' },
  { key: 'Maintenance', label: 'Maintenance', color: '#B4CDDD' },
  { key: 'Retired', label: 'Retired', color: '#1E2D3D' },
]

// The line under a device name: "Assigned to Client A", "In service", ...
// `short` gives the compact form used by the dashboard's Recent devices.
export function describeDevice(device, activeSub, short = false) {
  switch (device.status) {
    case 'Assigned': {
      const who = activeSub?.client?.companyName
      if (!who) return 'Assigned'
      return short ? who : `Assigned to ${who}`
    }
    case 'Maintenance':
      return 'In service'
    case 'Retired':
      return 'Retired'
    default:
      return 'Unassigned'
  }
}

// deviceId -> its Active subscription (if any)
export function activeSubByDevice(subscriptions) {
  const map = new Map()
  subscriptions.forEach((s) => {
    if (s.status === 'Active') map.set(s.deviceId, s)
  })
  return map
}
