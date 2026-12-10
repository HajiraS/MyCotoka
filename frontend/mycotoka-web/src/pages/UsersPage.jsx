import { useCallback, useEffect, useState } from 'react'
import usePageMeta from '../hooks/usePageMeta'
import api from '../services/api'
import AppShell from '../components/AppShell'
import ErrorBanner from '../components/ErrorBanner'
import EmptyState from '../components/EmptyState'
import { useToast } from '../components/Toast'
import Modal from '../components/Modal'
import ConfirmDialog from '../components/ConfirmDialog'
import FormField from '../components/FormField'
import { initial } from '../lib/format'
import { extractErrorMessage } from '../lib/errors'

const ROLES = ['Admin', 'ClientAdmin', 'Technician']

// pill tone (''=teal, m=amber, r=grey) + the two lines shown on each card
const ROLE_INFO = {
  Admin: { tone: '', lines: ['Full access', 'Can edit every record'] },
  ClientAdmin: { tone: 'm', lines: ['Fleet access', 'View-only'] },
  Technician: { tone: 'r', lines: ['Fleet access', 'View-only'] },
}
const infoFor = (role) => ROLE_INFO[role] || { tone: 'r', lines: ['Fleet access', 'View-only'] }

const ROLE_ACCESS = [
  { role: 'Admin', text: 'Create, edit, delete and cancel across devices, clients and subscriptions.' },
  { role: 'ClientAdmin', text: 'View-only access to fleet data.' },
  { role: 'Technician', text: 'View-only access to fleet data.' },
]

