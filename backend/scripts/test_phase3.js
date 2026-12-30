const assert = require('node:assert/strict')
const { spawn } = require('node:child_process')
const crypto = require('node:crypto')
const path = require('node:path')
const bcrypt = require('bcrypt')

const backendDir = path.resolve(__dirname, '..')
const db = require(path.join(backendDir, 'database/connection'))
const emailService = require(path.join(backendDir, 'services/emailService'))

const PORT = 5057
const BASE_URL = `http://localhost:${PORT}`

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

async function waitForServer() {
  for (let i = 0; i < 30; i += 1) {
    try {
      const res = await fetch(`${BASE_URL}/api/health`)
      if (res.ok) return
    } catch {
      // retry
    }
    await sleep(200)
  }
  throw new Error('Test server did not start in time.')
}

async function request(method, urlPath, { body, cookie } = {}) {
  const headers = {}
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (cookie) headers.Cookie = cookie

  const res = await fetch(`${BASE_URL}${urlPath}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })

  const contentType = res.headers.get('content-type') || ''
  const data = contentType.includes('application/json') ? await res.json() : await res.text()
  return { status: res.status, headers: res.headers, data }
}

async function runTests() {
  const serverProc = spawn('node', ['server.js'], {
    cwd: backendDir,
    env: { ...process.env, PORT: String(PORT) },
    stdio: 'pipe',
  })

  const createdEventIds = []
  const createdOrganizerIds = []
  let passed = 0
  let failed = 0

  async function test(name, fn) {
    try {
      await fn()
      console.log(`PASS: ${name}`)
      passed += 1
    } catch (err) {
      console.error(`FAIL: ${name} -> ${err.message}`)
      failed += 1
    }
  }

  try {
    await waitForServer()

    const hash = await bcrypt.hash('Phase3Test123!', 10)
    const org1Email = `p3_org1_${Date.now()}@ventra.test`
    const org2Email = `p3_org2_${Date.now()}@ventra.test`

    const org1Id = db
      .prepare('INSERT INTO organizers (name, email, password_hash) VALUES (?, ?, ?)')
      .run('P3 Org 1', org1Email, hash).lastInsertRowid
    const org2Id = db
      .prepare('INSERT INTO organizers (name, email, password_hash) VALUES (?, ?, ?)')
      .run('P3 Org 2', org2Email, hash).lastInsertRowid
    createdOrganizerIds.push(org1Id, org2Id)

    const login1 = await request('POST', '/api/auth/login', {
      body: { email: org1Email, password: 'Phase3Test123!' },
    })
    const cookie1 = login1.headers.get('set-cookie').split(';')[0]

    const login2 = await request('POST', '/api/auth/login', {
      body: { email: org2Email, password: 'Phase3Test123!' },
    })
    const cookie2 = login2.headers.get('set-cookie').split(';')[0]

    const evtRes = await request('POST', '/api/events', {
      cookie: cookie1,
      body: {
        title: 'Phase 3 Event',
        description: 'Testing Phase 3',
        venue: 'Main Hall',
        starts_at: '2027-10-01T10:00:00Z',
        seating_mode: 'standard',
      },
    })
    const eventId = evtRes.data.event.id
    createdEventIds.push(eventId)
    await request('PATCH', `/api/events/${eventId}/publish`, { cookie: cookie1 })

    // Register via API (also exercises emailService)
    const regRes = await request('POST', `/api/events/${eventId}/register`, {
      body: {
        attendee_name: '=FormulaUser',
        attendee_email: 'formula@example.com',
        seats: ['A1', 'A2'],
      },
    })
    assert.equal(regRes.status, 201)
    assert.equal(regRes.data.email_status, 'simulated')
    const accessToken = regRes.data.access_token

    // Insert a known cancellation token for testing cancellation endpoint
    const rawCancelToken = crypto.randomBytes(32).toString('hex')
    const cancelHash = crypto.createHash('sha256').update(rawCancelToken).digest('hex')
    db.prepare('UPDATE registrations SET cancellation_token_hash = ? WHERE id = ?').run(
      cancelHash,
      regRes.data.registration.id
    )

    await test('1. Organizer attendee list requires auth and ownership', async () => {
      const unauth = await request('GET', `/api/events/${eventId}/registrations`)
      assert.equal(unauth.status, 401)

      const other = await request('GET', `/api/events/${eventId}/registrations`, { cookie: cookie2 })
      assert.equal(other.status, 404)

      const ok = await request('GET', `/api/events/${eventId}/registrations`, { cookie: cookie1 })
      assert.equal(ok.status, 200)
      assert.equal(ok.data.registrations.length, 1)
      assert.deepEqual(ok.data.registrations[0].seats, ['A1', 'A2'])
      const raw = JSON.stringify(ok.data)
      assert.ok(!raw.includes('cancellation_token_hash'))
      assert.ok(!raw.includes('access_token_hash'))
    })

    await test('2. CSV export returns sanitized CSV with proper headers', async () => {
      const other = await request('GET', `/api/events/${eventId}/registrations/export`, {
        cookie: cookie2,
      })
      assert.equal(other.status, 404)

      const ok = await request('GET', `/api/events/${eventId}/registrations/export`, {
        cookie: cookie1,
      })
      assert.equal(ok.status, 200)
      assert.ok(ok.headers.get('content-type').includes('text/csv'))
      assert.ok(ok.headers.get('content-disposition').includes(`event-${eventId}-registrations.csv`))
      assert.ok(ok.data.includes('"' + "'=FormulaUser" + '"'))
    })

    await test('3. Cancellation rejects invalid token and access_token', async () => {
      const bad = await request('POST', '/api/registrations/cancel', { body: { token: 'short' } })
      assert.equal(bad.status, 400)

      const accessAsCancel = await request('POST', '/api/registrations/cancel', {
        body: { token: accessToken },
      })
      assert.equal(accessAsCancel.status, 404)
    })

    await test('4. Cancellation releases seats and rejects repeat cancellation', async () => {
      const ok = await request('POST', '/api/registrations/cancel', {
        body: { token: rawCancelToken },
      })
      assert.equal(ok.status, 200)
      assert.equal(ok.data.registration.status, 'cancelled')

      const repeat = await request('POST', '/api/registrations/cancel', {
        body: { token: rawCancelToken },
      })
      assert.equal(repeat.status, 409)

      // Seats A1, A2 are now available again
      const rebook = await request('POST', `/api/events/${eventId}/register`, {
        body: {
          attendee_name: 'New Attendee',
          attendee_email: 'new@example.com',
          seats: ['A1', 'A2'],
        },
      })
      assert.equal(rebook.status, 201)
    })

    await test('5. Event start comparison rejects past and current-time cancellations', async () => {
      const reg2 = await request('POST', `/api/events/${eventId}/register`, {
        body: { attendee_name: 'Time Test', attendee_email: 'time@example.com', seats: ['B1'] },
      })
      assert.equal(reg2.status, 201)
      const tok = crypto.randomBytes(32).toString('hex')
      const tokHash = crypto.createHash('sha256').update(tok).digest('hex')
      db.prepare('UPDATE registrations SET cancellation_token_hash = ? WHERE id = ?').run(
        tokHash,
        reg2.data.registration.id
      )

      // Past start time
      db.prepare('UPDATE events SET starts_at = ? WHERE id = ?').run(
        new Date(Date.now() - 60_000).toISOString(),
        eventId
      )
      const pastRes = await request('POST', '/api/registrations/cancel', { body: { token: tok } })
      assert.equal(pastRes.status, 400)

      // Current start time (<= now)
      db.prepare('UPDATE events SET starts_at = ? WHERE id = ?').run(
        new Date(Date.now()).toISOString(),
        eventId
      )
      const nowRes = await request('POST', '/api/registrations/cancel', { body: { token: tok } })
      assert.equal(nowRes.status, 400)

      // Restore future start time
      db.prepare('UPDATE events SET starts_at = ? WHERE id = ?').run('2027-10-01T10:00:00Z', eventId)
    })

    await test('6. Email service reports simulated, sent, and failed without throwing', async () => {
      const payload = {
        to: 'test@example.com',
        attendeeName: 'Test',
        eventTitle: 'Evt',
        eventVenue: 'Hall',
        eventStartsAt: '2027-10-01T10:00:00Z',
        seats: ['A1'],
        cancellationToken: 'tok123',
      }

      emailService.setTransporterForTest({ sendMail: async () => ({}) }, true)
      assert.equal(await emailService.sendRegistrationConfirmation(payload), 'sent')

      emailService.setTransporterForTest({ sendMail: async () => ({}) }, false)
      assert.equal(await emailService.sendRegistrationConfirmation(payload), 'simulated')

      emailService.setTransporterForTest(
        {
          sendMail: async () => {
            throw new Error('SMTP down')
          },
        },
        true
      )
      assert.equal(await emailService.sendRegistrationConfirmation(payload), 'failed')
    })

    await test('7. Attendee list supports pagination and status filtering', async () => {
      const activeRes = await request(
        'GET',
        `/api/events/${eventId}/registrations?page=1&limit=1&status=active`,
        { cookie: cookie1 }
      )
      assert.equal(activeRes.status, 200)
      assert.equal(activeRes.data.registrations.length, 1)
      assert.equal(activeRes.data.pagination.limit, 1)
      assert.ok(activeRes.data.pagination.total >= 1)

      const cancelledRes = await request(
        'GET',
        `/api/events/${eventId}/registrations?status=cancelled`,
        { cookie: cookie1 }
      )
      assert.equal(cancelledRes.status, 200)
      assert.equal(cancelledRes.data.registrations.length, 1)
      assert.equal(cancelledRes.data.registrations[0].status, 'cancelled')
    })

    console.log(`\nSummary: ${passed} passed, ${failed} failed`)
    if (failed > 0) process.exitCode = 1
  } finally {
    serverProc.kill()
    for (const eventId of createdEventIds) {
      db.prepare('DELETE FROM booked_seats WHERE event_id = ?').run(eventId)
      db.prepare('DELETE FROM registrations WHERE event_id = ?').run(eventId)
      db.prepare('DELETE FROM events WHERE id = ?').run(eventId)
    }
    for (const orgId of createdOrganizerIds) {
      db.prepare('DELETE FROM organizers WHERE id = ?').run(orgId)
    }
  }
}

runTests().catch((err) => {
  console.error(err)
  process.exit(1)
})
