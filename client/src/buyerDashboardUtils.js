export function getBuyerDashboardStats(crops = [], enquiries = []) {
  return {
    availableCrops: crops.length,
    totalEnquiries: enquiries.length,
    pendingEnquiries: enquiries.filter((item) => item.status === 'pending').length,
    acceptedEnquiries: enquiries.filter((item) => item.status === 'accepted').length
  }
}

export function getRecentBuyerActivity(crops = [], enquiries = [], limit = 6) {
  const cropActivity = crops.slice(0, 3).map((crop) => ({
    id: `crop-${crop.id}`,
    type: 'crop',
    title: `${crop.crop_name} is available`,
    detail: `${crop.quantity} ${crop.unit} · ${crop.district}`,
    date: crop.updated_at || crop.created_at
  }))
  const enquiryActivity = enquiries.map((enquiry) => ({
    id: `enquiry-${enquiry.id}`,
    type: 'enquiry',
    title: `Enquiry for ${enquiry.crop_name}`,
    detail: `${enquiry.quantity} ${enquiry.unit} · ${enquiry.status}`,
    date: enquiry.updated_at || enquiry.created_at
  }))
  return [...cropActivity, ...enquiryActivity]
    .sort((left, right) => new Date(right.date || 0).getTime() - new Date(left.date || 0).getTime())
    .slice(0, limit)
}

export function filterAndSortCrops(crops = [], filters = {}) {
  const query = String(filters.search || '').trim().toLowerCase()
  const district = String(filters.district || '').trim().toLowerCase()
  const mandal = String(filters.mandal || '').trim().toLowerCase()
  const quality = String(filters.quality || '').trim().toLowerCase()
  const minPrice = Number(filters.minPrice)
  const maxPrice = Number(filters.maxPrice)
  const minQuantity = Number(filters.minQuantity)

  const filtered = crops.filter((crop) => {
    const searchable = [crop.crop_name, crop.variety, crop.farmer_name]
      .some((value) => String(value || '').toLowerCase().includes(query))
    return searchable
      && (!district || String(crop.district || '').toLowerCase().includes(district))
      && (!mandal || String(crop.mandal || '').toLowerCase().includes(mandal))
      && (!quality || String(crop.quality_grade || '').toLowerCase() === quality)
      && (!Number.isFinite(minPrice) || Number(crop.expected_price) >= minPrice)
      && (!Number.isFinite(maxPrice) || Number(crop.expected_price) <= maxPrice)
      && (!Number.isFinite(minQuantity) || Number(crop.quantity) >= minQuantity)
  })

  const sort = filters.sort || 'latest'
  return [...filtered].sort((left, right) => {
    if (sort === 'price-low') return Number(left.expected_price) - Number(right.expected_price)
    if (sort === 'price-high') return Number(right.expected_price) - Number(left.expected_price)
    return new Date(right.created_at || 0).getTime() - new Date(left.created_at || 0).getTime()
  })
}

export function uniqueFarmers(crops = []) {
  const farmers = new Map()
  for (const crop of crops) {
    const key = crop.farmer_id || crop.farmer_name
    if (!key || farmers.has(key)) continue
    farmers.set(key, {
      id: crop.farmer_id,
      name: crop.farmer_name,
      village: crop.village,
      mandal: crop.mandal,
      district: crop.district,
      cropCount: 1
    })
  }
  for (const crop of crops) {
    const key = crop.farmer_id || crop.farmer_name
    const farmer = farmers.get(key)
    if (farmer) farmer.cropCount += 1
  }
  return [...farmers.values()].map((farmer) => ({ ...farmer, cropCount: farmer.cropCount - 1 }))
}
