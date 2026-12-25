import test from 'node:test'
import assert from 'node:assert/strict'
import {
  adminDashboardStats,
  adminTrendSeries,
  filterAdminCrops,
  filterAdminUsers
} from '../src/adminDashboardUtils.js'

const users = [
  { id: 1, name: 'Farmer One', phone: '9876543210', role: 'farmer', status: 'active', village: 'A', mandal: 'M', district: 'D' },
  { id: 2, name: 'Buyer One', phone: '9876543211', role: 'buyer', status: 'suspended', organization_name: 'Org' },
  { id: 3, name: 'Admin One', role: 'admin', status: 'active' }
]

const crops = [
  { id: 1, crop_name: 'Paddy', variety: 'Sona', farmer_name: 'Farmer One', district: 'D1', status: 'pending' },
  { id: 2, crop_name: 'Turmeric', variety: 'Salem', farmer_name: 'Farmer Two', district: 'D2', status: 'active' }
]

test('filters admin users by search, role and status', () => {
  assert.deepEqual(filterAdminUsers(users, { search: '9876543211', role: 'buyer', status: 'suspended' }).map((user) => user.id), [2])
  assert.deepEqual(filterAdminUsers(users, { search: 'farmer', role: 'all', status: 'all' }).map((user) => user.id), [1])
})

test('filters admin crops by search, district and status', () => {
  assert.deepEqual(filterAdminCrops(crops, { search: 'sona', district: 'd1', status: 'pending' }).map((crop) => crop.id), [1])
  assert.deepEqual(filterAdminCrops(crops, { search: '', district: '', status: 'active' }).map((crop) => crop.id), [2])
})

test('returns real dashboard stats and chronological trend series', () => {
  assert.deepEqual(adminDashboardStats({ farmers: 3, buyers: 2, crops: 5, active_crops: 4, pending_farmer_verifications: 1, pending_buyer_verifications: 2, enquiries: 6 }), {
    farmers: 3,
    buyers: 2,
    crops: 5,
    active_crops: 4,
    pending_farmer_verifications: 1,
    pending_buyer_verifications: 2,
    enquiries: 6
  })
  assert.deepEqual(adminTrendSeries([{ date: '2026-12-12', role: 'farmer', count: 2 }, { date: '2026-12-11', role: 'farmer', count: 1 }], 'farmer').map((item) => item.date), ['2026-12-11', '2026-12-12'])
})
