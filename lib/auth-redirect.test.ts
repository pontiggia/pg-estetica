import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DEFAULT_AFTER_LOGIN, safeNextPath } from './auth-redirect.ts'

test('keeps paths inside the site', () => {
  assert.equal(safeNextPath('/mis-turnos'), '/mis-turnos')
  assert.equal(safeNextPath('/reservar?promo=abc'), '/reservar?promo=abc')
  assert.equal(safeNextPath('/admin/turnos'), '/admin/turnos')
})

test('falls back when there is nothing to go to', () => {
  assert.equal(safeNextPath(null), DEFAULT_AFTER_LOGIN)
  assert.equal(safeNextPath(undefined), DEFAULT_AFTER_LOGIN)
  assert.equal(safeNextPath(''), DEFAULT_AFTER_LOGIN)
  assert.equal(safeNextPath(null, '/'), '/')
})

test('never leaves the site', () => {
  assert.equal(safeNextPath('https://evil.com'), DEFAULT_AFTER_LOGIN)
  assert.equal(safeNextPath('//evil.com'), DEFAULT_AFTER_LOGIN)
  assert.equal(safeNextPath('/\\evil.com'), DEFAULT_AFTER_LOGIN)
  assert.equal(safeNextPath('javascript:alert(1)'), DEFAULT_AFTER_LOGIN)
  assert.equal(safeNextPath('/ok\nSet-Cookie: x=1'), DEFAULT_AFTER_LOGIN)
})

test('never loops back into the login pages', () => {
  assert.equal(safeNextPath('/auth/login'), DEFAULT_AFTER_LOGIN)
  assert.equal(safeNextPath('/auth/callback?code=1'), DEFAULT_AFTER_LOGIN)
})
