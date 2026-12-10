import { useCallback, useEffect, useMemo, useState } from 'react'
import usePageMeta from '../hooks/usePageMeta'
import api from '../services/api'
import { useAuth } from '../hooks/useAuth'
import AppShell from '../components/AppShell'
import ErrorBanner from '../components/ErrorBanner'
import EmptyState from '../components/EmptyState'
import { useToast } from '../components/Toast'
import StatusBadge from '../components/StatusBadge'
import Modal from '../components/Modal'
import ConfirmDialog from '../components/ConfirmDialog'
import FormField from '../components/FormField'
import SearchBar from '../components/SearchBar'
import FilterChips from '../components/FilterChips'
import Pager, { PAGE_SIZE } from '../components/Pager'
import { initial, money, monthYear } from '../lib/format'
import { extractErrorMessage } from '../lib/errors'

const FILTERS = [
  { key: 'All', label: 'All' },
  { key: 'Active', label: 'Active' },
  { key: 'Cancelled', label: 'Cancelled' },
]

export default function SubscriptionsPage() {
  usePageMeta('Subscriptions', 'Link devices to clients and track every plan, price and subscription status.')
  const [subs, setSubs] = useState([])
  const [devices, setDevices] = useState([])
  const [clients, setClients] = useState([])
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('All')
  const [page, setPage] = useState(0)
  const [pick, setPick] = useState({ deviceId: '', clientId: '' }) // inline "New subscription" selects
  const [form, setForm] = useState(null)
  const [formError, setFormError] = useState('')
  const [confirm, setConfirm] = useState(null) // { kind: 'cancel' | 'delete', sub }
  const { isAdmin } = useAuth()
  const toast = useToast()

  const load = useCallback(async () => {
    try {
      const [s, d, c] = await Promise.all([api.get('/subscriptions'), api.get('/devices'), api.get('/clients')])
      setSubs(s.data)
      setDevices(d.data)
      setClients(c.data)
      setError('')
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not load subscriptions.'))
    } finally {
      setLoaded(true)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  // only devices sitting in stock can be leased out
  const available = useMemo(() => devices.filter((d) => d.status === 'InStock'), [devices])

  // keep the inline selects pointing at something valid (first option by default)
  useEffect(() => {
    setPick((p) => ({
      deviceId: available.some((d) => String(d.id) === p.deviceId) ? p.deviceId : String(available[0]?.id ?? ''),
      clientId: clients.some((c) => String(c.id) === p.clientId) ? p.clientId : String(clients[0]?.id ?? ''),
    }))
  }, [available, clients])

  const rows = subs.filter((s) => {
    const q = query.trim().toLowerCase()
    const matches =
      !q ||
      (s.device?.serialNumber || '').toLowerCase().includes(q) ||
      (s.client?.companyName || '').toLowerCase().includes(q) ||
      (s.planName || '').toLowerCase().includes(q)
    return matches && (filter === 'All' || s.status === filter)
  })
  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE))
  const current = Math.min(page, pages - 1)
  const pageRows = rows.slice(current * PAGE_SIZE, (current + 1) * PAGE_SIZE)

  const openAdd = (deviceId = '', clientId = '') => {
    setFormError('')
    setForm({ deviceId: String(deviceId), clientId: String(clientId), planName: '', monthlyPrice: '' })
  }
  const openEdit = (s) => {
    setFormError('')
    setForm({
      id: s.id,
      deviceId: String(s.deviceId),
      clientId: String(s.clientId),
      planName: s.planName,
      monthlyPrice: String(s.monthlyPrice),
    })
  }
  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }))

  const save = async (e) => {
    e.preventDefault()
    setFormError('')
    try {
      const payload = {
        deviceId: Number(form.deviceId),
        clientId: Number(form.clientId),
        planName: form.planName,
        monthlyPrice: Number(form.monthlyPrice),
      }
      if (form.id) await api.put(`/subscriptions/${form.id}`, payload)
      else await api.post('/subscriptions', payload)
      toast.success(form.id ? 'Subscription updated.' : 'Subscription created.')
      setForm(null)
      load()
    } catch (err) {
      setFormError(extractErrorMessage(err, 'Could not save the subscription.'))
    }
  }

  const runConfirm = async () => {
    const { kind, sub } = confirm
    setConfirm(null)
    try {
      if (kind === 'cancel') await api.put(`/subscriptions/${sub.id}/cancel`)
      else await api.delete(`/subscriptions/${sub.id}`)
      toast.success(kind === 'cancel' ? 'Subscription cancelled.' : 'Subscription deleted.')
      load()
    } catch (err) {
      setError(extractErrorMessage(err, `Could not ${kind} the subscription.`))
    }
  }

  const deviceOptions = form?.id ? devices : available

  return (
    <AppShell
      title="Our"
      accent="subscriptions"
      subtitle="Link a device to a client and track each plan."
      actions={
        isAdmin && (
          <button type="button" className="bt" onClick={() => openAdd()}>
            + New subscription
          </button>
        )
      }
      toolbar={
        <div className="tbar">
          <SearchBar
            value={query}
            onChange={(v) => {
              setQuery(v)
              setPage(0)
            }}
            placeholder="Search by device or client"
            label="Search subscriptions"
          />
          <FilterChips
            options={FILTERS}
            value={filter}
            onChange={(f) => {
              setFilter(f)
              setPage(0)
            }}
          />
        </div>
      }
    >
      <ErrorBanner message={error} onRetry={load} />

      <div className="g">
        <div className="c card-flush">
          <div className="tsc">
            <table className="tb">
              <thead>
                <tr>
                  <th scope="col">Device</th>
                  <th scope="col">Client</th>
                  <th scope="col">Started</th>
                  <th scope="col">Rate</th>
                  <th scope="col">Status</th>
                  {isAdmin && <th scope="col" className="ra">Actions</th>}
                </tr>
              </thead>
              <tbody>
                {pageRows.map((s) => (
                  <tr key={s.id}>
                    <td>
                      <div className="n">
                        <span className="a">{initial(s.device?.serialNumber)}</span>
                        <div>
                          <b>{s.device?.serialNumber}</b>
                          <div className="mu">{s.planName}</div>
                        </div>
                      </div>
                    </td>
                    <td>{s.client?.companyName}</td>
                    <td>{monthYear(s.startDate)}</td>
                    <td>{money(s.monthlyPrice)} / mo</td>
                    <td>
                      <StatusBadge status={s.status} />
                    </td>
                    {isAdmin && (
                      <td className="ra">
                        <button type="button" className="bt bt-sm" onClick={() => openEdit(s)}>
                          Edit
                        </button>
                        {s.status === 'Active' ? (
                          <button type="button" className="bo" onClick={() => setConfirm({ kind: 'cancel', sub: s })}>
                            Cancel
                          </button>
                        ) : (
                          <button type="button" className="bo" onClick={() => setConfirm({ kind: 'delete', sub: s })}>
                            Delete
                          </button>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {loaded && rows.length === 0 && (
            subs.length === 0 ? (
              <EmptyState
                title="No subscriptions yet"
                action={
                  isAdmin && (
                    <button type="button" className="bt" onClick={() => openAdd()}>
                      + New subscription
                    </button>
                  )
                }
              >
                Link a device to a client to start tracking a plan.
              </EmptyState>
            ) : (
              <EmptyState
                title="No subscriptions match"
                action={
                  <button
                    type="button"
                    className="bo"
                    onClick={() => {
                      setQuery('')
                      setFilter('All')
                    }}
                  >
                    Clear search and filters
                  </button>
                }
              >
                Try a different device or client name, or remove the filter.
              </EmptyState>
            )
          )}
          <Pager shown={pageRows.length} total={rows.length} noun="subscriptions" page={current} pages={pages} onPage={setPage} />
        </div>
      </div>

      {isAdmin && (
        <div className="g">
          <div className="c ns">
            <h2 className="h2">
              New <em>subscription</em>
            </h2>
            <div className="ns-f">
              <span className="mu">Device</span>
              <select
                className="in sel"
                aria-label="Device"
                value={pick.deviceId}
                onChange={(e) => setPick((p) => ({ ...p, deviceId: e.target.value }))}
                disabled={available.length === 0}
              >
                {available.length === 0 && <option value="">No devices in stock</option>}
                {available.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.serialNumber}
                  </option>
                ))}
              </select>
              <span className="mu">Client</span>
              <select
                className="in sel"
                aria-label="Client"
                value={pick.clientId}
                onChange={(e) => setPick((p) => ({ ...p, clientId: e.target.value }))}
                disabled={clients.length === 0}
              >
                {clients.length === 0 && <option value="">No clients yet</option>}
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.companyName}
                  </option>
                ))}
              </select>
              <button
                type="button"
                className="bt"
                disabled={!pick.deviceId || !pick.clientId}
                onClick={() => openAdd(pick.deviceId, pick.clientId)}
              >
                Create subscription
              </button>
            </div>
          </div>
        </div>
      )}

      <Modal
        open={!!form}
        onClose={() => setForm(null)}
        title={
          form?.id ? (
            <>
              Edit <em>subscription</em>
            </>
          ) : (
            <>
              New <em>subscription</em>
            </>
          )
        }
      >
        {form && (
          <form onSubmit={save} style={{ display: 'contents' }}>
            <FormField label="Device">
              <select className="in" value={form.deviceId} onChange={set('deviceId')} required disabled={!!form.id}>
                <option value="">Select a device</option>
                {deviceOptions.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.serialNumber} · {d.model}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField label="Client">
              <select className="in" value={form.clientId} onChange={set('clientId')} required disabled={!!form.id}>
                <option value="">Select a client</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.companyName}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField label="Plan name">
              <input className="in" value={form.planName} onChange={set('planName')} required />
            </FormField>
            <FormField label="Monthly price">
              <input
                className="in"
                type="number"
                min="0"
                step="0.01"
                value={form.monthlyPrice}
                onChange={set('monthlyPrice')}
                required
              />
            </FormField>
            {formError && (
              <p className="nt" role="alert">
                {formError}
              </p>
            )}
            <div className="md-act">
              <button type="button" className="bo" onClick={() => setForm(null)}>
                Cancel
              </button>
              <button type="submit" className="bt">
                {form.id ? 'Save changes' : 'Create subscription'}
              </button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmDialog
        open={!!confirm}
        title={confirm?.kind === 'cancel' ? 'Cancel this subscription?' : 'Delete this subscription?'}
        confirmLabel={confirm?.kind === 'cancel' ? 'Cancel subscription' : 'Delete subscription'}
        danger
        onConfirm={runConfirm}
        onClose={() => setConfirm(null)}
      >
        {confirm?.kind === 'cancel'
          ? `${confirm?.sub.device?.serialNumber} will go back to stock and ${confirm?.sub.client?.companyName} will no longer be billed.`
          : 'This removes the subscription record. This can’t be undone.'}
      </ConfirmDialog>
    </AppShell>
  )
}
