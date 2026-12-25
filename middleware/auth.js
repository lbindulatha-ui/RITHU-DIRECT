const jwt = require('jsonwebtoken')
const pool = require('../config/db')

const AUTH_COOKIE = 'rythu_session'
const safeMethods = new Set(['GET', 'HEAD', 'OPTIONS'])

function getJwtSecret() {
  const secret = process.env.JWT_SECRET
  if (
    typeof secret !== 'string'
    || Buffer.byteLength(secret, 'utf8') < 32
    || /^replace-with/i.test(secret)
  ) return null
  return secret
}

function getCookie(header, name) {
  for (const part of (header || '').split(';')) {
    const separator = part.indexOf('=')
    if (separator < 0 || part.slice(0, separator).trim() !== name) continue
    try {
      return decodeURIComponent(part.slice(separator + 1).trim())
    } catch {
      return null
    }
  }
  return null
}

function getToken(req) {
  const header = req.headers.authorization || ''
  if (header.startsWith('Bearer ')) return header.slice(7).trim()
  return getCookie(req.headers.cookie, AUTH_COOKIE)
}

function setSessionCookie(res, token) {
  const payload = jwt.decode(token)
  const maxAge = payload?.exp ? Math.max(0, payload.exp - Math.floor(Date.now() / 1000)) : 0
  const secure = process.env.NODE_ENV === 'production' || process.env.AUTH_COOKIE_SECURE === 'true'
    ? '; Secure'
    : ''
  res.append(
    'Set-Cookie',
    `${AUTH_COOKIE}=${encodeURIComponent(token)}; Path=/api; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure}`
  )
}

function clearSessionCookie(res) {
  const secure = process.env.NODE_ENV === 'production' || process.env.AUTH_COOKIE_SECURE === 'true'
    ? '; Secure'
    : ''
  res.append(
    'Set-Cookie',
    `${AUTH_COOKIE}=; Path=/api; HttpOnly; SameSite=Lax; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT${secure}`
  )
}

function isAllowedOrigin(origin) {
  if (!origin) return false
  const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:5173,http://127.0.0.1:5173')
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean)
  return allowedOrigins.includes(origin)
}

async function authenticate(req, res, next) {
  const token = getToken(req)
  if (!token) {
    res.status(401).json({ success: false, message: 'Authentication required' })
    return
  }

  const hasSessionCookie = Boolean(getCookie(req.headers.cookie, AUTH_COOKIE))
  if (hasSessionCookie && !safeMethods.has(req.method) && !isAllowedOrigin(req.get('origin'))) {
    res.status(403).json({ success: false, message: 'Request origin is not allowed' })
    return
  }

  const secret = getJwtSecret()
  if (!secret) {
    res.status(503).json({ success: false, message: 'Authentication is not configured' })
    return
  }

  let claims
  try {
    claims = jwt.verify(token, secret, { algorithms: ['HS256'] })
  } catch {
    res.status(401).json({ success: false, message: 'Invalid or expired token' })
    return
  }

  if (!Number.isInteger(Number(claims.id)) || Number(claims.id) < 1) {
    res.status(401).json({ success: false, message: 'Invalid or expired token' })
    return
  }

  try {
    const result = await pool.query(
      'SELECT id, name, role, status FROM users WHERE id = $1',
      [claims.id]
    )
    const user = result.rows[0]
    if (!user || user.status !== 'active') {
      res.status(401).json({ success: false, message: 'This account is unavailable' })
      return
    }
    req.user = { id: user.id, name: user.name, role: user.role }
    next()
  } catch (error) {
    next(error)
  }
}

function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      res.status(403).json({ success: false, message: 'Access denied' })
      return
    }
    next()
  }
}

module.exports = {
  authenticate,
  authorize,
  clearSessionCookie,
  setSessionCookie,
  getJwtSecret,
  AUTH_COOKIE
}
