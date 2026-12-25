import test from 'node:test'
import assert from 'node:assert/strict'
import {
  filterFarmerCrops,
  getFarmerDashboardStats,
  getRecentFarmerActivity
} from '../src/farmerDashboardUtils.js'

const crops = [
  { id: 1, crop_name: 'Paddy', variety: 'Sona Masuri', district: 'East Godavari', quantity: 12, unit: 'quintal', status: 'active', created_at: '2026-12-10T10:00:00Z' },
  { id: 2, crop_name: 'Turmeric', variety: 'Salem', district: 'Alluri Sitharama Raju', quantity: 4, unit: 'quintal', status: 'pending', created_at: '2026-12-11T10:00:00Z' }
]

const enquiries = [
  { id: 10, buyer_name: 'A Buyer', crop_name: 'Paddy', status: 'pending', created_at: '2026-12-12T10:00:00Z' },
  { id: 11, buyer_name: 'B Buyer', crop_name: 'Turmeric', status: 'accepted', created_at: '2026-12-13T10:00:00Z' }
]

test('calculates farmer dashboard counts from authenticated farmer data', () => {
  assert.deepEqual(getFarmerDashboardStats(crops, enquiries), {
    totalCrops: 2,
    activeListings: 1,
    pendingEnquiries: 1,
    totalEnquiries: 2
  })
})

test('filters crop cards by search text and status', () => {
  assert.deepEqual(filterFarmerCrops(crops, { search: 'sona', status: 'all' }).map((crop) => crop.id), [1])
  assert.deepEqual(filterFarmerCrops(crops, { search: '', status: 'pending' }).map((crop) => crop.id), [2])
  assert.deepEqual(filterFarmerCrops(crops, { search: 'not found', status: 'all' }), [])
})

test('builds recent activity in newest-first order', () => {
  const activity = getRecentFarmerActivity(crops, enquiries)
  assert.equal(activity[0].id, 'enquiry-11')
  assert.equal(activity[1].id, 'enquiry-10')
  assert.equal(activity[2].id, 'crop-2')
})
