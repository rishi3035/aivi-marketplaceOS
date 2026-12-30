'use client'
import { getStore, shopSave, local } from '../../storage'
import { useEffect, useState, useRef } from 'react'
import { Storefront } from '../../Commerce'
import { type Shop, type Save } from '../../model'
type Result = { shop: Shop; revision: number }
export default function Customer({ slug }: { slug: string }) {
  const [data, set] = useState<Result | null>(null)
  const [error, err] = useState('')
  const key = useRef(''),
    lock = useRef(false)

  useEffect(() => {
    let active = true
    async function sync() {
      if (lock.current) return
      try {
        const next = await getStore(slug, key.current)
        if (!next) {
          if (active) {
            set(null)
            err(
              local()
                ? 'This custom demo needs the original browser or a shared database.'
                : 'This store is unavailable or paused.',
            )
          }
          return
        }
        if (!active || lock.current) return
        document.title = next.shop.name + ' · Demo store'
        set((prev) => (prev && prev.revision >= next.revision ? prev : next))
        err('')
      } catch {
        if (active) err('Unable to refresh the catalog. Please check your connection.')
      }
    }
    sync()
    const id = setInterval(sync, 4500)
    return () => {
      active = false
      clearInterval(id)
    }
  }, [slug])
  const save: Save = async (shop) => {
    if (lock.current || !data) return false
    lock.current = true
    try {
      const order = shop.orders[0]
      const next = await shopSave(slug, data.revision, shop)
      if (!next) return false
      key.current = order.id
      set(next)
      return true
    } catch {
      return false
    } finally {
      lock.current = false
    }
  }
  return (
    <>
      <main className="wrapper shopview">
        {error && <p className="error">{error}</p>}
        {data ? (
          <Storefront shop={data.shop} save={save} />
        ) : (
          !error && <div className="loader">Opening the store…</div>
        )}
      </main>
      <footer className="wrapper row between wrap">
        <span>Demo store · No real purchases</span>
        <span>Powered by AIVI MarketOS</span>
      </footer>
    </>
  )
}
