# VENTRA — Event Management & Public Event APIs Documentation

Base URL: `http://localhost:5000/api/events`

## Business Rules
- **Authentication**: All organizer endpoints require an active `express-session` cookie (`ventra.sid`). State-changing organizer routes (`POST`, `PUT`, `PATCH`, `DELETE`) also enforce `requireTrustedOrigin`.
- **Ownership**: Organizers can only view, edit, publish, unpublish, cancel, or delete their own events.
- **Seating**:
  - `standard`: 10 rows (`A`–`J`), 12 seats per row (capacity `120`). Rows `A` and `B` are premium; `J1` and `J12` are accessible.
  - `custom`: `1–26` rows, `1–24` seats per row (max capacity `624`). Center aisle when `seats_per_row >= 8`.
  - Seating mode cannot be changed after creation. Custom grid cannot be changed after registrations exist.
- **Deletion vs Cancellation**: Events with no registrations can be permanently deleted (`DELETE`). Events with registrations must be cancelled (`PATCH /:id/cancel`).
- **Timezones**: Events are stored in UTC (`starts_at`), with `timezone` defaulting to `Asia/Kolkata`.

---

## Organizer Endpoints (Authenticated)

### 1. Create Event
- **Method & Path**: `POST /api/events`
- **Auth**: Required
- **Body**:
```json
{
  "title": "Tech Summit 2027",
  "description": "Annual technology conference",
  "venue": "Main Auditorium",
  "starts_at": "2027-06-15T10:00:00+05:30",
  "timezone": "Asia/Kolkata",
  "seating_mode": "standard"
}
```
- **Success (`201`)**:
```json
{
  "success": true,
  "message": "Event created successfully.",
  "event": { "id": 1, "status": "draft", "capacity": 120 }
}
```
- **Error (`400` / `401`)**: `{ "success": false, "message": "Title is required." }`

### 2. List Organizer's Events
- **Method & Path**: `GET /api/events/mine`
- **Auth**: Required
- **Success (`200`)**: `{ "success": true, "events": [...] }`

### 3. Get Single Organizer Event
- **Method & Path**: `GET /api/events/mine/:id`
- **Auth**: Required
- **Success (`200`)**: `{ "success": true, "event": { ... } }`
- **Error (`404`)**: `{ "success": false, "message": "Event not found." }`

### 4. Update Event
- **Method & Path**: `PUT /api/events/:id`
- **Auth**: Required
- **Body**: Any subset of `title`, `description`, `venue`, `starts_at`, `timezone`, `grid_rows`, `seats_per_row`.
- **Success (`200`)**: `{ "success": true, "message": "Event updated successfully.", "event": { ... } }`
- **Error (`400` / `404` / `409`)**: `{ "success": false, "message": "Seating configuration cannot be changed after registrations exist." }`

### 5. Publish Event
- **Method & Path**: `PATCH /api/events/:id/publish`
- **Auth**: Required
- **Success (`200`)**: `{ "success": true, "message": "Event published successfully.", "event": { ... } }`
- **Error (`400` / `409`)**: `{ "success": false, "message": "Only draft events can be published." }`

### 6. Unpublish Event
- **Method & Path**: `PATCH /api/events/:id/unpublish`
- **Auth**: Required
- **Success (`200`)**: `{ "success": true, "message": "Event unpublished successfully.", "event": { ... } }`
- **Error (`409`)**: `{ "success": false, "message": "Cannot unpublish an event that already has registrations." }`

### 7. Cancel Event
- **Method & Path**: `PATCH /api/events/:id/cancel`
- **Auth**: Required
- **Success (`200`)**: `{ "success": true, "message": "Event cancelled successfully.", "event": { ... } }`

### 8. Delete Event
- **Method & Path**: `DELETE /api/events/:id`
- **Auth**: Required
- **Success (`200`)**: `{ "success": true, "message": "Event deleted successfully." }`
- **Error (`409`)**: `{ "success": false, "message": "Cannot permanently delete an event with existing registrations. Cancel the event instead." }`

---

## Public Endpoints (No Auth Required)

### 9. List Published Events
- **Method & Path**: `GET /api/events?page=1&limit=12`
- **Query Params**: `page` (default `1`), `limit` (default `12`, max `50`)
- **Success (`200`)**:
```json
{
  "success": true,
  "events": [...],
  "pagination": { "page": 1, "limit": 12, "total": 1, "total_pages": 1 }
}
```

### 10. Get Published Event Details
- **Method & Path**: `GET /api/events/:id`
- **Success (`200`)**: `{ "success": true, "event": { ..., "seating_config": { ... } } }`
- **Error (`404`)**: `{ "success": false, "message": "Event not found." }`

### 11. Get Public Seat Availability
- **Method & Path**: `GET /api/events/:id/seats`
- **Success (`200`)**:
```json
{
  "success": true,
  "event_id": 1,
  "seating_config": { ... },
  "capacity": 120,
  "booked_count": 2,
  "available_count": 118,
  "booked_seats": ["A1", "A2"],
  "available_seats": ["A3", "..."]
}
```
