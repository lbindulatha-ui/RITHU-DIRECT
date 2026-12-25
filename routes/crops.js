const express = require('express')
const pool = require('../config/db')
const { authenticate, authorize } = require('../middleware/auth')
const { validateCrop } = require('../middleware/validate')

const router = express.Router()

router.get('/mine', authenticate, authorize('farmer'), async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT c.*,
              COALESCE(json_agg(ci.image_url) FILTER (WHERE ci.id IS NOT NULL), '[]') AS images
       FROM crops c
       LEFT JOIN crop_images ci ON ci.crop_id = c.id
       WHERE c.farmer_id = $1
       GROUP BY c.id
       ORDER BY c.created_at DESC`,
      [req.user.id]
    )
    res.json({ success: true, crops: result.rows })
  } catch (error) {
    next(error)
  }
})

router.get('/', async (req, res, next) => {
  try {
    const clauses = [`c.status = 'active'`]
    const values = []
    const add = (sql, value) => {
      values.push(value)
      clauses.push(sql.replace('?', `$${values.length}`))
    }

    if (req.query.crop) add(`c.crop_name ILIKE ?`, `%${req.query.crop}%`)
    if (req.query.district) add(`c.district ILIKE ?`, `%${req.query.district}%`)
    if (req.query.quality) add(`c.quality_grade = ?`, req.query.quality)
    if (req.query.season) add(`c.harvest_season = ?`, req.query.season)
    if (req.query.minPrice) add(`c.expected_price >= ?`, Number(req.query.minPrice))
    if (req.query.maxPrice) add(`c.expected_price <= ?`, Number(req.query.maxPrice))
    if (req.query.minQuantity) add(`c.quantity >= ?`, Number(req.query.minQuantity))

    const limit = Math.min(Number(req.query.limit) || 24, 100)
    const offset = Math.max(Number(req.query.offset) || 0, 0)
    values.push(limit, offset)
    const result = await pool.query(
      `SELECT c.*, u.name AS farmer_name, fp.district AS farmer_district,
              fp.mandal AS farmer_mandal, fp.village AS farmer_village,
              COALESCE(json_agg(ci.image_url) FILTER (WHERE ci.id IS NOT NULL), '[]') AS images
       FROM crops c
       JOIN users u ON u.id = c.farmer_id
       JOIN farmer_profiles fp ON fp.user_id = c.farmer_id
       LEFT JOIN crop_images ci ON ci.crop_id = c.id
       WHERE ${clauses.join(' AND ')}
       GROUP BY c.id, u.name, fp.district, fp.mandal, fp.village
       ORDER BY c.created_at DESC
       LIMIT $${values.length - 1} OFFSET $${values.length}`,
      values
    )
    res.json({ success: true, crops: result.rows })
  } catch (error) {
    next(error)
  }
})

router.get('/:id', async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT c.*, u.name AS farmer_name,
              fp.district AS farmer_district, fp.mandal AS farmer_mandal,
              fp.village AS farmer_village,
              COALESCE(json_agg(ci.image_url) FILTER (WHERE ci.id IS NOT NULL), '[]') AS images
       FROM crops c
       JOIN users u ON u.id = c.farmer_id
       JOIN farmer_profiles fp ON fp.user_id = c.farmer_id
       LEFT JOIN crop_images ci ON ci.crop_id = c.id
       WHERE c.id = $1 AND c.status = 'active'
       GROUP BY c.id, u.name, u.phone, fp.district, fp.mandal, fp.village`,
      [req.params.id]
    )
    if (!result.rows[0]) {
      res.status(404).json({ success: false, message: 'Crop listing not found' })
      return
    }
    res.json({ success: true, crop: result.rows[0] })
  } catch (error) {
    next(error)
  }
})

router.post('/', authenticate, authorize('farmer'), validateCrop, async (req, res, next) => {
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const result = await client.query(
      `INSERT INTO crops
       (farmer_id, crop_name, variety, quantity, unit, quality_grade, expected_price,
        harvest_season, harvest_date, village, mandal, district, description)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
       RETURNING *`,
      [
        req.user.id, req.body.cropName.trim(), req.body.variety?.trim() || null,
        req.body.quantity, req.body.unit, req.body.qualityGrade,
        req.body.expectedPrice, req.body.harvestSeason, req.body.harvestDate,
        req.body.village.trim(), req.body.mandal.trim(), req.body.district.trim(),
        req.body.description?.trim() || null
      ]
    )
    const crop = result.rows[0]
    for (const imageUrl of req.body.imageUrls || []) {
      if (typeof imageUrl === 'string' && imageUrl.trim()) {
        await client.query(
          'INSERT INTO crop_images (crop_id, image_url) VALUES ($1, $2)',
          [crop.id, imageUrl.trim()]
        )
      }
    }
    await client.query('COMMIT')
    res.status(201).json({ success: true, crop })
  } catch (error) {
    await client.query('ROLLBACK')
    next(error)
  } finally {
    client.release()
  }
})

router.put('/:id', authenticate, authorize('farmer'), validateCrop, async (req, res, next) => {
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const owned = await client.query(
      'SELECT id FROM crops WHERE id = $1 AND farmer_id = $2 FOR UPDATE',
      [req.params.id, req.user.id]
    )
    if (!owned.rows[0]) {
      await client.query('ROLLBACK')
      res.status(404).json({ success: false, message: 'Crop listing not found or not owned by you' })
      return
    }
    const result = await client.query(
      `UPDATE crops SET crop_name=$1, variety=$2, quantity=$3, unit=$4,
       quality_grade=$5, expected_price=$6, harvest_season=$7, harvest_date=$8,
       village=$9, mandal=$10, district=$11, description=$12,
       updated_at=CURRENT_TIMESTAMP
       WHERE id=$13 AND farmer_id=$14 RETURNING *`,
      [
        req.body.cropName.trim(), req.body.variety?.trim() || null,
        req.body.quantity, req.body.unit, req.body.qualityGrade,
        req.body.expectedPrice, req.body.harvestSeason, req.body.harvestDate,
        req.body.village.trim(), req.body.mandal.trim(), req.body.district.trim(),
        req.body.description?.trim() || null, req.params.id, req.user.id
      ]
    )
    if (Array.isArray(req.body.imageUrls)) {
      await client.query('DELETE FROM crop_images WHERE crop_id = $1', [req.params.id])
      for (const imageUrl of req.body.imageUrls) {
        if (typeof imageUrl === 'string' && imageUrl.trim()) {
          await client.query(
            'INSERT INTO crop_images (crop_id, image_url) VALUES ($1, $2)',
            [req.params.id, imageUrl.trim()]
          )
        }
      }
    }
    await client.query('COMMIT')
    res.json({ success: true, crop: result.rows[0] })
  } catch (error) {
    await client.query('ROLLBACK')
    next(error)
  } finally {
    client.release()
  }
})

router.delete('/:id', authenticate, authorize('farmer'), async (req, res, next) => {
  try {
    const result = await pool.query(
      'DELETE FROM crops WHERE id = $1 AND farmer_id = $2 RETURNING id',
      [req.params.id, req.user.id]
    )
    if (!result.rows[0]) {
      res.status(404).json({ success: false, message: 'Crop listing not found or not owned by you' })
      return
    }
    res.json({ success: true, message: 'Crop listing deleted' })
  } catch (error) {
    next(error)
  }
})

module.exports = router
