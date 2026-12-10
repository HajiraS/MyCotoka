import { useEffect, useMemo, useState } from 'react'
import usePageMeta from '../hooks/usePageMeta'
import { Link, useNavigate } from 'react-router-dom'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import api from '../services/api'
import { useAuth } from '../hooks/useAuth'
import AppShell from '../components/AppShell'
import EmptyState from '../components/EmptyState'
import ErrorBanner from '../components/ErrorBanner'
import StatusBadge from '../components/StatusBadge'
import { money } from '../lib/format'
import { extractErrorMessage } from '../lib/errors'
import { FLEET_STATUSES, activeSubByDevice, describeDevice } from '../lib/devices'
import { downloadSubscriptionsCsv } from '../lib/exportCsv'

// was the subscription running at `when`?
function liveAt(s, when) {
  if (!(new Date(s.startDate) <= when)) return false
  return s.endDate ? new Date(s.endDate) > when : s.status === 'Active'
}

function buildDashboard(devices, clients, subs, now = new Date()) {
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)
  const addedThisMonth = (rows) => rows.filter((r) => r.createdAt && new Date(r.createdAt) >= monthStart).length
  const hasDates = (rows) => rows.some((r) => r.createdAt)

  const active = subs.filter((s) => s.status === 'Active')
  const mrr = active.reduce((sum, s) => sum + Number(s.monthlyPrice || 0), 0)

  // active subscriptions at the end of each of the last 6 months
  const series = Array.from({ length: 6 }, (_, k) => {
    const i = 5 - k
    const first = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const when = i === 0 ? now : new Date(first.getFullYear(), first.getMonth() + 1, 0, 23, 59, 59, 999)
    return {
      month: first.toLocaleString('en', { month: 'short' }),
      long: first.toLocaleString('en', { month: 'long' }),
      active: subs.filter((s) => liveAt(s, when)).length,
    }
  })

  const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999)
  const mrrPrev = subs.filter((s) => liveAt(s, lastMonthEnd)).reduce((sum, s) => sum + Number(s.monthlyPrice || 0), 0)

  const byClient = new Map()
  active.forEach((s) => {
    const name = s.client?.companyName || 'Unknown'
    byClient.set(name, (byClient.get(name) || 0) + Number(s.monthlyPrice || 0))
  })
  const ranked = [...byClient.entries()].map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value)
  const others = ranked.slice(3).reduce((sum, r) => sum + r.value, 0)
  const revenue = others > 0 ? [...ranked.slice(0, 3), { name: 'Others', value: others }] : ranked.slice(0, 3)

  const recent = [...devices]
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt) || b.id - a.id)
    .slice(0, 3)

  const counts = devices.reduce((acc, d) => ({ ...acc, [d.status]: (acc[d.status] || 0) + 1 }), {})

  const grew = series[5].active - series[0].active
  const pct = mrrPrev > 0 ? Math.round(((mrr - mrrPrev) / mrrPrev) * 100) : null

  const countDelta = (rows) => {
    if (!hasDates(rows)) return null
    const n = addedThisMonth(rows)
    return n > 0 ? { text: `\u25B2 ${n} added this month` } : { text: 'No new this month', tone: 'flat' }
  }

  return {
    mrr,
    series,
    revenue,
    recent,
    counts,
    activeCount: active.length,
    deltas: {
      devices: countDelta(devices),
      clients: countDelta(clients),
      subs:
        grew > 0
          ? { text: `\u25B2 ${grew} since ${series[0].long}` }
          : grew < 0
            ? { text: `\u25BC ${-grew} since ${series[0].long}`, tone: 'dn' }
            : { text: `No change since ${series[0].long}`, tone: 'flat' },
      mrr:
        pct === null
          ? null
          : pct >= 0
            ? { text: `\u25B2 ${pct}% vs last month` }
            : { text: `\u25BC ${-pct}% vs last month`, tone: 'dn' },
    },
  }
}

function Kpi({ label, value, delta }) {
  return (
    <div className="c">
      <div className="k">{label}</div>
      <div className="v">{value}</div>
      {delta && <div className={`dl${delta.tone ? ` ${delta.tone}` : ''}`}>{delta.text}</div>}
    </div>
  )
}

function Dot({ cx, cy, isLast }) {
  if (cx == null || cy == null) return null
  return <circle cx={cx} cy={cy} r={isLast ? 5 : 4} fill={isLast ? '#1F7F7B' : '#fff'} stroke="#1F7F7B" strokeWidth="2" />
}

