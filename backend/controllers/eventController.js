const eventService = require('../services/eventService')
const {
  createEventSchema,
  updateEventSchema,
  listPublicEventsQuerySchema,
  parseEventId,
} = require('../validators/eventValidators')

function handleError(res, error) {
  if (error instanceof eventService.AppError) {
    return res.status(error.statusCode).json({
      success: false,
      message: error.message,
    })
  }

  console.error('Unexpected event error:', error.message)
  return res.status(500).json({
    success: false,
    message: 'An unexpected server error occurred.',
  })
}

function formatZodError(zodError) {
  return zodError.issues.map((issue) => issue.message).join(' ')
}

function createEvent(req, res) {
  try {
    const parsed = createEventSchema.safeParse(req.body)
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: formatZodError(parsed.error),
      })
    }

    const event = eventService.createEvent(req.session.organizerId, parsed.data)
    return res.status(201).json({
      success: true,
      message: 'Event created successfully.',
      event,
    })
  } catch (error) {
    return handleError(res, error)
  }
}

function getOrganizerEvents(req, res) {
  try {
    const events = eventService.getOrganizerEvents(req.session.organizerId)
    return res.status(200).json({
      success: true,
      events,
    })
  } catch (error) {
    return handleError(res, error)
  }
}

function getOrganizerEventById(req, res) {
  try {
    const eventId = parseEventId(req.params.id)
    if (!eventId) {
      return res.status(400).json({
        success: false,
        message: 'Invalid event ID.',
      })
    }

    const event = eventService.getOrganizerEventById(req.session.organizerId, eventId)
    return res.status(200).json({
      success: true,
      event,
    })
  } catch (error) {
    return handleError(res, error)
  }
}

function updateEvent(req, res) {
  try {
    const eventId = parseEventId(req.params.id)
    if (!eventId) {
      return res.status(400).json({
        success: false,
        message: 'Invalid event ID.',
      })
    }

    const parsed = updateEventSchema.safeParse(req.body)
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: formatZodError(parsed.error),
      })
    }

    const event = eventService.updateEvent(req.session.organizerId, eventId, parsed.data)
    return res.status(200).json({
      success: true,
      message: 'Event updated successfully.',
      event,
    })
  } catch (error) {
    return handleError(res, error)
  }
}

function publishEvent(req, res) {
  try {
    const eventId = parseEventId(req.params.id)
    if (!eventId) {
      return res.status(400).json({
        success: false,
        message: 'Invalid event ID.',
      })
    }

    const event = eventService.publishEvent(req.session.organizerId, eventId)
    return res.status(200).json({
      success: true,
      message: 'Event published successfully.',
      event,
    })
  } catch (error) {
    return handleError(res, error)
  }
}

function unpublishEvent(req, res) {
  try {
    const eventId = parseEventId(req.params.id)
    if (!eventId) {
      return res.status(400).json({
        success: false,
        message: 'Invalid event ID.',
      })
    }

    const event = eventService.unpublishEvent(req.session.organizerId, eventId)
    return res.status(200).json({
      success: true,
      message: 'Event unpublished successfully.',
      event,
    })
  } catch (error) {
    return handleError(res, error)
  }
}

function cancelEvent(req, res) {
  try {
    const eventId = parseEventId(req.params.id)
    if (!eventId) {
      return res.status(400).json({
        success: false,
        message: 'Invalid event ID.',
      })
    }

    const event = eventService.cancelEvent(req.session.organizerId, eventId)
    return res.status(200).json({
      success: true,
      message: 'Event cancelled successfully.',
      event,
    })
  } catch (error) {
    return handleError(res, error)
  }
}

function deleteEvent(req, res) {
  try {
    const eventId = parseEventId(req.params.id)
    if (!eventId) {
      return res.status(400).json({
        success: false,
        message: 'Invalid event ID.',
      })
    }

    eventService.deleteEvent(req.session.organizerId, eventId)
    return res.status(200).json({
      success: true,
      message: 'Event deleted successfully.',
    })
  } catch (error) {
    return handleError(res, error)
  }
}

function listPublicEvents(req, res) {
  try {
    const parsed = listPublicEventsQuerySchema.safeParse(req.query)
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: formatZodError(parsed.error),
      })
    }

    const result = eventService.listPublicEvents(parsed.data)
    return res.status(200).json({
      success: true,
      events: result.events,
      pagination: result.pagination,
    })
  } catch (error) {
    return handleError(res, error)
  }
}

function getPublicEventById(req, res) {
  try {
    const eventId = parseEventId(req.params.id)
    if (!eventId) {
      return res.status(400).json({
        success: false,
        message: 'Invalid event ID.',
      })
    }

    const event = eventService.getPublicEventById(eventId)
    return res.status(200).json({
      success: true,
      event,
    })
  } catch (error) {
    return handleError(res, error)
  }
}

function getPublicEventSeats(req, res) {
  try {
    const eventId = parseEventId(req.params.id)
    if (!eventId) {
      return res.status(400).json({
        success: false,
        message: 'Invalid event ID.',
      })
    }

    const seats = eventService.getPublicEventSeats(eventId)
    return res.status(200).json({
      success: true,
      ...seats,
    })
  } catch (error) {
    return handleError(res, error)
  }
}

module.exports = {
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
