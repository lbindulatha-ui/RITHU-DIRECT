export function getFarmerDashboardStats(crops = [], enquiries = []) {
  return {
    totalCrops: crops.length,
    activeListings: crops.filter((crop) => crop.status === 'active').length,
    pendingEnquiries: enquiries.filter((enquiry) => enquiry.status === 'pending').length,
    totalEnquiries: enquiries.length
  }
}

export function getRecentFarmerActivity(crops = [], enquiries = [], limit = 6) {
  const cropActivity = crops.map((crop) => ({
    id: `crop-${crop.id}`,
    type: 'crop',
    title: `Listed ${crop.crop_name}`,
    detail: `${crop.quantity} ${crop.unit} · ${crop.status}`,
    date: crop.updated_at || crop.created_at
  }))
  const enquiryActivity = enquiries.map((enquiry) => ({
    id: `enquiry-${enquiry.id}`,
    type: 'enquiry',
    title: `Enquiry from ${enquiry.buyer_name || 'buyer'}`,
    detail: `${enquiry.crop_name} · ${enquiry.status}`,
    date: enquiry.updated_at || enquiry.created_at
  }))

  return [...cropActivity, ...enquiryActivity]
    .sort((left, right) => new Date(right.date || 0).getTime() - new Date(left.date || 0).getTime())
    .slice(0, limit)
}

export function filterFarmerCrops(crops = [], { search = '', status = 'all' } = {}) {
  const query = search.trim().toLowerCase()
  return crops.filter((crop) => {
    const matchesSearch = !query
      || [crop.crop_name, crop.variety, crop.district].some((value) => String(value || '').toLowerCase().includes(query))
    return matchesSearch && (status === 'all' || crop.status === status)
  })
}
