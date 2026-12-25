const express = require('express')
const pool = require('../config/db')
const { authenticate, authorize } = require('../middleware/auth')

const router = express.Router()

router.use(authenticate, authorize('admin'))

router.get('/dashboard', async (req, res, next) => {
  try {
    const [userStats, cropStats, enquiryStats, registrationTrends, cropTrends, districtStats] = await Promise.all([
      pool.query(`
        SELECT
          COUNT(*) FILTER (WHERE role = 'farmer')::int AS farmers,
          COUNT(*) FILTER (WHERE role = 'buyer')::int AS buyers,
          COUNT(*) FILTER (WHERE role = 'farmer' AND is_verified = false)::int AS pending_farmer_verifications,
          COUNT(*) FILTER (WHERE role = 'buyer' AND is_verified = false)::int AS pending_buyer_verifications
        FROM users
      `),
      pool.query(`
        SELECT
          COUNT(*)::int AS crops,
          COUNT(*) FILTER (WHERE status = 'active')::int AS active_crops,
          COUNT(*) FILTER (WHERE status = 'pending')::int AS pending_crops
        FROM crops
      `),
      pool.query(`
        SELECT
          COUNT(*)::int AS enquiries,
          COUNT(*) FILTER (WHERE status = 'pending')::int AS pending_enquiries,
          COUNT(*) FILTER (WHERE status = 'accepted')::int AS accepted_enquiries,
          COUNT(*) FILTER (WHERE status = 'completed')::int AS completed_enquiries
        FROM buyer_enquiries
      `),
      pool.query(`
        SELECT role, created_at::date AS date, COUNT(*)::int AS count
        FROM users
        WHERE role IN ('farmer', 'buyer')
        GROUP BY role, created_at::date
        ORDER BY date DESC
        LIMIT 90
      `),
      pool.query(`
        SELECT created_at::date AS date, COUNT(*)::int AS count
        FROM crops
        GROUP BY created_at::date
        ORDER BY date DESC
        LIMIT 90
      `),
      pool.query(`
        SELECT district, COUNT(*)::int AS count
        FROM crops
        GROUP BY district
        ORDER BY count DESC, district
      `)
    ])
    res.json({
      success: true,
      dashboard: {
        ...userStats.rows[0],
        ...cropStats.rows[0],
        ...enquiryStats.rows[0],
        registration_trends: registrationTrends.rows,
        crop_trends: cropTrends.rows,
        district_stats: districtStats.rows
      }
    })
  } catch (error) {
    next(error)
  }
})

router.get('/users', async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT u.id, u.name, u.email, u.phone, u.role, u.status, u.is_verified,
              u.created_at, u.updated_at,
              fp.district, fp.mandal, fp.village,
              bp.organization_name, bp.contact_person, bp.buyer_type, bp.address,
              (SELECT COUNT(*)::int FROM crops c WHERE c.farmer_id = u.id) AS listed_crops,
              (SELECT COUNT(*)::int FROM buyer_enquiries e
               WHERE e.buyer_id = u.id OR e.farmer_id = u.id) AS enquiry_activity
       FROM users u
       LEFT JOIN farmer_profiles fp ON fp.user_id = u.id
       LEFT JOIN buyer_profiles bp ON bp.user_id = u.id
       ORDER BY u.created_at DESC`
    )
    res.json({ success: true, users: result.rows })
  } catch (error) {
    next(error)
  }
})

router.put('/users/:id/status', async (req, res, next) => {
  try {
    const status = req.body.status
    if (!['active', 'suspended'].includes(status)) {
      res.status(400).json({ success: false, message: 'Status must be active or suspended' })
      return
    }
    const result = await pool.query(
      `UPDATE users SET status = $1, updated_at = CURRENT_TIMESTAMP
       WHERE id = $2 RETURNING id, name, role, status`,
      [status, req.params.id]
    )
    if (!result.rows[0]) {
      res.status(404).json({ success: false, message: 'User not found' })
      return
    }
    await pool.query(
      `INSERT INTO admin_logs (admin_id, action, target_type, target_id, details)
       VALUES ($1,'update_user_status','user',$2,$3)`,
      [req.user.id, req.params.id, JSON.stringify({ status })]
    )
    res.json({ success: true, user: result.rows[0] })
  } catch (error) {
    next(error)
  }
})

router.get('/crops', async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT c.*, u.name AS farmer_name,
              COALESCE(json_agg(ci.image_url) FILTER (WHERE ci.id IS NOT NULL), '[]') AS images
       FROM crops c
       JOIN users u ON u.id = c.farmer_id
       LEFT JOIN crop_images ci ON ci.crop_id = c.id
       GROUP BY c.id, u.name
       ORDER BY c.created_at DESC`
    )
    res.json({ success: true, crops: result.rows })
  } catch (error) {
    next(error)
  }
})

