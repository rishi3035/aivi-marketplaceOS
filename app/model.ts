export type Item = {
  sku: string
  name: string
  category: string
  generic: string
  maker: string
  unit: string
  price: number
  mrp: number
  cost: number | null
  stock: number
  sample: boolean
}
export type Order = {
  id: string
  date: string
  customer: string
  method: string
  stage: number
  lines: { sku: string; name: string; price: number; qty: number }[]
}
export type Shop = {
  id: string
  slug: string
  story: string
  issue: string
  resolved: boolean
  rep: string
  name: string
  phone: string
  street: string
  city: string
  pin: string
  kind: 'Retail' | 'Hospital'
  hours: string
  owner: string
  email: string
  pharmacist: string
  reg: string
  license: string
  holder: string
  gst: string
  consent: boolean
  photos: string[]
  face: string
  portrait: string
  documents: { label: string; url: string; name: string }[]
  template: number
  items: Item[]
  orders: Order[]
  published: boolean
  handoff: boolean
  stockDate: string
}
export type Save = (s: Shop) => Promise<boolean>
export const inr = (v: number) =>
  '₹' + Number(v.toFixed(2)).toLocaleString('en-IN', { maximumFractionDigits: 2 })
export const today = () => new Date().toISOString()
export const shortDate = (d: string) =>
  d
    ? new Date(d).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        timeZone: 'Asia/Kolkata',
      })
    : 'Not reviewed'
export const overdue = (s: Shop) => !s.stockDate || Date.now() - Date.parse(s.stockDate) > 604800000
export const total = (o: Order) => o.lines.reduce((a, l) => a + l.price * l.qty, 0)
export const stages = (o: Order) =>
  o.method === 'Pickup'
    ? ['New', 'Packing', 'Ready for pickup', 'Collected']
    : ['New', 'Packing', 'Out for delivery', 'Delivered']
