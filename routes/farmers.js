const express = require('express')
const pool = require('../config/db')
const { authenticate, authorize } = require('../middleware/auth')

const router = express.Router()

router.get('/notifications', authenticate, authorize('farmer'), async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT id, type, title, message, is_read, created_at
       FROM notifications
       WHERE user_id = $1
       ORDER BY created_at DESC
       LIMIT 50`,
      [req.user.id]
    )
    res.json({ success: true, notifications: result.rows })
  } catch (error) {
    next(error)
  }
})

router.get('/profile', authenticate, authorize('farmer'), async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT u.id, u.name, u.email, u.phone, u.role, u.status,
              fp.district, fp.mandal, fp.village
       FROM users u
       JOIN farmer_profiles fp ON fp.user_id = u.id
       WHERE u.id = $1`,
      [req.user.id]
    )
    if (!result.rows[0]) {
      res.status(404).json({ success: false, message: 'Farmer profile not found' })
      return
    }
    res.json({ success: true, profile: result.rows[0] })
  } catch (error) {
    next(error)
  }
})

router.put('/profile', authenticate, authorize('farmer'), async (req, res, next) => {
  const client = await pool.connect()
  try {
    const { fullName, email, district, mandal, village } = req.body
    if (!district?.trim() || !mandal?.trim() || !village?.trim()) {
      res.status(400).json({ success: false, message: 'District, mandal and village are required' })
      return
    }
    await client.query('BEGIN')
    await client.query(
      `UPDATE users
       SET name = COALESCE($1, name), email = COALESCE($2, email), updated_at = CURRENT_TIMESTAMP
       WHERE id = $3`,
      [fullName?.trim() || null, email?.trim() || null, req.user.id]
    )
    await client.query(
      `UPDATE farmer_profiles
       SET district = $1, mandal = $2, village = $3, updated_at = CURRENT_TIMESTAMP
       WHERE user_id = $4`,
      [district.trim(), mandal.trim(), village.trim(), req.user.id]
    )
    await client.query('COMMIT')
    res.json({ success: true, message: 'Farmer profile updated' })
  } catch (error) {
    await client.query('ROLLBACK')
    next(error)
  } finally {
    client.release()
  }
})

module.exports = router
