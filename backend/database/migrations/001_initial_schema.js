
module.exports.up = (db) => {
  db.exec(`
    CREATE TABLE organizers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL COLLATE NOCASE UNIQUE,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      organizer_id INTEGER NOT NULL,

      title TEXT NOT NULL,
      description TEXT NOT NULL,
      venue TEXT NOT NULL,

      starts_at TEXT NOT NULL,
      timezone TEXT NOT NULL DEFAULT 'Asia/Kolkata',

      seating_mode TEXT NOT NULL
        CHECK (seating_mode IN ('standard', 'custom')),

      grid_rows INTEGER,
      seats_per_row INTEGER,

      status TEXT NOT NULL DEFAULT 'draft'
        CHECK (status IN ('draft', 'published', 'cancelled')),

      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

      FOREIGN KEY (organizer_id)
        REFERENCES organizers(id)
        ON DELETE RESTRICT,

      CHECK (
        (seating_mode = 'standard'
          AND grid_rows IS NULL
          AND seats_per_row IS NULL)
        OR
        (seating_mode = 'custom'
          AND grid_rows BETWEEN 1 AND 26
          AND seats_per_row BETWEEN 1 AND 24)
      )
    );

    CREATE INDEX idx_events_organizer
      ON events(organizer_id);

    CREATE INDEX idx_events_status_start
      ON events(status, starts_at);

    CREATE TABLE registrations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      event_id INTEGER NOT NULL,

      attendee_name TEXT NOT NULL,
      attendee_email TEXT NOT NULL COLLATE NOCASE,

      seat_count INTEGER NOT NULL
        CHECK (seat_count BETWEEN 1 AND 5),

      status TEXT NOT NULL DEFAULT 'active'
        CHECK (status IN ('active', 'cancelled')),

      cancellation_token_hash TEXT UNIQUE,

      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      cancelled_at TEXT,

      UNIQUE (id, event_id),

      FOREIGN KEY (event_id)
        REFERENCES events(id)
        ON DELETE RESTRICT
    );

    CREATE INDEX idx_registrations_event
      ON registrations(event_id);

    CREATE INDEX idx_registrations_email
      ON registrations(event_id, attendee_email);

    CREATE UNIQUE INDEX idx_one_active_registration_per_email
      ON registrations(event_id, attendee_email)
      WHERE status = 'active';

    CREATE TABLE booked_seats (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      event_id INTEGER NOT NULL,
      registration_id INTEGER NOT NULL,
      seat_label TEXT NOT NULL,

      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

      UNIQUE (event_id, seat_label),

      FOREIGN KEY (event_id)
        REFERENCES events(id)
        ON DELETE RESTRICT,

      FOREIGN KEY (registration_id, event_id)
        REFERENCES registrations(id, event_id)
        ON DELETE RESTRICT
    );

    CREATE INDEX idx_booked_seats_registration
      ON booked_seats(registration_id);

    CREATE TABLE sessions (
      sid TEXT PRIMARY KEY,
      sess TEXT NOT NULL,
      expired INTEGER NOT NULL
    );

    CREATE INDEX idx_sessions_expired
      ON sessions(expired);
  `)
}
