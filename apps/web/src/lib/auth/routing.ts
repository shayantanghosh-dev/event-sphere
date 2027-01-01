export function isPublicRoute(pathname: string, method = 'GET') {
  if (['/', '/login', '/register', '/forgot-password', '/reset-password', '/verify-email', '/auth/callback', '/suspended', '/vendors', '/categories', '/privacy', '/terms'].includes(pathname)) return true
  if (/^\/vendors\/[^/]+$/.test(pathname)) return true
  if (['GET','HEAD'].includes(method) && /^\/api\/v1\/media\/[a-f0-9-]+$/.test(pathname)) return true
  return ['GET', 'HEAD'].includes(method) && /^\/api\/v1\/vendors(?:\/[^/]+)?$/.test(pathname)
}
function under(pathname: string, prefix: string) {
  return pathname === prefix || pathname.startsWith(prefix + '/')
}
export function requiredRole(pathname: string) {
  if (under(pathname, '/admin') || under(pathname, '/api/v1/admin')) return 'admin'
  if (under(pathname, '/vendor') || under(pathname, '/api/v1/vendor')) return 'vendor'
  if (['/dashboard','/events','/favorites','/profile','/messages','/bookings','/notifications','/api/v1/favorites','/api/v1/events'].some(prefix => under(pathname, prefix))) return 'customer'
  return null
}
export function roleHome(role: string | undefined) {
  return role === 'admin' ? '/admin' : role === 'vendor' ? '/vendor/dashboard' : '/dashboard'
}
export function safeRedirectPath(value: string | null, origin: string, fallback = '/dashboard') {
  if (!value || !value.startsWith('/') || value.startsWith('//') || /[\\\u0000-\u0020]/.test(value)) return fallback
  try {
    const url = new URL(value, origin)
    return url.origin === origin ? url.pathname + url.search + url.hash : fallback
  } catch {
    return fallback
  }
}
