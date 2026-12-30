'use client'
import { useState, useEffect } from 'react'
import { session, local, demoLogin, owners } from './storage'
import { Lock, KeyRound, UserRound, Store, Headphones } from 'lucide-react'
import type { Shop } from './model'
import { Select } from './ui'

export function Login() {
  const [error, set] = useState('')
  const [choice, select] = useState('Sales 1')
  const [role, choose] = useState('Salesperson')
  const [stores, list] = useState<Shop[]>([])
  useEffect(() => {
    if (local()) owners().then(list)
  }, [])
  return (
    <>
      <header className="top">
        <div className="wrapper navinner">
          <div className="brand">
            <img src="/favicon.svg" alt="AIVI" />
            MarketOS
          </div>
          <span className="badge blue">Founder demo</span>
        </div>
      </header>
      <main className="wrapper sign">
        <div className="signinart">
          <img src="/scene.webp" alt="Miniature pharmacy with a delivery scooter" />
        </div>
        <section className="stack signfields">
          <div>
            <h1>{local() ? 'Choose your workspace' : 'Welcome back'}</h1>
            <p>
              {local()
                ? 'Sign in as a sample user to explore MarketOS.'
                : 'Enter your salesperson, owner or support access code.'}
            </p>
          </div>
          {local() ? (
            <>
              <div className="roles">
                {[
                  ['Salesperson', UserRound],
                  ['Store owner', Store],
                  ['Support', Headphones],
                ].map(([name, Icon]) => (
                  <button
                    className={role === name ? 'selected' : 'outline'}
                    key={String(name)}
                    onClick={() => {
                      choose(String(name))
                      select(
                        name === 'Salesperson'
                          ? 'Sales 1'
                          : name === 'Store owner'
                            ? stores[0]?.id || ''
                            : 'support',
                      )
                    }}
                  >
                    <Icon />
                    {String(name)}
                  </button>
                ))}
              </div>
              {role === 'Salesperson' ? (
                <div className="field">
                  Salesperson
                  <Select label="Salesperson" options={['Sales 1', 'Sales 2']} value={choice} set={select} />
                </div>
              ) : role === 'Store owner' ? (
                <div className="field">
                  Pharmacy
                  <select value={choice} onChange={(e) => select(e.target.value)}>
                    {stores.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} · {s.city}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <p>Check published websites, investigate issues and update store details.</p>
              )}
              <button
                className="primary"
                disabled={role === 'Store owner' && !stores.length}
                onClick={() =>
                  demoLogin(
                    role === 'Store owner'
                      ? 'owner:' + (stores.find((s) => s.id === choice)?.id || stores[0].id)
                      : choice,
                  )
                }
              >
                Sign in as {role === 'Salesperson' ? choice : role.toLowerCase()}
              </button>
              <small>
                This browser keeps the sample stores on this device. Use fictional details and files.
              </small>
            </>
          ) : (
            <form
              className="stack"
              onSubmit={async (e) => {
                e.preventDefault()
                const password = String(new FormData(e.currentTarget).get('password'))
                try {
                  await session({ password })
                  location.replace('/')
                } catch (e) {
                  set((e as Error).message)
                }
              }}
            >
              <label className="field">
                Access code
                <input name="password" type="password" required autoComplete="current-password" />
              </label>
              {error && <p className="error">{error}</p>}
              <button className="primary">
                <Lock />
                Sign in
              </button>
            </form>
          )}
          <a className="link demoexample" href="/s/greencross" target="_blank" rel="noreferrer">
            <Store />
            Open sample storefront
          </a>
        </section>
      </main>
    </>
  )
}
export function Handoff({ id }: { id: string }) {
  const [code, set] = useState('')
  const [error, err] = useState('')
  return (
    <div className="stack">
      <p>
        Give the owner their private code and the workspace address. This code opens only this store’s
        inventory and orders. Keep it separate from the public website link.
      </p>
      {code ? (
        <>
          <label className="field">
            Owner sign-in address
            <input readOnly value={location.origin} onClick={(e) => e.currentTarget.select()} />
          </label>
          <label className="field">
            Owner access code
            <input readOnly value={code} onClick={(e) => e.currentTarget.select()} />
          </label>
        </>
      ) : (
        <button
          className="primary"
          onClick={async () => {
            try {
              set((await session({ handoff: id })).code)
            } catch {
              err('Unable to get the code. Please check your permissions.')
            }
          }}
        >
          <KeyRound />
          Reveal owner code
        </button>
      )}
      {error && <p className="error">{error}</p>}
    </div>
  )
}
