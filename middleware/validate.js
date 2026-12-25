const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const mobilePattern = /^[6-9]\d{9}$/

function getBody(req) {
  if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
    req.body = {}
  }
  return req.body
}

function normalizedText(body, field, maxLength, errors, required = true) {
  const value = typeof body[field] === 'string' ? body[field].trim() : ''
  if (required && !value) {
    errors[field] = 'This field is required'
  } else if (value.length > maxLength) {
    errors[field] = `Must be ${maxLength} characters or fewer`
  }
  body[field] = value
  return value
}

function validatePassword(password, errors) {
  if (typeof password !== 'string' || password.length < 8) {
    errors.password = 'Password must be at least 8 characters'
  } else if (Buffer.byteLength(password, 'utf8') > 72) {
    errors.password = 'Password must be no more than 72 bytes'
  }
}

function validateEmail(body, errors, required) {
  const email = normalizedText(body, 'email', 150, errors, required).toLowerCase()
  body.email = email
  if (email && !emailPattern.test(email)) errors.email = 'Enter a valid email address'
  if (!required && !email) body.email = null
}

function validationError(res, message, fields) {
  return res.status(400).json({
    success: false,
    message,
    errors: fields
  })
}

function validateRegisterFarmer(req, res, next) {
  const body = getBody(req)
  const errors = {}
  normalizedText(body, 'fullName', 150, errors)
  body.mobile = typeof body.mobile === 'string' ? body.mobile.trim() : ''
  if (!mobilePattern.test(body.mobile)) errors.mobile = 'Enter a valid 10-digit Indian mobile number'
  validateEmail(body, errors, false)
  validatePassword(body.password, errors)
  normalizedText(body, 'district', 120, errors)
  normalizedText(body, 'mandal', 120, errors)
  normalizedText(body, 'village', 120, errors)
  if (Object.keys(errors).length) {
    validationError(res, 'Please correct the highlighted fields', errors)
    return
  }
  next()
}

function validateRegisterBuyer(req, res, next) {
  const body = getBody(req)
  const errors = {}
  normalizedText(body, 'organizationName', 180, errors)
  normalizedText(body, 'contactPerson', 150, errors)
  body.mobile = typeof body.mobile === 'string' ? body.mobile.trim() : ''
  if (!mobilePattern.test(body.mobile)) errors.mobile = 'Enter a valid 10-digit Indian mobile number'
  validateEmail(body, errors, true)
  validatePassword(body.password, errors)
  body.buyerType = typeof body.buyerType === 'string' ? body.buyerType.toLowerCase() : ''
  if (!['government', 'private'].includes(body.buyerType)) errors.buyerType = 'Buyer type must be government or private'
  normalizedText(body, 'address', 2000, errors)
  if (Object.keys(errors).length) {
    validationError(res, 'Please correct the highlighted fields', errors)
    return
  }
  next()
}

function validateLogin(req, res, next) {
  const body = getBody(req)
  const errors = {}
  body.mobile = typeof body.mobile === 'string' ? body.mobile.trim() : ''
  if (!mobilePattern.test(body.mobile)) errors.mobile = 'Enter a valid 10-digit Indian mobile number'
  if (typeof body.password !== 'string' || !body.password) {
    errors.password = 'Password is required'
  } else if (Buffer.byteLength(body.password, 'utf8') > 72) {
    errors.password = 'Password must be no more than 72 bytes'
  }
  if (Object.keys(errors).length) {
    validationError(res, 'Please correct the highlighted fields', errors)
    return
  }
  next()
}

function validateCrop(req, res, next) {
  const required = ['cropName', 'quantity', 'unit', 'qualityGrade', 'expectedPrice', 'harvestSeason', 'harvestDate', 'village', 'mandal', 'district']
  const errors = {}
  required.forEach((field) => {
    if (req.body[field] === undefined || req.body[field] === null || String(req.body[field]).trim() === '') {
      errors[field] = 'This field is required'
    }
  })
  if (!['kg', 'quintal', 'ton'].includes(req.body.unit)) errors.unit = 'Unit must be kg, quintal, or ton'
  if (Number(req.body.quantity) <= 0) errors.quantity = 'Quantity must be greater than zero'
  if (Number(req.body.expectedPrice) <= 0) errors.expectedPrice = 'Expected price must be greater than zero'
  if (Object.keys(errors).length) {
    validationError(res, 'Please correct the highlighted fields', errors)
    return
  }
  next()
}

module.exports = {
  validateRegisterFarmer,
  validateRegisterBuyer,
  validateLogin,
  validateCrop
}
