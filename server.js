const path = require('path')
require('dotenv').config({ path: path.resolve(__dirname, '.env') })

const express = require('express')
const cors = require('cors')
const pool = require('./config/db')
const authRoutes = require('./routes/auth')
const farmerRoutes = require('./routes/farmers')
const cropRoutes = require('./routes/crops')
const marketPriceRoutes = require('./routes/market-prices')
const buyerRoutes = require('./routes/buyers')
const adminRoutes = require('./routes/admin')
const { notFound, errorHandler } = require('./middleware/errors')

const app = express()
const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:5173,http://127.0.0.1:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean)

app.disable('x-powered-by')
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true)
      return
    }
    callback(new Error('Origin is not allowed by CORS'))
  },
  credentials: true
}))
app.use(express.json({ limit: '100kb' }))
app.use(express.urlencoded({ extended: false, limit: '100kb' }))

app.get('/api/health', async (req, res) => {
  try {
    await pool.query('SELECT 1')
    res.json({ success: true, status: 'healthy', database: 'connected' })
  } catch (error) {
    console.error('Database health check failed:', error.message)
    res.status(503).json({
      success: false,
      status: 'unavailable',
      database: 'disconnected'
    })
  }
})

app.use('/api/auth', authRoutes)
app.use('/api/farmers', farmerRoutes)
app.use('/api/crops', cropRoutes)
app.use('/api/market-prices', marketPriceRoutes)
app.use('/api', buyerRoutes)
app.use('/api/admin', adminRoutes)

app.use(notFound)
app.use(errorHandler)

const PORT = Number(process.env.PORT) || 5000

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`RYTHU DIRECT API listening on port ${PORT}`)
  })
}

module.exports = { app, pool }
