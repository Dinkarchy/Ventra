const assert = require('node:assert/strict')
const { spawn } = require('node:child_process')
const path = require('node:path')
const bcrypt = require('bcrypt')

const backendDir = path.resolve(__dirname, '..')
const db = require(path.join(backendDir, 'database/connection'))

const PORT = 5056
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

async function request(method, urlPath, { body, cookie, headers = {} } = {}) {
  const reqHeaders = { ...headers }
  if (body !== undefined) reqHeaders['Content-Type'] = 'application/json'
  if (cookie) reqHeaders.Cookie = cookie

  const res = await fetch(`${BASE_URL}${urlPath}`, {
    method,
    headers: reqHeaders,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })

  let data = null
  try {
    data = await res.json()
  } catch {
    data = null
  }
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

    const hash = await bcrypt.hash('RegTest123!', 10)
    const org1Email = `reg_org1_${Date.now()}@ventra.test`
    const org2Email = `reg_org2_${Date.now()}@ventra.test`

    const org1Id = db
      .prepare('INSERT INTO organizers (name, email, password_hash) VALUES (?, ?, ?)')
      .run('Reg Org 1', org1Email, hash).lastInsertRowid
    const org2Id = db
      .prepare('INSERT INTO organizers (name, email, password_hash) VALUES (?, ?, ?)')
      .run('Reg Org 2', org2Email, hash).lastInsertRowid
    createdOrganizerIds.push(org1Id, org2Id)

    const login1 = await request('POST', '/api/auth/login', {
      body: { email: org1Email, password: 'RegTest123!' },
    })
    const cookie1 = login1.headers.get('set-cookie').split(';')[0]

    const login2 = await request('POST', '/api/auth/login', {
      body: { email: org2Email, password: 'RegTest123!' },
    })
    const cookie2 = login2.headers.get('set-cookie').split(';')[0]

    // Create standard published event
    const stdRes = await request('POST', '/api/events', {
      cookie: cookie1,
      body: {
        title: 'Standard Event',
        description: 'Standard seating test',
        venue: 'Hall A',
        starts_at: '2027-09-01T10:00:00Z',
        seating_mode: 'standard',
      },
    })
    const stdEventId = stdRes.data.event.id
    createdEventIds.push(stdEventId)
    await request('PATCH', `/api/events/${stdEventId}/publish`, { cookie: cookie1 })

    // Create custom published event (3x4 = 12 seats)
    const custRes = await request('POST', '/api/events', {
      cookie: cookie1,
      body: {
        title: 'Custom Event',
        description: 'Custom 3x4 test',
        venue: 'Room B',
        starts_at: '2027-09-02T10:00:00Z',
        seating_mode: 'custom',
        grid_rows: 3,
        seats_per_row: 4,
      },
    })
    const custEventId = custRes.data.event.id
    createdEventIds.push(custEventId)
    await request('PATCH', `/api/events/${custEventId}/publish`, { cookie: cookie1 })

    // Create draft event
    const draftRes = await request('POST', '/api/events', {
      cookie: cookie1,
      body: {
        title: 'Draft Event',
        description: 'Not published',
        venue: 'Room C',
        starts_at: '2027-09-03T10:00:00Z',
        seating_mode: 'standard',
      },
    })
    const draftEventId = draftRes.data.event.id
    createdEventIds.push(draftEventId)

    await test('1. Validation rejects invalid inputs and unexpected fields', async () => {
      const bad1 = await request('POST', `/api/events/${stdEventId}/register`, {
        body: { attendee_name: '', attendee_email: 'bad', seats: [] },
      })
      assert.equal(bad1.status, 400)

      const bad2 = await request('POST', `/api/events/${stdEventId}/register`, {
        body: {
          attendee_name: 'Rahul',
          attendee_email: 'rahul@example.com',
          seats: ['A1', 'A1'],
        },
      })
      assert.equal(bad2.status, 400)

      const bad3 = await request('POST', `/api/events/${stdEventId}/register`, {
        body: {
          attendee_name: 'Rahul',
          attendee_email: 'rahul@example.com',
          seats: ['A1'],
          status: 'active',
        },
      })
      assert.equal(bad3.status, 400)
    })

    await test('2. Rejects draft and non-existent events', async () => {
      const r1 = await request('POST', `/api/events/${draftEventId}/register`, {
        body: { attendee_name: 'A', attendee_email: 'a@example.com', seats: ['A1'] },
      })
      assert.equal(r1.status, 400)

      const r2 = await request('POST', '/api/events/999999/register', {
        body: { attendee_name: 'A', attendee_email: 'a@example.com', seats: ['A1'] },
      })
      assert.equal(r2.status, 404)
    })

    await test('3. Seating validation for standard and custom events', async () => {
      const badStd = await request('POST', `/api/events/${stdEventId}/register`, {
        body: { attendee_name: 'A', attendee_email: 'a@example.com', seats: ['K1'] },
      })
      assert.equal(badStd.status, 400)

      const badCust = await request('POST', `/api/events/${custEventId}/register`, {
        body: { attendee_name: 'A', attendee_email: 'a@example.com', seats: ['D1'] },
      })
      assert.equal(badCust.status, 400)

      const okCust = await request('POST', `/api/events/${custEventId}/register`, {
        body: { attendee_name: 'A', attendee_email: 'a@example.com', seats: ['C4'] },
      })
      assert.equal(okCust.status, 201)
    })

    let regId = null
    let accessToken = null

    await test('4. Successful registration returns 201 + access_token and no hashes', async () => {
      const res = await request('POST', `/api/events/${stdEventId}/register`, {
        body: {
          attendee_name: 'Rahul Sharma',
          attendee_email: '  RAHUL@Example.com ',
          seats: ['A1', 'A2'],
        },
      })
      assert.equal(res.status, 201)
      assert.equal(res.data.success, true)
      assert.equal(res.data.registration.attendee_email, 'rahul@example.com')
      assert.equal(res.data.registration.seat_count, 2)
      assert.ok(res.data.access_token)
      const raw = JSON.stringify(res.data)
      assert.ok(!raw.includes('cancellation_token'))
      assert.ok(!raw.includes('access_token_hash'))
      regId = res.data.registration.id
      accessToken = res.data.access_token
    })

    await test('5. Duplicate email for same event returns 409', async () => {
      const res = await request('POST', `/api/events/${stdEventId}/register`, {
        body: {
          attendee_name: 'Rahul Again',
          attendee_email: 'rahul@example.com',
          seats: ['B1'],
        },
      })
      assert.equal(res.status, 409)
    })

    await test('6. Partial seat conflict rolls back atomically (no partial booking)', async () => {
      const res = await request('POST', `/api/events/${stdEventId}/register`, {
        body: {
          attendee_name: 'Priya',
          attendee_email: 'priya@example.com',
          seats: ['A2', 'A3'],
        },
      })
      assert.equal(res.status, 409)

      // Verify A3 was NOT booked
      const seatsRes = await request('GET', `/api/events/${stdEventId}/seats`)
      assert.ok(!seatsRes.data.booked_seats.includes('A3'))
    })

    await test('7. Concurrent booking of same seat allows only one 201 and one 409', async () => {
      const [r1, r2] = await Promise.all([
        request('POST', `/api/events/${stdEventId}/register`, {
          body: { attendee_name: 'User1', attendee_email: 'u1@example.com', seats: ['C1'] },
        }),
        request('POST', `/api/events/${stdEventId}/register`, {
          body: { attendee_name: 'User2', attendee_email: 'u2@example.com', seats: ['C1'] },
        }),
      ])
      const statuses = [r1.status, r2.status].sort()
      assert.deepEqual(statuses, [201, 409])
    })

    await test('8. Registration retrieval access control (token & organizer)', async () => {
      const noAuth = await request('GET', `/api/registrations/${regId}`)
      assert.equal(noAuth.status, 401)

      const badToken = await request('GET', `/api/registrations/${regId}`, {
        headers: { Authorization: 'Bearer wrongtoken' },
      })
      assert.equal(badToken.status, 403)

      const okToken = await request('GET', `/api/registrations/${regId}`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      })
      assert.equal(okToken.status, 200)
      assert.deepEqual(okToken.data.registration.seats, ['A1', 'A2'])

      const okOwner = await request('GET', `/api/registrations/${regId}`, { cookie: cookie1 })
      assert.equal(okOwner.status, 200)

      const otherOrg = await request('GET', `/api/registrations/${regId}`, { cookie: cookie2 })
      assert.equal(otherOrg.status, 403)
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
