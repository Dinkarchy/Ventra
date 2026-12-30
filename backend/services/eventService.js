const db = require('../database/connection')

class AppError extends Error {
  constructor(statusCode, message) {
    super(message)
    this.statusCode = statusCode
  }
}

function calculateCapacity(event) {
  if (event.seating_mode === 'standard') {
    return 120
  }
  return event.grid_rows * event.seats_per_row
}

function getSeatingConfig(event) {
  const isStandard = event.seating_mode === 'standard'
  const rows = isStandard ? 10 : event.grid_rows
  const seatsPerRow = isStandard ? 12 : event.seats_per_row
  const capacity = rows * seatsPerRow

  return {
    seating_mode: event.seating_mode,
    rows,
    seats_per_row: seatsPerRow,
    capacity,
    has_center_aisle: !isStandard && seatsPerRow >= 8,
    premium_rows: isStandard ? ['A', 'B'] : [],
    accessible_seats: isStandard ? ['J1', 'J12'] : [],
  }
}

function generateSeatLabels(event) {
  const { rows, seats_per_row: seatsPerRow } = getSeatingConfig(event)
  const labels = []

  for (let r = 0; r < rows; r += 1) {
    const rowLetter = String.fromCharCode(65 + r)
    for (let s = 1; s <= seatsPerRow; s += 1) {
      labels.push(`${rowLetter}${s}`)
    }
  }

  return labels
}

function formatOrganizerEvent(row) {
  const capacity = calculateCapacity(row)
  const bookedSeatCount = row.booked_seat_count ?? 0
  const registrationCount = row.registration_count ?? 0

  return {
    id: row.id,
    organizer_id: row.organizer_id,
    title: row.title,
    description: row.description,
    venue: row.venue,
    starts_at: row.starts_at,
    timezone: row.timezone,
    seating_mode: row.seating_mode,
    grid_rows: row.grid_rows,
    seats_per_row: row.seats_per_row,
    status: row.status,
    capacity,
    registration_count: registrationCount,
    booked_seat_count: bookedSeatCount,
    available_seat_count: Math.max(0, capacity - bookedSeatCount),
    created_at: row.created_at,
    updated_at: row.updated_at,
  }
}

function formatPublicEvent(row) {
  const capacity = calculateCapacity(row)
  const bookedSeatCount = row.booked_seat_count ?? 0

  return {
    id: row.id,
    title: row.title,
    description: row.description,
    venue: row.venue,
    starts_at: row.starts_at,
    timezone: row.timezone,
    seating_mode: row.seating_mode,
    capacity,
    booked_seat_count: bookedSeatCount,
    available_seat_count: Math.max(0, capacity - bookedSeatCount),
  }
}

const EVENT_COUNTS_SELECT = `
  e.*,
  (
    SELECT COUNT(*)
    FROM registrations r
    WHERE r.event_id = e.id AND r.status = 'active'
  ) AS registration_count,
  (
    SELECT COUNT(*)
    FROM booked_seats bs
    JOIN registrations r ON r.id = bs.registration_id
    WHERE bs.event_id = e.id AND r.status = 'active'
  ) AS booked_seat_count
`

function getRawOrganizerEvent(organizerId, eventId) {
  return db
    .prepare(
      `SELECT ${EVENT_COUNTS_SELECT}
       FROM events e
       WHERE e.id = ? AND e.organizer_id = ?`
    )
    .get(eventId, organizerId)
}

function getRegistrationCount(eventId) {
  const row = db
    .prepare('SELECT COUNT(*) AS count FROM registrations WHERE event_id = ?')
    .get(eventId)
  return row ? row.count : 0
}

