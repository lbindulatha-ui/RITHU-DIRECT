process.env.NODE_ENV = 'test'
process.env.JWT_SECRET = 'test-only-secret-with-more-than-thirty-two-bytes'
process.env.CORS_ORIGIN = 'http://localhost:5173'

const assert = require('node:assert/strict')
const jwt = require('jsonwebtoken')
const { test } = require('node:test')
const pool = require('../config/db')
const { app } = require('../server')

test('buyer APIs protect routes and support profile and notification reads', async (t) => {
  const buyer = {
    id: 21,
    name: 'Test Buyer',
    role: 'buyer',
    status: 'active'
  }
  const farmer = {
    id: 22,
    name: 'Test Farmer',
    role: 'farmer',
    status: 'active'
  }
  const profile = {
    id: 21,
    name: 'Test Buyer',
    email: 'buyer@example.com',
    phone: '9876543210',
    role: 'buyer',
    status: 'active',
    organization_name: 'Test Organization',
    contact_person: 'Test Contact',
    buyer_type: 'private',
    address: 'Test Address'
  }
  const notifications = [{ id: 1, type: 'buyer_enquiry', title: 'Update', message: 'Test', is_read: false, created_at: new Date().toISOString() }]

  const baseUrl = await new Promise((resolve) => {
    const server = app.listen(0, '127.0.0.1', () => {
      t.after(async () => {
        await new Promise((closeResolve, closeReject) => {
          server.close((error) => error ? closeReject(error) : closeResolve())
        })
        await pool.end()
      })
      resolve(`http://127.0.0.1:${server.address().port}`)
    })
  })

  t.mock.method(pool, 'query', async (sql, values) => {
    if (sql.includes('SELECT id, name, role, status FROM users WHERE id = $1')) {
      return { rows: Number(values[0]) === buyer.id ? [buyer] : [farmer] }
    }
    if (sql.includes('JOIN buyer_profiles bp')) {
      return { rows: [profile] }
    }
    if (sql.includes('FROM notifications') && sql.includes('WHERE user_id = $1')) {
      assert.deepEqual(values, [buyer.id])
      return { rows: notifications }
    }
    throw new Error(`Unexpected pool query: ${sql}`)
  })

  t.mock.method(pool, 'connect', async () => ({
    async query(sql, values) {
      if (/^(BEGIN|COMMIT|ROLLBACK)$/.test(sql)) return { rows: [] }
      if (sql.includes('UPDATE users')) {
        assert.deepEqual(values, ['Updated Buyer', 'updated@example.com', buyer.id])
        return { rows: [] }
      }
      if (sql.includes('UPDATE buyer_profiles')) {
        assert.deepEqual(values, ['Updated Organization', 'Updated Contact', 'government', 'Updated Address', buyer.id])
        return { rows: [] }
      }
      if (sql.includes('SELECT id, farmer_id FROM crops')) {
        return { rows: [{ id: 9, farmer_id: farmer.id }] }
      }
      if (sql.includes('pg_advisory_xact_lock')) return { rows: [] }
      if (sql.includes('SELECT id FROM buyer_enquiries')) {
        assert.match(sql, /'contacted'/)
        return { rows: [{ id: 99 }] }
      }
      throw new Error(`Unexpected client query: ${sql}`)
    },
    release() {}
  }))

  const token = jwt.sign({ id: buyer.id, role: buyer.role, name: buyer.name }, process.env.JWT_SECRET, { expiresIn: '1h' })
  const cookie = `rythu_session=${encodeURIComponent(token)}`
  const farmerToken = jwt.sign({ id: farmer.id, role: farmer.role, name: farmer.name }, process.env.JWT_SECRET, { expiresIn: '1h' })
  const farmerCookie = `rythu_session=${encodeURIComponent(farmerToken)}`

  async function request(path, options = {}) {
    const headers = { origin: 'http://localhost:5173' }
    if (options.body) headers['content-type'] = 'application/json'
    if (options.cookie) headers.cookie = options.cookie
    return fetch(`${baseUrl}${path}`, {
      method: options.method || 'GET',
      headers,
      body: options.body ? JSON.stringify(options.body) : undefined
    })
  }

  await t.test('rejects unauthenticated buyer profile access', async () => {
    const response = await request('/api/buyers/profile')
    assert.equal(response.status, 401)
  })

  await t.test('rejects a non-buyer role from buyer APIs', async () => {
    const response = await request('/api/buyers/profile', { cookie: farmerCookie })
    assert.equal(response.status, 403)
  })

  await t.test('returns only the authenticated buyer profile', async () => {
    const response = await request('/api/buyers/profile', { cookie })
    assert.equal(response.status, 200)
    const result = await response.json()
    assert.equal(result.profile.id, buyer.id)
    assert.equal(result.profile.organization_name, 'Test Organization')
  })

  await t.test('updates the authenticated buyer profile', async () => {
    const response = await request('/api/buyers/profile', {
      method: 'PUT',
      cookie,
      body: {
        fullName: 'Updated Buyer',
        email: 'updated@example.com',
        organizationName: 'Updated Organization',
        contactPerson: 'Updated Contact',
        buyerType: 'government',
        address: 'Updated Address'
      }
    })
    assert.equal(response.status, 200)
  })

  await t.test('returns buyer notifications', async () => {
    const response = await request('/api/buyers/notifications', { cookie })
    assert.equal(response.status, 200)
    const result = await response.json()
    assert.equal(result.notifications.length, 1)
  })

  await t.test('rejects duplicate active enquiries for the same crop', async () => {
    const response = await request('/api/enquiries', {
      method: 'POST',
      cookie,
      body: {
        cropId: 9,
        quantity: 5,
        unit: 'quintal',
        proposedPrice: 2500,
        message: 'Purchase enquiry'
      }
    })
    assert.equal(response.status, 409)
    assert.match((await response.json()).message, /already have an active enquiry/)
  })
})
