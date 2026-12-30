'use client'
import { useState } from 'react'
import {
  Plus,
  Minus,
  ShoppingBag,
  Check,
  Truck,
  Store,
  Building2,
  Bell,
  CheckCircle2,
  Wallet,
  ChevronDown,
  ChevronUp,
} from 'lucide-react'
import {
  type Order,
  type Item,
  type Shop,
  type Save,
  place,
  total,
  inr,
  shortDate,
  sampleIndex,
  clean,
  stages,
  groupByGeneric,
} from './model'
import { Select, SearchBox, ProductImg, Modal, Empty, themeProps, Mast } from './ui'

function Progress({ order: o }: { order: Order }) {
  return (
    <div className="progress">
      {stages(o).map((name, i) => (
        <div className={o.stage >= i ? 'done' : ''} key={name}>
          <span>{i <= o.stage ? <Check /> : i + 1}</span>
          {name}
        </div>
      ))}
    </div>
  )
}
export function Orders({ shops, save }: { shops: Shop[]; save: Save }) {
  const [filter, set] = useState('All orders')
  const orders = shops
    .flatMap((s) => s.orders.map((o) => ({ o, s })))
    .sort((a, b) => b.o.date.localeCompare(a.o.date))
  const filtered = orders.filter(
    ({ o }) =>
      filter === 'All orders' ||
      (filter === 'New'
        ? o.stage === 0
        : filter === 'Completed'
          ? o.stage === 3
          : o.stage > 0 && o.stage < 3),
  )
  return (
    <div className="stack">
      <div className="row between wrap">
        <div>
          <h2>
            Orders <span className="count">{orders.length}</span>
          </h2>
          <p>Simulated UPI payments, pickups and deliveries.</p>
        </div>
        <Select
          value={filter}
          set={set}
          label="Order status"
          options={['All orders', 'New', 'In progress', 'Completed']}
        />
      </div>
      {!filtered.length && (
        <Empty>
          <ShoppingBag />
          No orders here yet.
        </Empty>
      )}
      {filtered.map(({ o, s }) => (
        <article className="order stack" key={o.id}>
          <div className="row between wrap">
            <div>
              <h3>
                {o.customer} · #{o.id}
              </h3>
              <p>
                {s.name} ·{' '}
                {new Date(o.date).toLocaleString('en-IN', {
                  day: 'numeric',
                  month: 'short',
                  hour: '2-digit',
                  minute: '2-digit',
                  timeZone: 'Asia/Kolkata',
                })}{' '}
                IST
              </p>
            </div>
            <span className={'badge ' + (o.stage === 3 ? 'green' : 'blue')}>
              {o.stage === 0 && <Bell />}
              {stages(o)[o.stage]}
            </span>
          </div>
          <div className="note">
            <div className="row">
              {o.method === 'Pickup' ? <Store /> : <Truck />}
              {o.method === 'Pickup' ? 'Collect at the counter' : 'Demo delivery · House 12, ' + s.city}
            </div>
            {o.lines.map((l) => (
              <div className="row between lineitem" key={l.sku}>
                <div>
                  {l.qty} × {l.name} <small>{l.sku}</small>
                </div>
                {inr(l.qty * l.price)}
              </div>
            ))}
          </div>
          <Progress order={o} />
          <div className="row between wrap">
            <strong>{inr(total(o))} · Demo UPI paid</strong>
            {o.stage < 3 && (
              <button
                className="primary"
                onClick={() =>
                  save({
                    ...s,
                    orders: s.orders.map((a) => (a.id === o.id ? { ...o, stage: o.stage + 1 } : a)),
                  })
                }
              >
                {
                  (o.method === 'Pickup'
                    ? ['Start packing', 'Ready for pickup', 'Mark collected']
                    : ['Start packing', 'Hand to courier', 'Mark delivered'])[o.stage]
                }
              </button>
            )}
          </div>
        </article>
      ))}
    </div>
  )
}
export function Storefront({
  shop: s,
  save,
  preview = false,
  onOwner,
}: {
  shop: Shop
  save: Save
  preview?: boolean
  onOwner?: () => void
}) {
  const [q, search] = useState('')
  const [cat, filter] = useState('All items')
  const [bag, update] = useState(new Map<string, number>())
  const [modal, set] = useState('')
  const [who, customer] = useState('Rahul')
  const [method, select] = useState('Delivery')
  const [last, track] = useState('')
  const [error, err] = useState('')
  const [more, show] = useState(false)
  const [limit, page] = useState(32)
  const order = s.orders.find((o) => o.id === last)
  const categories = ['All items', ...new Set(s.items.map((p) => p.category))]
  const matches = s.items.filter(
    (p) =>
      (cat === 'All items' || p.category === cat) &&
      clean([p.name, p.sku, p.maker, p.generic, p.category].join(' ')).includes(clean(q)),
  )
  const groups = groupByGeneric(matches)
  const inBag = s.items.filter((p) => bag.has(p.sku))
  const amount = inBag.reduce((n, p) => n + p.price * bag.get(p.sku)!, 0)
  const count = Array.from(bag.values()).reduce((a, b) => a + b, 0)
  function change(p: Item, qty: number) {
    const n = new Map(bag)
    if (qty <= 0) n.delete(p.sku)
    else if (qty <= p.stock) n.set(p.sku, qty)
    update(n)
    err('')
  }
  function qty(p: Item) {
    const n = bag.get(p.sku) || 0
    return n ? (
      <div className="qty row">
        <button aria-label={'Reduce ' + p.name} onClick={() => change(p, n - 1)}>
          <Minus />
        </button>
        {n}
        <button disabled={n >= p.stock} aria-label={'Increase ' + p.name} onClick={() => change(p, n + 1)}>
          <Plus />
        </button>
      </div>
    ) : (
      <button className="add" disabled={preview || !p.stock} onClick={() => change(p, 1)}>
        <Plus />
        Add
      </button>
    )
  }
  async function pay() {
    try {
      const next = place(s, bag, method, who)
      if (await save(next)) {
        track(next.orders[0].id)
        set('Order confirmed')
        update(new Map())
      } else err('Could not save the order. Refresh and check your bag.')
    } catch (e) {
      err((e as Error).message)
    }
  }
  const product = (p: Item) => (
    <article key={p.sku} className="product">
      <ProductImg p={p} />
      <div className="productbody">
        <h3>{p.name}</h3>
        <small>{[p.maker, p.unit].filter(Boolean).join(' · ') || p.category}</small>
        <small>
          {p.stock ? p.stock + ' in stock' : 'Out of stock'} · {p.sku}
        </small>
        {s.kind === 'Hospital' && <small>Purchase {p.cost !== null ? inr(p.cost) : 'pending'}</small>}
        <div className="row between wrap">
          <div>
            <strong>{inr(p.price)}</strong> {p.mrp > p.price && <del>{inr(p.mrp)}</del>}
          </div>
          {sampleIndex(p) >= 0 && p.stock ? (
            qty(p)
          ) : (
            <small>{p.stock ? 'Display only' : 'Unavailable'}</small>
          )}
        </div>
      </div>
    </article>
  )
  return (
    <div {...themeProps(s.template)}>
      <div className="shopbar row between wrap">
        <div className="row">
          <span className="plus">
            <Plus />
          </span>
          <strong>{s.name || 'Your pharmacy'}</strong>
        </div>
        <div className="row">
          {order && (
            <button className="outline" onClick={() => set('Track order')}>
              Track order
            </button>
          )}
          <button
            className="bag"
            disabled={preview}
            onClick={() => {
              set('Your bag')
              err('')
            }}
          >
            <ShoppingBag />
            Bag · {count}
          </button>
        </div>
      </div>
      <Mast s={s} />
      {s.story && <p className="story">{s.story}</p>}
      <button className="detailsbtn row between" onClick={() => show(!more)} aria-expanded={more}>
        <span className="row">
          <Building2 />
          Pharmacy details
        </span>
        <span className="row">
          <small className="desk">Stock reviewed {shortDate(s.stockDate)}</small>
          {more ? <ChevronUp /> : <ChevronDown />}
        </span>
      </button>
      {more && (
        <div className="shopdetails stack">
          <div className="row wrap">
            {s.consent && s.portrait && <img src={s.portrait} alt="Sample pharmacist" />}
            <div>
              <strong>{s.consent ? s.pharmacist : 'Pharmacist details pending'}</strong>
              <p>Pharmacist registration · {s.consent ? s.reg : '—'}</p>
            </div>
          </div>
          <p>
            Drug licence · {s.consent ? s.license : '—'}
            <br />
            Licence holder · {s.consent ? s.holder : '—'}
            <br />
            Stock reviewed · {shortDate(s.stockDate)}
          </p>
          {s.photos.length > 1 && (
            <div className="row wrap extra">
              {s.photos.slice(1).map((p) => (
                <img key={p} src={p} alt="Another view of the sample store" />
              ))}
            </div>
          )}
        </div>
      )}
      <div className="shopsearch">
        <SearchBox placeholder="Search products, brands or generic names" value={q} set={search} />
        <div className="row categories">
          {categories.map((c) => (
            <button className={cat === c ? 'active' : ''} key={c} onClick={() => filter(c)}>
              {c}
            </button>
          ))}
        </div>
      </div>
      <div className="row between wrap">
        <h2>Catalog</h2>
        <small>Demo checkout for sample essentials only</small>
      </div>
      {!matches.length && <Empty>No items found.</Empty>}
      <div className="products">
        {groups.slice(0, limit).map((list) =>
          list[0].generic ? (
            <section key={list[0].sku} className="family">
              <h3>
                {list[0].generic} · {list.length} {list.length > 1 ? 'listings' : 'listing'}
              </h3>
              <div className="products">{list.map(product)}</div>
            </section>
          ) : (
            product(list[0])
          ),
        )}
      </div>
      {groups.length > limit && (
        <button className="outline" onClick={() => page(limit + 32)}>
          More items
        </button>
      )}
      {count > 0 && (
        <button className="floatingbag bag" onClick={() => set('Your bag')}>
          <ShoppingBag />
          View bag · {count} · {inr(amount)}
        </button>
      )}
      {modal && (
        <Modal title={modal} close={() => set('')}>
          {modal === 'Your bag' ? (
            <>
              {!count ? (
                <Empty>
                  <ShoppingBag />
                  Your bag is empty.
                </Empty>
              ) : (
                <>
                  {inBag.map((p) => (
                    <div className="row between" key={p.sku}>
                      <ProductImg p={p} />
                      <div className="grow">
                        {p.name}
                        <small>{inr(p.price)} each</small>
                      </div>
                      {qty(p)}
                    </div>
                  ))}
                  <h3>How would you like to get your order?</h3>
                  <div className="twocol methods">
                    {['Delivery', 'Pickup'].map((m) => (
                      <button
                        key={m}
                        onClick={() => select(m)}
                        className={method === m ? 'selected' : 'outline'}
                      >
                        {m === 'Delivery' ? <Truck /> : <Store />}
                        {m}
                      </button>
                    ))}
                  </div>
                  <p>
                    {method === 'Delivery'
                      ? 'Demo address · House 12, ' + s.city
                      : 'Collect at ' + s.street + ', ' + s.city}
                  </p>
                  <label>Sample customer</label>
                  <Select
                    label="Sample customer"
                    value={who}
                    set={customer}
                    options={['Rahul', 'Neha', 'Aman', 'Riya']}
                  />
                  <button className="primary" onClick={() => set('Demo payment')}>
                    Checkout · {inr(amount)}
                  </button>
                </>
              )}
            </>
          ) : modal === 'Demo payment' ? (
            <>
              <div className="paybox">
                <Wallet />
                <p>Pay {s.name}</p>
                <h1>{inr(amount)}</h1>
                <span>UPI simulator</span>
              </div>
              <p>
                {who} · {method} · {count} {count === 1 ? 'item' : 'items'}
              </p>
              <p>This is a test payment. No money moves and no UPI app will open.</p>
              <button className="primary" onClick={pay}>
                Simulate UPI payment · {inr(amount)}
              </button>
              <button onClick={() => set('Your bag')}>Back to bag</button>
            </>
          ) : (
            order && (
              <>
                <div className="paybox">
                  <CheckCircle2 />
                  <h2>{inr(total(order))} paid in demo</h2>
                  <p>
                    #{order.id} · {order.customer} · {order.method}
                  </p>
                </div>
                <Progress order={order} />
                <p>The order is in the owner’s queue. No real delivery or collection has been arranged.</p>
                {onOwner && (
                  <button className="primary" onClick={onOwner}>
                    View owner orders
                  </button>
                )}
                <button className="outline" onClick={() => set('')}>
                  Return to catalog
                </button>
              </>
            )
          )}
          {error && <p className="error">{error}</p>}
        </Modal>
      )}
    </div>
  )
}