router.put('/users/:id/verification', async (req, res, next) => {
  try {
    if (typeof req.body.isVerified !== 'boolean') {
      res.status(400).json({ success: false, message: 'isVerified must be a boolean' })
      return
    }
    const isVerified = req.body.isVerified
    const result = await pool.query(
      `UPDATE users SET is_verified = $1, updated_at = CURRENT_TIMESTAMP
       WHERE id = $2 RETURNING id, name, role, is_verified`,
      [isVerified, req.params.id]
    )
    if (!result.rows[0]) {
      res.status(404).json({ success: false, message: 'User not found' })
      return
    }
    await pool.query(
      `INSERT INTO admin_logs (admin_id, action, target_type, target_id, details)
       VALUES ($1,'update_user_verification','user',$2,$3)`,
      [req.user.id, req.params.id, JSON.stringify({ isVerified })]
    )
    res.json({ success: true, user: result.rows[0] })
  } catch (error) {
    next(error)
  }
})

router.put('/crops/:id/status', async (req, res, next) => {
  try {
    if (!['active', 'pending', 'rejected'].includes(req.body.status)) {
      res.status(400).json({ success: false, message: 'Invalid crop status' })
      return
    }
    const result = await pool.query(
      `UPDATE crops SET status = $1, updated_at = CURRENT_TIMESTAMP
       WHERE id = $2 RETURNING id, crop_name, status`,
      [req.body.status, req.params.id]
    )
    if (!result.rows[0]) {
      res.status(404).json({ success: false, message: 'Crop listing not found' })
      return
    }
    await pool.query(
      `INSERT INTO admin_logs (admin_id, action, target_type, target_id, details)
       VALUES ($1,'update_crop_status','crop',$2,$3)`,
      [req.user.id, req.params.id, JSON.stringify({ status: req.body.status })]
    )
    res.json({ success: true, crop: result.rows[0] })
  } catch (error) {
    next(error)
  }
})

router.post('/market-prices', async (req, res, next) => {
  try {
    const { cropName, district, rateType, pricePerUnit, unit, priceDate, source } = req.body
    const errors = {}
    if (typeof cropName !== 'string' || !cropName.trim() || cropName.trim().length > 150) errors.cropName = 'Enter a crop name of 150 characters or fewer'
    if (typeof district !== 'string' || !district.trim() || district.trim().length > 120) errors.district = 'Enter a district of 120 characters or fewer'
    if (!['government', 'private'].includes(rateType)) errors.rateType = 'Rate type must be government or private'
    if (!Number.isFinite(Number(pricePerUnit)) || Number(pricePerUnit) <= 0) errors.pricePerUnit = 'Enter a price greater than zero'
    if (!['kg', 'quintal', 'ton'].includes(unit)) errors.unit = 'Unit must be kg, quintal, or ton'
    if (!priceDate || Number.isNaN(Date.parse(priceDate))) errors.priceDate = 'Enter a valid effective date'
    if (typeof source !== 'string' || !source.trim() || source.trim().length > 255) errors.source = 'Enter a verified source of 255 characters or fewer'
    if (Object.keys(errors).length) {
      res.status(400).json({ success: false, message: 'Please correct the highlighted fields', errors })
      return
    }
    if (!cropName || !district || !pricePerUnit || !unit || !priceDate || !source) {
      res.status(400).json({ success: false, message: 'All verified market price fields are required' })
      return
    }
    const result = await pool.query(
      `INSERT INTO market_prices
       (crop_name, district, rate_type, price_per_unit, unit, price_date, source, is_demo, created_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7,false,$8) RETURNING *`,
      [cropName.trim(), district.trim(), rateType, pricePerUnit, unit, priceDate, source.trim(), req.user.id]
    )
    await pool.query(
      `INSERT INTO admin_logs (admin_id, action, target_type, target_id, details)
       VALUES ($1,'create_market_price','market_price',$2,$3)`,
      [req.user.id, result.rows[0].id, JSON.stringify({ cropName, district, rateType, pricePerUnit, unit, priceDate, source })]
    )
    res.status(201).json({ success: true, price: result.rows[0] })
  } catch (error) {
    next(error)
  }
})

