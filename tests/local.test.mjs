import 'fake-indexeddb/auto'
import test from 'node:test'
import assert from 'node:assert/strict'
import { place } from '../app/model.ts'
import { workspace, persist, getStore, shopSave } from '../app/storage.ts'
test('zero-config browser demo persists stores, sample orders and revisions', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => Response.json({ mode: 'local' }))
  globalThis.sessionStorage = { getItem: () => 'Sales 1' }
  const state = await workspace()
  assert.equal(state.stores.length, 3)
  assert.equal(state.mode, 'local')
  state.stores[0].name = 'Test corner'
  await persist(state)
  const { shop, revision } = await getStore('greencross', '')
  assert.equal(shop.name, 'Test corner')
  const next = place(shop, new Map([['DEMO-01', 1]]), 'Pickup', 'Neha')
  await shopSave('greencross', revision, next)
  const fresh = await workspace()
  assert.equal(fresh.stores[0].items[0].stock, 31)
  assert.equal(fresh.stores[0].orders[0].customer, 'Neha')
  await assert.rejects(() => persist(state))
})
