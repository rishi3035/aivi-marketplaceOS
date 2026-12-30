import test from 'node:test'
import assert from 'node:assert/strict'
import {
  seed,
  blank,
  storeSlug,
  sitePath,
  groupByGeneric,
  checks,
  place,
  infoItems,
  customerView,
  importRows,
  stages,
  sampleItems,
} from '../app/model.ts'
test('a blank store needs disclosures, sample stores pass', () => {
  assert.ok(checks(blank('a')).some((x) => !x[1]))
  for (const s of seed()) assert.ok(checks(s).every((x) => x[1]))
})
test('brands stay distinct within a generic even with mixed case', () => {
  const examples = infoItems.map((x) => ({ ...x }))
  examples[1].generic = '  PARACETAMOL  '
  assert.equal(groupByGeneric(examples).length, 1)
  assert.equal(groupByGeneric(examples)[0].length, 3)
  assert.equal(examples[1].stock, 0)
})
test('catalog rejects duplicates and invalid numbers before merging', () => {
  const a = ['SKU', 'Brand', 'Price', 'Stock']
  const b = ['A1', 'Pink', '30', '0']
  assert.equal(importRows([a, b], [])[0].stock, 0)
  assert.throws(() => importRows([a, b, b], []), /repeats SKU/)
  assert.throws(() => importRows([a, [...b.slice(0, 3), '-2']], []), /stock/)
  assert.throws(() => importRows([a, ['A', 'Test', 'NaN', '2']], []), /prices/)
})
test('new brand is display only even with a similar name', () => {
  const s = seed()[0]
  assert.throws(() => place(s, new Map([[infoItems[0].sku, 1]]), 'Delivery', 'Rahul'))
  const copy = { ...sampleItems[0], name: 'An edited listing' }
  assert.throws(() => place({ ...s, items: [copy] }, new Map([[copy.sku, 1]]), 'Pickup', 'Rahul'))
})
test('sample checkout decrements stock once and rejects excessive quantities', () => {
  const s = seed()[0],
    p = s.items[0]
  const result = place(s, new Map([[p.sku, 3]]), 'Pickup', 'Rahul')
  assert.equal(result.items[0].stock, p.stock - 3)
  assert.equal(result.orders[0].customer, 'Rahul')
  assert.equal(stages(result.orders[0])[2], 'Ready for pickup')
  assert.equal(stages(s.orders[0])[2], 'Out for delivery')
  assert.throws(() => place(s, new Map([[p.sku, p.stock + 1]]), 'Pickup', 'Rahul'))
  assert.throws(() => place({ ...s, published: false }, new Map([[p.sku, 1]]), 'Pickup', 'Rahul'))
})
test('retail storefront omits owner records, private files, prior orders and cost', () => {
  const s = {
    ...seed()[0],
    face: 'private',
    gst: 'private',
    documents: [{ name: 'test', url: 'private', label: 'test' }],
  }
  const view = customerView(s, '')
  assert.equal(view.email + view.owner + view.gst + view.face, '')
  assert.equal(view.documents.length + view.orders.length, 0)
  assert.equal(view.items[0].cost, null)
  assert.ok(customerView({ ...s, kind: 'Hospital' }, '').items[0].cost !== null)
})
test('a new client receives a stable site path after renaming', () => {
  const s = { ...blank('abcdef12-a'), name: 'Test Care & More' }
  s.slug = storeSlug(s)
  assert.equal(sitePath({ ...s, name: 'Updated' }), '/s/test-care-more-abcdef12')
})
