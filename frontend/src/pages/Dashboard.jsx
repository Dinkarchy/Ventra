import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  CalendarDays,
  Download,
  LayoutDashboard,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
  Users,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import ConfirmDialog from '../components/dashboard/ConfirmDialog'
import {
  cancelEvent,
  createEvent,
  deleteEvent,
  fetchOrganizerEvents,
  publishEvent,
  unpublishEvent,
  updateEvent,
} from '../services/eventApi'
import {
  exportEventRegistrationsCsv,
  fetchEventRegistrations,
} from '../services/registrationApi'

const labelStyle =
  'mb-2 block text-xs font-semibold uppercase tracking-[0.2em] text-white/60'
const inputStyle =
  'w-full border border-white/10 bg-obsidian px-4 py-3 text-white placeholder:text-white/30 transition-colors duration-200 focus:border-flame focus:outline-none disabled:cursor-not-allowed disabled:opacity-50'
const primaryBtn =
  'inline-flex items-center justify-center gap-2 rounded-full bg-flame px-6 py-3 text-sm font-semibold text-white transition-colors duration-200 hover:bg-white hover:text-obsidian disabled:cursor-not-allowed disabled:bg-white/10 disabled:text-white/30'
const smallBtn =
  'inline-flex items-center gap-1.5 border border-white/15 px-3 py-1.5 text-xs font-semibold text-white/80 transition-colors duration-200 hover:border-flame hover:text-flame disabled:cursor-not-allowed disabled:opacity-40'
const sectionTitle =
  'font-display text-sm font-extrabold uppercase tracking-[0.3em] text-flame'

const navItems = [
  { href: '#overview', label: 'Overview', icon: LayoutDashboard },
  { href: '#events', label: 'Events', icon: CalendarDays },
  { href: '#attendees', label: 'Attendees', icon: Users },
]

const STATUS_FILTERS = ['All', 'Published', 'Draft', 'Cancelled']
const STATUS_STYLE = {
  published: 'border-flame text-flame',
  draft: 'border-white/30 text-white/60',
  cancelled: 'border-white/15 text-white/40 line-through',
}

const initialFormState = {
  title: '',
  description: '',
  venue: '',
  starts_at: '',
  timezone: 'Asia/Kolkata',
  seating_mode: 'standard',
  grid_rows: 10,
  seats_per_row: 12,
}