export default function UsersPage() {
  usePageMeta('Team', 'Admin only: manage who can sign in to MyCotoka and what they can change.')
  const [users, setUsers] = useState([])
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState('')
  const [roleDialog, setRoleDialog] = useState(null) // { user, role }
  const [invite, setInvite] = useState(null) // { username, email, password }
  const [formError, setFormError] = useState('')
  const [toDelete, setToDelete] = useState(null)
  const toast = useToast()

  const load = useCallback(async () => {
    try {
      const res = await api.get('/users')
      setUsers(res.data)
      setError('')
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not load users. Admin access required.'))
    } finally {
      setLoaded(true)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const saveRole = async (e) => {
    e.preventDefault()
    setFormError('')
    try {
      await api.put(`/users/${roleDialog.user.id}/role`, { role: roleDialog.role })
      toast.success(`${roleDialog.user.username} is now ${roleDialog.role}.`)
      setRoleDialog(null)
      load()
    } catch (err) {
      setFormError(extractErrorMessage(err, 'Could not update role.'))
    }
  }

  // uses the existing public /auth/register endpoint; the response token is ignored,
  // so the admin stays signed in as themselves. New accounts start as ClientAdmin.
  const sendInvite = async (e) => {
    e.preventDefault()
    setFormError('')
    try {
      await api.post('/auth/register', invite)
      toast.success(`${invite.username} was added to the team.`)
      setInvite(null)
      load()
    } catch (err) {
      setFormError(extractErrorMessage(err, 'Could not create the user.'))
    }
  }

  const remove = async () => {
    const target = toDelete
    setToDelete(null)
    try {
      await api.delete(`/users/${target.id}`)
      toast.success(`${target.username} was removed.`)
      load()
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not delete the user.'))
    }
  }

  const setInviteField = (field) => (e) => setInvite((i) => ({ ...i, [field]: e.target.value }))

  return (
    <AppShell
      title="Team"
      accent="members"
      subtitle="Admin only · manage who can sign in and what they can change."
      actions={
        <button
          type="button"
          className="bt"
          onClick={() => {
            setFormError('')
            setInvite({ username: '', email: '', password: '' })
          }}
        >
          + Invite user
        </button>
      }
    >
      <ErrorBanner message={error} onRetry={load} />

      <div className="g g3">
        {users.map((u) => {
          const info = infoFor(u.role)
          return (
            <div className="c tile" key={u.id}>
              <div className="dv">
                <span className="av">{initial(u.username)}</span>
              </div>
              <div className="tile-b">
                <div className="row-b">
                  <b title={u.email}>{u.username}</b>
                  <span className={`p ${info.tone}`.trim()}>{u.role}</span>
                </div>
                {u.email && (
                  <a className="mu mu-email" href={`mailto:${u.email}`}>
                    {u.email}
                  </a>
                )}
                <span className="mu">{info.lines[0]}</span>
                <span className="mu">{info.lines[1]}</span>
                <div className="btn-row">
                  <button
                    type="button"
                    className="bt bt-sm"
                    onClick={() => {
                      setFormError('')
                      setRoleDialog({ user: u, role: u.role })
                    }}
                  >
                    Change role
                  </button>
                  <button type="button" className="bo" onClick={() => setToDelete(u)}>
                    Delete
                  </button>
                </div>
              </div>
            </div>
          )
        })}
      </div>
      {loaded && !error && users.length === 0 && (
        <div className="g">
          <div className="c">
            <EmptyState
              title="No team members yet"
              action={
                <button
                  type="button"
                  className="bt"
                  onClick={() => {
                    setFormError('')
                    setInvite({ username: '', email: '', password: '' })
                  }}
                >
                  + Invite user
                </button>
              }
            >
              Invite someone to give them access to the dashboard.
            </EmptyState>
          </div>
        </div>
      )}

      <div className="g">
        <div className="c ra-card">
          <div>
            <h2 className="h2">
              Role <em>access</em>
            </h2>
            <p className="mu" style={{ marginTop: 8 }}>
              What each role can do across the app.
            </p>
          </div>
          <div className="ra-list">
            {ROLE_ACCESS.map((r) => (
              <div className="ra-item" key={r.role}>
                <span className={`p ${infoFor(r.role).tone}`.trim()}>{r.role}</span>
                <span className="mu" style={{ fontSize: 14 }}>
                  {r.text}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <Modal
        open={!!roleDialog}
        onClose={() => setRoleDialog(null)}
        title={
          <>
            Change <em>role</em>
          </>
        }
      >
        {roleDialog && (
          <form onSubmit={saveRole} style={{ display: 'contents' }}>
            <FormField label={`Role for ${roleDialog.user.username}`}>
              <select
                className="in"
                value={roleDialog.role}
                onChange={(e) => setRoleDialog((d) => ({ ...d, role: e.target.value }))}
              >
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </FormField>
            {formError && (
              <p className="nt" role="alert">
                {formError}
              </p>
            )}
            <div className="md-act">
              <button type="button" className="bo" onClick={() => setRoleDialog(null)}>
                Cancel
              </button>
              <button type="submit" className="bt">
                Save role
              </button>
            </div>
          </form>
        )}
      </Modal>

      <Modal
        open={!!invite}
        onClose={() => setInvite(null)}
        title={
          <>
            Invite <em>user</em>
          </>
        }
      >
        {invite && (
          <form onSubmit={sendInvite} style={{ display: 'contents' }}>
            <FormField label="Username">
              <input className="in" value={invite.username} onChange={setInviteField('username')} required />
            </FormField>
            <FormField label="Email">
              <input className="in" type="email" value={invite.email} onChange={setInviteField('email')} required />
            </FormField>
            <FormField label="Temporary password" hint="New users start as ClientAdmin. You can change the role afterwards.">
              <input
                className="in"
                type="password"
                autoComplete="new-password"
                value={invite.password}
                onChange={setInviteField('password')}
                required
              />
            </FormField>
            {formError && (
              <p className="nt" role="alert">
                {formError}
              </p>
            )}
            <div className="md-act">
              <button type="button" className="bo" onClick={() => setInvite(null)}>
                Cancel
              </button>
              <button type="submit" className="bt">
                Create user
              </button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmDialog
        open={!!toDelete}
        title="Delete this user?"
        confirmLabel="Delete user"
        danger
        onConfirm={remove}
        onClose={() => setToDelete(null)}
      >
        {toDelete?.username} will no longer be able to sign in. This can&rsquo;t be undone.
      </ConfirmDialog>
    </AppShell>
  )
}
