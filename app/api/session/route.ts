import { ready, load, originOK, json } from '../../server/db'
import { identify, issue, roleOf, cookie, grant, allowed } from '../../server/access'
export async function POST(req: Request) {
  if (!ready || !originOK(req)) return json({}, 403)
  const data = await req.json()
  if (data.handoff) {
    const role = roleOf(req)
    if (!role.startsWith('Sales ')) return json({}, 403)
    const s = (await load()).stores.find((s) => s.id === data.handoff)
    if (!s || !allowed(role, s) || !s.handoff || !s.published) return json({}, 403)
    return json({ code: grant(s.id) })
  }
  const role = identify(String(data.password || ''))
  if (!role && !data.logout) return json({ error: 'Check your access code.' }, 401)
  if (role.startsWith('owner:') && !(await load()).stores.some((s) => allowed(role, s)))
    return json({ error: 'This store has not been handed over.' }, 403)
  const res = json({ ok: true })
  res.headers.set(
    'Set-Cookie',
    cookie +
      '=' +
      (data.logout ? '' : issue(role)) +
      '; Path=/; Max-Age=' +
      (data.logout ? '0' : '43200') +
      '; SameSite=Lax; HttpOnly' +
      (process.env.VERCEL ? '; Secure' : ''),
  )
  return res
}
