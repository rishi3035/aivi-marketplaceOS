import test from 'node:test'
import assert from 'node:assert/strict'
import pg from 'pg'
import { PGlite } from '@electric-sql/pglite'
import { randomUUID } from 'node:crypto'

// Use the production Postgres queries in an isolated in-process database. Never contact a real account.
test('public catalog, authenticated sales, separate owner, uploads and stock updates', async (t) => {
  const db = new PGlite()
  t.after(async () => {
    await db.close()
  })
  t.mock.method(pg.Pool.prototype, 'query', async (text, values) => {
    const result = await db.query(text, values)
    return { rows: result.rows, rowCount: result.affectedRows }
  })
  process.env.DATABASE_URL = 'postgresql://localhost/mock'
  process.env.MARKETOS_SUPPORT_PASSWORD = randomUUID()
  process.env.MARKETOS_SALES_1_PASSWORD = randomUUID()
  const api = await import('../app/api/workspace/route.ts')
  const session = await import('../app/api/session/route.ts')
  const store = await import('../app/api/store/route.ts')
  const req = (query = '', cookie = '', body, method = 'POST') =>
    new Request('https://marketos.example.test/api/' + query, {
      method: body ? method : 'GET',
      headers: { cookie, 'X-MarketOS': '1', 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
    })
  async function login(password) {
    const r = await session.POST(req('', '', { password }))
    assert.equal(r.status, 200)
    return r.headers.get('Set-Cookie').split(';')[0]
  }
  const support = await login(process.env.MARKETOS_SUPPORT_PASSWORD)
  const rep = await login(process.env.MARKETOS_SALES_1_PASSWORD)
  assert.equal((await api.GET(req())).status, 401)
  const get = async (cookie) => (await api.GET(req('', cookie))).json()
  const save = async (cookie, state) => api.PUT(req('', cookie, state, 'PUT'))
  const state = await get(support)
  assert.equal(state.stores.length, 3)
  assert.equal((await get(rep)).stores.length, 3)
  assert.equal(
    state.stores.every((s) => s.published),
    true,
  )
  assert.equal((await save(support, { ...state, stores: state.stores.slice(1) })).status, 403)
  assert.equal((await session.POST(req('', support, { handoff: 'greencross' }))).status, 403)
  assert.equal((await save(rep, state)).status, 403)
  async function upload(photo) {
    const r = await api.POST(
      new Request('https://marketos.example.test/api/workspace', {
        method: 'POST',
        headers: {
          cookie: rep,
          'X-MarketOS': '1',
          'X-MarketOS-Photo': photo ? '1' : '0',
          'Content-Type': photo ? 'image/jpeg' : 'application/pdf',
        },
        body: photo ? new Uint8Array([255, 216, 255, 0]) : '%PDF-1.4 sample',
      }),
    )
    assert.equal(r.status, 200)
    return (await r.json()).url
  }
  const photo = await upload(true),
    doc = await upload(false)
  const s = state.stores[0]
  s.documents.push({ label: 'test', name: 'demo.pdf', url: doc })
  s.photos.push(photo)
  assert.equal((await save(support, state)).status, 200)
  assert.equal((await save(support, state)).status, 409)
  assert.equal((await api.GET(req(photo))).status, 200)
  assert.equal((await api.GET(req(doc))).status, 404)
  assert.equal((await api.GET(req(doc, support))).status, 200)
  const salesState = await get(rep)
  const visit = { ...salesState.stores.find((s) => s.id === 'wellness'), published: true }
  salesState.stores = salesState.stores.map((s) => (s.id === visit.id ? visit : s))
  assert.equal((await save(rep, salesState)).status, 200)
  assert.equal((await store.GET(req('?slug=wellness'))).status, 200)
  const supportCheck = await get(support)
  assert.equal(supportCheck.stores.length, 4)
  const credential = await session.POST(req('', rep, { handoff: s.id }))
  const owner = await login((await credential.json()).code)
  assert.equal((await get(owner)).stores.length, 1)
  assert.equal((await store.GET(req('?slug=not-a-store'))).status, 404)
  const endpoint = '?slug=greencross'
  const view = await (await store.GET(req(endpoint))).json()
  assert.deepEqual(view.shop.documents, [])
  assert.equal(view.shop.email, '')
  assert.equal(view.shop.orders.length, 0)
  const order = {
    revision: view.revision,
    id: 'MO-FBC209',
    method: 'Pickup',
    customer: 'Rahul',
    lines: [{ sku: 'DEMO-01', qty: 2 }],
  }
  assert.equal(
    (await store.POST(req(endpoint, '', { ...order, lines: [{ sku: 'LIST-00', qty: 1 }] }))).status,
    400,
  )
  assert.equal((await store.POST(req(endpoint, '', order))).status, 200)
  const recorded = await get(owner)
  assert.equal(recorded.stores[0].orders[0].id, order.id)
  assert.equal(recorded.stores[0].items[0].stock, 30)
  recorded.stores[0].items[0].stock += 10
  recorded.stores[0].orders[0].stage = 2
  assert.equal((await save(owner, recorded)).status, 200)
  const after = await (await store.GET(req(endpoint + '&order=' + order.id))).json()
  assert.equal(after.shop.orders[0].stage, 2)
  assert.equal(after.shop.items[0].stock, 40)
})
