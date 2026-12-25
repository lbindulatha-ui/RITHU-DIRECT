process.env.NODE_ENV = 'test'
process.env.JWT_SECRET = 'test-only-secret-with-more-than-thirty-two-bytes'
process.env.CORS_ORIGIN = 'http://localhost:5173'

const assert = require('node:assert/strict')
const jwt = require('jsonwebtoken')
const { test } = require('node:test')
const pool = require('../config/db')
const { app } = require('../server')

test('admin APIs enforce role authorization and supported management operations', async (t) => {
  const accounts = {
    31: { id: 31, name: 'Admin', role: 'admin', status: 'active' },
    32: { id: 32, name: 'Farmer', role: 'farmer', status: 'active' },
    33: { id: 33, name: 'Buyer', role: 'buyer', status: 'active' }
  }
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
      return { rows: [accounts[Number(values[0])]] }
    }
    if (sql.includes('FROM users u') && sql.includes('LEFT JOIN farmer_profiles')) {
      return { rows: [{ id: 32, name: 'Farmer', phone: '9876543210', role: 'farmer', status: 'active', is_verified: false, listed_crops: 2, enquiry_activity: 1 }] }
    }
    if (sql.includes('FROM crops c') && sql.includes('json_agg')) {
      return { rows: [{ id: 51, crop_name: 'Paddy', farmer_name: 'Farmer', status: 'pending' }] }
    }
    if (sql.includes('FROM admin_logs l') && sql.includes('JOIN users u')) {
      return { rows: [{ id: 71, admin_name: 'Admin', action: 'update_crop_status', target_type: 'crop', target_id: 51, details: { status: 'active' }, created_at: new Date().toISOString() }] }
    }
    if (sql.includes('UPDATE users SET is_verified')) {
      assert.equal(values[0], true)
      return { rows: [{ id: 32, name: 'Farmer', role: 'farmer', is_verified: true }] }
    }
    if (sql.includes('UPDATE crops SET status')) {
      return { rows: [{ id: 51, crop_name: 'Paddy', status: values[0] }] }
    }
    if (sql.includes('INSERT INTO market_prices')) {
      return { rows: [{ id: 61, crop_name: values[0], district: values[1], rate_type: values[2], price_per_unit: values[3], unit: values[4], price_date: values[5], source: values[6], is_demo: false }] }
    }
    if (sql.includes('UPDATE market_prices')) {
      return { rows: [{ id: 61, crop_name: values[0], district: values[1], rate_type: values[2], price_per_unit: values[3], unit: values[4], price_date: values[5], source: values[6], is_demo: false }] }
    }
    if (sql.includes('DELETE FROM market_prices')) {
      return { rows: [{ id: 61 }] }
    }
    if (sql.includes('INSERT INTO admin_logs')) return { rows: [] }
    throw new Error(`Unexpected pool query: ${sql}`)
  })

  function tokenFor(id) {
    const account = accounts[id]
    return jwt.sign({ id, role: account.role, name: account.name }, process.env.JWT_SECRET, { expiresIn: '1h' })
  }

  async function request(path, { method = 'GET', body, id = 31 } = {}) {
    const headers = { origin: 'http://localhost:5173', cookie: `rythu_session=${encodeURIComponent(tokenFor(id))}` }
    if (body) headers['content-type'] = 'application/json'
    return fetch(`${baseUrl}${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined })
  }

  await t.test('rejects unauthenticated and non-admin access', async () => {
    const unauthenticated = await fetch(`${baseUrl}/api/admin/users`)
    assert.equal(unauthenticated.status, 401)
    assert.equal((await request('/api/admin/users', { id: 32 })).status, 403)
    assert.equal((await request('/api/admin/users', { id: 33 })).status, 403)
  })

  await t.test('returns admin user and crop management data', async () => {
    assert.equal((await request('/api/admin/users')).status, 200)
    assert.equal((await request('/api/admin/crops')).status, 200)
    assert.equal((await request('/api/admin/logs')).status, 200)
  })

  await t.test('supports verification and crop moderation', async () => {
    assert.equal((await request('/api/admin/users/32/verification', { method: 'PUT', body: { isVerified: true } })).status, 200)
    const invalid = await request('/api/admin/users/32/verification', { method: 'PUT', body: { isVerified: 'false' } })
    assert.equal(invalid.status, 400)
    assert.equal((await request('/api/admin/crops/51/status', { method: 'PUT', body: { status: 'active' } })).status, 200)
  })

  await t.test('supports verified market price create, update and delete', async () => {
    const payload = { cropName: 'Paddy', district: 'D1', rateType: 'government', pricePerUnit: 2500, unit: 'quintal', priceDate: '2026-12-17', source: 'Official source' }
    assert.equal((await request('/api/admin/market-prices', { method: 'POST', body: payload })).status, 201)
    assert.equal((await request('/api/admin/market-prices/61', { method: 'PUT', body: payload })).status, 200)
    assert.equal((await request('/api/admin/market-prices/61', { method: 'DELETE' })).status, 200)
  })
})
