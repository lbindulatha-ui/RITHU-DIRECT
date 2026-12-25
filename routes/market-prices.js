const express = require('express')
const pool = require('../config/db')

const router = express.Router()

const demoPrices = [
  {
    crop_name: 'Geedi Mamidi',
    district: 'Alluri Sitharama Raju',
    rate_type: 'government',
    price_per_unit: 4200,
    unit: 'quintal',
    price_date: '2026-12-15',
    source: 'Demo data - replace with verified government rates',
    is_demo: true
  },
  {
    crop_name: 'Vari',
    district: 'Alluri Sitharama Raju',
    rate_type: 'government',
    price_per_unit: 2450,
    unit: 'quintal',
    price_date: '2026-12-15',
    source: 'Demo data - replace with verified government rates',
    is_demo: true
  }
]

router.get('/', async (req, res, next) => {
  try {
    const values = []
    const clauses = []
    if (req.query.crop) {
      values.push(`%${req.query.crop}%`)
      clauses.push(`crop_name ILIKE $${values.length}`)
    }
    if (req.query.district) {
      values.push(`%${req.query.district}%`)
      clauses.push(`district ILIKE $${values.length}`)
    }
    if (req.query.rateType) {
      values.push(req.query.rateType)
      clauses.push(`rate_type = $${values.length}`)
    }
    const result = await pool.query(
      `SELECT * FROM market_prices
       ${clauses.length ? `WHERE ${clauses.join(' AND ')}` : ''}
       ORDER BY price_date DESC, crop_name`,
      values
    )
    if (result.rows.length) {
      res.json({ success: true, demo: false, prices: result.rows })
      return
    }
    res.json({ success: true, demo: true, prices: demoPrices })
  } catch (error) {
    next(error)
  }
})

router.get('/:cropId', async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT * FROM market_prices
       WHERE crop_name ILIKE $1 OR crop_id::text = $1
       ORDER BY price_date DESC`,
      [`%${req.params.cropId}%`]
    )
    if (result.rows.length) {
      res.json({ success: true, demo: false, prices: result.rows })
      return
    }
    const fallback = demoPrices.filter((price) =>
      price.crop_name.toLowerCase().includes(req.params.cropId.toLowerCase())
    )
    res.json({ success: true, demo: true, prices: fallback })
  } catch (error) {
    next(error)
  }
})

module.exports = router
