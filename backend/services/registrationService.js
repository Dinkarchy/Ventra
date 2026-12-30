const crypto = require('node:crypto')
const db = require('../database/connection')
const { AppError, generateSeatLabels } = require('./eventService')

function generateRawToken() {
  return crypto.randomBytes(32).toString('hex')
}

function hashToken(rawToken) {
  return crypto.createHash('sha256').update(rawToken).digest('hex')
}

function timingSafeHashEqual(rawToken, storedHash) {
  if (!rawToken || !storedHash) return false
  const candidate = Buffer.from(hashToken(rawToken), 'hex')
  const expected = Buffer.from(storedHash, 'hex')
  if (candidate.length !== expected.length) return false
  return crypto.timingSafeEqual(candidate, expected)
}

function registerForEvent(eventId, { attendee_name, attendee_email, seats }) {
  const bookTransaction = db.transaction(() => {
    const event = db.prepare('SELECT * FROM events WHERE id = ?').get(eventId)
    if (!event) {
      throw new AppError(404, 'Event not found.')
    }

    if (event.status !== 'published') {
      throw new AppError(400, 'Event is not open for registration.')
    }

    const startsAtMs = Date.parse(event.starts_at)
    if (Number.isNaN(startsAtMs) || startsAtMs <= Date.now()) {
      throw new AppError(400, 'Registration is closed because the event has already started.')
    }

    const validSeats = new Set(generateSeatLabels(event))
    const invalidSeats = seats.filter((seat) => !validSeats.has(seat))
    if (invalidSeats.length > 0) {
      throw new AppError(400, `Invalid seat selection for this event: ${invalidSeats.join(', ')}.`)
    }

    const existingActive = db
      .prepare(
        `SELECT id FROM registrations
         WHERE event_id = ? AND attendee_email = ? AND status = 'active'`
      )
      .get(eventId, attendee_email)

    if (existingActive) {
      throw new AppError(409, 'An active registration already exists for this email on this event.')
    }

    const placeholders = seats.map(() => '?').join(', ')
    const alreadyBooked = db
      .prepare(
        `SELECT seat_label FROM booked_seats
         WHERE event_id = ? AND seat_label IN (${placeholders})`
      )
      .all(eventId, ...seats)

    if (alreadyBooked.length > 0) {
      const taken = alreadyBooked.map((row) => row.seat_label).join(', ')
      throw new AppError(409, `One or more selected seats are already booked: ${taken}.`)
    }

    const rawCancellationToken = generateRawToken()
    const cancellationTokenHash = hashToken(rawCancellationToken)
    const rawAccessToken = generateRawToken()
    const accessTokenHash = hashToken(rawAccessToken)

    const regResult = db
      .prepare(
        `INSERT INTO registrations (
          event_id,
          attendee_name,
          attendee_email,
          seat_count,
          status,
          cancellation_token_hash,
          access_token_hash
        ) VALUES (?, ?, ?, ?, 'active', ?, ?)`
      )
      .run(
        eventId,
        attendee_name,
        attendee_email,
        seats.length,
        cancellationTokenHash,
        accessTokenHash
      )

    const registrationId = regResult.lastInsertRowid

    const insertSeatStmt = db.prepare(
      'INSERT INTO booked_seats (event_id, registration_id, seat_label) VALUES (?, ?, ?)'
    )
    for (const seat of seats) {
      insertSeatStmt.run(eventId, registrationId, seat)
    }

    return {
      registration: {
        id: registrationId,
        event_id: eventId,
        attendee_name,
        attendee_email,
        seats: [...seats],
        seat_count: seats.length,
        status: 'active',
      },
      access_token: rawAccessToken,
      cancellation_token: rawCancellationToken,
    }
  })

  try {
    return bookTransaction.immediate()
  } catch (error) {
    if (error instanceof AppError) {
      throw error
    }
    if (error && error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      throw new AppError(409, 'Booking conflict: seats or email already registered.')
    }
    throw error
  }
}

function getRegistrationById(registrationId, { accessToken, organizerId }) {
  const row = db
    .prepare(
      `SELECT
         r.id,
         r.event_id,
         r.attendee_name,
         r.attendee_email,
         r.seat_count,
         r.status,
         r.access_token_hash,
         r.created_at,
         r.cancelled_at,
         e.organizer_id,
         e.title AS event_title,
         e.venue AS event_venue,
         e.starts_at AS event_starts_at,
         e.timezone AS event_timezone
       FROM registrations r
       JOIN events e ON e.id = r.event_id
       WHERE r.id = ?`
    )
    .get(registrationId)

  if (!row) {
    throw new AppError(404, 'Registration not found.')
  }

  const isOwner = Boolean(organizerId && row.organizer_id === organizerId)
  const hasValidToken = Boolean(accessToken && timingSafeHashEqual(accessToken, row.access_token_hash))

  if (!isOwner && !hasValidToken) {
    if (!organizerId && !accessToken) {
      throw new AppError(401, 'Access token or organizer authentication is required.')
    }
    throw new AppError(403, 'You are not authorized to view this registration.')
  }

  const seatRows = db
    .prepare(
      `SELECT seat_label
       FROM booked_seats
       WHERE registration_id = ?
       ORDER BY seat_label ASC`
    )
    .all(registrationId)

  return {
    id: row.id,
    event_id: row.event_id,
    attendee_name: row.attendee_name,
    attendee_email: row.attendee_email,
    seats: seatRows.map((s) => s.seat_label),
    seat_count: row.seat_count,
    status: row.status,
    created_at: row.created_at,
    cancelled_at: row.cancelled_at,
    event: {
      title: row.event_title,
      venue: row.event_venue,
      starts_at: row.event_starts_at,
      timezone: row.event_timezone,
    },
  }
}

