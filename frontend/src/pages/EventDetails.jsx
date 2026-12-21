import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  AlertCircle,
  ArrowLeft,
  ArrowUpRight,
  CalendarDays,
  Check,
  Clock,
  MapPin,
} from 'lucide-react'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import SeatMap from '../components/SeatMap'
import { events } from '../data/events'
import { formatLongDate } from '../utils/dates'

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const MAX_SEATS = 5

const inputStyle =
  'w-full border bg-obsidian px-4 py-4 text-white placeholder:text-white/30 transition-colors duration-200 focus:border-flame focus:outline-none'

const labelStyle =
  'mb-2 block text-xs font-semibold uppercase tracking-[0.2em] text-white/60'

function EventDetails() {
  const { id } = useParams()
  const event = events.find((item) => item.id === Number(id))

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [selectedSeats, setSelectedSeats] = useState([])
  const [errors, setErrors] = useState({})
  const [submitted, setSubmitted] = useState(false)

  // Event not found
  if (!event) {
    return (
      <div className="min-h-screen bg-obsidian text-white">
        <Navbar />
        <main className="mx-auto max-w-3xl px-6 py-32 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-flame">
            404
          </p>
          <h1 className="mt-6 font-display text-5xl font-extrabold uppercase leading-[0.95] tracking-tighter sm:text-6xl">
            Event not found<span className="text-flame">.</span>
          </h1>
          <p className="mt-6 text-white/60">
            This event does not exist or is no longer listed.
          </p>
          <Link
            to="/#events"
            className="mt-10 inline-flex items-center gap-2 rounded-full bg-flame px-8 py-4 font-semibold text-white transition-colors duration-200 hover:bg-white hover:text-obsidian"
          >
            Browse events
          </Link>
        </main>
        <Footer />
      </div>
    )
  }

  const soldOut = event.spotsLeft === 0
  const almostFull = !soldOut && event.spotsLeft <= 20
  const filledPercent = Math.round(
    ((event.capacity - event.spotsLeft) / event.capacity) * 100
  )

  const toggleSeat = (seatId) => {
    setSubmitted(false)
    setErrors((current) => ({ ...current, seats: undefined }))
    setSelectedSeats((current) => {
      if (current.includes(seatId)) {
        return current.filter((s) => s !== seatId)
      }
      if (current.length >= MAX_SEATS) {
        return current
      }
      return [...current, seatId]
    })
  }

  const validate = () => {
    const next = {}

    if (!name.trim()) {
      next.name = 'Enter your full name.'
    }

    if (!email.trim()) {
      next.email = 'Enter your email address.'
    } else if (!emailPattern.test(email.trim())) {
      next.email = 'Enter a valid email address.'
    }

    if (selectedSeats.length === 0) {
      next.seats = 'Select at least one seat above.'
    }

    return next
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    const next = validate()
    setErrors(next)

    // Frontend only: the registration route does not exist yet.
    setSubmitted(Object.keys(next).length === 0)
  }

  return (
    <div className="min-h-screen bg-obsidian text-white">
      <Navbar />

      <main>
        {/* Header */}
        <section className="border-b border-white/10">
          <div className="mx-auto max-w-7xl px-6 pb-16 pt-10 sm:pb-20">
            <Link
              to="/#events"
              className="inline-flex items-center gap-2 text-sm font-medium text-white/60 transition-colors duration-200 hover:text-flame"
            >
              <ArrowLeft size={16} aria-hidden="true" />
              All events
            </Link>

            <p className="mt-12 flex items-center gap-4 text-xs font-semibold uppercase tracking-[0.3em] text-flame sm:text-sm">
              <span aria-hidden="true" className="h-px w-12 bg-flame" />
              {event.category}
            </p>

            <h1 className="mt-6 max-w-5xl font-display text-[clamp(2.5rem,8vw,6.5rem)] font-extrabold uppercase leading-[0.92] tracking-tighter">
              {event.title}
              <span className="text-flame">.</span>
            </h1>

            <ul className="mt-10 flex flex-col gap-4 text-white/70 sm:flex-row sm:flex-wrap sm:gap-x-10">
              <li className="flex items-center gap-3">
                <CalendarDays size={18} className="text-flame" aria-hidden="true" />
                {formatLongDate(event.date)}
              </li>
              <li className="flex items-center gap-3">
                <Clock size={18} className="text-flame" aria-hidden="true" />
                {event.time}
              </li>
              <li className="flex items-center gap-3">
                <MapPin size={18} className="text-flame" aria-hidden="true" />
                {event.location}
              </li>
            </ul>
          </div>
        </section>

        {/* Seat selection */}
        <section
          id="seats"
          className="overflow-hidden border-b border-white/10 bg-charcoal"
        >
          <div className="mx-auto max-w-5xl px-6 py-20">
            <h2 className="font-display text-sm font-extrabold uppercase tracking-[0.3em] text-flame">
              Choose your seats
            </h2>

            <div className="mt-10">
              {soldOut ? (
                <p className="border border-white/10 px-4 py-4 text-white/60">
                  This event is sold out, so seat selection is closed.
                </p>
              ) : (
                <SeatMap
                  eventId={event.id}
                  filledPercent={filledPercent}
                  selected={selectedSeats}
                  onToggle={toggleSeat}
                  max={MAX_SEATS}
                />
              )}
            </div>
          </div>
        </section>

        {/* Body */}
        <section className="mx-auto grid max-w-7xl gap-16 px-6 py-20 lg:grid-cols-[1.4fr_1fr]">
          {/* Left: about */}
          <div>
            <h2 className="font-display text-sm font-extrabold uppercase tracking-[0.3em] text-flame">
              About this event
            </h2>

            <p className="mt-6 font-display text-2xl font-semibold leading-snug sm:text-3xl">
              {event.description}
            </p>

            <p className="mt-8 max-w-2xl text-lg leading-relaxed text-white/60">
              {event.about}
            </p>

            <h2 className="mt-16 font-display text-sm font-extrabold uppercase tracking-[0.3em] text-flame">
              What to expect
            </h2>

            <ul className="mt-6 divide-y divide-white/10 border-y border-white/10">
              {event.highlights.map((item) => (
                <li key={item} className="flex items-center gap-4 py-5">
                  <Check size={18} className="shrink-0 text-flame" aria-hidden="true" />
                  <span className="text-white/80">{item}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Right: registration */}
          <aside className="lg:sticky lg:top-24 lg:self-start">
            <div className="border border-white/10 bg-charcoal p-7 sm:p-8">
              <h2 className="font-display text-2xl font-extrabold uppercase">
                Register
              </h2>

              {/* Capacity */}
              <div className="mt-6">
                <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider">
                  <span className={soldOut || almostFull ? 'text-flame' : 'text-white/50'}>
                    {soldOut
                      ? 'Sold out'
                      : almostFull
                        ? `Almost full · ${event.spotsLeft} left`
                        : `${event.spotsLeft} spots left`}
                  </span>
                  <span className="text-white/30">of {event.capacity}</span>
                </div>
                <div className="mt-2 h-1 w-full bg-white/10">
                  <div
                    className="h-full bg-flame transition-all duration-500"
                    style={{ width: `${filledPercent}%` }}
                  />
                </div>
              </div>

              {soldOut ? (
                <p className="mt-8 border border-white/10 px-4 py-4 text-white/60">
                  This event is sold out. Check back for other events on the
                  home page.
                </p>
              ) : (
                <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-6">
                  {/* Selected seats */}
                  <div>
                    <p className={labelStyle}>Your seats</p>
                    {selectedSeats.length > 0 ? (
                      <ul className="flex flex-wrap gap-2">
                        {[...selectedSeats].sort().map((seatId) => (
                          <li
                            key={seatId}
                            className="border border-flame bg-obsidian px-3 py-1.5 text-sm font-semibold"
                          >
                            {seatId}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-sm text-white/40">
                        No seats selected yet.
                      </p>
                    )}
                    {errors.seats && (
                      <p className="mt-2 flex items-center gap-2 text-sm text-flame">
                        <AlertCircle size={16} aria-hidden="true" />
                        {errors.seats}
                      </p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="name" className={labelStyle}>
                      Full name
                    </label>
                    <input
                      id="name"
                      type="text"
                      autoComplete="name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your name"
                      aria-invalid={errors.name ? 'true' : 'false'}
                      aria-describedby={errors.name ? 'name-error' : undefined}
                      className={`${inputStyle} ${
                        errors.name ? 'border-flame' : 'border-white/10'
                      }`}
                    />
                    {errors.name && (
                      <p
                        id="name-error"
                        className="mt-2 flex items-center gap-2 text-sm text-flame"
                      >
                        <AlertCircle size={16} aria-hidden="true" />
                        {errors.name}
                      </p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="reg-email" className={labelStyle}>
                      Email
                    </label>
                    <input
                      id="reg-email"
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      aria-invalid={errors.email ? 'true' : 'false'}
                      aria-describedby={errors.email ? 'reg-email-error' : undefined}
                      className={`${inputStyle} ${
                        errors.email ? 'border-flame' : 'border-white/10'
                      }`}
                    />
                    {errors.email && (
                      <p
                        id="reg-email-error"
                        className="mt-2 flex items-center gap-2 text-sm text-flame"
                      >
                        <AlertCircle size={16} aria-hidden="true" />
                        {errors.email}
                      </p>
                    )}
                  </div>

                  <button
                    type="submit"
                    className="group inline-flex w-full items-center justify-center gap-2 rounded-full bg-flame px-8 py-4 font-semibold text-white transition-colors duration-200 hover:bg-white hover:text-obsidian"
                  >
                    Register
                    <ArrowUpRight
                      size={20}
                      className="transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                    />
                  </button>

                  {submitted && (
                    <p
                      role="status"
                      className="border border-flame/50 bg-obsidian px-4 py-3 text-sm text-white/70"
                    >
                      Your details look valid, but registration is not
                      connected yet. Nothing was sent or saved, and no seats
                      were reserved.
                    </p>
                  )}
                </form>
              )}
            </div>
          </aside>
        </section>
      </main>

      <Footer />
    </div>
  )
}

export default EventDetails