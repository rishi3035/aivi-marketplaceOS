import { json, load, replace, ready, configured } from '../../server/db'
import { customerView, place, storeSlug, type Shop } from '../../model'
import { z } from 'zod'
async function read(req: Request) {
  const url = new URL(req.url)
  const slug = url.searchParams.get('slug')
  if (!slug || !ready) return null
  const { stores, revision } = await load()
  const shop = stores.find((s) => s.published && storeSlug(s) === slug)
  if (!shop) return null
  return { shop, stores, revision, track: url.searchParams.get('order') || '' }
}
export async function GET(req: Request) {
  if (!configured) return json({ mode: 'local' })
  const data = await read(req)
  if (!data) return json({ error: 'This storefront is unavailable or paused.' }, 404)
  return json({ shop: customerView(data.shop, data.track), revision: data.revision })
}
const order = z.object({
  revision: z.number().int().nonnegative(),
  method: z.enum(['Delivery', 'Pickup']),
  customer: z.enum(['Rahul', 'Neha', 'Aman', 'Riya']),
  id: z.string().regex(/^MO-[0-9A-F]{6}$/),
  lines: z
    .array(z.object({ sku: z.string().max(30), qty: z.number().int().positive() }))
    .min(1)
    .max(8),
})
export async function POST(req: Request) {
  if (
    req.headers.get('x-marketos') !== '1' ||
    ['same-site', 'cross-site'].includes(req.headers.get('sec-fetch-site') || '')
  )
    return json({}, 403)
  const data = await read(req)
  if (!data) return json({}, 404)
  const parsed = order.safeParse(await req.json())
  if (!parsed.success) return json({}, 400)
  const { revision, method, customer, lines, id } = parsed.data
  if (data.revision !== revision || data.shop.orders.some((o) => o.id === id)) return json({}, 409)
  if (data.shop.orders.filter((o) => Date.now() - Date.parse(o.date) < 60000).length >= 12)
    return json({}, 429)
  const cart = new Map(lines.map((x) => [x.sku, x.qty]))
  let changed: Shop
  try {
    changed = place(data.shop, cart, method, customer)
  } catch {
    return json({}, 400)
  }
  changed.orders[0].id = id
  const shops = data.stores.map((s) => (s.id === changed.id ? changed : s))
  const payload = JSON.stringify(shops)
  if (changed.orders.length > 500 || new TextEncoder().encode(payload).length > 3000000) return json({}, 413)

  if (!(await replace(revision, shops))) return json({}, 409)
  return json({ shop: customerView(changed, id), revision: revision + 1 })
}
