import { Crown, Accessibility, Check } from 'lucide-react'

const rows = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J']
const seatsPerRow = 12
const premiumRows = ['A', 'B']
const accessibleSeats = ['J1', 'J12']

// Stable pseudo-random number 0-99 from text, so booked seats don't change on refresh
function seededNumber(text) {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) {
    h = Math.imul(h ^ text.charCodeAt(i), 16777619)
  }
  return (h >>> 0) % 100
}

function buildSeats(eventId, filledPercent) {
  return rows.map((row) =>
    Array.from({ length: seatsPerRow }, (_, i) => {
      const number = i + 1
      const id = `${row}${number}`
      const accessible = accessibleSeats.includes(id)
      const premium = premiumRows.includes(row)
      const booked =
        !accessible && seededNumber(`${eventId}-${id}`) < filledPercent

      return { id, number, premium, accessible, booked }
    })
  )
}

function seatClasses({ booked, premium, accessible }, isSelected) {
  const base =
    'relative flex aspect-square w-full items-center justify-center border border-b-4 transition-all duration-200 ease-out motion-reduce:transition-none'
  const lift =
    'hover:z-10 hover:-translate-y-1 hover:scale-110 focus-visible:z-10 focus-visible:-translate-y-1 focus-visible:scale-110 active:translate-y-0 active:scale-95'

  if (booked) {
    return `${base} cursor-not-allowed border-white/5 border-b-white/5 bg-white/5`
  }

  // Selected: solid orange, white border. Stays this way until clicked again.
  if (isSelected) {
    return `${base} z-10 -translate-y-0.5 scale-105 border-white border-b-white bg-flame shadow-[0_0_26px_rgba(242,84,32,0.85)] hover:scale-110`
  }

  // Premium hover: gold outline and glow
  if (premium) {
    return `${base} ${lift} border-gold/80 border-b-gold bg-charcoal hover:shadow-[0_0_24px_rgba(242,184,75,0.8)] focus-visible:shadow-[0_0_24px_rgba(242,184,75,0.8)]`
  }

  // Regular and accessible hover: orange outline and glow (no fill)
  const idle = accessible
    ? 'border-white/70 border-b-white'
    : 'border-white/15 border-b-white/30'

  return `${base} ${lift} ${idle} bg-charcoal hover:border-flame hover:border-b-flame hover:shadow-[0_0_24px_rgba(242,84,32,0.8)] focus-visible:border-flame focus-visible:border-b-flame focus-visible:shadow-[0_0_24px_rgba(242,84,32,0.8)]`
}

function LegendItem({ children, label }) {
  return (
    <li className="flex items-center gap-2">
      {children}
      <span>{label}</span>
    </li>
  )
}

function Seat({ seat, isSelected, onToggle }) {
  const status = seat.booked
    ? 'booked'
    : isSelected
      ? 'selected'
      : 'available'
  const kind = seat.accessible ? ', accessible' : seat.premium ? ', premium' : ''

  return (
    <button
      type="button"
      disabled={seat.booked}
      onClick={() => onToggle(seat.id)}
      aria-pressed={isSelected}
      aria-label={`Seat ${seat.id}, ${status}${kind}`}
      title={seat.booked ? `${seat.id} (booked)` : `Seat ${seat.id}`}
      className={seatClasses(seat, isSelected)}
    >
      {isSelected && (
        <Check size={14} strokeWidth={3} aria-hidden="true" className="text-white" />
      )}

      {!isSelected && !seat.booked && seat.premium && (
        <Crown size={12} aria-hidden="true" className="hidden text-gold sm:block" />
      )}

      {!isSelected && !seat.booked && seat.accessible && (
        <Accessibility
          size={12}
          aria-hidden="true"
          className="hidden text-white/80 sm:block"
        />
      )}
    </button>
  )
}

function SeatMap({ eventId, filledPercent, selected, onToggle, max }) {
  const seatGrid = buildSeats(eventId, filledPercent)
  const atLimit = selected.length >= max

  return (
    <div>
      {/* Stage */}
      <div className="mx-auto mb-10 w-3/4 text-center">
        <div className="h-8 rounded-t-[50%] border-t-4 border-flame shadow-[0_-12px_28px_rgba(242,84,32,0.35)]" />
        <p className="mt-3 text-xs font-semibold uppercase tracking-[0.5em] text-white/50">
          Stage
        </p>
      </div>

      {/* 3D seat plane */}
      <div style={{ perspective: '1100px' }}>
        <div
          className="mx-auto max-w-3xl"
          style={{
            transform: 'rotateX(24deg)',
            transformOrigin: 'center top',
          }}
        >
          <div className="space-y-1.5 sm:space-y-2">
            {seatGrid.map((rowSeats, rowIndex) => (
              <div
                key={rows[rowIndex]}
                className="grid items-center gap-1 sm:gap-2"
                style={{
                  gridTemplateColumns:
                    '1.25rem repeat(6, 1fr) 1.25rem repeat(6, 1fr) 1.25rem',
                }}
              >
                <span className="text-xs font-semibold text-white/40">
                  {rows[rowIndex]}
                </span>

                {rowSeats.slice(0, 6).map((seat) => (
                  <Seat
                    key={seat.id}
                    seat={seat}
                    isSelected={selected.includes(seat.id)}
                    onToggle={onToggle}
                  />
                ))}

                <span aria-hidden="true" />

                {rowSeats.slice(6).map((seat) => (
                  <Seat
                    key={seat.id}
                    seat={seat}
                    isSelected={selected.includes(seat.id)}
                    onToggle={onToggle}
                  />
                ))}

                <span className="text-right text-xs font-semibold text-white/40">
                  {rows[rowIndex]}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Legend */}
      <ul className="mt-12 flex flex-wrap justify-center gap-x-8 gap-y-3 text-xs font-medium uppercase tracking-wider text-white/60">
        <LegendItem label="Available">
          <span className="size-5 border border-b-4 border-white/15 border-b-white/30 bg-charcoal" />
        </LegendItem>
        <LegendItem label="Selected">
          <span className="flex size-5 items-center justify-center border border-b-4 border-white bg-flame">
            <Check size={10} strokeWidth={3} aria-hidden="true" />
          </span>
        </LegendItem>
        <LegendItem label="Booked">
          <span className="size-5 border border-b-4 border-white/5 bg-white/5" />
        </LegendItem>
        <LegendItem label="Premium">
          <span className="flex size-5 items-center justify-center border border-b-4 border-gold/80 border-b-gold bg-charcoal text-gold">
            <Crown size={10} aria-hidden="true" />
          </span>
        </LegendItem>
        <LegendItem label="Accessible">
          <span className="flex size-5 items-center justify-center border border-b-4 border-white/70 border-b-white bg-charcoal">
            <Accessibility size={10} aria-hidden="true" />
          </span>
        </LegendItem>
      </ul>

      <p
        role="status"
        className={`mt-6 text-center text-sm ${atLimit ? 'text-flame' : 'text-white/40'}`}
      >
        {atLimit
          ? `Maximum of ${max} seats reached. Deselect one to choose another.`
          : `Select up to ${max} seats.`}
      </p>
    </div>
  )
}

export default SeatMap