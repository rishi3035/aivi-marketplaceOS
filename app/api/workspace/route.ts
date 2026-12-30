import { z } from 'zod'
import { type Shop, sampleItems, checks } from '../../model'
import { load, replace, db, ready, configured, json, originOK, saveFile } from '../../server/db'
import { roleOf, allowed } from '../../server/access'
const fileKey = /^[0-9a-f-]{36}$/
const mime = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
const noCache = { 'Cache-Control': 'private, no-store' }
export async function GET(req: Request) {
  if (!configured) return json({ mode: 'local' })
  if (!ready)
    return json({ error: 'Set the sales and support passwords to at least 16 characters and redeploy.' }, 503)
  const role = roleOf(req)
  const key = new URL(req.url).searchParams.get('file')
  if (!key && !role) return json({ mode: 'login' }, 401)
  const { stores, revision } = await load()
  if (key !== null) {
    if (!fileKey.test(key)) return json({}, 400)
    const path = '/api/workspace?file=' + key
    const publicPhoto = stores.some(
      (s) => s.published && s.consent && (s.portrait === path || s.photos.includes(path)),
    )
    if (!publicPhoto && !role) return json({}, 404)
    const { rows } = await (
      await db()
    ).query('SELECT uploader,mime,bytes FROM marketos_files WHERE id=$1', [key])
    const file = rows[0]
    if (!file) return json({}, 404)
    const type = String(file.mime)
    const isLinked = (s: Shop) =>
      [s.face, s.portrait, ...s.photos, ...s.documents.map((d) => d.url)].includes(path)
    const linked = stores.filter(isLinked)
    const canRead =
      linked.some((s) => allowed(role, s)) || (!linked.length && role && role === file.uploader.split('|')[0])
    if (!canRead && !(publicPhoto && file.uploader.endsWith('|photo') && type.startsWith('image/')))
      return json({}, 404)
    return new Response(new Uint8Array(file.bytes), {
      headers: {
        ...noCache,
        'Content-Type': type,
        'X-Content-Type-Options': 'nosniff',
        'Content-Security-Policy': "default-src 'none'; sandbox",
        'Content-Disposition':
          type === 'application/pdf' ? 'attachment; filename="sample-document.pdf"' : 'inline',
      },
    })
  }
  const visible = stores.filter((s) => allowed(role, s))
  if (role.startsWith('owner:') && !visible.length) return json({ mode: 'login' }, 401)
  return json({
    mode: 'shared',
    role,
    revision,
    stores: visible,
    fullName: role === 'support' ? 'Support' : role.startsWith('owner:') ? 'Store owner' : role,
  })
}
export async function POST(req: Request) {
  const role = roleOf(req)
  if (!role || !originOK(req) || role.startsWith('owner:')) return json({}, 403)

  const type = req.headers.get('content-type') || ''
  if (!mime.includes(type)) return json({ error: 'Use a PNG, JPEG, WebP or PDF.' }, 400)
  const limit = 4 * 1024 * 1024
  if (Number(req.headers.get('content-length')) > limit)
    return json({ error: 'Files must be 4 MB or smaller.' }, 413)
  const file = await req.arrayBuffer()
  if (!file.byteLength || file.byteLength > limit)
    return json({ error: 'Choose a nonempty file up to 4 MB.' }, 413)
  const b = new Uint8Array(file, 0, Math.min(12, file.byteLength))
  const sig = String.fromCharCode(...b)
  if (
    ![
      b[0] === 255 && b[1] === 216 && b[2] === 255,
      b[0] === 137 && sig.slice(1, 4) === 'PNG',
      sig.startsWith('RIFF') && sig.endsWith('WEBP'),
      sig.startsWith('%PDF-'),
    ][mime.indexOf(type)]
  )
    return json({ error: 'The file does not match its format.' }, 400)
  const key = crypto.randomUUID()
  const share = req.headers.get('x-marketos-photo') === '1' && type.startsWith('image/')
  await saveFile(key, role + (share ? '|photo' : '|document'), type, file)
  return json({ url: '/api/workspace?file=' + key })
}
const asset = z
  .string()
  .regex(/^(?:|\/(?:pharmacy[0-2]|portrait|scene)\.webp|\/api\/workspace\?file=[a-f0-9-]{36})$/)
