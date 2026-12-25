export function filterAdminUsers(users = [], { search = '', role = 'all', status = 'all' } = {}) {
  const query = search.trim().toLowerCase()
  return users.filter((user) => {
    const matchesSearch = !query || [
      user.name,
      user.email,
      user.phone,
      user.organization_name,
      user.contact_person,
      user.village,
      user.mandal,
      user.district
    ].some((value) => String(value || '').toLowerCase().includes(query))
    return matchesSearch
      && (role === 'all' || user.role === role)
      && (status === 'all' || user.status === status)
  })
}

export function filterAdminCrops(crops = [], { search = '', district = '', status = 'all' } = {}) {
  const query = search.trim().toLowerCase()
  const districtQuery = district.trim().toLowerCase()
  return crops.filter((crop) => {
    const matchesSearch = !query || [
      crop.crop_name,
      crop.variety,
      crop.farmer_name,
      crop.quality_grade
    ].some((value) => String(value || '').toLowerCase().includes(query))
    return matchesSearch
      && (!districtQuery || String(crop.district || '').toLowerCase().includes(districtQuery))
      && (status === 'all' || crop.status === status)
  })
}

export function adminTrendSeries(trends = [], role) {
  const filtered = role ? trends.filter((item) => item.role === role) : trends
  return [...filtered]
    .sort((left, right) => String(left.date).localeCompare(String(right.date)))
    .slice(-14)
}

export function adminDashboardStats(dashboard = {}) {
  return {
    farmers: Number(dashboard.farmers || 0),
    buyers: Number(dashboard.buyers || 0),
    crops: Number(dashboard.crops || 0),
    active_crops: Number(dashboard.active_crops || 0),
    pending_farmer_verifications: Number(dashboard.pending_farmer_verifications || 0),
    pending_buyer_verifications: Number(dashboard.pending_buyer_verifications || 0),
    enquiries: Number(dashboard.enquiries || 0)
  }
}
