import test from 'node:test'
import assert from 'node:assert/strict'
import {
  filterAndSortCrops,
  getBuyerDashboardStats,
  getRecentBuyerActivity,
  uniqueFarmers
} from '../src/buyerDashboardUtils.js'

const crops = [
  { id: 1, crop_name: 'Paddy', variety: 'Sona Masuri', farmer_id: 7, farmer_name: 'Farmer One', village: 'A', mandal: 'M1', district: 'D1', quantity: 20, unit: 'quintal', quality_grade: 'Grade A', expected_price: 2400, created_at: '2026-12-10T10:00:00Z' },
  { id: 2, crop_name: 'Turmeric', variety: 'Salem', farmer_id: 8, farmer_name: 'Farmer Two', village: 'B', mandal: 'M2', district: 'D2', quantity: 8, unit: 'quintal', quality_grade: 'Grade B', expected_price: 5200, created_at: '2026-12-11T10:00:00Z' }
]

const enquiries = [
  { id: 10, crop_name: 'Paddy', status: 'pending', quantity: 5, unit: 'quintal', created_at: '2026-12-12T10:00:00Z' },
  { id: 11, crop_name: 'Turmeric', status: 'accepted', quantity: 2, unit: 'quintal', created_at: '2026-12-13T10:00:00Z' }
]

test('calculates buyer dashboard counts from actual crop and enquiry data', () => {
  assert.deepEqual(getBuyerDashboardStats(crops, enquiries), {
    availableCrops: 2,
    totalEnquiries: 2,
    pendingEnquiries: 1,
    acceptedEnquiries: 1
  })
})

test('filters and sorts crop marketplace data', () => {
  assert.deepEqual(filterAndSortCrops(crops, { search: 'sona', sort: 'latest' }).map((crop) => crop.id), [1])
  assert.deepEqual(filterAndSortCrops(crops, { district: 'd2', quality: 'Grade B', minPrice: 5000, minQuantity: 5, sort: 'latest' }).map((crop) => crop.id), [2])
  assert.deepEqual(filterAndSortCrops(crops, { sort: 'price-low' }).map((crop) => crop.id), [1, 2])
})

test('derives farmer directory entries from active crop listings', () => {
  assert.deepEqual(uniqueFarmers(crops).map((farmer) => farmer.name), ['Farmer One', 'Farmer Two'])
})

test('orders recent buyer activity newest first', () => {
  assert.equal(getRecentBuyerActivity(crops, enquiries)[0].id, 'enquiry-11')
})
