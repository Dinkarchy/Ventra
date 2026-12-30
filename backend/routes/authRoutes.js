
const express = require('express')
const { rateLimit } = require('express-rate-limit')

const env = require('../config/env')
const {
  login,
  logout,
  getCurrentOrganizer,
} = require('../controllers/authController')

const requireOrganizer = require('../middleware/requireOrganizer')

const router = express.Router()

// Reject browser requests from untrusted origins.
function requireTrustedOrigin(req, res, next) {
  const origin = req.get('origin')

  // Non-browser clients may not send an Origin header.
  if (origin && origin !== env.FRONTEND_URL) {
    return res.status(403).json({
      message: 'Untrusted request origin.',
    })
  }

  next()
}

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: {
    message: 'Too many login attempts. Please try again later.',
  },
})

router.post(
  '/login',
  requireTrustedOrigin,
  loginLimiter,
  login
)

router.post(
  '/logout',
  requireTrustedOrigin,
  requireOrganizer,
  logout
)

router.get(
  '/me',
  requireOrganizer,
  getCurrentOrganizer
)

module.exports = router