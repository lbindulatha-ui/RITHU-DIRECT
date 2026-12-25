const attempts = new Map()

function authRateLimit(req, res, next) {
  const key = `${req.ip}:${req.path}`
  const now = Date.now()
  const windowMs = Number(process.env.AUTH_RATE_WINDOW_MS) || 15 * 60 * 1000
  const max = Number(process.env.AUTH_RATE_MAX) || 10
  const record = attempts.get(key)

  if (!record || now - record.start > windowMs) {
    attempts.set(key, { start: now, count: 1 })
    next()
    return
  }

  record.count += 1
  if (record.count > max) {
    res.set('Retry-After', Math.ceil((windowMs - (now - record.start)) / 1000))
    res.status(429).json({
      success: false,
      message: 'Too many attempts. Please try again later.'
    })
    return
  }

  next()
}

module.exports = authRateLimit
