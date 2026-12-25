export function dashboardPathForRole(role) {
  const paths = {
    farmer: '/farmer/dashboard',
    buyer: '/buyer/dashboard',
    admin: '/admin/dashboard'
  }
  return paths[role] || '/'
}
