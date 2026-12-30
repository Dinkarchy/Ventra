const express = require('express')
const { rateLimit } = require('express-rate-limit')
const registrationController = require('../controllers/registrationController')

const router = express.Router()

const retrievalLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 60,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many requests. Please try again later.',
  },
})

router.post('/cancel', retrievalLimiter, registrationController.cancelRegistration)
router.get('/:id', retrievalLimiter, registrationController.getRegistrationById)

module.exports = router
