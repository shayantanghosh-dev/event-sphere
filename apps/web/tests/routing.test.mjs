import test from 'node:test'
import assert from 'node:assert/strict'
import { isPublicRoute, requiredRole, roleHome, safeRedirectPath } from '../src/lib/auth/routing.ts'

test('public routes are explicit, including market search and auth callback', () => {
  for (const p of ['/', '/vendors', '/vendors/example', '/auth/callback', '/api/v1/vendors', '/api/v1/vendors/example']) assert.equal(isPublicRoute(p), true, p)
  for (const p of ['/admin/users', '/vendor/dashboard', '/events/example', '/api/v1/admin/users/example', '/api/v1/vendor/profile']) assert.equal(isPublicRoute(p), false, p)
  assert.equal(isPublicRoute('/api/v1/vendors', 'POST'), false)
})
test('role matching uses path boundaries', () => {
  assert.equal(requiredRole('/admin/users'), 'admin')
  assert.equal(requiredRole('/api/v1/vendor/profile'), 'vendor')
  assert.equal(requiredRole('/events/123'), 'customer')
  assert.equal(requiredRole('/vendors/example'), null)
  assert.equal(roleHome('admin'), '/admin')
  assert.equal(roleHome('vendor'), '/vendor/dashboard')
})
test('redirect path cannot leave the application', () => {
  const origin = 'https://example.test'
  assert.equal(safeRedirectPath('/reset-password', origin), '/reset-password')
  assert.equal(safeRedirectPath('/events?view=all', origin), '/events?view=all')
  for (const p of ['https://evil.test', '//evil.test', '/\\evil.test', '/\n/evil.test', null]) {
    assert.equal(safeRedirectPath(p, origin), '/dashboard')
  }
})
