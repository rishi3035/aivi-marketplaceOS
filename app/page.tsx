'use client'
import { workspace, persist, session, local, demoLogin } from './storage'
import { Login, Handoff } from './Login'
import { useState, useRef, useEffect, useCallback } from 'react'
import {
  Bell,
  Store,
  LayoutGrid,
  ChevronDown,
  Search,
  ShoppingBag,
  MapPin,
  Plus,
  List,
  Ellipsis,
  Eye,
  QrCode,
  CloudCheck,
  UserRound,
  Check,
  Clock3,
  Package,
  SquarePen,
  ExternalLink,
  BookOpen,
  LayoutTemplate,
  TriangleAlert,
  X,
} from 'lucide-react'
import { blank, seed, type Shop, type Save, shortDate, overdue, checks, inr, total } from './model'
import { Modal, SearchBox, Select, Status, Empty, Templates, Counter, themes, qrURL } from './ui'
import { Support, LiveLink, Launch } from './Workspaces'
import { Builder, Guide } from './Builder'
import { Inventory } from './Inventory'
import { Storefront, Orders } from './Commerce'

function go(path: string) {
  location.hash = path
  window.scrollTo(0, 0)
}
function Dashboard({
  shops,
  create,
  modal,
  first,
}: {
  first: string
  shops: Shop[]
  create: () => void
  modal: (name: string, s: Shop) => void
}) {
  const [q, search] = useState('')
  const [mode, list] = useState(false)
  const [filter, set] = useState('All statuses')
  const live = shops.filter((s) => s.published).length
  const shown = shops.filter(
    (s) =>
      (filter === 'All statuses' || s.published === (filter === 'Published')) &&
      [s.name, s.city, s.street, s.owner].join(' ').toLowerCase().includes(q.toLowerCase().trim()),
  )
  return (
    <main className="wrapper home">
      <section className="hero">
        <div className="scene" />
        <div className="herotext">
          <h1>{first} workspace</h1>
          <p>
            You have {live} published {live === 1 ? 'store' : 'stores'} and {shops.length - live}{' '}
            {shops.length - live === 1 ? 'draft' : 'drafts'}.
          </p>
          <div className="row">
            <button className="primary" onClick={create}>
              <Plus />
              Create store
            </button>
            <button className="glass" onClick={() => go('templates')}>
              <LayoutTemplate />
              Browse templates
            </button>
          </div>
        </div>
      </section>
      <div className="row between wrap heading">
        <h2>
          Your stores <span className="count">{shown.length}</span>
        </h2>
        <div className="row filters">
          <SearchBox value={q} set={search} placeholder="Search stores" />
          <Select
            label="Filter stores"
            options={['All statuses', 'Published', 'Draft']}
            set={set}
            value={filter}
          />
          <div className="switch">
            <button aria-label="Grid view" aria-pressed={!mode} onClick={() => list(false)}>
              <LayoutGrid />
            </button>
            <button aria-label="List view" aria-pressed={mode} onClick={() => list(true)}>
              <List />
            </button>
          </div>
        </div>
      </div>
      {!shown.length ? (
        <Empty>
          No stores match these filters.
          <button
            className="link"
            onClick={() => {
              search('')
              set('All statuses')
            }}
          >
            Clear filters
          </button>
        </Empty>
      ) : (
        <div className={mode ? 'storelist' : 'storecards'}>
          {shown.map((s) => {
            const name = s.name || 'Untitled store'
            const path = s.published ? 'owner/' + s.id : 'edit/' + s.id
            return (
              <article className="storecard" key={s.id}>
                <button className="cover" onClick={() => go(path)} aria-label={'Open ' + name}>
                  <img src={s.photos[0] || '/scene.webp'} alt="" />
                </button>
                <div className="cardbody">
                  <div className="row between titlebar">
                    <button className="cardtitle" onClick={() => go(path)}>
                      {name}
                    </button>
                    <Status shop={s} />
                  </div>
                  <div className="row place">
                    <MapPin />
                    {[s.city, s.city ? 'UP' : 'Add location'].filter(Boolean).join(', ')}
                    <b>·</b>
                    <Package />
                    {s.items.length} products
                  </div>
                  <div className="row cardactions">
                    <button className="outline grow" onClick={() => go(path)}>
                      {s.published ? 'Manage store' : 'Continue setup'}
                    </button>
                    {s.published && (
                      <button
                        className="icon outline"
                        title="Open storefront"
                        aria-label={'View ' + name}
                        onClick={() => go('store/' + s.id)}
                      >
                        <Eye />
                      </button>
                    )}
                    {s.published && (
                      <button
                        className="icon outline"
                        title="Counter QR"
                        aria-label={'Counter QR for ' + name}
                        onClick={() => modal('Counter QR', s)}
                      >
                        <QrCode />
                      </button>
                    )}
                    <button
                      className="icon outline"
                      title="More options"
                      aria-label={'Options for ' + name}
                      onClick={() => modal('Store options', s)}
                    >
                      <Ellipsis />
                    </button>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </main>
  )
}

export default function Page() {
  const [stores, setStores] = useState<Shop[]>(() => seed())
  const [route, routeTo] = useState('stores')
  const [draft, init] = useState<Shop | null>(null)
  const [modal, setModal] = useState('')
  const [target, choose] = useState('')
  const [preview, show] = useState(0)
  const [error, err] = useState('')
  const [message, toast] = useState('')
  const [name, setName] = useState('')
  const [ready, loaded] = useState(false)
  const [saving, spin] = useState(false)
  const [role, setRole] = useState('')
  const isOwner = role.startsWith('owner:')
  const isRep = role.startsWith('Sales ')
  const isSupport = role === 'support'
  const home = isOwner ? 'owner/' + role.slice(6) : isSupport ? 'support' : 'stores'
  const permitted = (
    isOwner
      ? ['owner', 'store', 'orders']
      : isSupport
        ? ['edit', 'support']
        : ['stores', 'owner', 'store', 'orders', 'new', 'edit', 'templates']
  ).includes(route.split('/')[0])
  const [path, id, tab] = (permitted ? route : home).split('/')
  const current = stores.find((s) => s.id === id)
  const subject = stores.find((s) => s.id === target)
  const pending = stores.flatMap((s) => s.orders.filter((o) => !o.stage).map((o) => ({ s, o })))
  const rev = useRef(-1),
    lock = useRef(false),
    timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const account = useRef('')
  const known = useRef(new Set<string>())
  const notify = useCallback((msg: string) => {
    toast(msg)
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => toast(''), 4400)
  }, [])
  function remember(shops: Shop[]) {
    known.current = new Set(shops.flatMap((s) => s.orders.map((o) => o.id)))
  }
  useEffect(() => {
    function hash() {
      routeTo(location.hash.slice(1) || 'stores')
      setModal('')
      window.scrollTo(0, 0)
    }
    hash()
    window.addEventListener('hashchange', hash)
    return () => window.removeEventListener('hashchange', hash)
  }, [])
  useEffect(() => {
    let active = true
    async function sync() {
      if (lock.current) return
      try {
        const d = await workspace()
        if (!active) return
        if (d.mode === 'login') {
          rev.current = -1
          setRole('login')
          setStores([])
          loaded(true)
          return
        }
        setRole(d.role)
        if (!active || lock.current) return
        if (d.revision > rev.current || account.current !== d.role) {
          account.current = d.role
          const next: Shop[] = d.stores || seed()
          setName(d.fullName.trim())
          const latest = next.flatMap((s) => s.orders).find((o) => !o.stage && !known.current.has(o.id))
          if (rev.current >= 0 && latest)
            notify('New order from ' + latest.customer + ' · ' + inr(total(latest)))
          rev.current = d.revision
          remember(next)
          setStores(next)
          err('')
        }
        loaded(true)
      } catch (e) {
        if (active) err((e as Error).message || 'Workspace unavailable. Reload to reconnect.')
      }
    }
    sync()
    const poll = window.setInterval(() => {
      if (!['edit', 'new'].includes(location.hash.slice(1).split('/')[0])) sync()
    }, 5000)
    return () => {
      active = false
      clearInterval(poll)
    }
  }, [notify])
  async function commit(next: Shop[], msg: string) {
    if (!ready || lock.current) return false
    lock.current = true
    spin(true)
    err('')
    try {
      const data = await persist({ revision: rev.current, stores: next })
      rev.current = data.revision
      remember(next)
      setStores(next)
      if (msg) notify(msg)
      return true
    } catch (e) {
      err((e as Error).message)
      return false
    } finally {
      lock.current = false
      spin(false)
    }
  }
  const save: Save = async (s) => {
    if (!editing && s.published && path === 'owner' && tab !== 'orders' && !checks(s).every((x) => x[1])) {
      err(
        'Published stores need a complete catalog. Check your last item and any hospital disclosure fields.',
      )
      return false
    }
    const next = stores.some((x) => x.id === s.id)
      ? stores.map((x) => (x.id === s.id ? s : x))
      : [s, ...stores]
    return commit(
      next,
      path === 'store'
        ? 'New order from ' + s.orders[0]?.customer + ' · ' + s.name
        : path === 'edit' || path === 'new'
          ? ''
          : 'Saved to your workspace',
    )
  }
  function create(t = 0, rep = 'Sales 1') {
    const s = blank(crypto.randomUUID(), t)
    s.rep = isRep ? role : rep
    init(s)
    go('new/' + s.id)
    setModal('')
  }
  function open(m: string, s?: Shop) {
    choose(s?.id || '')
    setModal(m)
  }
  function close() {
    setModal('')
  }
  function nav(p: string) {
    close()
    go(p)
  }
  if (role === 'login') return <Login />
  if (!ready)
    return (
      <main className="wrapper login panel stack">
        <div className="brand">
          <img src="/favicon.svg" alt="AIVI" />
          MarketOS
        </div>
        <p>{error || 'Opening your workspace…'}</p>
        {error && (
          <button className="primary" onClick={() => location.reload()}>
            Reload
          </button>
        )}
      </main>
    )
  const editing = path === 'new' || path === 'edit'
  const shopper = path === 'store'
  const s = current
  const owner = s && path === 'owner'
  const editor = path === 'new' && draft?.id === id ? draft : s
  const fallback = (
    <main className="wrapper">
      <Empty>
        This store is unavailable in your workspace.
        <button className="primary" onClick={() => nav(home)}>
          Your stores
        </button>
      </Empty>
    </main>
  )
  return (
    <>
      <header className="top">
        <div className="wrapper navinner">
          <button className="brand" disabled={editing} onClick={() => nav(home)}>
            <img src="/favicon.svg" alt="AIVI" />
            MarketOS
          </button>
          {!editing && !shopper && !isOwner && !isSupport && (
            <nav>
              {[
                ['stores', 'My stores', Store],
                ['templates', 'Templates', LayoutTemplate],
                ['orders', 'Orders', ShoppingBag],
              ].map(([key, label, Icon]) => (
                <button
                  key={String(key)}
                  className={path === key || (key === 'stores' && owner) ? 'active' : ''}
                  onClick={() => nav(String(key))}
                >
                  <Icon />
                  {String(label)}
                </button>
              ))}
            </nav>
          )}
          {shopper ? (
            <div className="row">
              <span className="demo">Store preview</span>
              {current?.published && (
                <a href={qrURL(current)} target="_blank" rel="noreferrer" className="external">
                  <ExternalLink />
                  Open site
                </a>
              )}
              <button className="outline" onClick={() => nav('owner/' + id)}>
                Owner admin
              </button>
            </div>
          ) : editing ? (
            <span className="demo">{local() ? 'Browser demo' : 'Shared workspace'}</span>
          ) : (
            <div className="row user">
              {!isSupport && (
                <button
                  className="icon bell"
                  aria-label="Notifications"
                  onClick={() => open('Notifications')}
                >
                  <Bell />
                  {pending.length > 0 && <i />}
                </button>
              )}
              <div className="divider" />
              <button className="profile" aria-label="Workspace profile" onClick={() => open('Workspace')}>
                <span>
                  {name
                    ? name
                        .split(/\s+/)
                        .slice(0, 2)
                        .map((n) => n[0])
                        .join('')
                        .toUpperCase()
                    : 'AI'}
                </span>
                <ChevronDown />
              </button>
            </div>
          )}
        </div>
      </header>
      {error && (
        <div className="problem" role="alert">
          <TriangleAlert />
          {error}
          <button onClick={() => location.reload()}>Reload</button>
          <button aria-label="Dismiss warning" onClick={() => err('')}>
            <X />
          </button>
        </div>
      )}
      {!ready && path !== 'stores' ? (
        <div className="loader">Opening your workspace…</div>
      ) : editing ? (
        editor ? (
          <Builder
            initial={editor}
            key={editor.id}
            save={save}
            start={Math.max(0, Math.min(5, Math.floor(Number(tab) || 0)))}
            exit={() => go(isSupport ? 'support' : s?.published ? 'owner/' + s.id : 'stores')}
            done={(a) => {
              go(isSupport ? 'support' : 'owner/' + a.id + '/launch')
            }}
          />
        ) : (
          fallback
        )
      ) : isSupport ? (
        <Support shops={stores} go={nav} save={save} />
      ) : path === 'templates' ? (
        <main className="wrapper stack">
          <div>
            <h1>
              Templates <span className="count">12</span>
            </h1>
            <p>Preview a pharmacy website or start a new store with a design.</p>
          </div>
          <Templates
            choose={create}
            preview={(i) => {
              show(i)
              open(themes[i][0])
            }}
          />
        </main>
      ) : path === 'orders' ? (
        <main className="wrapper panel">
          <Orders shops={stores} save={save} />
        </main>
      ) : shopper ? (
        s?.published ? (
          <main className="wrapper shopview">
            <Storefront key={s.id} shop={s} save={save} onOwner={() => go('owner/' + s.id + '/orders')} />
          </main>
        ) : (
          fallback
        )
      ) : path === 'owner' ? (
        s ? (
          <main className="wrapper stack owner">
            <div className="row between wrap">
              <div>
                {isOwner ? (
                  <span className="demo">Owner admin</span>
                ) : (
                  <button className="link" onClick={() => nav(home)}>
                    Your stores
                  </button>
                )}
                <h1>{s.name || 'Untitled store'}</h1>
              </div>
              <div className="row wrap">
                {!isOwner && (
                  <button className="outline" onClick={() => nav('edit/' + s.id)}>
                    <SquarePen />
                    Edit store
                  </button>
                )}
                {s.published && (
                  <>
                    <button className="outline" onClick={() => open('Counter QR', s)}>
                      <QrCode />
                      QR code
                    </button>
                    <button className="primary" onClick={() => nav('store/' + s.id)}>
                      <Eye />
                      View store
                    </button>
                  </>
                )}
              </div>
            </div>
            {!isOwner && tab === 'launch' && s.published ? (
              <Launch s={s} open={open} go={nav} />
            ) : s.published ? (
              <LiveLink s={s} />
            ) : null}
            <div className="tabs row">
              {['Inventory', 'Orders', 'Store details'].map((v, i) => (
                <button
                  key={v}
                  className={
                    (
                      i === 0
                        ? !tab || tab === 'launch' || tab === 'inventory'
                        : tab === (i === 1 ? 'orders' : 'details')
                    )
                      ? 'active'
                      : ''
                  }
                  onClick={() => nav('owner/' + id + '/' + ['inventory', 'orders', 'details'][i])}
                >
                  {v}
                  {i === 1 && s.orders.filter((o) => !o.stage).length > 0 && (
                    <span className="count">{s.orders.filter((o) => !o.stage).length}</span>
                  )}
                </button>
              ))}
            </div>
            <section className="panel">
              {tab === 'orders' ? (
                <Orders shops={[s]} save={save} />
              ) : tab === 'details' ? (
                <div className="stack">
                  <div className="row between wrap">
                    <h2>Owner admin</h2>
                    <Status shop={s} />
                  </div>
                  <div className="row wrap">
                    {s.face && <img className="face" src={s.face} alt="Owner" />}
                    <div>
                      <strong>{s.owner}</strong>
                      <p>
                        {s.email} · {s.phone}
                      </p>
                    </div>
                    {!isOwner && (
                      <button className="outline" onClick={() => open('Owner handoff', s)}>
                        {s.handoff ? 'View handoff' : 'Owner handoff'}
                      </button>
                    )}
                  </div>
                  <p>
                    {s.street}, {s.city}, UP {s.pin}
                    <br />
                    {s.kind} pharmacy · {s.hours}
                    <br />
                    GSTIN · {s.gst || 'Not added'}
                  </p>
                  <hr />
                  <h3>Review details</h3>
                  <p>
                    {s.holder} · {s.license}
                    <br />
                    {s.pharmacist} · {s.reg}
                    <br />
                    {s.documents.length} supporting files · Stock reviewed {shortDate(s.stockDate)}
                  </p>
                  {s.documents.map((d) => (
                    <a
                      key={d.url}
                      href={d.url}
                      download={local() ? d.name : undefined}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {d.label} · {d.name}
                    </a>
                  ))}
                  <div className="row wrap">
                    {!isOwner && (
                      <>
                        <button className="outline" onClick={() => nav('edit/' + id + '/2')}>
                          Review documents
                        </button>
                        <button className="outline" onClick={() => nav('edit/' + id + '/4')}>
                          Change template
                        </button>
                      </>
                    )}
                    <button className="link" onClick={() => open('UP review guide')}>
                      UP review guide
                    </button>
                  </div>
                </div>
              ) : (
                <Inventory shop={s} save={save} admin />
              )}
            </section>
          </main>
        ) : (
          fallback
        )
      ) : (
        <Dashboard first={role} shops={stores} create={() => create()} modal={open} />
      )}
      <footer className="wrapper row between wrap">
        <span className="row">
          <CloudCheck />
          {saving
            ? 'Saving…'
            : error
              ? 'Check connection'
              : ready
                ? local()
                  ? 'Browser demo · Saved on this device'
                  : 'Shared demo · ' + (isOwner ? 'Owner' : isRep ? role : 'Support')
                : 'Connecting…'}
        </span>
        <button className="link" onClick={() => open('UP review guide')}>
          <BookOpen />
          UP review guide
        </button>
      </footer>
      {message && (
        <div className="toast row" role="status">
          <Check />
          {message}
          <button aria-label="Dismiss" onClick={() => toast('')}>
            <X />
          </button>
        </div>
      )}
      {modal === 'Counter QR' && subject ? (
        <Counter shop={subject} close={close} />
      ) : (
        modal && (
          <Modal title={modal} close={close} wide={modal === themes[preview][0]}>
            {modal === 'Store options' && subject ? (
              <>
                <h3>{subject.name || 'Untitled store'}</h3>
                <button className="outline" onClick={() => nav('edit/' + subject.id)}>
                  <SquarePen />
                  Edit store
                </button>
                <button className="outline" onClick={() => nav('edit/' + subject.id + '/4')}>
                  <LayoutTemplate />
                  Change template
                </button>
                {subject.published && (
                  <button className="outline" onClick={() => open('Owner handoff', subject)}>
                    <UserRound />
                    Owner handoff
                  </button>
                )}
                {!subject.published && (
                  <button className="link error" onClick={() => open('Remove draft', subject)}>
                    Remove draft
                  </button>
                )}
              </>
            ) : modal === 'Remove draft' && subject ? (
              <>
                <p>
                  Remove {subject.name || 'this draft'} from your workspace? Detached cloud files are retained
                  separately.
                </p>
                <button
                  className="danger"
                  onClick={async () => {
                    if (
                      await commit(
                        stores.filter((x) => x.id !== subject.id),
                        'Draft removed',
                      )
                    )
                      close()
                  }}
                >
                  Remove draft
                </button>
              </>
            ) : modal === 'Owner handoff' && subject ? (
              <>
                <div className="note">
                  <h3>{subject.owner}</h3>
                  <p>
                    {subject.name} · {subject.email || 'No email added'}
                  </p>
                </div>
                {!local() && subject.handoff ? (
                  <Handoff id={subject.id} />
                ) : (
                  <>
                    <p>
                      {local()
                        ? 'This browser demo simulates an owner handoff.'
                        : 'Enable a separate owner code for this store. No email will be sent.'}
                    </p>
                    <button
                      className="primary"
                      onClick={async () => {
                        if (subject.handoff || (await save({ ...subject, handoff: true }))) {
                          if (local()) demoLogin('owner:' + subject.id)
                        }
                      }}
                    >
                      {subject.handoff
                        ? 'Open owner admin'
                        : local()
                          ? 'Hand off & open owner view'
                          : 'Enable owner access'}
                    </button>
                  </>
                )}
              </>
            ) : modal === 'Workspace' ? (
              <>
                <h3>{name || 'AIVI MarketOS'}</h3>
                <p>Uttar Pradesh · Founder demo</p>
                <p>
                  {local()
                    ? 'Browser demo. Connect Postgres to share new stores with other devices and enable separate accounts.'
                    : 'Published catalogs can be viewed by anyone with the link. Keep workspace access codes private.'}{' '}
                  Use only fictional documents and sample records.
                </p>
                <button
                  className="outline"
                  onClick={async () => {
                    await session({ logout: true })
                    location.replace('/')
                  }}
                >
                  {local() ? 'Switch demo role' : 'Sign out'}
                </button>
                <button className="outline" onClick={() => open('UP review guide')}>
                  Read the UP review guide
                </button>
              </>
            ) : modal === 'Notifications' ? (
              <>
                {pending.map(({ s, o }) => (
                  <button
                    className="note activity"
                    key={o.id}
                    onClick={() => nav('owner/' + s.id + '/orders')}
                  >
                    <Bell />
                    <span>
                      {o.customer} ordered from {s.name}
                      <small>
                        {o.id} · {o.method} · {inr(total(o))}
                      </small>
                    </span>
                  </button>
                ))}
                {stores
                  .filter((x) => x.published && overdue(x))
                  .map((x) => (
                    <button key={x.id} className="note" onClick={() => nav('owner/' + x.id)}>
                      <Clock3 />
                      Review stock for {x.name}
                    </button>
                  ))}
                {!pending.length && <p>No new orders.</p>}
                <button className="outline" onClick={() => nav('orders')}>
                  All orders
                </button>
              </>
            ) : modal === 'UP review guide' ? (
              <Guide />
            ) : (
              <>
                <Storefront shop={{ ...seed()[preview % 3], template: preview }} preview save={save} />
                <button className="primary" onClick={() => create(preview)}>
                  Use {themes[preview][0]}
                </button>
              </>
            )}
          </Modal>
        )
      )}
    </>
  )
}
