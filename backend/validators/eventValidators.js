const { z } = require('zod')

function isValidTimeZone(tz) {
  try {
    Intl.DateTimeFormat(undefined, { timeZone: tz })
    return true
  } catch {
    return false
  }
}

const timezoneSchema = z
  .string()
  .trim()
  .min(1, 'Timezone cannot be empty.')
  .refine(isValidTimeZone, { message: 'Invalid IANA timezone.' })

const startsAtSchema = z
  .string()
  .trim()
  .min(1, 'Start date/time is required.')
  .refine((val) => !Number.isNaN(Date.parse(val)), {
    message: 'Invalid start date/time format.',
  })
  .transform((val) => new Date(val).toISOString())

const createEventSchema = z
  .object({
    title: z.string().trim().min(1, 'Title is required.').max(200, 'Title must be at most 200 characters.'),
    description: z.string().trim().min(1, 'Description is required.').max(5000, 'Description must be at most 5000 characters.'),
    venue: z.string().trim().min(1, 'Venue is required.').max(300, 'Venue must be at most 300 characters.'),
    starts_at: startsAtSchema,
    timezone: timezoneSchema.optional().default('Asia/Kolkata'),
    seating_mode: z.enum(['standard', 'custom']),
    grid_rows: z.number().int().min(1).max(26).nullable().optional(),
    seats_per_row: z.number().int().min(1).max(24).nullable().optional(),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (data.seating_mode === 'standard') {
      if (data.grid_rows != null || data.seats_per_row != null) {
        ctx.addIssue({
          code: 'custom',
          message: 'grid_rows and seats_per_row must not be set for standard seating.',
          path: ['seating_mode'],
        })
      }
    } else if (data.seating_mode === 'custom') {
      if (data.grid_rows == null || data.seats_per_row == null) {
        ctx.addIssue({
          code: 'custom',
          message: 'grid_rows (1-26) and seats_per_row (1-24) are required for custom seating.',
          path: ['seating_mode'],
        })
      }
    }
  })

const updateEventSchema = z
  .object({
    title: z.string().trim().min(1, 'Title cannot be empty.').max(200, 'Title must be at most 200 characters.').optional(),
    description: z.string().trim().min(1, 'Description cannot be empty.').max(5000, 'Description must be at most 5000 characters.').optional(),
    venue: z.string().trim().min(1, 'Venue cannot be empty.').max(300, 'Venue must be at most 300 characters.').optional(),
    starts_at: startsAtSchema.optional(),
    timezone: timezoneSchema.optional(),
    grid_rows: z.number().int().min(1).max(26).optional(),
    seats_per_row: z.number().int().min(1).max(24).optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one updatable field must be provided.',
  })

const listPublicEventsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
})

function parseEventId(rawId) {
  const parsed = Number(rawId)
  if (!Number.isInteger(parsed) || parsed <= 0) {
    return null
  }
  return parsed
}

module.exports = {
  createEventSchema,
  updateEventSchema,
  listPublicEventsQuerySchema,
  parseEventId,
}
