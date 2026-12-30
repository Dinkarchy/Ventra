const registrationService = require('../services/registrationService')
const emailService = require('../services/emailService')
const { AppError, getPublicEventById } = require('../services/eventService')
const { parseEventId } = require('../validators/eventValidators')
const {
  registerEventSchema,
  cancelRegistrationSchema,
  listEventRegistrationsQuerySchema,
  parseRegistrationId,
} = require('../validators/registrationValidators')

function handleError(res, error) {
  if (error instanceof AppError) {
    return res.status(error.statusCode).json({
      success: false,
      message: error.message,
    })
  }

  console.error('Unexpected registration error:', error.message)
  return res.status(500).json({
    success: false,
    message: 'An unexpected server error occurred.',
  })
}

function formatZodError(zodError) {
  return zodError.issues.map((issue) => issue.message).join(' ')
}

function extractAccessToken(req) {
  const authHeader = req.get('authorization')
  if (authHeader && authHeader.toLowerCase().startsWith('bearer ')) {
    return authHeader.slice(7).trim()
  }
  const headerToken = req.get('x-access-token')
  if (headerToken) {
    return headerToken.trim()
  }
  if (typeof req.query.token === 'string' && req.query.token.trim()) {
    return req.query.token.trim()
  }
  return null
}

async function registerForEvent(req, res) {
  try {
    const eventId = parseEventId(req.params.id)
    if (!eventId) {
      return res.status(400).json({
        success: false,
        message: 'Invalid event ID.',
      })
    }

    const parsed = registerEventSchema.safeParse(req.body)
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: formatZodError(parsed.error),
      })
    }

    const result = registrationService.registerForEvent(eventId, parsed.data)

    let emailStatus = 'failed'
    try {
      const eventDetails = getPublicEventById(eventId)
      emailStatus = await emailService.sendRegistrationConfirmation({
        to: result.registration.attendee_email,
        attendeeName: result.registration.attendee_name,
        eventTitle: eventDetails.title,
        eventVenue: eventDetails.venue,
        eventStartsAt: eventDetails.starts_at,
        seats: result.registration.seats,
        cancellationToken: result.cancellation_token,
      })
    } catch (err) {
      console.error('Failed to prepare confirmation email:', err.message)
      emailStatus = 'failed'
    }

    return res.status(201).json({
      success: true,
      message: 'Registration successful.',
      email_status: emailStatus,
      registration: result.registration,
      access_token: result.access_token,
    })
  } catch (error) {
    return handleError(res, error)
  }
}

function getRegistrationById(req, res) {
  try {
    const registrationId = parseRegistrationId(req.params.id)
    if (!registrationId) {
      return res.status(400).json({
        success: false,
        message: 'Invalid registration ID.',
      })
    }

    const accessToken = extractAccessToken(req)
    const organizerId = req.session?.organizerId || null

    const registration = registrationService.getRegistrationById(registrationId, {
      accessToken,
      organizerId,
    })

    return res.status(200).json({
      success: true,
      registration,
    })
  } catch (error) {
    return handleError(res, error)
  }
}

function cancelRegistration(req, res) {
  try {
    const rawToken =
      (req.body && typeof req.body.token === 'string' ? req.body.token : null) ||
      (typeof req.query.token === 'string' ? req.query.token : null)

    const parsed = cancelRegistrationSchema.safeParse({ token: rawToken || '' })
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: formatZodError(parsed.error),
      })
    }

    const registration = registrationService.cancelRegistrationByToken(parsed.data.token)
    return res.status(200).json({
      success: true,
      message: 'Registration cancelled successfully.',
      registration,
    })
  } catch (error) {
    return handleError(res, error)
  }
}

function getEventRegistrations(req, res) {
  try {
    const eventId = parseEventId(req.params.id)
    if (!eventId) {
      return res.status(400).json({
        success: false,
        message: 'Invalid event ID.',
      })
    }

    const parsedQuery = listEventRegistrationsQuerySchema.safeParse(req.query)
    if (!parsedQuery.success) {
      return res.status(400).json({
        success: false,
        message: formatZodError(parsedQuery.error),
      })
    }

    const result = registrationService.getEventRegistrationsForOrganizer(
      req.session.organizerId,
      eventId,
      parsedQuery.data
    )

    return res.status(200).json({
      success: true,
      registrations: result.registrations,
      pagination: result.pagination,
    })
  } catch (error) {
    return handleError(res, error)
  }
}

function exportEventRegistrationsCsv(req, res) {
  try {
    const eventId = parseEventId(req.params.id)
    if (!eventId) {
      return res.status(400).json({
        success: false,
        message: 'Invalid event ID.',
      })
    }

    const csv = registrationService.exportEventRegistrationsCsv(
      req.session.organizerId,
      eventId
    )

    res.setHeader('Content-Type', 'text/csv; charset=utf-8')
    res.setHeader('Content-Disposition', `attachment; filename="event-${eventId}-registrations.csv"`)
    return res.status(200).send(csv)
  } catch (error) {
    return handleError(res, error)
  }
}

module.exports = {
  registerForEvent,
  getRegistrationById,
  cancelRegistration,
  getEventRegistrations,
  exportEventRegistrationsCsv,
}
