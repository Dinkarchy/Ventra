
function requireOrganizer(req, res, next) {
  if (!req.session || !req.session.organizerId) {
    return res.status(401).json({
      message: 'Authentication required. Please log in.',
    })
  }

  next()
}

module.exports = requireOrganizer
