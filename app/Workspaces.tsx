'use client'
import { local, visibility, getStore } from './storage'
import { useState, useEffect, useCallback } from 'react'
import { Eye, ExternalLink, QrCode, Store, UserRound, Check, Copy, Globe, SquarePen } from 'lucide-react'
import { type Shop, type Save, checks, overdue, sitePath, storeSlug } from './model'
import { Modal, SearchBox, Empty, themes, qrURL } from './ui'
type RoleProps = {
  assigned?: string
  shops: Shop[]
  create: (rep: string) => void
  go: (p: string) => void
  open: (m: string, s: Shop) => void
  save: Save
}
export function LiveLink({ s }: { s: Shop }) {
  const [copied, copy] = useState(false)
  return (
    <div className="row wrap address">
      <a href={sitePath(s)} target="_blank" rel="noreferrer">
        <ExternalLink />
        {qrURL(s).replace('https://', '')}
      </a>
      <button
        className="icon soft"
        aria-label="Copy website link"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(qrURL(s))
            copy(true)
            setTimeout(() => copy(false), 2000)
          } catch {
            window.prompt('Store URL', qrURL(s))
          }
        }}
      >
        {copied ? <Check /> : <Copy />}
      </button>
    </div>
  )
}
export function Launch({ s, go, open }: { s: Shop; go: RoleProps['go']; open: RoleProps['open'] }) {
  return (
    <section className="launchbox panel stack">
      <div className="row">
        <div className="launchicon">
          <Check />
        </div>
        <div>
          <h2>{local() ? 'Your browser demo is ready' : 'Your demo website is live'}</h2>
          <p>
            {s.name} · {themes[s.template][0]} · {s.items.length} products
          </p>
        </div>
      </div>
      <LiveLink s={s} />
      <div className="row wrap">
        <a className="primary" href={sitePath(s)} target="_blank" rel="noreferrer">
          <ExternalLink />
          {local() ? 'Open demo website' : 'Open live website'}
        </a>
        <button className="outline" onClick={() => go('store/' + s.id)}>
          <Eye />
          View in MarketOS
        </button>
        <button className="outline" onClick={() => open('Counter QR', s)}>
          <QrCode />
          Counter QR
        </button>
        <button className="outline" onClick={() => open('Owner handoff', s)}>
          <UserRound />
          Owner handoff
        </button>
      </div>
      <small>{visibility()}</small>
    </section>
  )
}