const money = z.number().finite().nonnegative().max(9999999)
const str = z.string().max(400)
const store = z.object({
  id: z.string().regex(/^[a-z0-9-]{1,55}$/),
  slug: z.string().regex(/^[a-z0-9-]{0,55}$/),
  story: str,
  issue: str,
  resolved: z.boolean(),
  rep: z.enum(['Sales 1', 'Sales 2']),
  name: str,
  phone: str,
  owner: str,
  street: str,
  city: str,
  pin: str,
  kind: z.enum(['Retail', 'Hospital']),
  hours: str,
  pharmacist: str,
  reg: str,
  license: str,
  holder: str,
  gst: str,
  consent: z.boolean(),
  email: str,
  photos: z.array(asset).max(5),
  face: asset,
  portrait: asset,
  documents: z.array(z.object({ label: str, url: asset, name: str })).max(8),
  template: z.number().int().min(0).max(11),
  published: z.boolean(),
  handoff: z.boolean(),
  stockDate: str,
  items: z
    .array(
      z.object({
        name: str,
        sku: str,
        category: str,
        stock: z.number().int().min(0).max(9999999),
        price: money,
        mrp: money,
        cost: money.nullable(),
        generic: str,
        maker: str,
        unit: str,
        sample: z.boolean(),
      }),
    )
    .max(2000),
  orders: z
    .array(
      z.object({
        id: str,
        date: str,
        customer: str,
        method: str,
        stage: z.number().int().min(0).max(3),
        lines: z.array(z.object({ name: str, sku: str, qty: z.number().int().positive(), price: money })),
      }),
    )
    .max(500),
})

export async function PUT(req: Request) {
  const role = roleOf(req)
  if (!role || !originOK(req)) return json({}, 403)
  const body = await req.text()
  if (new TextEncoder().encode(body).length > 2000000)
    return json({ error: 'Demo storage limit reached. Use a smaller sample catalog.' }, 413)
  const result = z
    .object({ revision: z.number().int().nonnegative(), stores: z.array(store).max(60) })
    .safeParse(JSON.parse(body))
  if (!result.success) return json({ error: 'Check field lengths and catalog values before saving.' }, 400)
  const { revision, stores: incoming } = result.data
  const prior = await load()
  if (prior.revision !== revision)
    return json(
      { error: 'An order or store changed in another tab. Refresh to see the latest version.' },
      409,
    )
  const held = prior.stores.filter((s) => !allowed(role, s))
  if (incoming.some((s) => held.some((x) => x.id === s.id))) return json({}, 403)
  if (role === 'support') {
    if (
      incoming.length !== prior.stores.filter((s) => s.published).length ||
      incoming.some(
        (s) =>
          !prior.stores.some(
            (old) =>
              old.id === s.id &&
              old.rep === s.rep &&
              old.handoff === s.handoff &&
              s.published === old.published,
          ),
      )
    )
      return json(
        {
          error: 'Support can repair existing sites. Contact the salesperson to deploy or hand off a store.',
        },
        403,
      )
  } else if (role.startsWith('owner:')) {
    const current = prior.stores.find((s) => allowed(role, s))
    if (!current || incoming.length !== 1 || incoming[0].id !== current.id) return json({}, 403)
    const { items, orders, stockDate } = incoming[0]
    if (current.rep !== incoming[0].rep) return json({}, 403)
    incoming[0] = { ...current, rep: incoming[0].rep, items, orders, stockDate }
  } else {
    if (
      incoming.some((s) => s.rep !== role) ||
      prior.stores.some(
        (s) => s.rep === role && s.published && !incoming.some((n) => n.id === s.id && n.published),
      )
    )
      return json({}, 403)
  }
  if (role.startsWith('Sales ')) {
    const privateLinks = new Set(
      held
        .flatMap((s) => [s.face, s.portrait, ...s.photos, ...s.documents.map((d) => d.url)])
        .filter((u) => u.startsWith('/api/')),
    )
    if (
      incoming.some((s) =>
        [s.face, s.portrait, ...s.photos, ...s.documents.map((d) => d.url)].some((u) => privateLinks.has(u)),
      )
    )
      return json({}, 403)
  }
  const stores = [...incoming, ...held]
  if (stores.length > 60 || new Set(stores.map((s) => s.id)).size !== stores.length)
    return json({ error: 'Check store count or duplicate ID.' }, 400)
  const slugs = stores.map((s) => s.slug).filter(Boolean)
  if (new Set(slugs).size !== slugs.length)
    return json({ error: 'This store address is already in use.' }, 400)
  for (const shop of stores) {
    if (new Set(shop.items.map((x) => x.sku.trim().toLowerCase())).size !== shop.items.length)
      return json({ error: 'Each product needs a unique SKU.' }, 400)
    for (const order of shop.orders) {
      if (
        !order.lines.length ||
        order.lines.some((line) => !sampleItems.some((p) => p.sku === line.sku && p.name === line.name))
      )
        return json({ error: 'Only sample essentials can be used in demo orders.' }, 400)
    }
  }

  for (const s of stores) {
    if (s.published && (!s.slug || !checks(s).every((c) => c[1])))
      return json({ error: 'Complete the store review before publishing.' }, 400)
    if (s.published && prior.stores.find((v) => v.id === s.id && v.slug && s.slug !== v.slug))
      return json({ error: 'Published addresses are permanent.' }, 400)
  }
  if (!(await replace(revision, stores)))
    return json({ error: 'Your workspace has changed. Reload before continuing.' }, 409)
  return json({ revision: revision + 1 })
}
