# VENTRA — Where Experiences Begin

VENTRA is a full-stack Event Registration and Seat Booking Portal built for managing college and community events with real-time seat availability, atomic SQLite transactions, email confirmations, and organizer attendee management.

---

## 1. Problem Statement
Managing campus and community events often relies on disconnected spreadsheets and forms, leading to double-booked seats, manual attendee tracking, and no self-service cancellation. VENTRA solves this with a single-source-of-truth SQLite database, transactional seat locking, and a dedicated organizer dashboard.

## 2. Project Objectives
- Provide an authenticated organizer workspace to create, edit, publish, unpublish, cancel, and delete events.
- Offer a public event discovery portal with live seat availability for both standard (120-seat) and custom (up to 624-seat) layouts.
- Guarantee zero double-bookings using SQLite `IMMEDIATE` transactions.
- Automate confirmation emails with single-use SHA-256 hashed cancellation tokens.
- Enable organizer attendee management with pagination, status filtering, and formula-safe CSV export.

## 3. Main Features
- **Organizer Authentication**: Session-based authentication (`express-session` + `SQLiteSessionStore` + `bcrypt`).
- **Event Management**: Draft, published, and cancelled lifecycle; standard (10×12) and custom (1–26 × 1–24) seating grids.
- **Transactional Seat Booking**: Atomic registration + seat reservation (1–5 seats per registration, 1 active registration per email per event).
- **Email Confirmation**: Nodemailer integration with `sent`, `simulated`, and `failed` delivery status reporting.
- **Self-Service Cancellation**: Single-use token cancellation that releases booked seats (blocked after event start).
- **Attendee Management & CSV Export**: Paginated, status-filtered registration list and formula-injection-safe CSV download.

## 4. Technology Stack
- **Frontend**: React.js, Vite, Tailwind CSS v4, React Router, Axios, Lucide React
- **Backend**: Node.js, Express.js 5, Zod, bcrypt, express-session, Nodemailer, express-rate-limit
- **Database**: SQLite, `better-sqlite3`, versioned database migrations
- **Development**: Visual Studio Code, npm, Git, GitHub

## 5. Application Workflow
```text
Organizer Authentication
  → Event Creation (Draft)
  → Event Publishing
  → Public Event Discovery
  → Event Details & Live Seat Map
  → Seat Selection (1–5 seats)
  → Registration & Backend Validation
  → Transactional Database Booking (IMMEDIATE)
  → Email Confirmation (with Cancellation Token)
  → Organizer Attendee Management
  → CSV Export / Self-Service Cancellation
```

## 6. Architecture & Folder Structure
```text
Ventra/
├── backend/
│   ├── config/          # Environment validation (Zod)
│   ├── controllers/     # Request handlers (auth, event, registration)
│   ├── database/        # SQLite connection, WAL mode, migrations
│   ├── docs/            # Backend API documentation
│   ├── middleware/      # requireOrganizer, requireTrustedOrigin
│   ├── routes/          # Express 5 route definitions
│   ├── scripts/         # Seeders and automated test suites
│   ├── services/        # Business logic, SQLite transactions, email
│   ├── validators/      # Zod request/query schemas
│   └── server.js        # Express app entrypoint (port 5000)
├── frontend/
│   ├── docs/            # Phase 4 integration report
│   ├── src/
│   │   ├── components/  # Reusable UI & ProtectedRoute
│   │   ├── context/     # AuthContext
│   │   ├── pages/       # Home, Login, Dashboard, EventDetails, CancelRegistration
│   │   └── services/    # Axios API clients (/api proxy)
│   └── vite.config.js   # Vite dev server (port 5173) + /api proxy
├── .gitignore
└── README.md
```

## 7. Installation & Setup

### Backend Setup
```bash
cd backend
npm install
cp .env.example .env
# Edit .env with a 64+ character SESSION_SECRET
node database/migrate.js
node scripts/seedOrganizer.js
npm run dev
```

### Frontend Setup
```bash
cd frontend
npm install
npm run dev
```

### Environment Configuration (`backend/.env`)
See `backend/.env.example` for required variables (`PORT`, `NODE_ENV`, `FRONTEND_URL`, `DATABASE_PATH`, `SESSION_SECRET`) and optional SMTP variables (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`). When SMTP is omitted, Nodemailer runs in `jsonTransport` simulation mode.

## 8. Database & Migrations
Migrations are located in `backend/database/migrations/` and tracked in `schema_migrations`:
- `001_initial_schema.js`: `organizers`, `events`, `registrations`, `booked_seats`, `sessions`
- `002_add_registration_access_token.js`: `access_token_hash` on `registrations`

## 9. API Overview
- **Auth**: `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`
- **Organizer Events**: `GET /api/events/mine`, `POST /api/events`, `PUT /api/events/:id`, `PATCH /api/events/:id/publish|unpublish|cancel`, `DELETE /api/events/:id`
- **Public Events & Seats**: `GET /api/events`, `GET /api/events/:id`, `GET /api/events/:id/seats`
- **Registrations**: `POST /api/events/:id/register`, `GET /api/registrations/:id`, `POST /api/registrations/cancel`
- **Attendee Management**: `GET /api/events/:id/registrations`, `GET /api/events/:id/registrations/export`

## 10. Testing Instructions
```bash
node backend/scripts/test_registration.js
node backend/scripts/test_phase3.js
npm --prefix frontend run build
```

## 11. Security Features
- `express-session` with SQLite-backed store (`httpOnly`, `sameSite: 'lax'`)
- `requireTrustedOrigin` CSRF/origin check on state-changing authenticated routes
- SHA-256 hashed access & cancellation tokens with `crypto.timingSafeEqual`
- Parameterized SQLite queries and Zod `.strict()` input validation
- CSV formula-injection sanitization (`=`, `+`, `-`, `@`, `\t`, `\r`)

## 12. Future Improvements
- Real-time WebSocket seat updates
- QR code ticket generation
- Automated end-to-end Playwright browser tests

## 13. Student & Project Details
- **Student Name:** Dinkar Choudhary
- **Roll Number:** 2500321540059
- **Section:** CSE-DS B
- **Project:** VENTRA — Where Experiences Begin
