
const Database = require('better-sqlite3')
const path = require('path')
const fs = require('fs')
const env = require('../config/env')

const resolvedDatabasePath = path.resolve(
  __dirname,
  '..',
  env.DATABASE_PATH
)

const databaseDirectory = path.dirname(resolvedDatabasePath)

if (!fs.existsSync(databaseDirectory)) {
  fs.mkdirSync(databaseDirectory, { recursive: true })
}

const db = new Database(resolvedDatabasePath)

db.pragma('foreign_keys = ON')
db.pragma('journal_mode = WAL')
db.pragma('busy_timeout = 5000')

module.exports = db
