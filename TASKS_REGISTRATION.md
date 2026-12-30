# VENTRA — Phase 2: Attendee Registration & Transactional Seat Booking Plan

## Step 0: Inspection
- [x] Inspected `001_initial_schema.js` (`registrations` and `booked_seats` tables, partial unique index `idx_one_active_registration_per_email`, `UNIQUE(event_id, seat_label)`)
- [x] Inspected `eventService.js`, `eventValidators.js`, `eventRoutes.js`, `server.js`

## Step 1: Migration & Validation
- [ ] Add `backend/database/migrations/002_add_registration_access_token.js` (`access_token_hash TEXT UNIQUE` on `registrations`) and run migration
- [ ] Create `backend/validators/registrationValidators.js` (Zod schema for `attendee_name`, `attendee_email`, `seats` 1–5 unique uppercase labels, `.strict()`)

## Step 2–4 & 6: Transactional Registration Service
- [ ] Create `backend/services/registrationService.js`
  - `db.transaction(...).immediate()` for atomic registration + seat booking
  - Re-check event existence, `status === 'published'`, `starts_at > now` inside transaction
  - Validate seat labels against `generateSeatLabels(event)`
  - Generate `rawCancellationToken` (SHA-256 stored in `cancellation_token_hash`, raw returned only in internal/service layer for Phase 3 email)
  - Generate `rawAccessToken` (SHA-256 stored in `access_token_hash`, returned in `201` response)
  - Handle SQLite `UNIQUE` constraint conflicts (`409`)

## Step 5: Registration Retrieval & Routes
- [ ] Implement `GET /api/registrations/:id` (requires valid `access_token` via `Authorization: Bearer <token>` / `x-access-token` / `?token=` OR authenticated event owner)
- [ ] Create `backend/controllers/registrationController.js` and `backend/routes/registrationRoutes.js`
- [ ] Mount `POST /api/events/:id/register` and `GET /api/registrations/:id` in `server.js`

## Step 7: Testing
- [ ] Create and run `backend/scripts/test_registration.js` covering all transactional, validation, seating, and access-control scenarios
