
const bcrypt = require('bcrypt')
const { z } = require('zod')
const db = require('../database/connection')

const loginSchema = z.object({
  email: z.string().trim().email().transform(value => value.toLowerCase()),
  password: z.string().min(1).max(200),
})

async function login(req, res) {
  const validation = loginSchema.safeParse(req.body)

  if (!validation.success) {
    return res.status(400).json({
      message: 'Please provide a valid email and password.',
    })
  }

  const { email, password } = validation.data

  try {
    const organizer = db.prepare(`
      SELECT id, name, email, password_hash
      FROM organizers
      WHERE email = ?
    `).get(email)

    // Use the same response for unknown emails and incorrect passwords.
    const passwordMatches = organizer
      ? await bcrypt.compare(password, organizer.password_hash)
      : false

    if (!organizer || !passwordMatches) {
      return res.status(401).json({
        message: 'Invalid email or password.',
      })
    }

    req.session.regenerate((error) => {
      if (error) {
        console.error('Session regeneration failed:', error.message)

        return res.status(500).json({
          message: 'Login failed. Please try again.',
        })
      }

      req.session.organizerId = organizer.id

      req.session.save((saveError) => {
        if (saveError) {
          console.error('Session save failed:', saveError.message)

          return res.status(500).json({
            message: 'Login failed. Please try again.',
          })
        }

        return res.json({
          message: 'Login successful.',
          organizer: {
            id: organizer.id,
            name: organizer.name,
            email: organizer.email,
          },
        })
      })
    })
  } catch (error) {
    console.error('Login error:', error.message)

    return res.status(500).json({
      message: 'An internal server error occurred.',
    })
  }
}

function logout(req, res) {
  req.session.destroy((error) => {
    if (error) {
      console.error('Logout error:', error.message)

      return res.status(500).json({
        message: 'Logout failed. Please try again.',
      })
    }

    res.clearCookie('ventra.sid', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
    })

    return res.json({
      message: 'Logout successful.',
    })
  })
}

function getCurrentOrganizer(req, res) {
  try {
    const organizer = db.prepare(`
      SELECT id, name, email
      FROM organizers
      WHERE id = ?
    `).get(req.session.organizerId)

    if (!organizer) {
      return res.status(401).json({
        message: 'Organizer account not found.',
      })
    }

    return res.json({ organizer })
  } catch (error) {
    console.error('Session check error:', error.message)

    return res.status(500).json({
      message: 'Unable to verify your session.',
    })
  }
}

module.exports = {
  login,
  logout,
  getCurrentOrganizer,
}
