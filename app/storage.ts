import { get, update } from 'idb-keyval'
import { type Shop, seed, customerView, storeSlug, place } from './model'
type State = { revision: number; stores: Shop[] }
const key = 'marketos-v1'
let mode = 'unknown'
export function local() {
  return mode === 'local'
}
export function visibility() {
  return local()
    ? 'Browser demo · This custom website and its files are available only in this browser.'
    : 'Anyone with this link can view the published catalog and store details.'
}
async function read(): Promise<State> {
  return (await get<State>(key)) || { revision: 0, stores: seed() }
}
async function write(s: State) {
  await update<State>(key, (prev) => {
    if ((prev?.revision ?? 0) !== s.revision)
      throw Error('Another tab updated the workspace. Reload to refresh.')
    return { ...s, revision: s.revision + 1 }
  })
  return { revision: s.revision + 1 }
}
export async function workspace() {
  if (mode !== 'local') {
    const res = await fetch('/api/workspace', { cache: 'no-store' })
    const state = await res.json()
    if (res.status === 401) return { mode: 'login', role: '', revision: -1, stores: [], fullName: '' }
    if (!res.ok) throw Error(state.error || 'Check your database connection and reload.')
    mode = state.mode
    if (!local()) return state as State & { mode: string; role: string; fullName: string }
  }
  const role = sessionStorage.getItem('marketos-role') || 'login'
  const state = await read()
  return {
    ...state,
    stores: state.stores.filter(
      (s) =>
        (role === 'support' && s.published) ||
        s.rep === role ||
        (role === 'owner:' + s.id && s.handoff && s.published),
    ),
    mode: role === 'login' ? 'login' : mode,
    role,
    fullName: role.startsWith('owner:') ? 'Store owner' : role,
  }
}
export async function persist(state: State) {
  if (local()) {
    const role = sessionStorage.getItem('marketos-role')
    if (!role) throw Error('Sign in again.')
    const hidden = (await read()).stores.filter(
      (x) => (role !== 'support' || !x.published) && role !== x.rep && role !== 'owner:' + x.id,
    )
    return write({ ...state, stores: [...state.stores, ...hidden] })
  }
  const res = await fetch('/api/workspace', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', 'X-MarketOS': '1' },
    body: JSON.stringify(state),
  })
  const data = await res.json()
  if (!res.ok) throw Error(data.error || 'Save failed. Check your sign-in and try again.')
  return data as { revision: number }
}
export async function uploadFile(file: File, photo: boolean): Promise<string> {
  if (local()) {
    return new Promise((resolve, reject) => {
      const r = new FileReader()
      r.onerror = () => reject(Error('Could not read file.'))
      r.onload = () => resolve(String(r.result))
      r.readAsDataURL(file)
    })
  }
  const res = await fetch('/api/workspace', {
    method: 'POST',
    headers: { 'X-MarketOS': '1', 'X-MarketOS-Photo': photo ? '1' : '0', 'Content-Type': file.type },
    body: file,
  })
  const data = await res.json()
  if (!res.ok) throw Error(data.error || 'Upload failed. Please retry.')
  return data.url
}
export async function getStore(slug: string, track: string) {
  if (!local()) {
    const res = await fetch(
      '/api/store?slug=' + encodeURIComponent(slug) + '&order=' + encodeURIComponent(track),
      { cache: 'no-store' },
    )
    if (!res.ok) return null
    const data = await res.json()
    if (data.mode !== 'local') return data as { shop: Shop; revision: number }
    mode = 'local'
  }
  const { stores, revision } = await read()
  const s = stores.find((s) => s.published && storeSlug(s) === slug)
  return s ? { shop: customerView(s, track), revision } : null
}
export async function shopSave(slug: string, revision: number, shop: Shop) {
  const order = shop.orders[0]
  if (local()) {
    const { stores } = await read()
    const s = stores.find((x) => x.published && storeSlug(x) === slug)
    if (!s) return null
    const next = place(s, new Map(order.lines.map((l) => [l.sku, l.qty])), order.method, order.customer)
    next.orders[0].id = order.id
    const saved = await write({ revision, stores: stores.map((x) => (x.id === s.id ? next : x)) })
    return { ...saved, shop: customerView(next, order.id) }
  }
  const res = await fetch('/api/store?slug=' + encodeURIComponent(slug), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-MarketOS': '1' },
    body: JSON.stringify({ ...order, revision }),
  })
  if (!res.ok) return null
  return (await res.json()) as { shop: Shop; revision: number }
}
export async function session(data: { password?: string; logout?: boolean; handoff?: string }) {
  if (local() && data.logout) {
    sessionStorage.removeItem('marketos-role')
    return { ok: true }
  }
  const res = await fetch('/api/session', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-MarketOS': '1' },
    body: JSON.stringify(data),
  })
  const result = await res.json()
  if (!res.ok) throw Error(result.error || 'Access denied.')
  return result
}

export function demoLogin(role: string) {
  sessionStorage.setItem('marketos-role', role)
  location.replace('/')
}
export async function owners() {
  return (await read()).stores.filter((s) => s.handoff && s.published)
}
