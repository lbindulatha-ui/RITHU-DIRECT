const express = require('express')
const pool = require('../config/db')
const { authenticate, authorize } = require('../middleware/auth')

const router = express.Router()

router.get('/buyers/profile', authenticate, authorize('buyer'), async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT u.id, u.name, u.email, u.phone, u.role, u.status,
              bp.organization_name, bp.contact_person, bp.buyer_type, bp.address
       FROM users u
       JOIN buyer_profiles bp ON bp.user_id = u.id
       WHERE u.id = $1`,
      [req.user.id]
    )
    if (!result.rows[0]) {
      res.status(404).json({ success: false, message: 'Buyer profile not found' })
      return
    }
    res.json({ success: true, profile: result.rows[0] })
  } catch (error) {
    next(error)
  }
})

router.put('/buyers/profile', authenticate, authorize('buyer'), async (req, res, next) => {
  const client = await pool.connect()
  try {
    const {
      fullName,
      email,
      organizationName,
      contactPerson,
      buyerType,
      address
    } = req.body
    const errors = {}
    if (typeof fullName !== 'string' || !fullName.trim() || fullName.trim().length > 150) {
      errors.fullName = 'Enter a name of 150 characters or fewer'
    }
    if (email !== undefined && email !== null && email !== '' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email).trim())) {
      errors.email = 'Enter a valid email address'
    }
    if (typeof organizationName !== 'string' || !organizationName.trim() || organizationName.trim().length > 180) {
      errors.organizationName = 'Enter an organization name of 180 characters or fewer'
    }
    if (typeof contactPerson !== 'string' || !contactPerson.trim() || contactPerson.trim().length > 150) {
      errors.contactPerson = 'Enter a contact person of 150 characters or fewer'
    }
    if (!['government', 'private'].includes(buyerType)) {
      errors.buyerType = 'Buyer type must be government or private'
    }
    if (typeof address !== 'string' || !address.trim() || address.trim().length > 2000) {
      errors.address = 'Enter an address of 2000 characters or fewer'
    }
    if (Object.keys(errors).length) {
      res.status(400).json({ success: false, message: 'Please correct the highlighted fields', errors })
      return
    }

    await client.query('BEGIN')
    await client.query(
      `UPDATE users
       SET name = $1, email = COALESCE($2, email), updated_at = CURRENT_TIMESTAMP
       WHERE id = $3`,
      [fullName.trim(), email?.trim() || null, req.user.id]
    )
    await client.query(
      `UPDATE buyer_profiles
       SET organization_name = $1, contact_person = $2, buyer_type = $3,
           address = $4, updated_at = CURRENT_TIMESTAMP
       WHERE user_id = $5`,
      [organizationName.trim(), contactPerson.trim(), buyerType, address.trim(), req.user.id]
    )
    await client.query('COMMIT')
    res.json({ success: true, message: 'Buyer profile updated' })
  } catch (error) {
    await client.query('ROLLBACK')
    next(error)
  } finally {
    client.release()
  }
})

router.get('/buyers/notifications', authenticate, authorize('buyer'), async (req, res, next) => {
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

router.post('/enquiries', authenticate, authorize('buyer'), async (req, res, next) => {
  const client = await pool.connect()
  try {
    const { cropId, quantity, unit, proposedPrice, message } = req.body
    if (!cropId || Number(quantity) <= 0 || !unit || !message?.trim()) {
      res.status(400).json({ success: false, message: 'Crop, quantity, unit and message are required' })
      return
    }
    await client.query('BEGIN')
    const cropResult = await client.query(
      `SELECT id, farmer_id FROM crops WHERE id = $1 AND status = 'active'`,
      [cropId]
    )
    const crop = cropResult.rows[0]
    if (!crop) {
      await client.query('ROLLBACK')
      res.status(404).json({ success: false, message: 'Crop listing not found' })
      return
    }
    if (crop.farmer_id === req.user.id) {
      await client.query('ROLLBACK')
      res.status(400).json({ success: false, message: 'You cannot enquire about your own listing' })
      return
    }
    await client.query(
      'SELECT pg_advisory_xact_lock($1, $2)',
      [req.user.id, crop.id]
    )
    const existingEnquiry = await client.query(
      `SELECT id FROM buyer_enquiries
       WHERE buyer_id = $1 AND crop_id = $2
         AND status IN ('pending', 'accepted', 'contacted')
       LIMIT 1`,
      [req.user.id, crop.id]
    )
    if (existingEnquiry.rows[0]) {
      await client.query('ROLLBACK')
      res.status(409).json({
        success: false,
        message: 'You already have an active enquiry for this crop'
      })
      return
    }
    const enquiryResult = await client.query(
      `INSERT INTO buyer_enquiries
       (buyer_id, farmer_id, crop_id, quantity, unit, proposed_price, message)
       VALUES ($1,$2,$3,$4,$5,$6,$7)
       RETURNING *`,
      [req.user.id, crop.farmer_id, crop.id, quantity, unit, proposedPrice || null, message.trim()]
    )
    await client.query(
      `INSERT INTO notifications (user_id, type, title, message)
       VALUES ($1, 'buyer_enquiry', 'New buyer enquiry', $2)`,
      [crop.farmer_id, `A buyer has enquired about crop listing #${crop.id}`]
    )
    await client.query('COMMIT')
    res.status(201).json({ success: true, enquiry: enquiryResult.rows[0] })
  } catch (error) {
    await client.query('ROLLBACK')
    next(error)
  } finally {
    client.release()
  }
})