function createEvent(organizerId, data) {
  const gridRows = data.seating_mode === 'standard' ? null : data.grid_rows
  const seatsPerRow = data.seating_mode === 'standard' ? null : data.seats_per_row

  const result = db
    .prepare(
      `INSERT INTO events (
        organizer_id,
        title,
        description,
        venue,
        starts_at,
        timezone,
        seating_mode,
        grid_rows,
        seats_per_row,
        status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft')`
    )
    .run(
      organizerId,
      data.title,
      data.description,
      data.venue,
      data.starts_at,
      data.timezone,
      data.seating_mode,
      gridRows,
      seatsPerRow
    )

  const created = getRawOrganizerEvent(organizerId, result.lastInsertRowid)
  return formatOrganizerEvent(created)
}

function getOrganizerEvents(organizerId) {
  const rows = db
    .prepare(
      `SELECT ${EVENT_COUNTS_SELECT}
       FROM events e
       WHERE e.organizer_id = ?
       ORDER BY e.created_at DESC, e.id DESC`
    )
    .all(organizerId)

  return rows.map(formatOrganizerEvent)
}

function getOrganizerEventById(organizerId, eventId) {
  const row = getRawOrganizerEvent(organizerId, eventId)
  if (!row) {
    throw new AppError(404, 'Event not found.')
  }
  return formatOrganizerEvent(row)
}

function updateEvent(organizerId, eventId, data) {
  const existing = getRawOrganizerEvent(organizerId, eventId)
  if (!existing) {
    throw new AppError(404, 'Event not found.')
  }

  if (existing.status === 'cancelled') {
    throw new AppError(409, 'Cancelled events cannot be edited.')
  }

  const updatingSeating = data.grid_rows !== undefined || data.seats_per_row !== undefined
  if (updatingSeating) {
    if (existing.seating_mode === 'standard') {
      throw new AppError(400, 'Standard seating dimensions cannot be modified.')
    }
    if (getRegistrationCount(eventId) > 0) {
      throw new AppError(409, 'Seating configuration cannot be changed after registrations exist.')
    }
  }

  const updatableFields = [
    'title',
    'description',
    'venue',
    'starts_at',
    'timezone',
    'grid_rows',
    'seats_per_row',
  ]

  const setClauses = []
  const values = []

  for (const field of updatableFields) {
    if (data[field] !== undefined) {
      setClauses.push(`${field} = ?`)
      values.push(data[field])
    }
  }

  if (setClauses.length === 0) {
    throw new AppError(400, 'No valid fields provided for update.')
  }

  setClauses.push('updated_at = CURRENT_TIMESTAMP')
  values.push(eventId, organizerId)

  db.prepare(
    `UPDATE events
     SET ${setClauses.join(', ')}
     WHERE id = ? AND organizer_id = ?`
  ).run(...values)

  const updated = getRawOrganizerEvent(organizerId, eventId)
  return formatOrganizerEvent(updated)
}

function publishEvent(organizerId, eventId) {
  const existing = getRawOrganizerEvent(organizerId, eventId)
  if (!existing) {
    throw new AppError(404, 'Event not found.')
  }

  if (existing.status !== 'draft') {
    throw new AppError(409, 'Only draft events can be published.')
  }

  if (!existing.title || !existing.description || !existing.venue || !existing.starts_at) {
    throw new AppError(400, 'Event is missing required fields.')
  }

  const startsAtMs = Date.parse(existing.starts_at)
  if (Number.isNaN(startsAtMs) || startsAtMs <= Date.now()) {
    throw new AppError(400, 'Cannot publish an event with a past or invalid start date.')
  }

  db.prepare(
    `UPDATE events
     SET status = 'published', updated_at = CURRENT_TIMESTAMP
     WHERE id = ? AND organizer_id = ?`
  ).run(eventId, organizerId)

  return formatOrganizerEvent(getRawOrganizerEvent(organizerId, eventId))
}

function unpublishEvent(organizerId, eventId) {
  const existing = getRawOrganizerEvent(organizerId, eventId)
  if (!existing) {
    throw new AppError(404, 'Event not found.')
  }

  if (existing.status !== 'published') {
    throw new AppError(409, 'Only published events can be unpublished.')
  }

  if (getRegistrationCount(eventId) > 0) {
    throw new AppError(409, 'Cannot unpublish an event that already has registrations.')
  }

  db.prepare(
    `UPDATE events
     SET status = 'draft', updated_at = CURRENT_TIMESTAMP
     WHERE id = ? AND organizer_id = ?`
  ).run(eventId, organizerId)

  return formatOrganizerEvent(getRawOrganizerEvent(organizerId, eventId))
}

