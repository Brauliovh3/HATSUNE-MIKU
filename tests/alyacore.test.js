import test from 'node:test'
import assert from 'node:assert/strict'
import { alyaCoreUrl, sanitizeAlyaCoreError } from '../nucleo/system/alyacore.js'

test('AlyaCore usa la clave de settings y sus cambios posteriores', () => {
  global.APIs = { alyacore: { url: 'https://api.alyacore.xyz', key: ' clave + 1 ' } }
  const url = new URL(alyaCoreUrl('/random/waifu', { query: 'hola mundo' }))
  assert.equal(url.origin, 'https://api.alyacore.xyz')
  assert.equal(url.pathname, '/random/waifu')
  assert.equal(url.searchParams.get('query'), 'hola mundo')
  assert.equal(url.searchParams.get('key'), 'clave + 1')

  global.APIs.alyacore.key = 'otra'
  assert.equal(new URL(alyaCoreUrl('/random/waifu')).searchParams.get('key'), 'otra')
})

test('AlyaCore exige una clave y no la envía a otro origen', () => {
  global.APIs = { alyacore: { url: 'https://api.alyacore.xyz', key: '  ' } }
  assert.throws(() => alyaCoreUrl('/random/waifu'), /settings\.js/)
  global.APIs.alyacore.key = 'clave'
  assert.throws(() => alyaCoreUrl('https://example.com/'), /endpoint de AlyaCore/)
  global.APIs.alyacore.url = 'https://example.com'
  assert.throws(() => alyaCoreUrl('/random/waifu'), /endpoint de AlyaCore/)
})

test('los errores no muestran la clave configurada ni su forma codificada', () => {
  global.APIs = { alyacore: { url: 'https://api.alyacore.xyz', key: 'clave + 1' } }
  const error = 'clave + 1 clave%20%2B%201 clave+%2B+1 https://api.alyacore.xyz/?key=otra'
  assert.equal(sanitizeAlyaCoreError(error), '[redacted] [redacted] [redacted] https://api.alyacore.xyz/?key=[redacted]')
})