router.put('/market-prices/:id', async (req, res, next) => {
  try {
    const { cropName, district, rateType, pricePerUnit, unit, priceDate, source } = req.body
    const errors = {}
    if (typeof cropName !== 'string' || !cropName.trim() || cropName.trim().length > 150) errors.cropName = 'Enter a crop name of 150 characters or fewer'
    if (typeof district !== 'string' || !district.trim() || district.trim().length > 120) errors.district = 'Enter a district of 120 characters or fewer'
    if (!['government', 'private'].includes(rateType)) errors.rateType = 'Rate type must be government or private'
    if (!Number.isFinite(Number(pricePerUnit)) || Number(pricePerUnit) <= 0) errors.pricePerUnit = 'Enter a price greater than zero'
    if (!['kg', 'quintal', 'ton'].includes(unit)) errors.unit = 'Unit must be kg, quintal, or ton'
    if (!priceDate || Number.isNaN(Date.parse(priceDate))) errors.priceDate = 'Enter a valid effective date'
    if (typeof source !== 'string' || !source.trim() || source.trim().length > 255) errors.source = 'Enter a verified source of 255 characters or fewer'
    if (Object.keys(errors).length) {
      res.status(400).json({ success: false, message: 'Please correct the highlighted fields', errors })
      return
    }
    const result = await pool.query(
      `UPDATE market_prices
       SET crop_name=$1, district=$2, rate_type=$3, price_per_unit=$4, unit=$5,
           price_date=$6, source=$7, is_demo=false, updated_at=CURRENT_TIMESTAMP
       WHERE id=$8 RETURNING *`,
      [cropName.trim(), district.trim(), rateType, pricePerUnit, unit, priceDate, source.trim(), req.params.id]
    )
    if (!result.rows[0]) {
      res.status(404).json({ success: false, message: 'Market price not found' })
      return
    }
    await pool.query(
      `INSERT INTO admin_logs (admin_id, action, target_type, target_id, details)
       VALUES ($1,'update_market_price','market_price',$2,$3)`,
      [req.user.id, req.params.id, JSON.stringify({ cropName, district, rateType, pricePerUnit, unit, priceDate, source })]
    )
    res.json({ success: true, price: result.rows[0] })
  } catch (error) {
    next(error)
  }
})

router.delete('/market-prices/:id', async (req, res, next) => {
  try {
    const result = await pool.query(
      'DELETE FROM market_prices WHERE id = $1 RETURNING id',
      [req.params.id]
    )
    if (!result.rows[0]) {
      res.status(404).json({ success: false, message: 'Market price not found' })
      return
    }
    await pool.query(
      `INSERT INTO admin_logs (admin_id, action, target_type, target_id, details)
       VALUES ($1,'delete_market_price','market_price',$2,$3)`,
      [req.user.id, req.params.id, JSON.stringify({ deleted: true })]
    )
    res.json({ success: true, message: 'Market price deleted' })
  } catch (error) {
    next(error)
  }
})

router.get('/logs', async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT l.id, l.action, l.target_type, l.target_id, l.details, l.created_at,
              u.name AS admin_name
       FROM admin_logs l
       JOIN users u ON u.id = l.admin_id
       ORDER BY l.created_at DESC
       LIMIT 100`
    )
    res.json({ success: true, logs: result.rows })
  } catch (error) {
    next(error)
  }
})

module.exports = router
