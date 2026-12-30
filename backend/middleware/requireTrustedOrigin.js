const env = require('../config/env')

// Reject browser requests from untrusted origins.
function requireTrustedOrigin(req, res, next) {
  const origin = req.get('origin')

  // Non-browser clients may not send an Origin header.
  if (origin && origin !== env.FRONTEND_URL) {
    return res.status(403).json({
      success: false,
      message: 'Untrusted request origin.',
    })
  }

  next()
}

module.exports = requireTrustedOrigin
