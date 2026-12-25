process.env.NODE_ENV = 'test'
process.env.JWT_SECRET = 'test-only-secret-with-more-than-thirty-two-bytes'
process.env.CORS_ORIGIN = 'http://localhost:5173'

const assert = require('node:assert/strict')
const bcrypt = require('bcrypt')
const crypto = require('node:crypto')
const jwt = require('jsonwebtoken')
const { test } = require('node:test')
const pool = require('../config/db')
const { app } = require('../server')

function getCookie(response) {
  const header = response.headers.get('set-cookie')
  assert.ok(header, 'authentication response should set a session cookie')
  return header.split(';')[0]
}

test('authentication API validates inputs, issues secure sessions, and enforces roles', async (t) => {
  const users = []
  let nextId = 1
  const adminTestPassword = crypto.randomBytes(24).toString('base64url')
  users.push({
    id: nextId++,
    name: 'Test Admin',
    email: 'admin@example.com',
    phone: '9234567890',
    password_hash: await bcrypt.hash(adminTestPassword, 12),
    role: 'admin',
    status: 'active',
    created_at: new Date().toISOString()
  })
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

  t.mock.method(pool, 'connect', async () => ({
    async query(sql, values) {
      if (/^(BEGIN|COMMIT|ROLLBACK)$/.test(sql)) return { rows: [] }
      if (sql.includes('INSERT INTO users')) {
        const [name, email, phone, passwordHash, role] = values
        if (users.some((user) => user.phone === phone || (email && user.email === email))) {
          throw Object.assign(new Error('duplicate key'), { code: '23505' })
        }
        const user = {
          id: nextId++,
          name,
          email,
          phone,
          password_hash: passwordHash,
          role,
          status: 'active',
          created_at: new Date().toISOString()
        }
        users.push(user)
        const { password_hash: _passwordHash, ...safeUser } = user
        return { rows: [safeUser] }
      }
      if (sql.includes('INSERT INTO farmer_profiles') || sql.includes('INSERT INTO buyer_profiles')) {
        return { rows: [] }
      }
      throw new Error(`Unexpected client query: ${sql}`)
    },
    release() {}
  }))

  t.mock.method(pool, 'query', async (sql, values) => {
    if (sql.includes('WHERE phone = $1')) {
      return { rows: users.filter((user) => user.phone === values[0]) }
    }
    if (sql.includes('SELECT id, name, role, status FROM users WHERE id = $1')) {
      return { rows: users.filter((user) => user.id === Number(values[0])) }
    }
    if (sql.includes('JOIN farmer_profiles')) {
      const user = users.find((item) => item.id === Number(values[0]))
      return {
        rows: user ? [{
          id: user.id,
          name: user.name,
          email: user.email,
          phone: user.phone,
          role: user.role,
          status: user.status,
          district: 'Alluri Sitharama Raju',
          mandal: 'Test mandal',
          village: 'Test village'
        }] : []
      }
    }
    if (sql.includes('COUNT(*) FILTER (WHERE role =')) {
      return {
        rows: [{
          farmers: users.filter((user) => user.role === 'farmer').length,
          buyers: users.filter((user) => user.role === 'buyer').length,
          pending_farmer_verifications: users.filter((user) => user.role === 'farmer' && !user.is_verified).length,
          pending_buyer_verifications: users.filter((user) => user.role === 'buyer' && !user.is_verified).length
        }]
      }
    }
    if (sql.includes('COUNT(*)::int AS crops')) {
      return { rows: [{ crops: 0, active_crops: 0, pending_crops: 0 }] }
    }
    if (sql.includes('COUNT(*)::int AS enquiries')) {
      return { rows: [{ enquiries: 0, pending_enquiries: 0, accepted_enquiries: 0, completed_enquiries: 0 }] }
    }
    if (sql.includes('FROM users') && sql.includes('GROUP BY role, created_at::date')) return { rows: [] }
    if (sql.includes('FROM crops') && sql.includes('GROUP BY created_at::date')) return { rows: [] }
    if (sql.includes('FROM crops') && sql.includes('GROUP BY district')) return { rows: [] }
    if (sql.includes('WHERE c.id = $1') && sql.includes('GROUP BY c.id')) {
      assert.match(sql, /c\.status = 'active'/)
      return { rows: [] }
    }
    throw new Error(`Unexpected pool query: ${sql}`)
  })

  async function request(path, { method = 'GET', body, cookie, origin = 'http://localhost:5173' } = {}) {
    const headers = { origin }
    if (body) headers['content-type'] = 'application/json'
    if (cookie) headers.cookie = cookie
    return fetch(`${baseUrl}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined
    })
  }

  await t.test('rejects invalid registration input before database access', async () => {
    const response = await request('/api/auth/register/farmer', {
      method: 'POST',
      body: { mobile: '123', password: 'short' }
    })
    assert.equal(response.status, 400)
    const result = await response.json()
    assert.ok(result.errors.mobile)
    assert.ok(result.errors.password)

    const oversizedPassword = await request('/api/auth/login', {
      method: 'POST',
      body: { mobile: '9876543210', password: 'x'.repeat(73) }
    })
    assert.equal(oversizedPassword.status, 400)
  })

  let farmerCookie
  await t.test('registers farmers with normalized email and an HttpOnly cookie', async () => {
    const response = await request('/api/auth/register/farmer', {
      method: 'POST',
      body: {
        fullName: '  Test Farmer  ',
        mobile: '9876543210',
        email: 'FARMER@example.com',
        password: 'strong-password-123',
        district: 'Alluri Sitharama Raju',
        mandal: 'Test mandal',
        village: 'Test village'
      }
    })
    assert.equal(response.status, 201)
    const result = await response.json()
    assert.equal(result.user.name, 'Test Farmer')
    assert.equal(result.user.email, 'farmer@example.com')
    assert.equal(result.user.role, 'farmer')
    assert.equal(result.token, undefined)
    assert.equal(result.user.password_hash, undefined)
    assert.equal(await bcrypt.compare('strong-password-123', users.find((user) => user.role === 'farmer').password_hash), true)
    farmerCookie = getCookie(response)
    assert.match(response.headers.get('set-cookie'), /HttpOnly/)
    assert.match(response.headers.get('set-cookie'), /SameSite=Lax/)
    assert.match(response.headers.get('set-cookie'), /Path=\/api/)
  })

  await t.test('rejects duplicate email and mobile registration', async () => {
    const duplicateEmail = await request('/api/auth/register/farmer', {
      method: 'POST',
      body: {
        fullName: 'Another Farmer',
        mobile: '9876543211',
        email: 'farmer@example.com',
        password: 'strong-password-123',
        district: 'District',
        mandal: 'Mandal',
        village: 'Village'
      }
    })
    assert.equal(duplicateEmail.status, 409)

    const duplicateMobile = await request('/api/auth/register/farmer', {
      method: 'POST',
      body: {
        fullName: 'Another Farmer',
        mobile: '9876543210',
        email: 'other@example.com',
        password: 'strong-password-123',
        district: 'District',
        mandal: 'Mandal',
        village: 'Village'
      }
    })
    assert.equal(duplicateMobile.status, 409)
  })

  let buyerCookie
  await t.test('registers buyers with buyer type and a private session', async () => {
    const response = await request('/api/auth/register/buyer', {
      method: 'POST',
      body: {
        organizationName: 'Test Buyers Ltd',
        contactPerson: 'Buyer Contact',
        mobile: '9123456780',
        email: 'BUYER@example.com',
        password: 'another-strong-password',
        buyerType: 'private',
        address: 'Test address'
      }
    })
    assert.equal(response.status, 201)
    const result = await response.json()
    assert.equal(result.user.role, 'buyer')
    assert.equal(result.user.email, 'buyer@example.com')
    buyerCookie = getCookie(response)
  })

  await t.test('rejects duplicate buyer email and mobile registration', async () => {
    const duplicateEmail = await request('/api/auth/register/buyer', {
      method: 'POST',
      body: {
        organizationName: 'Another Buyer',
        contactPerson: 'Buyer Contact',
        mobile: '9123456781',
        email: 'buyer@example.com',
        password: 'another-strong-password',
        buyerType: 'government',
        address: 'Another address'
      }
    })
    assert.equal(duplicateEmail.status, 409)

    const duplicateMobile = await request('/api/auth/register/buyer', {
      method: 'POST',
      body: {
        organizationName: 'Another Buyer',
        contactPerson: 'Buyer Contact',
        mobile: '9123456780',
        email: 'other-buyer@example.com',
        password: 'another-strong-password',
        buyerType: 'private',
        address: 'Another address'
      }
    })
    assert.equal(duplicateMobile.status, 409)
  })

  await t.test('logs in with correct credentials and rejects incorrect credentials', async () => {
    const success = await request('/api/auth/login', {
      method: 'POST',
      body: { mobile: '9876543210', password: 'strong-password-123' }
    })
    assert.equal(success.status, 200)
    const result = await success.json()
    assert.equal(result.user.role, 'farmer')
    assert.equal(result.token, undefined)
    assert.match(success.headers.get('set-cookie'), /HttpOnly/)

    const failure = await request('/api/auth/login', {
      method: 'POST',
      body: { mobile: '9876543210', password: 'incorrect-password' }
    })
    assert.equal(failure.status, 401)
  })

  await t.test('protects profile routes and rejects invalid JWT and cross-origin mutations', async () => {
    const profile = await request('/api/farmers/profile', { cookie: farmerCookie })
    assert.equal(profile.status, 200)
    assert.equal((await profile.json()).profile.role, 'farmer')

    const farmer = users.find((user) => user.role === 'farmer')
    farmer.status = 'suspended'
    const suspended = await request('/api/farmers/profile', { cookie: farmerCookie })
    assert.equal(suspended.status, 401)
    farmer.status = 'active'

    const forbiddenRole = await request('/api/admin/dashboard', { cookie: farmerCookie })
    assert.equal(forbiddenRole.status, 403)

    const invalidJwt = await request('/api/farmers/profile', {
      cookie: 'rythu_session=not-a-valid-token'
    })
    assert.equal(invalidJwt.status, 401)

    const expiredToken = jwt.sign(
      { id: farmer.id, role: 'farmer' },
      process.env.JWT_SECRET,
      { expiresIn: '-1s', algorithm: 'HS256' }
    )
    const expiredJwt = await request('/api/farmers/profile', {
      cookie: `rythu_session=${expiredToken}`
    })
    assert.equal(expiredJwt.status, 401)

    const crossOrigin = await request('/api/farmers/profile', {
      method: 'PUT',
      cookie: farmerCookie,
      origin: 'https://attacker.example',
      body: { district: 'District', mandal: 'Mandal', village: 'Village' }
    })
    assert.equal(crossOrigin.status, 403)

    const unauthorized = await request('/api/farmers/profile')
    assert.equal(unauthorized.status, 401)
  })

  await t.test('does not expose unpublished crop details through the public detail route', async () => {
    const response = await request('/api/crops/999')
    assert.equal(response.status, 404)
  })

  await t.test('allows an existing admin account to sign in and reach protected admin APIs', async () => {
    const login = await request('/api/auth/login', {
      method: 'POST',
      body: { mobile: '9234567890', password: adminTestPassword }
    })
    assert.equal(login.status, 200)
    const adminCookie = getCookie(login)
    assert.equal((await login.json()).user.role, 'admin')

    const dashboard = await request('/api/admin/dashboard', { cookie: adminCookie })
    assert.equal(dashboard.status, 200)
    assert.equal((await dashboard.json()).success, true)
  })

  await t.test('clears the session cookie on logout and offers no admin registration route', async () => {
    const logout = await request('/api/auth/logout', { method: 'POST' })
    assert.equal(logout.status, 200)
    assert.match(logout.headers.get('set-cookie'), /Max-Age=0/)

    const adminRegistration = await request('/api/auth/register/admin', {
      method: 'POST',
      body: { name: 'Public admin', password: 'password' }
    })
    assert.equal(adminRegistration.status, 404)
  })

  await t.test('maps dashboard destinations by account role', async () => {
    const { dashboardPathForRole } = await import('../client/src/authNavigation.js')
    assert.equal(dashboardPathForRole('farmer'), '/farmer/dashboard')
    assert.equal(dashboardPathForRole('buyer'), '/buyer/dashboard')
    assert.equal(dashboardPathForRole('admin'), '/admin/dashboard')
    assert.equal(dashboardPathForRole('unknown'), '/')
  })
})
