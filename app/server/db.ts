import { Pool } from 'pg'
import { seed, type Shop } from '../model'
const url = process.env.DATABASE_URL || process.env.POSTGRES_URL
export const configured = Boolean(url)
export const ready =
  configured &&
  (process.env.MARKETOS_SUPPORT_PASSWORD?.length || 0) >= 16 &&
  (process.env.MARKETOS_SALES_1_PASSWORD?.length || 0) >= 16
let connection: Pool | undefined
let initialized: Promise<void> | undefined
export async function db() {
  if (!ready) throw Error('Shared workspace unavailable')
  const pool = (connection ??= new Pool({
    connectionString: url,
    max: 3,
    connectionTimeoutMillis: 8000,
    idleTimeoutMillis: 10000,
    allowExitOnIdle: true,
  }))
  initialized ??= (async () => {
    await pool.query(
      'CREATE TABLE IF NOT EXISTS marketos_demo (id integer PRIMARY KEY, revision integer NOT NULL, stores jsonb NOT NULL)',
    )
    await pool.query(
      'CREATE TABLE IF NOT EXISTS marketos_files (id uuid PRIMARY KEY, uploader text NOT NULL, mime text NOT NULL, bytes bytea NOT NULL, created timestamptz DEFAULT now())',
    )
    await pool.query('INSERT INTO marketos_demo (id,revision,stores) VALUES(1,1,$1) ON CONFLICT DO NOTHING', [
      JSON.stringify(seed()),
    ])
  })().catch((e) => {
    initialized = undefined
    throw e
  })
  await initialized
  return pool
}
export async function load() {
  const sql = await db()
  const { rows } = await sql.query<{ revision: number; stores: Shop[] }>(
    'SELECT revision, stores FROM marketos_demo WHERE id=1',
  )
  return rows[0]
}
export async function replace(revision: number, stores: Shop[]) {
  const sql = await db()
  const { rowCount } = await sql.query(
    'UPDATE marketos_demo SET revision=revision+1,stores=$1 WHERE id=1 AND revision=$2',
    [JSON.stringify(stores), revision],
  )
  return rowCount === 1
}
export async function saveFile(id: string, role: string, mime: string, file: ArrayBuffer) {
  const sql = await db()
  await sql.query('INSERT INTO marketos_files (id,uploader,mime,bytes) VALUES($1,$2,$3,$4)', [
    id,
    role,
    mime,
    Buffer.from(file),
  ])
}
export const json = (value: unknown, status = 200) =>
  Response.json(value, { status, headers: { 'Cache-Control': 'private, no-store', Vary: 'Cookie' } })
export function originOK(req: Request) {
  return (
    req.headers.get('x-marketos') === '1' &&
    !['cross-site', 'same-site'].includes(req.headers.get('sec-fetch-site') || '')
  )
}