type Health = { state: 'Online' | 'Needs attention' | 'Checking'; note: string; checked?: string }
async function probe(s: Shop): Promise<Health> {
  const checked = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
  try {
    const response = await fetch(sitePath(s), {
      method: 'HEAD',
      cache: 'no-store',
      signal: AbortSignal.timeout(7000),
    })
    if (!response.ok) throw Error('The store page did not load.')
    const store = await getStore(storeSlug(s), '')
    if (!store || !store.shop.items.length) throw Error('Catalog unavailable or empty.')
    if (store.shop.items.length !== s.items.length)
      throw Error('Catalog counts differ. Refresh and check again.')
    if (overdue(s)) throw Error('Weekly stock review due.')
    if (checks(s).some((row) => !row[1])) throw Error('Some store details are missing.')
    return { state: 'Online', note: 'Website and catalog responded', checked }
  } catch (e) {
    return { state: 'Needs attention', note: (e as Error).message, checked }
  }
}
export function Support({ shops, go, save }: { shops: Shop[]; go: RoleProps['go']; save: Save }) {
  const [query, search] = useState('')
  const [status, filter] = useState('All sites')
  const [health, results] = useState<Record<string, Health>>({})
  const [checking, running] = useState(false)
  const [target, open] = useState('')
  const [note, change] = useState('')
  const focus = shops.find((s) => s.id === target)
  const live = shops.filter((s) => s.published)
  const check = useCallback(async () => {
    running(true)
    const next: Record<string, Health> = {}
    const todo = shops.filter((x) => x.published)
    await Promise.all(
      Array.from({ length: 3 }, async () => {
        while (todo.length) {
          const s = todo.shift()!
          next[s.id] = await probe(s)
        }
      }),
    )
    results(next)
    running(false)
  }, [shops])
  useEffect(() => {
    void check()
    const repeat = setInterval(() => void check(), 90000)
    return () => clearInterval(repeat)
  }, [check])
  const openIssue = (s: Shop) => !!s.issue && !s.resolved
  const attention = (s: Shop) => openIssue(s) || health[s.id]?.state === 'Needs attention'
  const online = (s: Shop) => !attention(s) && health[s.id]?.state === 'Online'
  const visible = live.filter(
    (s) =>
      [s.name, s.city, s.rep, s.issue].join(' ').toLowerCase().includes(query.trim().toLowerCase()) &&
      (status === 'All sites' ||
        (status === 'Online' && online(s)) ||
        (status === 'Needs attention' && attention(s)) ||
        (status === 'Open issues' && openIssue(s))),
  )
  return (
    <main className="wrapper stack role">
      <div className="row between wrap">
        <div>
          <h1>Store support</h1>
          <p>Check website availability, catalog access and weekly stock reviews.</p>
        </div>
        <button disabled={checking} className="primary" onClick={check}>
          <Globe />
          {checking ? 'Checking…' : 'Check all sites'}
        </button>
      </div>
      <div className="metrics">
        {[
          ['All sites', live.length],
          ['Online', live.filter(online).length],
          ['Needs attention', live.filter(attention).length],
          ['Open issues', live.filter(openIssue).length],
        ].map(([key, value]) => (
          <button
            key={key}
            onClick={() => filter(String(key))}
            className={status === key ? 'selected' : 'outline'}
          >
            <span>{key}</span>
            <b>{value}</b>
          </button>
        ))}
      </div>
      <div className="row between wrap">
        <h2>Published websites</h2>
        <SearchBox value={query} set={search} placeholder="Search stores" />
      </div>
      {!visible.length && <Empty>No stores in this selection.</Empty>}
      {visible.map((s) => (
        <section key={s.id} className="panel client">
          <img src={s.photos[0] || '/scene.webp'} alt="" />
          <div className="stack">
            <div className="row between wrap">
              <h3>{s.name}</h3>
              <span className={'badge ' + (attention(s) ? 'amber' : 'green')}>
                <i />
                {attention(s) ? 'Needs attention' : health[s.id]?.state || 'Checking'}
              </span>
            </div>
            <small>
              {s.city} · {s.rep} · {s.items.length} products · {health[s.id]?.note || 'Checking availability'}{' '}
              {health[s.id]?.checked || ''}
            </small>
            {s.issue && (
              <div className="note">
                <strong>{s.resolved ? 'Resolved' : 'Open issue'}</strong>
                <p>{s.issue}</p>
              </div>
            )}
            <div className="row wrap">
              <a className="primary" target="_blank" rel="noreferrer" href={sitePath(s)}>
                <ExternalLink />
                Open website
              </a>
              <button className="outline" onClick={() => go('edit/' + s.id)}>
                <SquarePen />
                Fix store
              </button>
              <button
                className="outline"
                onClick={() => {
                  open(s.id)
                  change(openIssue(s) ? s.issue : '')
                }}
              >
                {openIssue(s) ? 'Edit issue' : 'Log issue'}
              </button>
              {openIssue(s) && (
                <button className="outline" onClick={() => save({ ...s, resolved: true })}>
                  <Check />
                  Resolve
                </button>
              )}
            </div>
          </div>
        </section>
      ))}
      <small>
        Checks run every 90 seconds while this view is open. They do not assess security or verify licences.
      </small>
      {focus && (
        <Modal title={'Issue · ' + focus.name} close={() => open('')}>
          <label className="field">
            What needs attention?
            <textarea maxLength={400} rows={4} value={note} onChange={(e) => change(e.target.value)} />
          </label>
          <button
            className="primary"
            disabled={!note.trim()}
            onClick={async () => {
              if (await save({ ...focus, issue: note.trim(), resolved: false })) open('')
            }}
          >
            Save issue
          </button>
        </Modal>
      )}
    </main>
  )
}
