
const db = require('./connection')

try {
  const result = db.prepare('SELECT sqlite_version() AS version').get()

  console.log('SQLite connection successful!')
  console.log('SQLite version:', result.version)

  console.log('Foreign keys:', db.pragma('foreign_keys', { simple: true }))
  console.log('Journal mode:', db.pragma('journal_mode', { simple: true }))
} catch (error) {
  console.error('Database connection failed:', error.message)
  process.exitCode = 1
} finally {
  db.close()
}
