import { useCallback, useEffect, useMemo, useState } from 'react'
import usePageMeta from '../hooks/usePageMeta'
import { useLocation, useNavigate } from 'react-router-dom'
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
import { money } from '../lib/format'
import { activeSubByDevice, describeDevice } from '../lib/devices'
import { extractErrorMessage } from '../lib/errors'

const FILTERS = [
  { key: 'All', label: 'All' },
  { key: 'Assigned', label: 'Active' },
  { key: 'InStock', label: 'In stock' },
  { key: 'Maintenance', label: 'Maintenance' },
  { key: 'Retired', label: 'Retired' },
]
const EMPTY = { serialNumber: '', model: '' }

export default function DevicesPage() {
  usePageMeta('Devices', 'Browse, search and manage every device in your leasing fleet and see which client has it.')
  const [devices, setDevices] = useState([])
  const [subs, setSubs] = useState([])
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('All')
  const [form, setForm] = useState(null) // null = closed, else { id?, ...fields }
  const [formError, setFormError] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const { isAdmin } = useAuth()
  const toast = useToast()
  const location = useLocation()
  const navigate = useNavigate()

  const load = useCallback(async () => {
    try {
      const [d, s] = await Promise.all([api.get('/devices'), api.get('/subscriptions')])
      setDevices(d.data)
      setSubs(s.data)
      setError('')
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not load devices.'))
    } finally {
      setLoaded(true)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  // "+ Add device" on the dashboard lands here with the dialog open
  useEffect(() => {
    if (location.state?.openAdd && isAdmin) {
      setFormError('')
      setForm({ ...EMPTY })
      navigate(location.pathname, { replace: true, state: null })
    }
  }, [location, isAdmin, navigate])

  const subByDevice = useMemo(() => activeSubByDevice(subs), [subs])

  const visible = devices.filter((d) => {
    const q = query.trim().toLowerCase()
    const matches = !q || d.serialNumber.toLowerCase().includes(q) || d.model.toLowerCase().includes(q)
    return matches && (filter === 'All' || d.status === filter)
  })

  const openAdd = () => {
    setFormError('')
    setForm({ ...EMPTY })
  }
  const openEdit = (d) => {
    setFormError('')
    setForm({ id: d.id, serialNumber: d.serialNumber, model: d.model })
  }
  const closeForm = () => {
    setForm(null)
    setConfirmDelete(false)
  }
  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }))

  const save = async (e) => {
    e.preventDefault()
    setFormError('')
    try {
      const payload = { serialNumber: form.serialNumber, model: form.model }
      if (form.id) await api.put(`/devices/${form.id}`, payload)
      else await api.post('/devices', payload)
      toast.success(form.id ? 'Device updated.' : 'Device added.')
      closeForm()
      load()
    } catch (err) {
      setFormError(extractErrorMessage(err, 'Could not save the device.'))
    }
  }

  const remove = async () => {
    try {
      await api.delete(`/devices/${form.id}`)
      toast.success('Device deleted.')
      closeForm()
      load()
    } catch (err) {
      setConfirmDelete(false)
      setFormError(extractErrorMessage(err, 'Could not delete the device.'))
    }
  }

  return (
    <AppShell
      title="Our"
      accent="devices"
      subtitle="Everything in your fleet, at a glance."
      actions={
        isAdmin && (
          <button type="button" className="bt" onClick={openAdd}>
            + Add device
          </button>
        )
      }
      toolbar={
        <div className="tbar">
          <SearchBar value={query} onChange={setQuery} placeholder="Search by name or serial" label="Search devices" />
          <FilterChips options={FILTERS} value={filter} onChange={setFilter} tone="teal" />
        </div>
      }
    >
      <ErrorBanner message={error} onRetry={load} />

      <div className="g g3">
        {visible.map((d) => {
          const sub = subByDevice.get(d.id)
          return (
            <div className="c tile" key={d.id}>
              <div className="dv">
                <i />
              </div>
              <div className="tile-b">
                <div className="row-b">
                  <b>{d.model}</b>
                  <StatusBadge status={d.status} />
                </div>
                <span className="mu">
                  {d.serialNumber} · {describeDevice(d, sub)}
                </span>
                <div className="tile-r">
                  <b className="tile-price">
                    {money(sub?.monthlyPrice ?? 0)}
                    <span className="mu"> / mo</span>
                  </b>
                  {isAdmin && (
                    <button type="button" className="bt bt-sm" onClick={() => openEdit(d)}>
                      Edit
                    </button>
                  )}
                </div>
              </div>
            </div>
          )
        })}
      </div>
      {loaded && visible.length === 0 && (
        <div className="g">
          <div className="c">
            {devices.length === 0 ? (
              <EmptyState
                title="No devices yet"
                action={
                  isAdmin && (
                    <button type="button" className="bt" onClick={openAdd}>
                      + Add device
                    </button>
                  )
                }
              >
                Devices you add will show up here with their status and who is leasing them.
              </EmptyState>
            ) : (
              <EmptyState
                title="No devices match"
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
                Try a different name or serial number, or remove the filter.
              </EmptyState>
            )}
          </div>
        </div>
      )}

      <Modal
        open={!!form}
        onClose={closeForm}
        title={
          form?.id ? (
            <>
              Edit <em>device</em>
            </>
          ) : (
            <>
              Add <em>device</em>
            </>
          )
        }
      >
        {form && (
          <form onSubmit={save} style={{ display: 'contents' }}>
            <FormField label="Serial number">
              <input className="in" value={form.serialNumber} onChange={set('serialNumber')} required />
            </FormField>
            <FormField label="Model">
              <input className="in" value={form.model} onChange={set('model')} required />
            </FormField>
            {formError && (
              <p className="nt" role="alert">
                {formError}
              </p>
            )}
            <div className={`md-act${form.id ? ' md-spread' : ''}`}>
              {form.id && (
                <button type="button" className="bo" onClick={() => setConfirmDelete(true)}>
                  Delete device
                </button>
              )}
              <span style={{ display: 'flex', gap: 12 }}>
                <button type="button" className="bo" onClick={closeForm}>
                  Cancel
                </button>
                <button type="submit" className="bt">
                  {form.id ? 'Save changes' : 'Add device'}
                </button>
              </span>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmDialog
        open={confirmDelete}
        title="Delete this device?"
        confirmLabel="Delete device"
        danger
        onConfirm={remove}
        onClose={() => setConfirmDelete(false)}
      >
        {form?.serialNumber} will be removed from your fleet. This can&rsquo;t be undone.
      </ConfirmDialog>
    </AppShell>
  )
}