function toDatetimeLocalValue(isoString) {
  if (!isoString) return ''
  const d = new Date(isoString)
  if (Number.isNaN(d.getTime())) return ''
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function formatDateTime(isoString, timeZone = 'Asia/Kolkata') {
  if (!isoString) return '—'
  try {
    return new Date(isoString).toLocaleString('en-US', {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone,
    })
  } catch {
    return new Date(isoString).toLocaleString('en-US', {
      dateStyle: 'medium',
      timeStyle: 'short',
    })
  }
}

function Metric({ label, value, note }) {
  return (
    <div className="border border-white/10 bg-charcoal p-6">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/60">{label}</p>
      <p className="mt-4 font-display text-5xl font-extrabold">{value}</p>
      <p className="mt-2 text-xs text-white/40">{note}</p>
    </div>
  )
}

function Dashboard() {
  const { organizer, logout } = useAuth()
  const navigate = useNavigate()

  const [events, setEvents] = useState([])
  const [loadingEvents, setLoadingEvents] = useState(true)
  const [eventsError, setEventsError] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')

  const [banner, setBanner] = useState(null) // { type: 'success' | 'error', message: string }
  const [showForm, setShowForm] = useState(false)
  const [editingEvent, setEditingEvent] = useState(null)
  const [form, setForm] = useState(initialFormState)
  const [submitting, setSubmitting] = useState(false)

  const [confirmState, setConfirmState] = useState(null) // { title, message, confirmLabel, onConfirm }

  // Attendee management state (Phase 4F)
  const [selectedEventId, setSelectedEventId] = useState('')
  const [regStatusFilter, setRegStatusFilter] = useState('all')
  const [regPage, setRegPage] = useState(1)
  const [registrations, setRegistrations] = useState([])
  const [regPagination, setRegPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 0 })
  const [loadingRegs, setLoadingRegs] = useState(false)
  const [regsError, setRegsError] = useState('')
  const [exportingCsv, setExportingCsv] = useState(false)

  const loadEvents = useCallback(async () => {
    setLoadingEvents(true)
    setEventsError('')
    try {
      const data = await fetchOrganizerEvents()
      const list = data.events || []
      setEvents(list)
      setSelectedEventId((prev) => {
        if (prev && list.some((e) => String(e.id) === String(prev))) return prev
        return list.length > 0 ? String(list[0].id) : ''
      })
    } catch (err) {
      setEventsError(err.response?.data?.message || 'Failed to load your events.')
    } finally {
      setLoadingEvents(false)
    }
  }, [])

  useEffect(() => {
    loadEvents()
  }, [loadEvents])

  const loadRegistrations = useCallback(async () => {
    if (!selectedEventId) {
      setRegistrations([])
      setRegPagination({ page: 1, limit: 10, total: 0, totalPages: 0 })
      return
    }
    setLoadingRegs(true)
    setRegsError('')
    try {
      const data = await fetchEventRegistrations(selectedEventId, {
        page: regPage,
        limit: 10,
        status: regStatusFilter,
      })
      setRegistrations(data.registrations || [])
      setRegPagination(data.pagination || { page: 1, limit: 10, total: 0, totalPages: 0 })
    } catch (err) {
      setRegsError(err.response?.data?.message || 'Failed to load registrations.')
    } finally {
      setLoadingRegs(false)
    }
  }, [selectedEventId, regPage, regStatusFilter])

  useEffect(() => {
    loadRegistrations()
  }, [loadRegistrations])

  const handleLogout = async () => {
    try {
      await logout()
      navigate('/login')
    } catch {
      setBanner({ type: 'error', message: 'Failed to log out. Please try again.' })
    }
  }

  const openCreateForm = () => {
    setEditingEvent(null)
    setForm(initialFormState)
    setShowForm(true)
    setBanner(null)
  }

  const openEditForm = (evt) => {
    setEditingEvent(evt)
    setForm({
      title: evt.title,
      description: evt.description,
      venue: evt.venue,
      starts_at: toDatetimeLocalValue(evt.starts_at),
      timezone: evt.timezone || 'Asia/Kolkata',
      seating_mode: evt.seating_mode,
      grid_rows: evt.grid_rows || 10,
      seats_per_row: evt.seats_per_row || 12,
    })
    setShowForm(true)
    setBanner(null)
  }

  const handleFormSubmit = async (e) => {
    e.preventDefault()
    setBanner(null)

    if (!form.title.trim() || !form.description.trim() || !form.venue.trim() || !form.starts_at) {
      setBanner({ type: 'error', message: 'Please fill in all required event fields.' })
      return
    }

    const parsedDate = new Date(form.starts_at)
    if (Number.isNaN(parsedDate.getTime())) {
      setBanner({ type: 'error', message: 'Please enter a valid start date and time.' })
      return
    }

    setSubmitting(true)
    try {
      if (editingEvent) {
        const payload = {
          title: form.title.trim(),
          description: form.description.trim(),
          venue: form.venue.trim(),
          starts_at: parsedDate.toISOString(),
          timezone: form.timezone.trim() || 'Asia/Kolkata',
        }
        if (editingEvent.seating_mode === 'custom' && editingEvent.registration_count === 0) {
          payload.grid_rows = Number(form.grid_rows)
          payload.seats_per_row = Number(form.seats_per_row)
        }
        await updateEvent(editingEvent.id, payload)
        setBanner({ type: 'success', message: 'Event updated successfully.' })
      } else {
        const payload = {
          title: form.title.trim(),
          description: form.description.trim(),
          venue: form.venue.trim(),
          starts_at: parsedDate.toISOString(),
          timezone: form.timezone.trim() || 'Asia/Kolkata',
          seating_mode: form.seating_mode,
        }
        if (form.seating_mode === 'custom') {
          payload.grid_rows = Number(form.grid_rows)
          payload.seats_per_row = Number(form.seats_per_row)
        }
        await createEvent(payload)
        setBanner({ type: 'success', message: 'Event created as draft.' })
      }

      setShowForm(false)
      setEditingEvent(null)
      await loadEvents()
    } catch (err) {
      setBanner({
        type: 'error',
        message: err.response?.data?.message || 'Failed to save event.',
      })
    } finally {
      setSubmitting(false)
    }
  }

  const runEventAction = async (actionFn, successMsg) => {
    setBanner(null)
    try {
      await actionFn()
      setBanner({ type: 'success', message: successMsg })
      await loadEvents()
      await loadRegistrations()
    } catch (err) {
      setBanner({
        type: 'error',
        message: err.response?.data?.message || 'Operation failed.',
      })
    } finally {
      setConfirmState(null)
    }
  }

  const handleExportCsv = async () => {
    if (!selectedEventId) return
    setExportingCsv(true)
    setBanner(null)
    try {
      const blob = await exportEventRegistrationsCsv(selectedEventId)
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `event-${selectedEventId}-registrations.csv`
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)
    } catch (err) {
      setBanner({
        type: 'error',
        message: err.response?.data?.message || 'Failed to export CSV.',
      })
    } finally {
      setExportingCsv(false)
    }
  }

  const filteredEvents = useMemo(() => {
    if (statusFilter === 'All') return events
    return events.filter((e) => e.status === statusFilter.toLowerCase())
  }, [events, statusFilter])

  const totals = useMemo(() => {
    const published = events.filter((e) => e.status === 'published').length
    const totalRegs = events.reduce((acc, e) => acc + (e.registration_count || 0), 0)
    const totalBooked = events.reduce((acc, e) => acc + (e.booked_seat_count || 0), 0)
    return { published, totalRegs, totalBooked }
  }, [events])

  return (
    <div className="min-h-screen bg-obsidian text-white md:flex">
      {/* Sidebar */}
      <aside className="border-b border-white/10 bg-charcoal p-6 md:w-64 md:shrink-0 md:border-b-0 md:border-r">
        <Link to="/" className="font-display text-2xl font-extrabold tracking-[0.2em]">
          VENTRA
        </Link>
        <p className="mt-2 text-xs text-white/50">
          {organizer?.name || 'Organizer'} ({organizer?.email})
        </p>

        <nav className="mt-8 space-y-2">
          {navItems.map((item) => {
            const Icon = item.icon
            return (
              <a
                key={item.href}
                href={item.href}
                className="flex items-center gap-3 px-3 py-2 text-sm font-medium text-white/70 transition-colors hover:bg-white/5 hover:text-white"
              >
                <Icon className="h-4 w-4 text-flame" />
                {item.label}
              </a>
            )
          })}
        </nav>

        <div className="mt-10 space-y-3 border-t border-white/10 pt-6">
          <Link
            to="/"
            className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-white/60 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Public Site
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full border border-white/15 px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-white/70 transition-colors hover:border-flame hover:text-flame"
          >
            Log Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 space-y-14 p-6 md:p-10">
        {banner && (
          <div
            className={`border px-4 py-3 text-sm ${
              banner.type === 'success'
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                : 'border-flame/50 bg-flame/10 text-flame'
            }`}
          >
            {banner.message}
          </div>
        )}

        {/* Overview */}
        <section id="overview">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className={sectionTitle}>Organizer Workspace</p>
              <h1 className="mt-2 font-display text-3xl font-extrabold md:text-4xl">
                Dashboard Overview
              </h1>
            </div>
            <div className="flex items-center gap-3">
              <button type="button" onClick={loadEvents} className={smallBtn} disabled={loadingEvents}>
                <RefreshCw className={`h-3.5 w-3.5 ${loadingEvents ? 'animate-spin' : ''}`} />
                Refresh
              </button>
              <button type="button" onClick={openCreateForm} className={primaryBtn}>
                <Plus className="h-4 w-4" />
                Create Event
              </button>
            </div>
          </div>

          <div className="mt-8 grid gap-6 md:grid-cols-3">
            <Metric label="Total Events" value={events.length} note={`${totals.published} published`} />
            <Metric label="Active Registrations" value={totals.totalRegs} note="Across all your events" />
            <Metric label="Seats Booked" value={totals.totalBooked} note="Confirmed seat reservations" />
          </div>
        </section>

        {/* Create / Edit Event Form */}
        {showForm && (
          <section className="border border-white/15 bg-charcoal p-6 md:p-8">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-bold">
                {editingEvent ? `Edit Event: ${editingEvent.title}` : 'Create New Event'}
              </h2>
              <button
                type="button"
                onClick={() => {
                  setShowForm(false)
                  setEditingEvent(null)
                }}
                className={smallBtn}
              >
                Close
              </button>
            </div>

            <form onSubmit={handleFormSubmit} className="mt-6 grid gap-6 md:grid-cols-2">
              <div>
                <label className={labelStyle}>Event Title</label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className={inputStyle}
                  placeholder="e.g. VENTRA Tech Summit 2027"
                />
              </div>

              <div>
                <label className={labelStyle}>Venue</label>
                <input
                  type="text"
                  required
                  value={form.venue}
                  onChange={(e) => setForm({ ...form, venue: e.target.value })}
                  className={inputStyle}
                  placeholder="e.g. Main Auditorium"
                />
              </div>

              <div className="md:col-span-2">
                <label className={labelStyle}>Description</label>
                <textarea
                  rows={3}
                  required
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className={inputStyle}
                  placeholder="Describe the event..."
                />
              </div>

              <div>
                <label className={labelStyle}>Start Date & Time</label>
                <input
                  type="datetime-local"
                  required
                  value={form.starts_at}
                  onChange={(e) => setForm({ ...form, starts_at: e.target.value })}
                  className={inputStyle}
                />
              </div>

              <div>
                <label className={labelStyle}>Timezone</label>
                <input
                  type="text"
                  value={form.timezone}
                  onChange={(e) => setForm({ ...form, timezone: e.target.value })}
                  className={inputStyle}
                  placeholder="Asia/Kolkata"
                />
              </div>

              <div>
                <label className={labelStyle}>Seating Mode</label>
                <select
                  value={form.seating_mode}
                  disabled={Boolean(editingEvent)}
                  onChange={(e) => setForm({ ...form, seating_mode: e.target.value })}
                  className={inputStyle}
                >
                  <option value="standard">Standard (10 rows × 12 seats = 120)</option>
                  <option value="custom">Custom Grid (up to 26 × 24 = 624)</option>
                </select>
                {editingEvent && (
                  <p className="mt-1 text-xs text-white/40">Seating mode cannot be changed after creation.</p>
                )}
              </div>

              {form.seating_mode === 'custom' && (
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className={labelStyle}>Rows (1–26)</label>
                    <input
                      type="number"
                      min={1}
                      max={26}
                      disabled={Boolean(editingEvent && editingEvent.registration_count > 0)}
                      value={form.grid_rows}
                      onChange={(e) => setForm({ ...form, grid_rows: e.target.value })}
                      className={inputStyle}
                    />
                  </div>
                  <div>
                    <label className={labelStyle}>Seats / Row (1–24)</label>
                    <input
                      type="number"
                      min={1}
                      max={24}
                      disabled={Boolean(editingEvent && editingEvent.registration_count > 0)}
                      value={form.seats_per_row}
                      onChange={(e) => setForm({ ...form, seats_per_row: e.target.value })}
                      className={inputStyle}
                    />
                  </div>
                </div>
              )}

              <div className="md:col-span-2 flex justify-end gap-3">
                <button type="submit" disabled={submitting} className={primaryBtn}>
                  {submitting ? 'Saving...' : editingEvent ? 'Save Changes' : 'Create Event'}
                </button>
              </div>
            </form>
          </section>
        )}

        {/* Events List */}
        <section id="events">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2 className="font-display text-2xl font-bold">Your Events</h2>
            <div className="flex flex-wrap gap-2">
              {STATUS_FILTERS.map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setStatusFilter(f)}
                  className={`border px-3 py-1 text-xs font-semibold uppercase tracking-[0.15em] transition-colors ${
                    statusFilter === f
                      ? 'border-flame bg-flame text-white'
                      : 'border-white/15 text-white/60 hover:border-white/40'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          {loadingEvents ? (
            <div className="mt-6 border border-white/10 bg-charcoal p-8 text-center text-white/50">
              Loading your events...
            </div>
          ) : eventsError ? (
            <div className="mt-6 border border-flame/40 bg-flame/10 p-6 text-sm text-flame">
              {eventsError}
            </div>
          ) : filteredEvents.length === 0 ? (
            <div className="mt-6 border border-white/10 bg-charcoal p-8 text-center text-white/50">
              No events found. Click &ldquo;Create Event&rdquo; to get started.
            </div>
          ) : (
            <div className="mt-6 space-y-4">
              {filteredEvents.map((evt) => (
                <div
                  key={evt.id}
                  className="flex flex-col justify-between gap-4 border border-white/10 bg-charcoal p-6 lg:flex-row lg:items-center"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-3">
                      <span
                        className={`border px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.15em] ${
                          STATUS_STYLE[evt.status] || 'border-white/20 text-white/60'
                        }`}
                      >
                        {evt.status}
                      </span>
                      <span className="text-xs text-white/50">
                        {formatDateTime(evt.starts_at, evt.timezone)} ({evt.timezone})
                      </span>
                    </div>
                    <h3 className="mt-2 font-display text-xl font-bold">{evt.title}</h3>
                    <p className="mt-1 text-sm text-white/60">
                      {evt.venue} · {evt.booked_seat_count}/{evt.capacity} seats booked ·{' '}
                      {evt.registration_count} active registrations
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {evt.status !== 'cancelled' && (
                      <button type="button" onClick={() => openEditForm(evt)} className={smallBtn}>
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </button>
                    )}

                    {evt.status === 'draft' && (
                      <button
                        type="button"
                        onClick={() =>
                          runEventAction(() => publishEvent(evt.id), 'Event published.')
                        }
                        className={smallBtn}
                      >
                        Publish
                      </button>
                    )}

                    {evt.status === 'published' && evt.registration_count === 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          runEventAction(() => unpublishEvent(evt.id), 'Event moved to draft.')
                        }
                        className={smallBtn}
                      >
                        Unpublish
                      </button>
                    )}

                    {evt.status !== 'cancelled' && (
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmState({
                            title: 'Cancel Event?',
                            message: `Are you sure you want to cancel "${evt.title}"? Registration history will be preserved.`,
                            confirmLabel: 'Cancel Event',
                            onConfirm: () =>
                              runEventAction(() => cancelEvent(evt.id), 'Event cancelled.'),
                          })
                        }
                        className={smallBtn}
                      >
                        Cancel Event
                      </button>
                    )}

                    {evt.registration_count === 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmState({
                            title: 'Delete Event?',
                            message: `Permanently delete "${evt.title}"? This cannot be undone.`,
                            confirmLabel: 'Delete',
                            onConfirm: () =>
                              runEventAction(() => deleteEvent(evt.id), 'Event deleted.'),
                          })
                        }
                        className={smallBtn}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Attendee Management (Phase 4F) */}
        <section id="attendees" className="border-t border-white/10 pt-10">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className={sectionTitle}>Attendee Management</p>
              <h2 className="mt-2 font-display text-2xl font-bold">Registrations & CSV Export</h2>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <select
                value={selectedEventId}
                onChange={(e) => {
                  setSelectedEventId(e.target.value)
                  setRegPage(1)
                }}
                className="border border-white/15 bg-charcoal px-3 py-2 text-sm text-white focus:border-flame focus:outline-none"
              >
                {events.length === 0 && <option value="">No events available</option>}
                {events.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.title} ({e.status})
                  </option>
                ))}
              </select>

              <select
                value={regStatusFilter}
                onChange={(e) => {
                  setRegStatusFilter(e.target.value)
                  setRegPage(1)
                }}
                className="border border-white/15 bg-charcoal px-3 py-2 text-sm text-white focus:border-flame focus:outline-none"
              >
                <option value="all">All Statuses</option>
                <option value="active">Active</option>
                <option value="cancelled">Cancelled</option>
              </select>

              <button
                type="button"
                onClick={handleExportCsv}
                disabled={!selectedEventId || exportingCsv}
                className={smallBtn}
              >
                <Download className="h-3.5 w-3.5" />
                {exportingCsv ? 'Exporting...' : 'Export CSV'}
              </button>
            </div>
          </div>

          {loadingRegs ? (
            <div className="mt-6 border border-white/10 bg-charcoal p-8 text-center text-white/50">
              Loading registrations...
            </div>
          ) : regsError ? (
            <div className="mt-6 border border-flame/40 bg-flame/10 p-6 text-sm text-flame">
              {regsError}
            </div>
          ) : registrations.length === 0 ? (
            <div className="mt-6 border border-white/10 bg-charcoal p-8 text-center text-white/50">
              No registrations found for this filter.
            </div>
          ) : (
            <>
              <div className="mt-6 overflow-x-auto border border-white/10 bg-charcoal">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-white/10 text-xs uppercase tracking-[0.15em] text-white/50">
                    <tr>
                      <th className="px-4 py-3">ID</th>
                      <th className="px-4 py-3">Attendee</th>
                      <th className="px-4 py-3">Email</th>
                      <th className="px-4 py-3">Seats</th>
                      <th className="px-4 py-3">Count</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Registered</th>
                      <th className="px-4 py-3">Cancelled</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {registrations.map((reg) => (
                      <tr key={reg.id} className="hover:bg-white/[0.02]">
                        <td className="px-4 py-3 font-mono text-xs text-white/60">#{reg.id}</td>
                        <td className="px-4 py-3 font-medium">{reg.attendee_name}</td>
                        <td className="px-4 py-3 text-white/70">{reg.attendee_email}</td>
                        <td className="px-4 py-3 font-mono text-xs text-flame">
                          {reg.seats.length > 0 ? reg.seats.join(', ') : '—'}
                        </td>
                        <td className="px-4 py-3">{reg.seat_count}</td>
                        <td className="px-4 py-3 uppercase text-xs">{reg.status}</td>
                        <td className="px-4 py-3 text-xs text-white/60">
                          {formatDateTime(reg.created_at)}
                        </td>
                        <td className="px-4 py-3 text-xs text-white/60">
                          {reg.cancelled_at ? formatDateTime(reg.cancelled_at) : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {regPagination.totalPages > 1 && (
                <div className="mt-4 flex items-center justify-between text-xs text-white/60">
                  <span>
                    Page {regPagination.page} of {regPagination.totalPages} ({regPagination.total}{' '}
                    total)
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={regPage <= 1}
                      onClick={() => setRegPage((p) => Math.max(1, p - 1))}
                      className={smallBtn}
                    >
                      Previous
                    </button>
                    <button
                      type="button"
                      disabled={regPage >= regPagination.totalPages}
                      onClick={() => setRegPage((p) => p + 1)}
                      className={smallBtn}
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </section>
      </main>

      {confirmState && (
        <ConfirmDialog
          open={Boolean(confirmState)}
          title={confirmState.title}
          message={confirmState.message}
          confirmLabel={confirmState.confirmLabel}
          onConfirm={confirmState.onConfirm}
          onCancel={() => setConfirmState(null)}
        />
      )}
    </div>
  )
}

export default Dashboard
