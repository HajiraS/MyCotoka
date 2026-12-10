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
import { initial } from '../lib/format'
import { extractErrorMessage } from '../lib/errors'

const FILTERS = [
  { key: 'All', label: 'All' },
  { key: 'WithSubs', label: 'With subscriptions' },
  { key: 'NoDevices', label: 'No devices' },
]
const EMPTY = { companyName: '', contactEmail: '' }

export default function ClientsPage() {
  usePageMeta('Clients', 'Manage the clients leasing from your fleet, their contacts and active subscriptions.')
  const [clients, setClients] = useState([])
  const [subs, setSubs] = useState([])
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('All')
  const [page, setPage] = useState(0)
  const [form, setForm] = useState(null)
  const [formError, setFormError] = useState('')
  const [toDelete, setToDelete] = useState(null)
  const { isAdmin } = useAuth()
  const toast = useToast()

  const load = useCallback(async () => {
    try {
      const [c, s] = await Promise.all([api.get('/clients'), api.get('/subscriptions')])
      setClients(c.data)
      setSubs(s.data)
      setError('')
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not load clients.'))
    } finally {
      setLoaded(true)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  // per-client numbers come from the subscriptions list
  const stats = useMemo(() => {
    const map = new Map()
    subs.forEach((s) => {
      const row = map.get(s.clientId) || { devices: new Set(), active: 0 }
      row.devices.add(s.deviceId)
      if (s.status === 'Active') row.active += 1
      map.set(s.clientId, row)
    })
    return map
  }, [subs])

  const rows = clients
    .map((c) => {
      const st = stats.get(c.id)
      return { ...c, devices: st ? st.devices.size : 0, active: st ? st.active : 0 }
    })
    .filter((c) => {
      const q = query.trim().toLowerCase()
      const matches =
        !q || c.companyName.toLowerCase().includes(q) || (c.contactEmail || '').toLowerCase().includes(q)
      const byFilter = filter === 'All' || (filter === 'WithSubs' ? c.active > 0 : c.devices === 0)
      return matches && byFilter
    })

  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE))
  const current = Math.min(page, pages - 1)
  const pageRows = rows.slice(current * PAGE_SIZE, (current + 1) * PAGE_SIZE)

  const openAdd = () => {
    setFormError('')
    setForm({ ...EMPTY })
  }
  const openEdit = (c) => {
    setFormError('')
    setForm({ id: c.id, companyName: c.companyName, contactEmail: c.contactEmail || '' })
  }
  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }))

  const save = async (e) => {
    e.preventDefault()
    setFormError('')
    try {
      const payload = { companyName: form.companyName, contactEmail: form.contactEmail }
      if (form.id) await api.put(`/clients/${form.id}`, payload)
      else await api.post('/clients', payload)
      toast.success(form.id ? 'Client updated.' : 'Client added.')
      setForm(null)
      load()
    } catch (err) {
      setFormError(extractErrorMessage(err, 'Could not save the client.'))
    }
  }

  const remove = async () => {
    const target = toDelete
    setToDelete(null)
    try {
      await api.delete(`/clients/${target.id}`)
      toast.success('Client deleted.')
      load()
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not delete the client.'))
    }
  }

  return (
    <AppShell
      title="Our"
      accent="clients"
      subtitle="Who is leasing from your fleet."
      actions={
        isAdmin && (
          <button type="button" className="bt" onClick={openAdd}>
            + Add client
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
            placeholder="Search clients"
            label="Search clients"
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
                  <th scope="col">Client</th>
                  <th scope="col">Contact</th>
                  <th scope="col">Devices</th>
                  <th scope="col">Active subs</th>
                  <th scope="col">Status</th>
                  {isAdmin && <th scope="col" className="ra">Actions</th>}
                </tr>
              </thead>
              <tbody>
                {pageRows.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <div className="n">
                        <span className="a">{initial(c.companyName)}</span>
                        <b>{c.companyName}</b>
                      </div>
                    </td>
                    <td>
                      {c.contactEmail ? (
                        <a className="lnk" href={`mailto:${c.contactEmail}`}>
                          {c.contactEmail}
                        </a>
                      ) : (
                        <span className="mu">&mdash;</span>
                      )}
                    </td>
                    <td>{c.devices}</td>
                    <td>{c.active}</td>
                    <td>
                      <StatusBadge status={c.active > 0 ? 'Active' : 'Inactive'} />
                    </td>
                    {isAdmin && (
                      <td className="ra">
                        <button type="button" className="bt bt-sm" onClick={() => openEdit(c)}>
                          Edit
                        </button>
                        <button type="button" className="bo" onClick={() => setToDelete(c)}>
                          Delete
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {loaded && rows.length === 0 && (
            clients.length === 0 ? (
              <EmptyState
                title="No clients yet"
                action={
                  isAdmin && (
                    <button type="button" className="bt" onClick={openAdd}>
                      + Add client
                    </button>
                  )
                }
              >
                Add the companies leasing from your fleet to start linking devices to them.
              </EmptyState>
            ) : (
              <EmptyState
                title="No clients match"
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
                Try a different name or email, or remove the filter.
              </EmptyState>
            )
          )}
          <Pager shown={pageRows.length} total={rows.length} noun="clients" page={current} pages={pages} onPage={setPage} />
        </div>
      </div>

      <Modal
        open={!!form}
        onClose={() => setForm(null)}
        title={
          form?.id ? (
            <>
              Edit <em>client</em>
            </>
          ) : (
            <>
              Add <em>client</em>
            </>
          )
        }
      >
        {form && (
          <form onSubmit={save} style={{ display: 'contents' }}>
            <FormField label="Company name">
              <input className="in" value={form.companyName} onChange={set('companyName')} required />
            </FormField>
            <FormField label="Contact email">
              <input className="in" type="email" value={form.contactEmail} onChange={set('contactEmail')} required />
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
                {form.id ? 'Save changes' : 'Add client'}
              </button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmDialog
        open={!!toDelete}
        title="Delete this client?"
        confirmLabel="Delete client"
        danger
        onConfirm={remove}
        onClose={() => setToDelete(null)}
      >
        {toDelete?.companyName} will be removed. This can&rsquo;t be undone.
      </ConfirmDialog>
    </AppShell>
  )
}
