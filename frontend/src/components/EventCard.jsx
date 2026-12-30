import { Link } from 'react-router-dom'
import { ArrowUpRight, Clock, MapPin } from 'lucide-react'

function EventCard({ event }) {
  const date = new Date(event.starts_at)
  const day = String(date.getDate()).padStart(2, '0')
  const month = date.toLocaleDateString('en-US', { month: 'short', timeZone: event.timezone || 'Asia/Kolkata' })
  const year = date.toLocaleDateString('en-US', { year: 'numeric', timeZone: event.timezone || 'Asia/Kolkata' })
  const timeLabel = date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    timeZone: event.timezone || 'Asia/Kolkata',
  })

  const spotsLeft = event.available_seat_count ?? 0
  const capacity = event.capacity ?? 0
  const soldOut = spotsLeft === 0
  const almostFull = !soldOut && spotsLeft <= 20
  const filledPercent = capacity > 0 ? Math.round(((capacity - spotsLeft) / capacity) * 100) : 0

  return (
    <article className="group flex flex-col border border-white/10 bg-charcoal p-7 transition-colors duration-300 hover:border-flame">
      {/* Top row: seating mode + date */}
      <div className="flex items-start justify-between gap-4">
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-flame">
          {event.seating_mode === 'standard' ? 'Standard Seating' : 'Custom Seating'}
        </p>

        <div className="text-right leading-none">
          <p className="font-display text-5xl font-extrabold text-white">
            {day}
          </p>
          <p className="mt-2 text-xs font-semibold uppercase tracking-widest text-white/50">
            {month} {year}
          </p>
        </div>
      </div>

      {/* Title + description */}
      <h3 className="mt-10 font-display text-2xl font-extrabold uppercase leading-tight transition-colors duration-300 group-hover:text-flame">
        {event.title}
      </h3>

      <p className="mt-4 leading-relaxed text-white/50">
        {event.description}
      </p>

      {/* Time + location */}
      <ul className="mt-8 space-y-3 border-t border-white/10 pt-6 text-sm text-white/70">
        <li className="flex items-center gap-3">
          <Clock size={16} className="shrink-0 text-flame" aria-hidden="true" />
          {timeLabel} ({event.timezone || 'Asia/Kolkata'})
        </li>
        <li className="flex items-center gap-3">
          <MapPin size={16} className="shrink-0 text-flame" aria-hidden="true" />
          {event.venue}
        </li>
      </ul>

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

      {/* Link pushed to the bottom so all cards align */}
      <Link
        to={`/events/${event.id}`}
        className="mt-auto inline-flex items-center gap-2 pt-8 font-semibold text-white transition-colors duration-200 hover:text-flame"
      >
        View Details
        <ArrowUpRight
          size={18}
          className="transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
        />
      </Link>
    </article>
  )
}

export default EventCard