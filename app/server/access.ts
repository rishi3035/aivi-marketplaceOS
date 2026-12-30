import { createHmac, timingSafeEqual } from 'node:crypto'
import { ready } from './db'
import type { Shop } from '../model'
export const cookie = 'marketos_login'
function mac(value: string) {
  return createHmac(
    'sha256',
    (process.env.DATABASE_URL || process.env.POSTGRES_URL)! + '|' + process.env.MARKETOS_SUPPORT_PASSWORD!,
  )
    .update(value)
    .digest('base64url')
}
function same(a: string, b: string) {
  const left = Buffer.from(a),
    right = Buffer.from(b)
  return left.length === right.length && timingSafeEqual(left, right)
}
export function grant(id: string) {
  return 'owner.' + id + '.' + mac('owner-access:' + id)
}
export function identify(password: string) {
  if (!ready || password.length < 16 || password.length > 500) return ''
  if (same(process.env.MARKETOS_SUPPORT_PASSWORD!, password)) return 'support'
  for (const n of [1, 2]) {
    if (same(process.env['MARKETOS_SALES_' + n + '_PASSWORD'] || '', password)) return 'Sales ' + n
  }
  const [prefix, id] = password.split('.')
  return prefix === 'owner' && /^[a-z0-9-]{1,55}$/.test(id) && same(grant(id), password) ? 'owner:' + id : ''
}
function proof(role: string, until: string) {
  const secret =
    role === 'Sales 1'
      ? process.env.MARKETOS_SALES_1_PASSWORD
      : role === 'Sales 2'
        ? process.env.MARKETOS_SALES_2_PASSWORD
        : ''
  return mac('session:' + role + ':' + until + ':' + secret)
}
export function issue(role: string) {
  const until = String(Date.now() + 43200000)
  return [encodeURIComponent(role), until, proof(role, until)].join('.')
}
export function roleOf(req: Request) {
  if (!ready) return ''
  const raw = req.headers
    .get('cookie')
    ?.split(';')
    .map((x) => x.trim())
    .find((x) => x.startsWith(cookie + '='))
    ?.slice(cookie.length + 1)
  if (!raw) return ''
  try {
    const [encoded, until, sig] = raw.split('.'),
      role = decodeURIComponent(encoded)
    return Number(until) > Date.now() && same(proof(role, until), sig) ? role : ''
  } catch {
    return ''
  }
}
export function allowed(role: string, s: Shop) {
  return (
    (role === 'support' && s.published) ||
    role === s.rep ||
    (role === 'owner:' + s.id && s.handoff && s.published)
  )
}
