const { z } = require('zod')

const seatLabelSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z]([1-9]|1[0-9]|2[0-4])$/, 'Invalid seat label format.')

const registerEventSchema = z
  .object({
    attendee_name: z
      .string()
      .trim()
      .min(1, 'Attendee name is required.')
      .max(120, 'Attendee name must be at most 120 characters.'),
    attendee_email: z
      .string()
      .trim()
      .toLowerCase()
      .email('Valid attendee email is required.')
      .max(254, 'Attendee email is too long.'),
    seats: z
      .array(seatLabelSchema)
      .min(1, 'At least 1 seat must be selected.')
      .max(5, 'You can book at most 5 seats per registration.')
      .refine((seats) => new Set(seats).size === seats.length, {
        message: 'Duplicate seats are not allowed in the same registration.',
      }),
  })
  .strict()

function parseRegistrationId(rawId) {
  const parsed = Number(rawId)
  if (!Number.isInteger(parsed) || parsed <= 0) {
    return null
  }
  return parsed
}

const cancelRegistrationSchema = z
  .object({
    token: z.string().trim().min(32, 'Invalid cancellation token.').max(256, 'Invalid cancellation token.'),
  })
  .strict()

const listEventRegistrationsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  status: z.enum(['active', 'cancelled', 'all']).default('all'),
})

module.exports = {
  registerEventSchema,
  cancelRegistrationSchema,
  listEventRegistrationsQuerySchema,
  parseRegistrationId,
}
