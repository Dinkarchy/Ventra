import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowLeft,
  CalendarDays,
  Download,
  Info,
  LayoutDashboard,
  Pencil,
  Plus,
  Search,
  Trash2,
  Users,
} from 'lucide-react'
import ConfirmDialog from '../components/dashboard/ConfirmDialog'
import { mockEvents, mockRegistrations } from '../data/mockDashboardData'
import { parseDate } from '../utils/dates'
import { downloadCsv, toCsv } from '../utils/csv'

// Evaluated once at load so render stays pure.
const today = new Date()
today.setHours(0, 0, 0, 0)

const labelStyle =
  'mb-2 block text-xs font-semibold uppercase tracking-[0.2em] text-white/60'
const inputStyle =
  'w-full border border-white/10 bg-obsidian px-4 py-3 text-white placeholder:text-white/30 transition-colors duration-200 focus:border-flame focus:outline-none'
const primaryBtn =
  'inline-flex items-center justify-center gap-2 rounded-full bg-flame px-6 py-3 text-sm font-semibold text-white transition-colors duration-200 hover:bg-white hover:text-obsidian disabled:cursor-not-allowed disabled:bg-white/10 disabled:text-white/30'
const smallBtn =
  'inline-flex items-center gap-1.5 border border-white/15 px-3 py-1.5 text-xs font-semibold text-white/80 transition-colors duration-200 hover:border-flame hover:text-flame'
const sectionTitle =
  'font-display text-sm font-extrabold uppercase tracking-[0.3em] text-flame'

const navItems = [
  { href: '#overview', label: 'Overview', icon: LayoutDashboard },
  { href: '#events', label: 'Events', icon: CalendarDays },
  { href: '#attendees', label: 'Attendees', icon: Users },
]

const STATUS_FILTERS = ['All', 'Published', 'Draft', 'Ended', 'Cancelled']
const STATUS_STYLE = {
  Published: 'border-flame text-flame',
  Draft: 'border-white/30 text-white/60',
  Ended: 'border-white/15 text-white/40',
  Cancelled: 'border-white/15 text-white/40 line-through',
}

const shortDate = (iso) =>
  parseDate(iso).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' })
const stamp = (iso) =>
  new Date(iso).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' })

// "A10" must come after "A2": sort by row letter, then seat number.
const seatKey = (id) => id.charCodeAt(0) * 100 + Number(id.slice(1))
const sortSeats = (seats) => [...seats].sort((a, b) => seatKey(a) - seatKey(b))
const isPremium = (id) => id[0] === 'A' || id[0] === 'B'

