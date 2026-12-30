# VENTRA — Event Management & Public Event APIs Implementation Plan

## Phase A: Project Inspection
- [x] Inspect existing backend structure (`server.js`, `config/env.js`, `database/connection.js`, `database/migrations/001_initial_schema.js`)
- [x] Inspect existing auth routes, controllers, and middleware (`requireOrganizer.js`, `requireTrustedOrigin`)
- [x] Inspect `backend/package.json` (Express 5, better-sqlite3, Zod v4, express-session, express-rate-limit)
- [x] Inspect `frontend/src/services/api.js` and Git status

## Phase B: Organizer Event Management APIs
- [x] Create `backend/middleware/requireTrustedOrigin.js` (shared CSRF/origin check)
- [x] Create `backend/validators/eventValidators.js` (Zod schemas for create, update, pagination, ID params)
- [x] Create `backend/services/eventService.js` (seating capacity/label helpers, organizer CRUD, publish/unpublish/cancel/delete)
- [x] Create `backend/controllers/eventController.js`
- [x] Create `backend/routes/eventRoutes.js`
- [x] Register `/api/events` in `backend/server.js`

## Phase C: Public Event APIs
- [x] Implement `GET /api/events` (published only, pagination, real capacity/booked/available counts)
- [x] Implement `GET /api/events/:id` (published only, 404 otherwise, seating config + availability)
- [x] Implement `GET /api/events/:id/seats` (booked/available seat labels, standard premium/accessible metadata)

## Phase D: Testing
- [x] Write and run automated API test suite covering all 26 scenarios (auth/ownership, event CRUD, state transitions, public APIs, edge cases)
- [x] Verify existing auth (`/api/auth/login`, `/api/auth/me`, `/api/auth/logout`) and health check still work

## Phase E: Documentation & Final Report
- [x] Create `backend/docs/EVENT_API_DOCUMENTATION.md`
- [x] Update `TASKS_EVENT_APIS.md` with completed items
- [x] Provide final verification report