function cancelEvent(organizerId, eventId) {
  const existing = getRawOrganizerEvent(organizerId, eventId)
  if (!existing) {
    throw new AppError(404, 'Event not found.')
  }

  if (existing.status === 'cancelled') {
    throw new AppError(409, 'Event is already cancelled.')
  }

  db.prepare(
    `UPDATE events
     SET status = 'cancelled', updated_at = CURRENT_TIMESTAMP
     WHERE id = ? AND organizer_id = ?`
  ).run(eventId, organizerId)

  return formatOrganizerEvent(getRawOrganizerEvent(organizerId, eventId))
}

function deleteEvent(organizerId, eventId) {
  const existing = getRawOrganizerEvent(organizerId, eventId)
  if (!existing) {
    throw new AppError(404, 'Event not found.')
  }

  if (getRegistrationCount(eventId) > 0) {
    throw new AppError(
      409,
      'Cannot permanently delete an event with existing registrations. Cancel the event instead.'
    )
  }

  db.prepare('DELETE FROM events WHERE id = ? AND organizer_id = ?').run(eventId, organizerId)
}

function listPublicEvents({ page, limit }) {
  const offset = (page - 1) * limit

  const totalRow = db
    .prepare("SELECT COUNT(*) AS total FROM events WHERE status = 'published'")
    .get()
  const total = totalRow ? totalRow.total : 0

  const rows = db
    .prepare(
      `SELECT ${EVENT_COUNTS_SELECT}
       FROM events e
       WHERE e.status = 'published'
       ORDER BY e.starts_at ASC, e.id ASC
       LIMIT ? OFFSET ?`
    )
    .all(limit, offset)

  return {
    events: rows.map(formatPublicEvent),
    pagination: {
      page,
      limit,
      total,
      total_pages: Math.ceil(total / limit),
    },
  }
}

function getPublicEventById(eventId) {
  const row = db
    .prepare(
      `SELECT ${EVENT_COUNTS_SELECT}
       FROM events e
       WHERE e.id = ? AND e.status = 'published'`
    )
    .get(eventId)

  if (!row) {
    throw new AppError(404, 'Event not found.')
  }

  return {
    ...formatPublicEvent(row),
    seating_config: getSeatingConfig(row),
  }
}

function getPublicEventSeats(eventId) {
  const row = db
    .prepare(
      `SELECT *
       FROM events
       WHERE id = ? AND status = 'published'`
    )
    .get(eventId)

  if (!row) {
    throw new AppError(404, 'Event not found.')
  }

  const bookedRows = db
    .prepare(
      `SELECT bs.seat_label
       FROM booked_seats bs
       JOIN registrations r ON r.id = bs.registration_id
       WHERE bs.event_id = ? AND r.status = 'active'
       ORDER BY bs.seat_label ASC`
    )
    .all(eventId)

  const bookedSeats = bookedRows.map((item) => item.seat_label)
  const bookedSet = new Set(bookedSeats)
  const allSeats = generateSeatLabels(row)
  const availableSeats = allSeats.filter((label) => !bookedSet.has(label))
  const seatingConfig = getSeatingConfig(row)

  return {
    event_id: row.id,
    seating_config: seatingConfig,
    capacity: seatingConfig.capacity,
    booked_count: bookedSeats.length,
    available_count: availableSeats.length,
    booked_seats: bookedSeats,
    available_seats: availableSeats,
  }
}

module.exports = {
  AppError,
  generateSeatLabels,
  createEvent,
  getOrganizerEvents,
  getOrganizerEventById,
  updateEvent,
  publishEvent,
  unpublishEvent,
  cancelEvent,
  deleteEvent,
  listPublicEvents,
  getPublicEventById,
  getPublicEventSeats,
}
