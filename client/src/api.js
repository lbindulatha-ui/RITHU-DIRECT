const fallbackApiUrl = (() => {
  if (typeof window === 'undefined') return 'http://localhost:5000'
  const apiUrl = new URL(window.location.origin)
  apiUrl.port = '5000'
  apiUrl.pathname = ''
  apiUrl.search = ''
  apiUrl.hash = ''
  return apiUrl.toString().replace(/\/+$/, '')
})()

export const API_BASE_URL = (import.meta.env.VITE_API_URL || fallbackApiUrl).replace(/\/+$/, '')

async function request(path, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
    credentials: 'include'
  })

  const contentType = response.headers.get('content-type') || ''
  const data = contentType.includes('application/json')
    ? await response.json()
    : { success: false, message: await response.text() }

  if (!response.ok) {
    const error = new Error(data.message || 'Request failed')
    error.errors = data.errors
    error.status = response.status
    throw error
  }
  return data
}

export const api = {
  login: (mobile, password) => request('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ mobile, password })
  }),
  registerFarmer: (data) => request('/api/auth/register/farmer', {
    method: 'POST',
    body: JSON.stringify(data)
  }),
  registerBuyer: (data) => request('/api/auth/register/buyer', {
    method: 'POST',
    body: JSON.stringify(data)
  }),
  logout: () => request('/api/auth/logout', { method: 'POST' }),
  getMe: () => request('/api/auth/me'),
  getFarmerProfile: () => request('/api/farmers/profile'),
  updateFarmerProfile: (data) => request('/api/farmers/profile', {
    method: 'PUT',
    body: JSON.stringify(data)
  }),
  getFarmerNotifications: () => request('/api/farmers/notifications'),
  getBuyerProfile: () => request('/api/buyers/profile'),
  updateBuyerProfile: (data) => request('/api/buyers/profile', {
    method: 'PUT',
    body: JSON.stringify(data)
  }),
  getBuyerNotifications: () => request('/api/buyers/notifications'),
  getMyCrops: () => request('/api/crops/mine'),
  getCrops: (params = {}) => {
    const query = new URLSearchParams(
      Object.entries(params).filter(([, value]) => value !== '' && value !== undefined)
    ).toString()
    return request(`/api/crops${query ? `?${query}` : ''}`)
  },
  getCrop: (id) => request(`/api/crops/${id}`),
  createCrop: (data) => request('/api/crops', {
    method: 'POST',
    body: JSON.stringify(data)
  }),
  updateCrop: (id, data) => request(`/api/crops/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data)
  }),
  deleteCrop: (id) => request(`/api/crops/${id}`, { method: 'DELETE' }),
  getMarketPrices: (params = {}) => {
    const query = new URLSearchParams(
      Object.entries(params).filter(([, value]) => value !== '' && value !== undefined)
    ).toString()
    return request(`/api/market-prices${query ? `?${query}` : ''}`)
  },
  createEnquiry: (data) => request('/api/enquiries', {
    method: 'POST',
    body: JSON.stringify(data)
  }),
  getEnquiries: () => request('/api/enquiries'),
  updateEnquiry: (id, status) => request(`/api/enquiries/${id}`, {
    method: 'PUT',
    body: JSON.stringify({ status })
  }),
  getAdminDashboard: () => request('/api/admin/dashboard'),
  getAdminUsers: () => request('/api/admin/users'),
  getAdminCrops: () => request('/api/admin/crops'),
  getAdminLogs: () => request('/api/admin/logs'),
  updateAdminUserStatus: (id, status) => request(`/api/admin/users/${id}/status`, {
    method: 'PUT',
    body: JSON.stringify({ status })
  }),
  updateAdminUserVerification: (id, isVerified) => request(`/api/admin/users/${id}/verification`, {
    method: 'PUT',
    body: JSON.stringify({ isVerified })
  }),
  updateAdminCropStatus: (id, status) => request(`/api/admin/crops/${id}/status`, {
    method: 'PUT',
    body: JSON.stringify({ status })
  }),
  createAdminMarketPrice: (data) => request('/api/admin/market-prices', {
    method: 'POST',
    body: JSON.stringify(data)
  }),
  updateAdminMarketPrice: (id, data) => request(`/api/admin/market-prices/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data)
  }),
  deleteAdminMarketPrice: (id) => request(`/api/admin/market-prices/${id}`, {
    method: 'DELETE'
  })
}
