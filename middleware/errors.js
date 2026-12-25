function notFound(req, res) {
  res.status(404).json({
    success: false,
    message: 'API route not found'
  })
}

function errorHandler(error, req, res, next) {
  if (res.headersSent) {
    next(error)
    return
  }

  if (error?.code === '23505') {
    res.status(409).json({
      success: false,
      message: 'An account with that mobile number or email already exists'
    })
    return
  }

  if (error?.code === '23503') {
    res.status(409).json({
      success: false,
      message: 'Related record does not exist'
    })
    return
  }

  if (error?.message === 'Origin is not allowed by CORS') {
    res.status(403).json({
      success: false,
      message: 'Origin is not allowed'
    })
    return
  }

  console.error(error)
  res.status(error.status || 500).json({
    success: false,
    message: error.status ? error.message : 'An unexpected server error occurred'
  })
}

module.exports = { notFound, errorHandler }