router.get('/enquiries', authenticate, authorize('buyer', 'farmer', 'admin'), async (req, res, next) => {
  try {
    let query
    let values
    if (req.user.role === 'buyer') {
      query = 'WHERE e.buyer_id = $1'
      values = [req.user.id]
    } else if (req.user.role === 'farmer') {
      query = 'WHERE e.farmer_id = $1'
      values = [req.user.id]
    } else {
      query = ''
      values = []
    }
    const result = await pool.query(
      `SELECT e.*, c.crop_name, c.quantity AS available_quantity, c.unit AS available_unit,
              buyer.name AS buyer_name, buyer.phone AS buyer_phone,
              farmer.name AS farmer_name
       FROM buyer_enquiries e
       JOIN crops c ON c.id = e.crop_id
       JOIN users buyer ON buyer.id = e.buyer_id
       JOIN users farmer ON farmer.id = e.farmer_id
       ${query}
       ORDER BY e.created_at DESC`,
      values
    )
    res.json({ success: true, enquiries: result.rows })
  } catch (error) {
    next(error)
  }
})

router.put('/enquiries/:id', authenticate, authorize('buyer', 'farmer', 'admin'), async (req, res, next) => {
  try {
    const status = req.body.status
    const allowed = req.user.role === 'buyer'
      ? ['cancelled']
      : req.user.role === 'farmer'
        ? ['accepted', 'rejected', 'contacted']
        : ['pending', 'accepted', 'rejected', 'contacted', 'cancelled', 'completed']
    if (!allowed.includes(status)) {
      res.status(400).json({ success: false, message: 'Invalid enquiry status' })
      return
    }
    let ownerClause = ''
    const values = [status, req.params.id]
    if (req.user.role === 'buyer') {
      ownerClause = 'AND buyer_id = $3'
      values.push(req.user.id)
    } else if (req.user.role === 'farmer') {
      ownerClause = 'AND farmer_id = $3'
      values.push(req.user.id)
    }
    const result = await pool.query(
      `UPDATE buyer_enquiries SET status = $1, updated_at = CURRENT_TIMESTAMP
       WHERE id = $2 ${ownerClause} RETURNING *`,
      values
    )
    if (!result.rows[0]) {
      res.status(404).json({ success: false, message: 'Enquiry not found or not owned by you' })
      return
    }
    res.json({ success: true, enquiry: result.rows[0] })
  } catch (error) {
    next(error)
  }
})

module.exports = router
