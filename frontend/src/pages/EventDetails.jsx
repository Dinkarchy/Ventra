import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Calendar, CheckCircle2, MapPin, RefreshCw } from 'lucide-react'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import { fetchPublicEventById, fetchPublicEventSeats } from '../services/eventApi'
import { registerForEvent } from '../services/registrationApi'

const MAX_SEATS = 5

function EventDetails() {
  const { id } = useParams()

  const [event, setEvent] = useState(null)
  const [seatsData, setSeatsData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [selectedSeats, setSelectedSeats] = useState([])
  const [attendeeName, setAttendeeName] = useState('')
  const [attendeeEmail, setAttendeeEmail] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [bookingError, setBookingError] = useState('')
  const [confirmation, setConfirmation] = useState(null)

  const loadEventAndSeats = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [evtRes, seatsRes] = await Promise.all([
        fetchPublicEventById(id),
        fetchPublicEventSeats(id),
      ])
      setEvent(evtRes.event)
      setSeatsData(seatsRes)
    } catch (err) {
      setError(err.response?.data?.message || 'Event not found or unavailable.')
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    loadEventAndSeats()
  }, [loadEventAndSeats])

  const bookedSet = useMemo(
    () => new Set(seatsData?.booked_seats || []),
    [seatsData]
  )

  const rows = useMemo(() => {
    if (!seatsData?.seating_config) return []
    const { rows: rowCount, seats_per_row: perRow } = seatsData.seating_config
    const list = []
    for (let r = 0; r < rowCount; r += 1) {
      const letter = String.fromCharCode(65 + r)
      const seats = []
      for (let s = 1; s <= perRow; s += 1) {
        seats.push(`${letter}${s}`)
      }
      list.push({ letter, seats })
    }
    return list
  }, [seatsData])

  const toggleSeat = (label) => {
    if (bookedSet.has(label) || confirmation) return
    setBookingError('')
    setSelectedSeats((prev) => {
      if (prev.includes(label)) {
        return prev.filter((s) => s !== label)
      }
      if (prev.length >= MAX_SEATS) {
        setBookingError(`You can select at most ${MAX_SEATS} seats per registration.`)
        return prev
      }
      return [...prev, label]
    })
  }

  const handleRegister = async (e) => {
    e.preventDefault()
    setBookingError('')

    if (!attendeeName.trim() || !attendeeEmail.trim()) {
      setBookingError('Please enter your name and email address.')
      return
    }
    if (selectedSeats.length === 0) {
      setBookingError('Please select at least 1 seat.')
      return
    }

    setSubmitting(true)
    try {
      const res = await registerForEvent(id, {
        attendee_name: attendeeName.trim(),
        attendee_email: attendeeEmail.trim(),
        seats: selectedSeats,
      })
      setConfirmation(res)
      setSelectedSeats([])
      await loadEventAndSeats()
    } catch (err) {
      const msg = err.response?.data?.message || 'Registration failed. Please try again.'
      setBookingError(msg)
      if (err.response?.status === 409) {
        setSelectedSeats([])
        await loadEventAndSeats()
      }
    } finally {
      setSubmitting(false)
    }
  }

  if (loading && !event) {
    return (
      <div className="min-h-screen bg-obsidian text-white">
        <Navbar />
        <main className="mx-auto max-w-6xl px-6 py-24 text-center text-white/50">
          Loading event details...
        </main>
        <Footer />
      </div>
    )
  }

  if (error || !event) {
    return (
      <div className="min-h-screen bg-obsidian text-white">
        <Navbar />
        <main className="mx-auto max-w-3xl px-6 py-24 text-center">
          <p className="text-flame">{error || 'Event not found.'}</p>
          <Link
            to="/"
            className="mt-6 inline-flex items-center gap-2 border border-white/15 px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.2em] hover:border-flame hover:text-flame"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Events
          </Link>
        </main>
        <Footer />
      </div>
    )
  }

  const config = seatsData?.seating_config
  const premiumSet = new Set(config?.premium_rows || [])
  const accessibleSet = new Set(config?.accessible_seats || [])
  const perRow = config?.seats_per_row || 12
  const aisleAfter = config?.has_center_aisle ? Math.floor(perRow / 2) : -1

  return (
    <div className="min-h-screen bg-obsidian text-white">
      <Navbar />

      <main className="mx-auto max-w-7xl px-6 py-16">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-white/60 hover:text-flame"
        >
          <ArrowLeft className="h-4 w-4" />
          All Events
        </Link>

        {/* Event Header */}
        <div className="mt-8 border-b border-white/10 pb-8">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-flame">
            {event.seating_mode === 'standard' ? 'Standard Seating' : 'Custom Seating'}
          </p>
          <h1 className="mt-3 font-display text-4xl font-extrabold uppercase md:text-5xl">
            {event.title}
          </h1>
          <p className="mt-4 max-w-3xl leading-relaxed text-white/70">{event.description}</p>
          <div className="mt-6 flex flex-wrap gap-6 text-sm text-white/70">
            <span className="inline-flex items-center gap-2">
              <Calendar className="h-4 w-4 text-flame" />
              {new Date(event.starts_at).toLocaleString('en-US', {
                dateStyle: 'medium',
                timeStyle: 'short',
                timeZone: event.timezone || 'Asia/Kolkata',
              })}{' '}
              ({event.timezone || 'Asia/Kolkata'})
            </span>
            <span className="inline-flex items-center gap-2">
              <MapPin className="h-4 w-4 text-flame" />
              {event.venue}
            </span>
            <span>
              {seatsData?.available_count ?? event.available_seat_count} /{' '}
              {seatsData?.capacity ?? event.capacity} seats available
            </span>
          </div>
        </div>

        {/* Main Grid: Seat Map + Registration Form */}
        <div className="mt-12 grid gap-10 lg:grid-cols-3">
          {/* Seat Map */}
          <div className="lg:col-span-2 border border-white/10 bg-charcoal p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h2 className="font-display text-xl font-bold uppercase">Select Your Seats</h2>
              <button
                type="button"
                onClick={loadEventAndSeats}
                className="inline-flex items-center gap-1.5 border border-white/15 px-3 py-1.5 text-xs font-semibold text-white/70 hover:border-flame hover:text-flame"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Refresh Seats
              </button>
            </div>

            {/* Legend */}
            <div className="mt-4 flex flex-wrap gap-4 text-xs text-white/60">
              <span className="inline-flex items-center gap-2">
                <span className="h-3 w-3 border border-white/30 bg-obsidian" /> Available
              </span>
              {premiumSet.size > 0 && (
                <span className="inline-flex items-center gap-2">
                  <span className="h-3 w-3 border border-[#F2B84B] bg-[#F2B84B]/20" /> Premium (A–B)
                </span>
              )}
              <span className="inline-flex items-center gap-2">
                <span className="h-3 w-3 bg-flame" /> Selected
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="h-3 w-3 bg-white/15" /> Booked
              </span>
            </div>

            <div className="mt-6 border border-white/10 bg-obsidian py-2 text-center text-[11px] font-semibold uppercase tracking-[0.3em] text-white/40">
              Stage / Screen
            </div>

            <div className="mt-6 space-y-2 overflow-x-auto pb-2">
              {rows.map((row) => {
                const isPremiumRow = premiumSet.has(row.letter)
                return (
                  <div key={row.letter} className="flex items-center gap-2">
                    <span className="w-5 text-xs font-bold text-white/50">{row.letter}</span>
                    <div className="flex items-center gap-1.5">
                      {row.seats.map((label, idx) => {
                        const isBooked = bookedSet.has(label)
                        const isSelected = selectedSeats.includes(label)
                        const isAccessible = accessibleSet.has(label)

                        return (
                          <div key={label} className="flex items-center">
                            <button
                              type="button"
                              disabled={isBooked}
                              onClick={() => toggleSeat(label)}
                              title={isAccessible ? `${label} (Accessible)` : label}
                              className={`h-8 w-8 text-[11px] font-semibold transition-colors ${
                                isBooked
                                  ? 'cursor-not-allowed bg-white/10 text-white/25'
                                  : isSelected
                                  ? 'bg-flame text-white'
                                  : isPremiumRow
                                  ? 'border border-[#F2B84B]/70 bg-[#F2B84B]/10 text-[#F2B84B] hover:bg-[#F2B84B]/25'
                                  : 'border border-white/20 bg-charcoal text-white/80 hover:border-flame'
                              }`}
                            >
                              {label}
                            </button>
                            {aisleAfter > 0 && idx + 1 === aisleAfter && <div className="w-4" />}
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Registration / Confirmation Panel */}
          <div className="border border-white/10 bg-charcoal p-6">
            {confirmation ? (
              <div className="space-y-4">
                <div className="flex items-center gap-2 text-emerald-400">
                  <CheckCircle2 className="h-6 w-6" />
                  <h2 className="font-display text-xl font-bold uppercase">Booking Confirmed</h2>
                </div>
                <p className="text-sm text-white/70">
                  Registration ID: <span className="font-mono text-white">#{confirmation.registration.id}</span>
                </p>
                <p className="text-sm text-white/70">
                  Seats:{' '}
                  <span className="font-mono text-flame">
                    {confirmation.registration.seats.join(', ')}
                  </span>
                </p>
                <div className="border border-white/10 bg-obsidian p-3 text-xs text-white/70">
                  Email status:{' '}
                  <span className="font-semibold uppercase text-white">
                    {confirmation.email_status}
                  </span>
                  {confirmation.email_status === 'failed' && (
                    <p className="mt-1 text-white/50">
                      Your seats are reserved, though the confirmation email could not be sent.
                    </p>
                  )}
                  {confirmation.email_status === 'simulated' && (
                    <p className="mt-1 text-white/50">
                      Email simulated in development mode (SMTP not configured).
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setConfirmation(null)}
                  className="w-full border border-white/15 px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.2em] hover:border-flame hover:text-flame"
                >
                  Book More Seats
                </button>
              </div>
            ) : (
              <form onSubmit={handleRegister} className="space-y-5">
                <h2 className="font-display text-xl font-bold uppercase">Complete Registration</h2>

                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/50">
                    Selected Seats ({selectedSeats.length}/{MAX_SEATS})
                  </p>
                  <p className="mt-1 font-mono text-sm text-flame">
                    {selectedSeats.length > 0 ? selectedSeats.join(', ') : 'None selected'}
                  </p>
                </div>

                {bookingError && (
                  <div className="border border-flame/50 bg-flame/10 p-3 text-xs text-flame">
                    {bookingError}
                  </div>
                )}

                <div>
                  <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.2em] text-white/60">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={attendeeName}
                    onChange={(e) => setAttendeeName(e.target.value)}
                    className="w-full border border-white/10 bg-obsidian px-4 py-3 text-sm text-white focus:border-flame focus:outline-none"
                    placeholder="Rahul Sharma"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.2em] text-white/60">
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={attendeeEmail}
                    onChange={(e) => setAttendeeEmail(e.target.value)}
                    className="w-full border border-white/10 bg-obsidian px-4 py-3 text-sm text-white focus:border-flame focus:outline-none"
                    placeholder="rahul@example.com"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting || selectedSeats.length === 0}
                  className="w-full rounded-full bg-flame px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-white hover:text-obsidian disabled:cursor-not-allowed disabled:bg-white/10 disabled:text-white/30"
                >
                  {submitting ? 'Booking...' : 'Confirm Registration'}
                </button>
              </form>
            )}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  )
}

export default EventDetails
