import test from 'node:test'
import assert from 'node:assert/strict'
import worker from './worker.js'

test('only allowed feedback reaches Discord', async t => {
  const origin = 'https://example.org'
  const discord = t.mock.method(globalThis, 'fetch', async () => new Response())
  const limit = t.mock.fn(async () => ({success: false}))
  const env = {SITE_ORIGIN: origin, FEEDBACK_LIMITER: {limit}}
  const send = async (method = 'POST', site = origin) => {
    const body = JSON.stringify({subject:'Test', message:'Hello'})
    const headers = {Origin: site, 'CF-Connecting-IP':'192.0.2.1',
      'Content-Type':'application/json', 'Content-Length':String(body.length)}
    const req = new Request(origin, {method, headers, body:method==='POST'?body:undefined})
    return worker.fetch(req, env)
  }
  assert.equal((await send('OPTIONS')).status, 204)
  assert.equal((await send('POST', 'https://other.example')).status, 403)
  assert.equal(limit.mock.callCount(), 0)
  const blocked = await send()
  assert.equal(blocked.status, 429)
  assert.equal(blocked.headers.get('Access-Control-Allow-Origin'), origin)
  assert.deepEqual(limit.mock.calls[0].arguments, [{key:'192.0.2.1'}])
  limit.mock.mockImplementation(async () => { throw Error('Unavailable') })
  assert.equal((await send()).status, 503)
  assert.equal(discord.mock.callCount(), 0)
  limit.mock.mockImplementation(async () => ({success:true}))
  assert.equal((await send()).status, 204)
  assert.equal(discord.mock.callCount(), 1)
})
