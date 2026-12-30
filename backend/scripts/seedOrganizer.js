
require('../config/env')

const bcrypt = require('bcrypt')
const { z } = require('zod')
const db = require('../database/connection')

const organizerSchema = z.object({
  name: z.string().trim().min(2),
  email: z.string().trim().email().transform(value => value.toLowerCase()),
  password: z.string().min(12),
})

try {
  const result = organizerSchema.safeParse({
    name: process.env.SEED_ORGANIZER_NAME,
    email: process.env.SEED_ORGANIZER_EMAIL,
    password: process.env.SEED_ORGANIZER_PASSWORD,
  })

  if (!result.success) {
    console.error('Invalid organizer seed configuration:')

    for (const issue of result.error.issues) {
      console.error(`- ${issue.path.join('.')}: ${issue.message}`)
    }

    process.exitCode = 1
  } else {
    const { name, email, password } = result.data

    const existingOrganizer = db.prepare(`
      SELECT id FROM organizers WHERE email = ?
    `).get(email)

    if (existingOrganizer) {
      console.log('Organizer account already exists. No changes made.')
    } else {
      const passwordHash = bcrypt.hashSync(password, 12)

      const insertOrganizer = db.prepare(`
        INSERT INTO organizers (name, email, password_hash)
        VALUES (?, ?, ?)
      `)

      const info = insertOrganizer.run(name, email, passwordHash)

      console.log('Organizer account created successfully.')
      console.log('Organizer ID:', info.lastInsertRowid)
      console.log('Email:', email)
    }
  }
} catch (error) {
  console.error('Organizer seeding failed:', error.message)
  process.exitCode = 1
} finally {
  db.close()
}