function cancelRegistrationByToken(rawToken) {
  const cancelTransaction = db.transaction(() => {
    const tokenHash = hashToken(rawToken)
    const row = db
      .prepare(
        `SELECT r.id, r.event_id, r.status, e.starts_at
         FROM registrations r
         JOIN events e ON e.id = r.event_id
         WHERE r.cancellation_token_hash = ?`
      )
      .get(tokenHash)

    if (!row) {
      throw new AppError(404, 'Invalid or unknown cancellation token.')
    }

    if (row.status === 'cancelled') {
      throw new AppError(409, 'Registration is already cancelled.')
    }

    const startsAtMs = Date.parse(row.starts_at)
    if (!Number.isNaN(startsAtMs) && startsAtMs <= Date.now()) {
      throw new AppError(400, 'Cannot cancel a registration after the event has started.')
    }

    db.prepare(
      `UPDATE registrations
       SET status = 'cancelled', cancelled_at = CURRENT_TIMESTAMP
       WHERE id = ?`
    ).run(row.id)

    db.prepare('DELETE FROM booked_seats WHERE registration_id = ?').run(row.id)

    const updated = db
      .prepare('SELECT id, event_id, status, cancelled_at FROM registrations WHERE id = ?')
      .get(row.id)

    return updated
  })

  return cancelTransaction.immediate()
}

function getEventRegistrationsForOrganizer(
  organizerId,
  eventId,
  { page = 1, limit = 10, status = 'all' } = {}
) {
  const event = db
    .prepare('SELECT id, title, organizer_id FROM events WHERE id = ? AND organizer_id = ?')
    .get(eventId, organizerId)

  if (!event) {
    throw new AppError(404, 'Event not found.')
  }

  const whereClause = status === 'all' ? 'WHERE event_id = ?' : 'WHERE event_id = ? AND status = ?'
  const filterParams = status === 'all' ? [eventId] : [eventId, status]

  const totalRow = db
    .prepare(`SELECT COUNT(*) AS total FROM registrations ${whereClause}`)
    .get(...filterParams)
  const total = totalRow ? totalRow.total : 0

  const offset = (page - 1) * limit
  const registrations = db
    .prepare(
      `SELECT id, event_id, attendee_name, attendee_email, seat_count, status, created_at, cancelled_at
       FROM registrations
       ${whereClause}
       ORDER BY created_at DESC, id DESC
       LIMIT ? OFFSET ?`
    )
    .all(...filterParams, limit, offset)

  const seatStmt = db.prepare(
    'SELECT seat_label FROM booked_seats WHERE registration_id = ? ORDER BY seat_label ASC'
  )

  return {
    registrations: registrations.map((reg) => ({
      ...reg,
      seats: seatStmt.all(reg.id).map((s) => s.seat_label),
    })),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  }
}

function sanitizeCsvCell(value) {
  const str = value == null ? '' : String(value)
  const formulaSafe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str
  return `"${formulaSafe.replace(/"/g, '""')}"`
}

function exportEventRegistrationsCsv(organizerId, eventId) {
  const { registrations } = getEventRegistrationsForOrganizer(organizerId, eventId, {
    page: 1,
    limit: 100000,
    status: 'all',
  })
  const headers = [
    'Registration ID',
    'Attendee Name',
    'Attendee Email',
    'Seat Count',
    'Seats',
    'Status',
    'Created At',
    'Cancelled At',
  ]

  const lines = [headers.map(sanitizeCsvCell).join(',')]
  for (const reg of registrations) {
    lines.push(
      [
        reg.id,
        reg.attendee_name,
        reg.attendee_email,
        reg.seat_count,
        reg.seats.join(' '),
        reg.status,
        reg.created_at,
        reg.cancelled_at || '',
      ]
        .map(sanitizeCsvCell)
        .join(',')
    )
  }

  return lines.join('\r\n')
}

module.exports = {
  registerForEvent,
  getRegistrationById,
  cancelRegistrationByToken,
  getEventRegistrationsForOrganizer,
  exportEventRegistrationsCsv,
}