export function blank(id: string, template = 0): Shop {
  return {
    id,
    template,
    slug: '',
    story: '',
    issue: '',
    resolved: false,
    rep: 'Sales 1',
    name: '',
    owner: '',
    email: '',
    phone: '',
    street: '',
    city: '',
    pin: '',
    kind: 'Retail',
    hours: '9 AM – 9 PM',
    pharmacist: '',
    reg: '',
    license: '',
    holder: '',
    gst: '',
    consent: false,
    photos: [],
    face: '',
    portrait: '',
    documents: [],
    items: [],
    orders: [],
    published: false,
    handoff: false,
    stockDate: '',
  }
}
export const sampleItems: Item[] = [
  ['Hand wash', 'Personal care', '250 ml', 99],
  ['Soft toothbrushes', 'Oral care', 'Pair', 85],
  ['Pocket tissues', 'Personal care', '100 pulls', 65],
  ['Cotton roll', 'First aid', '50 g', 45],
  ['Hand towels', 'Daily essentials', 'Set of 3', 175],
  ['Water bottle', 'Daily essentials', '750 ml', 249],
  ['Pocket comb', 'Personal care', '1 piece', 35],
  ['Hand cream', 'Skin care', '60 ml', 145],
].map(([name, category, unit, price], i) => ({
  name: String(name),
  category: String(category),
  unit: String(unit),
  price: +price,
  mrp: +price + 15,
  cost: +price - 15,
  sku: 'DEMO-0' + (i + 1),
  stock: [32, 16, 24, 30, 10, 6, 12, 8][i],
  generic: '',
  maker: ['Purely', 'Mint Labs', 'Softline', 'Carewell'][i % 4],
  sample: true,
}))
export const infoItems: Item[] = ['Sunrise', 'North', 'Vista'].map((brand, i) => ({
  name: brand + ' P • Demo',
  generic: 'Paracetamol',
  category: 'Medicines',
  maker: brand + ' Labs',
  unit: ['Strip', 'Box', 'Strip'][i],
  price: 24 + i * 5,
  mrp: 32 + i * 5,
  cost: 18,
  sku: 'LIST-0' + i,
  stock: [5, 0, 14][i],
  sample: false,
}))
export function sampleIndex(p: Item) {
  return sampleItems.findIndex(
    (x) =>
      p.sample &&
      x.sku === p.sku &&
      x.name === p.name &&
      x.unit === p.unit &&
      x.maker === p.maker &&
      x.generic === p.generic &&
      x.category === p.category,
  )
}
export function seed(): Shop[] {
  const stores = ['GreenCross Pharmacy', 'MedPlus Care', 'Wellness Chemist'].map((name, i) => {
    const id = ['greencross', 'medplus', 'wellness'][i]
    const old = (n: number) => new Date(Date.now() - n * 60000).toISOString()
    return {
      ...blank(id, [0, 1, 2][i]),
      slug: id,
      story: [
        'We opened our neighbourhood store in Gomti Nagar to help local families find everyday essentials close to home.',
        'Our Civil Lines store has served three generations of local families.',
        'We started as a small family business in Sector 62.',
      ][i],
      issue: i === 1 ? 'The shop owner requested a review of the cover photo.' : '',
      rep: 'Sales 1',
      name,
      owner: ['Anita Mehra', 'Aditya Rao', 'Manisha Kapoor'][i],
      email: id + '@example.com',
      phone: '000000000' + i,
      street: ['12, Gomti Nagar', 'B-7, Civil Lines', '86, Sector 62'][i],
      city: ['Lucknow', 'Kanpur', 'Noida'][i],
      pin: ['226010', '208001', '201309'][i],
      pharmacist: ['Riya Sen', 'Priya Shah', 'Asha Roy'][i],
      reg: 'DEMO-REG-00' + i,
      holder: name + ' (sample)',
      license: 'DEMO-UP-0' + (i + 1),
      consent: true,
      photos: ['/pharmacy' + i + '.webp'],
      portrait: '/portrait.webp',
      items: [...sampleItems.slice(0, 8 - i), ...infoItems.slice(0, 3 - i)].map((p) => ({ ...p })),
      stockDate: old(i * 720 + 50),
      published: i < 2,
      handoff: i === 0,
      orders:
        i === 2
          ? []
          : [
              {
                id: ['MO-1042', 'MO-1041'][i],
                customer: i ? 'Neha' : 'Rahul',
                date: old(i ? 52 : 12),
                method: i ? 'Pickup' : 'Delivery',
                stage: i,
                lines: [
                  {
                    sku: sampleItems[i].sku,
                    name: sampleItems[i].name,
                    qty: i + 1,
                    price: sampleItems[i].price,
                  },
                ],
              },
            ],
    }
  })
  return [
    ...stores,
    {
      ...stores[0],
      id: 'samplecare',
      slug: 'samplecare',
      photos: ['/scene.webp'],
      name: 'Sample Care Pharmacy',
      rep: 'Sales 2',
      owner: 'Rohit Verma',
      holder: 'Sample Care (demo)',
      email: 'owner@example.com',
      reg: 'DEMO-REG-04',
      license: 'DEMO-UP-04',
      city: 'Agra',
      pin: '282001',
      street: '10, Mall Road',
      story: 'A family pharmacy near the centre of Agra.',
      items: sampleItems.slice(1, 7).map((x) => ({ ...x })),
      template: 6,
      orders: [],
      handoff: false,
    },
  ]
}
export function checks(s: Shop) {
  return [
    [
      'Store name and address',
      !!(s.name.trim() && s.street.trim() && s.city.trim() && /^\d{6}$/.test(s.pin)),
      0,
    ],
    ['Owner and contact number', !!s.owner.trim() && /^\d{10}$/.test(s.phone.replace(/[\s-]/g, '')), 0],
    ['Store photograph', s.photos.length > 0, 1],
    ['Drug licence and licence holder', !!(s.license.trim() && s.holder.trim()), 2],
    ['Pharmacist name, registration and photo', !!(s.pharmacist.trim() && s.reg.trim() && s.portrait), 2],
    ['Permission to display sample details', s.consent, 2],
    ['At least one catalog item', s.items.length > 0, 3],
    ...(s.kind === 'Hospital'
      ? [
          [
            'Hospital purchase prices, generic names and manufacturers',
            s.items.every((p) => p.cost != null && p.maker && (p.sample || p.generic)),
            3,
          ],
        ]
      : []),
  ] as [string, boolean, number][]
}
export function catalogPatch(s: Shop, items: Item[]): Shop {
  return { ...s, items, stockDate: today() }
}
export function place(s: Shop, cart: Map<string, number>, method: string, customer: string): Shop {
  if (!s.published || !cart.size) throw Error('Choose an available demo item first.')
  const items = s.items.map((p) => ({ ...p }))
  const lines = Array.from(cart, ([sku, qty]) => {
    const p = items.find((x) => x.sku === sku)
    if (!p || sampleIndex(p) < 0 || qty <= 0 || qty > p.stock || !Number.isInteger(qty))
      throw Error('Availability changed. Please check your bag again.')
    p.stock -= qty
    return { sku, name: p.name, qty, price: p.price }
  })
  const order = {
    id: 'MO-' + crypto.randomUUID().slice(0, 6).toUpperCase(),
    date: today(),
    customer,
    method,
    stage: 0,
    lines,
  }
  return { ...s, items, orders: [order, ...s.orders] }
}
export const clean = (x: string) => x.trim().replace(/\s+/g, ' ').toLowerCase()
export function groupByGeneric(items: Item[]) {
  const groups = new Map<string, Item[]>()
  for (const p of items) {
    const key = p.generic ? 'g' + clean(p.generic) : 's' + p.sku
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key)!.push(p)
  }
  return Array.from(groups.values())
}
export const headers = [
  'SKU',
  'Name',
  'Generic',
  'Manufacturer',
  'Category',
  'Pack',
  'Stock',
  'Price',
  'MRP',
  'Purchase price',
]
export const demoCSV =
  headers.join(',') +
  '\n' +
  'A-101,Ocean Care,Sample A,Blue Labs,Medicines,Box,20,95,100,65\nA-102,Sea Care,Sample A,Wave Labs,Strip products,Strip,0,55,60,40\n'