function statusOf(event) {
  if (event.status === 'draft') return 'Draft'
  if (event.status === 'cancelled') return 'Cancelled'
  return parseDate(event.date) < today ? 'Ended' : 'Published'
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
  const [events, setEvents] = useState(mockEvents)
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [attendeeEventId, setAttendeeEventId] = useState(mockEvents[0].id)
  const [attendeeQuery, setAttendeeQuery] = useState('')
  const [dialog, setDialog] = useState(null)
  const [notice, setNotice] = useState('')

  // Per-event totals from confirmed registrations only.
  const stats = useMemo(() => {
    const result = {}
    for (const e of events) result[e.id] = { registrations: 0, seats: 0 }
    for (const r of mockRegistrations) {
      if (r.status === 'confirmed' && result[r.eventId]) {
        result[r.eventId].registrations += 1
        result[r.eventId].seats += r.seats.length
      }
    }
    return result
  }, [events])

  const totalRegistrations = events.reduce((sum, e) => sum + stats[e.id].registrations, 0)
  const upcoming = events.filter((e) => statusOf(e) === 'Published')
  const availableSeats = upcoming.reduce((sum, e) => sum + e.capacity - stats[e.id].seats, 0)

  const needle = query.trim().toLowerCase()
  const filteredEvents = events.filter(
    (e) =>
      (statusFilter === 'All' || statusOf(e) === statusFilter) &&
      (!needle || `${e.title} ${e.category} ${e.location}`.toLowerCase().includes(needle))
  )

  const activeEvent = events.find((e) => e.id === attendeeEventId) ?? events[0] ?? null
  const attendeeNeedle = attendeeQuery.trim().toLowerCase()
  const baseAttendees = activeEvent
    ? mockRegistrations.filter((r) => r.eventId === activeEvent.id)
    : []
  const attendees = baseAttendees
    .filter((r) => !attendeeNeedle || `${r.name} ${r.email}`.toLowerCase().includes(attendeeNeedle))
    .sort((a, b) => b.registeredAt.localeCompare(a.registeredAt))

  const showMock = (label) => setDialog({ type: 'mock', label })

  const confirmDelete = () => {
    const removed = dialog.event
    setEvents((current) => current.filter((e) => e.id !== removed.id))
    setNotice(
      `"${removed.title}" was removed from this demo view only. Nothing was deleted. Reload the page to restore it.`
    )
    setDialog(null)
  }

  const exportCsv = () => {
    const csv = toCsv(
      ['Event', 'Name', 'Email', 'Registered at (UTC)', 'Seats', 'Status'],
      attendees.map((r) => [
        activeEvent.title,
        r.name,
        r.email,
        r.registeredAt,
        sortSeats(r.seats).join(' '),
        r.status,
      ])
    )
    downloadCsv(`ventra-MOCK-attendees-event-${activeEvent.id}.csv`, csv)
  }

  return (
    <div className="min-h-screen bg-obsidian text-white lg:grid lg:grid-cols-[16rem_1fr]">
      {/* Sidebar (top bar on mobile) */}
      <aside className="border-b border-white/10 bg-charcoal px-6 py-5 lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col lg:border-b-0 lg:border-r">
        <Link to="/" className="font-display text-2xl font-extrabold tracking-tight">
          VENTRA<span className="text-flame">.</span>
        </Link>
        <p className="mt-1 text-xs font-semibold uppercase tracking-[0.25em] text-white/40">
          Organizer
        </p>

        <nav aria-label="Dashboard" className="mt-5 flex gap-1 overflow-x-auto lg:flex-col lg:overflow-visible">
          {navItems.map(({ href, label, icon: Icon }) => (
            <a
              key={href}
              href={href}
              className="flex items-center gap-3 whitespace-nowrap px-3 py-2 text-sm font-medium text-white/60 transition-colors duration-200 hover:text-flame"
            >
              <Icon size={18} aria-hidden="true" />
              {label}
            </a>
          ))}
        </nav>

        <Link
          to="/"
          className="mt-4 inline-flex items-center gap-2 text-sm text-white/50 transition-colors hover:text-flame lg:mt-auto"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          Back to site
        </Link>
      </aside>

      <main id="main" className="min-w-0 px-6 py-10 lg:px-10">
        {/* Header */}
        <div className="flex flex-wrap items-end justify-between gap-6">
          <h1 className="font-display text-4xl font-extrabold uppercase tracking-tighter sm:text-5xl">
            Dashboard<span className="text-flame">.</span>
          </h1>
          <button type="button" onClick={() => showMock('Create Event')} className={primaryBtn}>
            <Plus size={18} aria-hidden="true" />
            Create Event (mock)
          </button>
        </div>

        <p
          role="note"
          className="mt-6 flex items-start gap-3 border border-flame/50 bg-charcoal px-4 py-3 text-sm text-white/70"
        >
          <Info size={18} className="mt-0.5 shrink-0 text-flame" aria-hidden="true" />
          Demo data. Nothing here is live, saved or connected to a backend, and this page is
          not protected by login yet.
        </p>

        {notice && (
          <p role="status" className="mt-4 border border-white/15 bg-charcoal px-4 py-3 text-sm text-white/70">
            {notice}
          </p>
        )}

        {/* Overview */}
        <section id="overview" aria-labelledby="overview-title" className="mt-12">
          <h2 id="overview-title" className={sectionTitle}>Overview</h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Metric label="Total events" value={events.length} note="All statuses" />
            <Metric label="Registrations" value={totalRegistrations} note="Confirmed only" />
            <Metric label="Upcoming events" value={upcoming.length} note="Published, not yet held" />
            <Metric label="Available seats" value={availableSeats} note="Across upcoming events" />
          </div>
        </section>

        {/* Events */}
        <section id="events" aria-labelledby="events-title" className="mt-16">
          <h2 id="events-title" className={sectionTitle}>Events</h2>
          <p className="mt-3 text-sm text-white/40">
            Create and Edit are visual placeholders. Delete only removes a row from this demo view.
          </p>

          {events.length > 0 && (
            <div className="mt-6 grid gap-4 sm:grid-cols-[1fr_12rem]">
              <div>
                <label htmlFor="event-search" className={labelStyle}>Search events</label>
                <div className="relative">
                  <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-white/40" aria-hidden="true" />
                  <input
                    id="event-search"
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Title, category or location"
                    className={`${inputStyle} pl-11`}
                  />
                </div>
              </div>
              <div>
                <label htmlFor="status-filter" className={labelStyle}>Status</label>
                <select
                  id="status-filter"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className={inputStyle}
                >
                  {STATUS_FILTERS.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
            </div>
          )}

          <div className="mt-6 border border-white/10 bg-charcoal">
            {events.length === 0 ? (
              <div className="px-6 py-16 text-center">
                <p className="font-display text-2xl font-extrabold uppercase">No events yet</p>
                <p className="mt-3 text-white/50">Events you create will appear here.</p>
                <button type="button" onClick={() => showMock('Create Event')} className={`${primaryBtn} mt-8`}>
                  <Plus size={18} aria-hidden="true" />
                  Create Event (mock)
                </button>
              </div>
            ) : filteredEvents.length === 0 ? (
              <div className="px-6 py-16 text-center">
                <p className="text-white/60">No events match your search or filter.</p>
                <button
                  type="button"
                  onClick={() => {
                    setQuery('')
                    setStatusFilter('All')
                  }}
                  className={`${smallBtn} mt-6`}
                >
                  Clear filters
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[46rem] text-left text-sm">
                  <caption className="sr-only">Events (demo data)</caption>
                  <thead>
                    <tr className="text-xs uppercase tracking-[0.15em] text-white/50">
                      <th scope="col" className="px-5 py-4 font-semibold">Event</th>
                      <th scope="col" className="px-5 py-4 font-semibold">Date</th>
                      <th scope="col" className="px-5 py-4 font-semibold">Status</th>
                      <th scope="col" className="px-5 py-4 font-semibold">Seats booked</th>
                      <th scope="col" className="px-5 py-4 font-semibold">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredEvents.map((e) => {
                      const status = statusOf(e)
                      const s = stats[e.id]
                      const percent = Math.round((s.seats / e.capacity) * 100)
                      return (
                        <tr key={e.id} className="border-t border-white/10 align-top">
                          <td className="px-5 py-4">
                            <p className="font-semibold">{e.title}</p>
                            <p className="mt-1 text-xs uppercase tracking-wider text-white/40">
                              {e.category} · {e.location}
                            </p>
                          </td>
                          <td className="whitespace-nowrap px-5 py-4 text-white/70">
                            {shortDate(e.date)}
                            <span className="block text-white/40">{e.time}</span>
                          </td>
                          <td className="px-5 py-4">
                            <span className={`inline-block border px-2.5 py-1 text-xs font-semibold uppercase tracking-wider ${STATUS_STYLE[status]}`}>
                              {status}
                            </span>
                          </td>
                          <td className="min-w-40 px-5 py-4">
                            <p>{s.seats} / {e.capacity} seats</p>
                            <div className="mt-2 h-1 w-full bg-white/10">
                              <div className="h-full bg-flame" style={{ width: `${percent}%` }} />
                            </div>
                            <p className="mt-1 text-xs text-white/40">{s.registrations} registrations</p>
                          </td>
                          <td className="px-5 py-4">
                            <div className="flex flex-wrap gap-2">
                              <a href="#attendees" onClick={() => setAttendeeEventId(e.id)} className={smallBtn}>
                                <Users size={14} aria-hidden="true" />
                                Attendees
                              </a>
                              <button type="button" onClick={() => showMock('Edit Event')} aria-label={`Edit ${e.title} (mock only)`} className={smallBtn}>
                                <Pencil size={14} aria-hidden="true" />
                                Edit
                              </button>
                              <button type="button" onClick={() => setDialog({ type: 'delete', event: e })} aria-label={`Delete ${e.title}`} className={smallBtn}>
                                <Trash2 size={14} aria-hidden="true" />
                                Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>

        {/* Attendees */}
        <section id="attendees" aria-labelledby="attendees-title" className="mt-16">
          <h2 id="attendees-title" className={sectionTitle}>Attendees</h2>

          {!activeEvent ? (
            <p className="mt-6 border border-white/10 bg-charcoal px-6 py-12 text-center text-white/50">
              Create an event to see its attendees.
            </p>
          ) : (
            <>
              <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_auto] lg:items-end">
                <div>
                  <label htmlFor="attendee-event" className={labelStyle}>Event</label>
                  <select
                    id="attendee-event"
                    value={activeEvent.id}
                    onChange={(e) => setAttendeeEventId(Number(e.target.value))}
                    className={inputStyle}
                  >
                    {events.map((e) => (
                      <option key={e.id} value={e.id}>{e.title}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="attendee-search" className={labelStyle}>Search attendees</label>
                  <input
                    id="attendee-search"
                    type="search"
                    value={attendeeQuery}
                    onChange={(e) => setAttendeeQuery(e.target.value)}
                    placeholder="Name or email"
                    className={inputStyle}
                  />
                </div>
                <button type="button" onClick={exportCsv} disabled={attendees.length === 0} className={primaryBtn}>
                  <Download size={18} aria-hidden="true" />
                  Export CSV
                </button>
              </div>

              <p className="mt-3 text-xs text-white/40">
                {attendees.length} shown. The CSV contains exactly these rows (mock data). Gold
                seats are premium (rows A and B).
              </p>

              <div className="mt-4 border border-white/10 bg-charcoal">
                {attendees.length === 0 ? (
                  <p className="px-6 py-12 text-center text-white/50">
                    {baseAttendees.length === 0
                      ? 'No registrations for this event yet.'
                      : 'No attendees match your search.'}
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[40rem] text-left text-sm">
                      <caption className="sr-only">Attendees for {activeEvent.title} (demo data)</caption>
                      <thead>
                        <tr className="text-xs uppercase tracking-[0.15em] text-white/50">
                          <th scope="col" className="px-5 py-4 font-semibold">Name</th>
                          <th scope="col" className="px-5 py-4 font-semibold">Email</th>
                          <th scope="col" className="px-5 py-4 font-semibold">Registered</th>
                          <th scope="col" className="px-5 py-4 font-semibold">Seat(s)</th>
                          <th scope="col" className="px-5 py-4 font-semibold">Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {attendees.map((r) => (
                          <tr key={r.id} className="border-t border-white/10">
                            <td className="px-5 py-4 font-semibold">{r.name}</td>
                            <td className="px-5 py-4 text-white/70">{r.email}</td>
                            <td className="whitespace-nowrap px-5 py-4 text-white/70">{stamp(r.registeredAt)}</td>
                            <td className="px-5 py-4">
                              {sortSeats(r.seats).map((seat, i) => (
                                <span key={seat} className={isPremium(seat) ? 'text-gold' : 'text-white/80'}>
                                  {i > 0 && <span className="text-white/40">, </span>}
                                  {seat}
                                </span>
                              ))}
                            </td>
                            <td className="px-5 py-4 text-xs font-semibold uppercase tracking-wider">
                              <span className={r.status === 'confirmed' ? 'text-white/70' : 'text-white/40 line-through'}>
                                {r.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          )}
        </section>
      </main>

      <ConfirmDialog
        open={dialog !== null}
        title={dialog?.type === 'delete' ? 'Delete this event?' : 'Mock only'}
        confirmLabel={dialog?.type === 'delete' ? 'Delete (demo)' : null}
        onConfirm={confirmDelete}
        onCancel={() => setDialog(null)}
      >
        {dialog?.type === 'delete'
          ? `"${dialog.event.title}" and its ${stats[dialog.event.id].registrations} registrations would be deleted. In this demo it is only removed from the current view, and reloading the page restores it.`
          : `${dialog?.label} is a visual placeholder. The form and its API come in a later stage, so nothing will be created or changed.`}
      </ConfirmDialog>
    </div>
  )
}

export default Dashboard