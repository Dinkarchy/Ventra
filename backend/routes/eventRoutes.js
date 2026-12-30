const express = require('express')
const { rateLimit } = require('express-rate-limit')

const requireOrganizer = require('../middleware/requireOrganizer')
const requireTrustedOrigin = require('../middleware/requireTrustedOrigin')
const eventController = require('../controllers/eventController')
const registrationController = require('../controllers/registrationController')

const router = express.Router()

const publicLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 120,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many requests. Please try again later.',
  },
})

// Organizer routes (must be defined before /:id)
router.get('/mine', requireOrganizer, eventController.getOrganizerEvents)
router.get('/mine/:id', requireOrganizer, eventController.getOrganizerEventById)
router.get('/:id/registrations', requireOrganizer, registrationController.getEventRegistrations)
router.get('/:id/registrations/export', requireOrganizer, registrationController.exportEventRegistrationsCsv)

router.post('/', requireTrustedOrigin, requireOrganizer, eventController.createEvent)
router.put('/:id', requireTrustedOrigin, requireOrganizer, eventController.updateEvent)
router.patch('/:id/publish', requireTrustedOrigin, requireOrganizer, eventController.publishEvent)
router.patch('/:id/unpublish', requireTrustedOrigin, requireOrganizer, eventController.unpublishEvent)
router.patch('/:id/cancel', requireTrustedOrigin, requireOrganizer, eventController.cancelEvent)
router.delete('/:id', requireTrustedOrigin, requireOrganizer, eventController.deleteEvent)

// Public routes
router.get('/', publicLimiter, eventController.listPublicEvents)
router.get('/:id', publicLimiter, eventController.getPublicEventById)
router.get('/:id/seats', publicLimiter, eventController.getPublicEventSeats)
router.post('/:id/register', publicLimiter, registrationController.registerForEvent)

module.exports = router
