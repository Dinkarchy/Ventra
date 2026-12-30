
const fs = require('fs')
const path = require('path')
const db = require('./connection')

const migrationsDirectory = path.join(__dirname, 'migrations')

function runMigrations() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      migration_name TEXT NOT NULL UNIQUE,
      applied_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `)

  const migrationFiles = fs
    .readdirSync(migrationsDirectory)
    .filter(file => /^\d+.*\.js$/.test(file))
    .sort()

  for (const file of migrationFiles) {
    const alreadyApplied = db.prepare(
      'SELECT id FROM schema_migrations WHERE migration_name = ?'
    ).get(file)

    if (alreadyApplied) {
      console.log(`Already applied: ${file}`)
      continue
    }

    const migration = require(path.join(migrationsDirectory, file))

    if (typeof migration.up !== 'function') {
      throw new Error(`Migration ${file} must export an up(db) function.`)
    }

    db.transaction(() => {
      migration.up(db)

      db.prepare(
        'INSERT INTO schema_migrations (migration_name) VALUES (?)'
      ).run(file)
    })()

    console.log(`Applied migration: ${file}`)
  }

  console.log('Database migrations completed.')
}

try {
  runMigrations()
} catch (error) {
  console.error('Migration failed:', error)
  process.exitCode = 1
} finally {
  db.close()
}
