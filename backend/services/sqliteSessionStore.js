
const session = require('express-session')
const db = require('../database/connection')

class SQLiteSessionStore extends session.Store {
  constructor() {
    super()

    this.getSession = db.prepare(`
      SELECT sess, expired
      FROM sessions
      WHERE sid = ?
    `)

    this.insertSession = db.prepare(`
      INSERT INTO sessions (sid, sess, expired)
      VALUES (?, ?, ?)
      ON CONFLICT(sid)
      DO UPDATE SET
        sess = excluded.sess,
        expired = excluded.expired
    `)

    this.deleteSession = db.prepare(`
      DELETE FROM sessions WHERE sid = ?
    `)

    this.updateExpiry = db.prepare(`
      UPDATE sessions
      SET expired = ?
      WHERE sid = ?
    `)

    this.deleteExpired = db.prepare(`
      DELETE FROM sessions WHERE expired <= ?
    `)
  }

  getExpiry(sess) {
    const expires = sess.cookie?.expires

    if (expires) {
      return new Date(expires).getTime()
    }

    return Date.now() + (sess.cookie?.maxAge || 86400000)
  }

  get(sid, callback) {
    try {
      const row = this.getSession.get(sid)

      if (!row) return callback(null, null)

      if (row.expired <= Date.now()) {
        this.deleteSession.run(sid)
        return callback(null, null)
      }

      callback(null, JSON.parse(row.sess))
    } catch (error) {
      callback(error)
    }
  }

  set(sid, sess, callback = () => {}) {
    try {
      this.deleteExpired.run(Date.now())

      this.insertSession.run(
        sid,
        JSON.stringify(sess),
        this.getExpiry(sess)
      )

      callback(null)
    } catch (error) {
      callback(error)
    }
  }

  destroy(sid, callback = () => {}) {
    try {
      this.deleteSession.run(sid)
      callback(null)
    } catch (error) {
      callback(error)
    }
  }

  touch(sid, sess, callback = () => {}) {
    try {
      this.updateExpiry.run(this.getExpiry(sess), sid)
      callback(null)
    } catch (error) {
      callback(error)
    }
  }
}

module.exports = SQLiteSessionStore
