module.exports.up = (db) => {
  db.exec(`
    ALTER TABLE registrations
    ADD COLUMN access_token_hash TEXT;

    CREATE UNIQUE INDEX idx_registrations_access_token_hash
      ON registrations(access_token_hash)
      WHERE access_token_hash IS NOT NULL;
  `)
}