export function validate(p: Item) {
  if (!p.sku.trim() || !p.name.trim() || !p.category.trim()) return 'Name, SKU and category are required.'
  if (!Number.isInteger(p.stock) || p.stock < 0 || p.stock > 9999999)
    return 'Use a whole stock count of zero or more.'
  if (
    [p.price, p.mrp, p.cost ?? 0].some((n) => !Number.isFinite(n) || n < 0 || n > 9999999) ||
    p.price > p.mrp
  )
    return 'Use valid prices and keep the selling price at or below MRP.'
  return ''
}
export function importRows(rows: string[][], existing: Item[]) {
  const headings = rows[0]?.map((v) => clean(v).replace(/[^a-z0-9]/g, '')) || []
  const cols = [
    ['sku', 'productcode', 'itemcode', 'code'],
    ['name', 'product', 'productname', 'brand', 'brandname', 'medicinename', 'itemname'],
    ['generic', 'genericname', 'salt', 'composition', 'molecule'],
    ['manufacturer', 'maker', 'company', 'companyname'],
    ['category', 'type'],
    ['pack', 'unit', 'packsize', 'size'],
    ['stock', 'qty', 'quantity', 'available', 'stockqty'],
    ['price', 'sellingprice', 'saleprice', 'rate', 'ptc'],
    ['mrp', 'listprice'],
    ['purchaseprice', 'cost', 'ptr', 'costprice'],
  ].map((names) => headings.findIndex((x) => names.includes(x)))
  if (cols[1] < 0 || cols[6] < 0 || (cols[7] < 0 && cols[8] < 0))
    throw Error('Include Name, Stock and either Price or MRP. Download the sample to see the column names.')
  const added: Item[] = []
  const used = new Set(existing.map((p) => clean(p.sku)))
  for (let i = 1; i < rows.length; i++) {
    if (!rows[i].some((v) => v.trim())) continue
    const [raw, name, generic, maker, category, unit, stock, price, mrp, cost] = cols.map((n) =>
      (rows[i][n] || '').trim(),
    )
    const sku = raw || 'SKU-' + crypto.randomUUID().slice(0, 8).toUpperCase()
    if (used.has(clean(sku)))
      throw Error(
        'Row ' +
          (i + 1) +
          ' repeats SKU ' +
          sku +
          '. Edit that item to restock, or give the new pack a unique SKU.',
      )
    const num = (x: string) => Number(x.replace(/[,₹\s]/g, ''))
    const p = {
      name,
      generic,
      maker,
      category: category || 'General',
      unit,
      sku,
      stock: stock ? num(stock) : NaN,
      price: num(price || mrp || 'invalid'),
      mrp: num(mrp || price || 'invalid'),
      cost: cost ? num(cost) : null,
      sample: false,
    }
    const bad = validate(p)
    if (bad) throw Error('Row ' + (i + 1) + ' • ' + bad)
    added.push(p)
    used.add(clean(sku))
  }
  if (!added.length) throw Error('There are no product rows.')
  if (existing.length + added.length > 2000) throw Error('Use up to 2,000 products per demo store.')
  return added
}

export function storeSlug(s: Shop) {
  const label = s.name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, 38)
    .replace(/^-+|-+$/g, '')
  return s.slug || (label || 'pharmacy') + '-' + s.id.slice(0, 8)
}
export function sitePath(s: Shop) {
  return '/s/' + storeSlug(s)
}
export function customerView(s: Shop, orderId: string): Shop {
  return {
    ...blank(s.id, s.template),
    slug: s.slug,
    story: s.story,
    name: s.name,
    phone: s.phone,
    city: s.city,
    street: s.street,
    pin: s.pin,
    hours: s.hours,
    kind: s.kind,
    photos: s.photos,
    published: s.published,
    stockDate: s.stockDate,
    consent: s.consent,
    ...(s.consent
      ? { license: s.license, holder: s.holder, pharmacist: s.pharmacist, reg: s.reg, portrait: s.portrait }
      : {}),
    items: s.items.map((p) => ({ ...p, cost: s.kind === 'Hospital' ? p.cost : null })),
    orders: s.orders.filter((o) => o.id === orderId),
  }
}
