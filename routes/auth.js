const express = require('express')
const bcrypt = require('bcrypt')
const jwt = require('jsonwebtoken')
const pool = require('../config/db')
const authRateLimit = require('../middleware/rateLimit')
const { authenticate, clearSessionCookie, getJwtSecret, setSessionCookie } = require('../middleware/auth')
const {
  validateRegisterFarmer,
  validateRegisterBuyer,
  validateLogin
} = require('../middleware/validate')

const router = express.Router()

function signToken(user) {
  const secret = getJwtSecret()
  if (!secret) {
    const error = new Error('Authentication is not configured securely')
    error.status = 503
    throw error
  }
  return jwt.sign(
    { id: user.id, role: user.role, name: user.name },
    secret,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d', algorithm: 'HS256' }
  )
}

async function createUser(client, body, role, passwordHash) {
  const name = (body.fullName || body.contactPerson || body.organizationName).trim()
  const userResult = await client.query(
    `INSERT INTO users (name, email, phone, password_hash, role)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, name, email, phone, role, status, created_at`,
    [name, body.email || null, body.mobile, passwordHash, role]
  )
  return userResult.rows[0]
}

router.post('/register/farmer', authRateLimit, validateRegisterFarmer, async (req, res, next) => {
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const passwordHash = await bcrypt.hash(req.body.password, 12)
    const user = await createUser(client, req.body, 'farmer', passwordHash)
    await client.query(
      `INSERT INTO farmer_profiles (user_id, district, mandal, village)
       VALUES ($1, $2, $3, $4)`,
      [user.id, req.body.district.trim(), req.body.mandal.trim(), req.body.village.trim()]
    )
    const token = signToken(user)
    await client.query('COMMIT')
    setSessionCookie(res, token)
    res.status(201).json({
      success: true,
      message: 'Farmer account created successfully',
      user
    })
  } catch (error) {
    await client.query('ROLLBACK')
    next(error)
  } finally {
    client.release()
  }
})

router.post('/register/buyer', authRateLimit, validateRegisterBuyer, async (req, res, next) => {
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const passwordHash = await bcrypt.hash(req.body.password, 12)
    const user = await createUser(client, req.body, 'buyer', passwordHash)
    await client.query(
      `INSERT INTO buyer_profiles
       (user_id, organization_name, contact_person, buyer_type, address)
       VALUES ($1, $2, $3, $4, $5)`,
      [
        user.id,
        req.body.organizationName.trim(),
        req.body.contactPerson.trim(),
        req.body.buyerType,
        req.body.address.trim()
      ]
    )
    const token = signToken(user)
    await client.query('COMMIT')
    setSessionCookie(res, token)
    res.status(201).json({
      success: true,
      message: 'Buyer account created successfully',
      user
    })
  } catch (error) {
    await client.query('ROLLBACK')
    next(error)
  } finally {
    client.release()
  }
})

router.post('/login', authRateLimit, validateLogin, async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT id, name, email, phone, password_hash, role, status
       FROM users
       WHERE phone = $1`,
      [req.body.mobile]
    )
    const user = result.rows[0]
    if (!user || !(await bcrypt.compare(req.body.password, user.password_hash))) {
      res.status(401).json({ success: false, message: 'Invalid mobile number or password' })
      return
    }
    if (user.status !== 'active') {
      res.status(403).json({ success: false, message: 'This account is suspended' })
      return
    }

    const token = signToken(user)
    const { password_hash: _passwordHash, ...safeUser } = user
    setSessionCookie(res, token)
    res.json({ success: true, user: safeUser })
  } catch (error) {
    next(error)
  }
})

router.post('/logout', (req, res) => {
  clearSessionCookie(res)
  res.json({ success: true, message: 'Signed out successfully' })
})

router.get('/me', authenticate, async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT u.id, u.name, u.email, u.phone, u.role, u.status, u.created_at,
              fp.district AS farmer_district, fp.mandal AS farmer_mandal,
              fp.village AS farmer_village,
              bp.organization_name, bp.contact_person, bp.buyer_type, bp.address
       FROM users u
       LEFT JOIN farmer_profiles fp ON fp.user_id = u.id
       LEFT JOIN buyer_profiles bp ON bp.user_id = u.id
       WHERE u.id = $1`,
      [req.user.id]
    )
    if (!result.rows[0]) {
      res.status(404).json({ success: false, message: 'User not found' })
      return
    }
    res.json({ success: true, user: result.rows[0] })
  } catch (error) {
    next(error)
  }
})

module.exports = router