export default function HomePage() {
  usePageMeta('Dashboard', 'Fleet overview: device status, revenue by client, subscription trends and top plans at a glance.')
  const [devices, setDevices] = useState([])
  const [clients, setClients] = useState([])
  const [subs, setSubs] = useState([])
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState('')
  const { isAdmin } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    Promise.all([api.get('/devices'), api.get('/clients'), api.get('/subscriptions')])
      .then(([d, c, s]) => {
        setDevices(d.data)
        setClients(c.data)
        setSubs(s.data)
        setLoaded(true)
      })
      .catch((err) => setError(extractErrorMessage(err, 'Could not load dashboard data.')))
  }, [])

  const dash = useMemo(() => buildDashboard(devices, clients, subs), [devices, clients, subs])
  const subByDevice = useMemo(() => activeSubByDevice(subs), [subs])
  const show = (v) => (loaded ? v : '\u2014')

  const { series } = dash
  const yMax = Math.max(10, Math.ceil(Math.max(...series.map((p) => p.active)) / 5) * 5)
  const yTicks = Array.from({ length: yMax / 5 + 1 }, (_, i) => i * 5)
  const maxRev = Math.max(...dash.revenue.map((r) => r.value), 1)
  const fleetTotal = devices.length
  const monthLabel = new Date().toLocaleString('en', { month: 'long', year: 'numeric' })

  const renderDot = ({ key, ...p }) => (
    <g key={key}>
      <Dot cx={p.cx} cy={p.cy} isLast={p.index === series.length - 1} />
      {p.index === series.length - 1 && p.cx != null && (
        <text x={p.cx} y={p.cy - 12} textAnchor="middle" fontSize="12" fontWeight="600" fill="#1E2D3D">
          {series[p.index].active}
        </text>
      )}
    </g>
  )

  return (
    <AppShell
      title="Fleet"
      accent="overview"
      subtitle={`Live data \u00B7 ${monthLabel}`}
      actions={
        <>
          <button type="button" className="bw" disabled={!loaded} onClick={() => downloadSubscriptionsCsv(subs)}>
            Export report
          </button>
          {isAdmin && (
            <button type="button" className="bt" onClick={() => navigate('/devices', { state: { openAdd: true } })}>
              + Add device
            </button>
          )}
        </>
      }
    >
      <ErrorBanner message={error} />

      <div className="g g4">
        <Kpi label="Devices" value={show(devices.length)} delta={loaded ? dash.deltas.devices : null} />
        <Kpi label="Clients" value={show(clients.length)} delta={loaded ? dash.deltas.clients : null} />
        <Kpi label="Active subscriptions" value={show(dash.activeCount)} delta={loaded ? dash.deltas.subs : null} />
        <Kpi label="Monthly revenue" value={show(money(dash.mrr))} delta={loaded ? dash.deltas.mrr : null} />
      </div>

      <div className="g g21">
        <div className="c">
          <div className="row-b">
            <h2 className="h2">
              Subscription <em>activity</em>
            </h2>
            <span className="p r">Last 6 months</span>
          </div>
          <div
            className="chart"
            role="img"
            aria-label={`Active subscriptions went from ${series[0].active} in ${series[0].long} to ${series[5].active} in ${series[5].long}`}
          >
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={series} margin={{ top: 24, right: 20, left: 0, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="#E6EDF3" />
                <XAxis
                  dataKey="month"
                  tickLine={false}
                  axisLine={false}
                  padding={{ left: 30, right: 30 }}
                  tick={{ fontSize: 12, fill: '#5B6B7A' }}
                  tickMargin={10}
                />
                <YAxis
                  width={40}
                  domain={[0, yMax]}
                  ticks={yTicks}
                  allowDecimals={false}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 12, fill: '#5B6B7A' }}
                />
                <Tooltip
                  formatter={(v) => [v, 'Active subscriptions']}
                  contentStyle={{ borderRadius: 12, border: '1px solid #E8EDF2', fontSize: 13, boxShadow: '0 12px 32px rgba(30,45,61,.08)' }}
                />
                <Area
                  type="linear"
                  dataKey="active"
                  stroke="#2E9C97"
                  strokeWidth={3}
                  strokeLinejoin="round"
                  fill="#E3F2F1"
                  fillOpacity={1}
                  dot={renderDot}
                  activeDot={{ r: 5, fill: '#1F7F7B', stroke: '#fff' }}
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="c" style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
          <div className="row-b">
            <h2 className="h2">
              Revenue by <em>client</em>
            </h2>
          </div>
          {dash.revenue.length === 0 ? (
            <p className="mu">No active subscriptions yet.</p>
          ) : (
            <div className="rev">
              {dash.revenue.map((r) => (
                <div key={r.name}>
                  <div className="lr">
                    <span>{r.name}</span>
                    <b>{money(r.value)}</b>
                  </div>
                  <div className="tr">
                    <div style={{ width: `${Math.round((r.value / maxRev) * 100)}%` }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="g g21">
        <div className="c">
          <div className="row-b">
            <h2 className="h2">
              Recent <em>devices</em>
            </h2>
            <Link to="/devices" className="mu">
              View all
            </Link>
          </div>
          {dash.recent.length === 0 ? (
            <EmptyState title="No devices yet">Add a device and it will appear here with its latest status.</EmptyState>
          ) : (
            <div className="rd">
              {dash.recent.map((d) => (
                <div className="rt" key={d.id}>
                  <div className="dv s">
                    <i />
                  </div>
                  <div className="rt-b">
                    <b>{d.model}</b>
                    <span className="mu">
                      {d.serialNumber} · {describeDevice(d, subByDevice.get(d.id), true)}
                    </span>
                    <StatusBadge status={d.status} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="c">
          <div className="row-b">
            <h2 className="h2">
              Fleet <em>status</em>
            </h2>
            <span className="mu">{fleetTotal} devices</span>
          </div>
          <div className="fleet-bar">
            {FLEET_STATUSES.filter((s) => dash.counts[s.key] > 0).map((s) => (
              <div key={s.key} style={{ flex: dash.counts[s.key], background: s.color }} />
            ))}
          </div>
          <div className="fleet-list">
            {FLEET_STATUSES.map((s) => (
              <div className="lr" key={s.key}>
                <span>
                  <i className="dt" style={{ background: s.color }} />
                  {s.label}
                </span>
                <b>{dash.counts[s.key] || 0}</b>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AppShell>
  )
}
