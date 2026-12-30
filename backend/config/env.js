
const path = require('path')
const dotenv = require('dotenv')
const { z } = require('zod')

// Load the backend environment file.
dotenv.config({
  path: path.resolve(__dirname, '..', '.env'),
})

const envSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(5000),

  NODE_ENV: z
    .enum(['development', 'production', 'test'])
    .default('development'),

  FRONTEND_URL: z.string().url(),

  DATABASE_PATH: z.string().min(1),

  SESSION_SECRET: z.string().min(64),

  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.coerce.number().int().min(1).max(65535).optional(),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  SMTP_FROM: z.string().optional(),
})

const result = envSchema.safeParse(process.env)

if (!result.success) {
  console.error('Invalid backend environment configuration:')

  for (const issue of result.error.issues) {
    console.error(`- ${issue.path.join('.')}: ${issue.message}`)
  }

  process.exit(1)
}

module.exports = result.data
