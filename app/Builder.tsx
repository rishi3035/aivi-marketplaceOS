'use client'
import { local, visibility } from './storage'
import { useState, useEffect } from 'react'
import {
  X,
  Check,
  Eye,
  FileText,
  Store,
  ShieldCheck,
  CloudCheck,
  Camera,
  UserRound,
  LayoutGrid,
  Package,
  ClipboardCheck,
  Save as SaveIcon,
  Info,
  SquarePen,
} from 'lucide-react'
import { type Shop, type Save, checks, seed, sitePath, storeSlug } from './model'
import { Field, Modal, Select, Upload, Templates, themes } from './ui'
import { Inventory } from './Inventory'
import { Storefront } from './Commerce'
const steps = ['Details', 'Photos', 'Compliance', 'Catalog', 'Template', 'Review']
const icons = [Store, Camera, ShieldCheck, Package, LayoutGrid, ClipboardCheck]
export function Guide() {
  return (
    <div className="stack guide">
      <div>
        <h3>For a UP pharmacy</h3>
        <p>
          Reports describe a pharmacy website with counter access via a URL or QR. Record the store name,
          address, licence number and holder, pharmacist name, registration and photo. Review stock weekly.
        </p>
      </div>
      <div>
        <h3>Hospital pharmacies</h3>
        <p>
          Include the medicine’s brand, generic name, manufacturer, purchase price and selling price. Choose
          Hospital in Details to show the extra price.
        </p>
      </div>
      <div>
        <h3>Before any real launch</h3>
        <p>
          This demo cannot verify documents or grant permission to sell medicines. Confirm the current signed
          direction and any local requirements with UP FSDA. The demo checklist includes setup choices and
          does not certify compliance.
        </p>
      </div>
      <div>
        <h3>Reference material</h3>
        <p>
          <a
            target="_blank"
            rel="noreferrer"
            href="https://www.pharmabiz.com/PrintArticle.aspx?aid=191210&sid=1"
          >
            Pharmabiz report on UP FSDA circular 3208
          </a>
          <br />
          <a
            target="_blank"
            rel="noreferrer"
            href="https://www.livehindustan.com/uttar-pradesh/up-retail-medical-store-pharmacy-to-start-websites-with-stock-price-and-other-details-201791442541128.html"
          >
            Hindustan report on retail disclosures
          </a>
          <br />
          <a
            target="_blank"
            rel="noreferrer"
            href="https://niveshmitra.up.gov.in/contact-us/nodal-officers-dept"
          >
            UP government department contacts
          </a>
        </p>
      </div>
    </div>
  )
}
export function Builder({
  initial,
  save,
  exit,
  done,
  start = 0,
}: {
  initial: Shop
  save: Save
  exit: () => void
  done: (s: Shop) => void
  start?: number
}) {
  const [s, change] = useState(initial)
  const fresh = useState(!initial.name && !initial.items.length)[0]
  const [step, go] = useState(start)
  const [modal, set] = useState('')
  const [template, view] = useState(0)
  const [busy, lock] = useState(0)
  const [label, doc] = useState('Drug licence')
  const [warning, warn] = useState('')
  const [dirty, mark] = useState(false)
  const [saved, stamp] = useState(false)
  const checklist = checks(s)
  const passed = checklist.every((c) => c[1])
  function update(patch: Partial<Shop>) {
    change((prev) => ({ ...prev, ...patch }))
    mark(true)
    stamp(false)
    warn('')
  }
  function pending(a: boolean) {
    lock((n) => n + (a ? 1 : -1))
  }
  useEffect(() => {
    function prevent(e: BeforeUnloadEvent) {
      if (dirty) {
        e.preventDefault()
        e.returnValue = true
      }
    }
    window.addEventListener('beforeunload', prevent)
    return () => window.removeEventListener('beforeunload', prevent)
  }, [dirty])
  function jump(i: number) {
    go(i)
    warn('')
    window.scrollTo(0, 0)
  }
  async function persist(leave = false) {
    if (s.published && !passed) {
      jump(5)
      warn('Complete the highlighted checks before updating a published store.')
      return false
    }
    if (await save(s)) {
      mark(false)
      stamp(true)
      if (leave) exit()
      return true
    }
    return false
  }
  async function next() {
    if (step === 5) {
      if (!passed) {
        warn('Finish the pending items first.')
        return
      }
      const live = { ...s, slug: storeSlug(s), published: true }
      if (await save(live)) {
        mark(false)
        done(live)
      }
    } else {
      if (!s.published && dirty && !(await persist())) return
      jump(step + 1)
    }
  }
  const field = (key: keyof Shop, label: string, placeholder = '', required = false, type = 'text') => (
    <Field
      key={key}
      label={label}
      value={String(s[key])}
      placeholder={placeholder}
      type={type}
      required={required}
      set={(v) => update({ [key]: v })}
    />
  )
  function portrait(key: 'face' | 'portrait', label: string) {
    return (
      <div className="row wrap">
        <div className="face">{s[key] ? <img src={s[key]} alt={label} /> : <UserRound />}</div>
        <Upload
          photo={key === 'portrait'}
          text={s[key] ? 'Change photo' : label}
          busy={pending}
          save={([f]) => update({ [key]: f.url })}
        />
        {s[key] && (
          <button className="icon soft" aria-label="Remove photo" onClick={() => update({ [key]: '' })}>
            <X />
          </button>
        )}
      </div>
    )
  }
  function sample() {
    const data = seed()[0]
    update({
      ...data,
      id: s.id,
      slug: s.slug,
      rep: s.rep,
      name: 'Sample Care Pharmacy',
      template: s.template,
      photos: ['/scene.webp'],
      orders: [],
      published: false,
      handoff: false,
    })
  }
  function preview(i: number) {
    view(i)
    set('Store preview')
  }
  return (
    <main className="wrapper builder stack">
      <div className="row between wrap">
        <div>
          <h1>{initial.published ? 'Edit store' : fresh ? 'Create store' : 'Continue setup'}</h1>
          <p>Use fictional details and sample documents only.</p>
        </div>
        <div className="row wrap">
          {saved && (
            <small className="row">
              <CloudCheck />
              Saved
            </small>
          )}
          <button className="outline" onClick={() => preview(s.template)}>
            <Eye />
            Preview
          </button>
          <button className="outline" disabled={busy > 0} onClick={() => persist(true)}>
            <SaveIcon />
            {initial.published ? 'Save changes' : 'Save & exit'}
          </button>
          <button
            aria-label="Close setup"
            className="soft icon"
            disabled={busy > 0}
            onClick={() => (dirty ? set('Unsaved changes') : exit())}
          >
            <X />
          </button>
        </div>
      </div>
      <div className="steps">
        {steps.map((name, i) => {
          const Icon = icons[i]
          return (
            <button
              key={i}
              className={i === step ? 'active' : ''}
              disabled={busy > 0}
              onClick={() => jump(i)}
            >
              <Icon />
              {name}
            </button>
          )
        })}
      </div>
      <section className="panel stack">
        {step === 0 ? (
          <>
            <div className="row between wrap">
              <h2>Store details</h2>
              {!initial.published && (
                <button
                  className="link"
                  onClick={() =>
                    s.name || dirty || initial.items.length ? set('Load sample store') : sample()
                  }
                >
                  <Store />
                  Fill with sample data
                </button>
              )}
            </div>
            <div className="fields">
              {field('name', 'Pharmacy name', 'Store name', true)}
              <div className="field">
                Pharmacy type
                <Select
                  label="Pharmacy type"
                  value={s.kind}
                  options={['Retail', 'Hospital']}
                  set={(v) => update({ kind: v as Shop['kind'] })}
                />
              </div>
              {field('street', 'Premises address', 'Shop number, street and area', true)}
              {field('city', 'City / district', 'Lucknow', true)}
              {field('pin', 'PIN code', '6 digits', true, 'tel')}
              {field('hours', 'Business hours')}
            </div>
            <label className="field">
              Store story · Shown on the website
              <textarea
                rows={3}
                maxLength={400}
                value={s.story}
                onChange={(e) => update({ story: e.target.value })}
                placeholder="How did this pharmacy get started? What makes it special?"
              />
            </label>
            <hr />
            <h2>Owner details</h2>
            <div className="fields">
              {field('owner', 'Owner name', 'Full name', true)}
              {field('phone', 'Store phone', '10 digits without +91', true, 'tel')}
              {field('email', 'Owner email', 'owner@example.com', false, 'email')}
            </div>
            <small>Uttar Pradesh, India · The owner email and portrait stay out of the shopper view.</small>
          </>
        ) : step === 1 ? (
          <>
            <div>
              <h2>Store photos</h2>
              <p>Upload up to five photos. The first one appears on your store card and website.</p>
            </div>
            <div className="photoGrid">
              {s.photos.map((p, i) => (
                <div className="photo" key={p}>
                  <img src={p} alt={'Store photo ' + (i + 1)} />
                  <button
                    aria-label="Remove store photo"
                    className="icon"
                    onClick={() => update({ photos: s.photos.filter((x) => x !== p) })}
                  >
                    <X />
                  </button>
                  <button onClick={() => update({ photos: [p, ...s.photos.filter((x) => x !== p)] })}>
                    {i ? 'Make cover' : 'Cover'}
                  </button>
                </div>
              ))}
            </div>
            {s.photos.length < 5 && (
              <Upload
                photo
                multiple
                text="Add store photos"
                busy={pending}
                save={(files) => {
                  if (files.length + s.photos.length > 5)
                    throw Error('Choose fewer photos. The limit is five.')
                  update({ photos: [...s.photos, ...files.map((f) => f.url)] })
                }}
              />
            )}
            <small>JPEG, WebP or PNG · Up to 4 MB per file</small>
            <hr />
            <h3>Owner portrait · Optional</h3>
            {portrait('face', 'Add owner photo')}
          </>
        ) : step === 2 ? (
          <>
            <div className="row between wrap">
              <h2>Licence & pharmacist</h2>
              <button className="link" onClick={() => set('UP review guide')}>
                <Info />
                UP review guide
              </button>
            </div>
            <div className="fields">
              {field('license', 'Retail drug licence number(s)', 'Include each applicable licence', true)}
              {field('holder', 'Licence holder', 'As on the licence', true)}
              {field('pharmacist', 'Registered pharmacist', 'Full name', true)}
              {field('reg', 'Pharmacist registration number', 'State council registration', true)}
              {field('gst', 'GSTIN, if applicable', 'Internal record only')}
            </div>
            {portrait('portrait', 'Add pharmacist photo')}
            <label className="row consent">
              <input
                type="checkbox"
                checked={s.consent}
                onChange={(e) => update({ consent: e.target.checked })}
              />
              I have permission to show these sample store, licence and pharmacist details in the demo.
            </label>
            <hr />
            <div>
              <h3>Supporting documents</h3>
              <p>
                Optional sample files only. Never upload real credentials, IDs, prescriptions or patient
                information. Files stay in the workspace.
              </p>
            </div>
            {s.documents.length < 8 && (
              <div className="row wrap">
                <Select
                  label="Document type"
                  value={label}
                  set={doc}
                  options={[
                    'Drug licence',
                    'Pharmacist registration',
                    'GST certificate',
                    'Premises document',
                    'Other',
                  ]}
                />
                <Upload
                  doc
                  text="Upload PDF or image"
                  busy={pending}
                  save={([f]) => update({ documents: [...s.documents, { label, ...f }] })}
                />
              </div>
            )}
            {s.documents.map((f) => (
              <div className="row between wrap note" key={f.url}>
                <FileText />
                <div className="grow">
                  <strong>{f.label}</strong>
                  <small>
                    <a download={local() ? f.name : undefined} href={f.url} target="_blank" rel="noreferrer">
                      {f.name}
                    </a>
                  </small>
                </div>
                <button
                  className="icon"
                  aria-label="Detach document"
                  onClick={() => update({ documents: s.documents.filter((x) => x.url !== f.url) })}
                >
                  <X />
                </button>
              </div>
            ))}
          </>
        ) : step === 3 ? (
          <Inventory
            shop={s}
            save={async (next) => {
              update(next)
              return true
            }}
          />
        ) : step === 4 ? (
          <>
            <div>
              <h2>Choose a template</h2>
              <p>Open any design to preview it with your store details.</p>
            </div>
            <Templates
              shop={s}
              selected={s.template}
              choose={(i) => update({ template: i })}
              preview={preview}
            />
          </>
        ) : (
          <>
            <div className="row between wrap">
              <div>
                <h2>{s.name || 'Review your store'}</h2>
                <p>
                  {themes[s.template][0]} · {s.items.length} products · {s.documents.length} files
                </p>
              </div>
              <button className="outline" onClick={() => preview(s.template)}>
                <Eye />
                Preview website
              </button>
            </div>
            <div>
              {checklist.map(([text, yes, i]) => (
                <button className="checkrow" onClick={() => jump(i)} key={text}>
                  {yes ? <Check className="success" /> : <SquarePen className="warning" />}
                  {text}
                  <small>{yes ? 'Added' : 'Required'}</small>
                </button>
              ))}
            </div>
            <div className="note">
              <strong className="url">{location.origin + sitePath(s)}</strong>
              <p>
                {visibility()} The storefront shows store photos, the story, contact information, licence
                details and the pharmacist portrait. Documents and the owner email stay private.
              </p>
            </div>
          </>
        )}
        {warning && <p className="error">{warning}</p>}
        <div className="row between next">
          <button
            disabled={busy > 0}
            className="outline"
            onClick={() => (step ? jump(step - 1) : dirty ? set('Unsaved changes') : exit())}
          >
            {step ? 'Back' : 'Cancel'}
          </button>
          <small>Step {step + 1} of 6</small>
          <button className="primary" disabled={busy > 0 || (step === 5 && !passed)} onClick={next}>
            {busy
              ? 'Uploading…'
              : step === 5
                ? s.published
                  ? 'Update website'
                  : 'Deploy website'
                : step === 4
                  ? 'Review store'
                  : 'Continue'}
          </button>
        </div>
      </section>
      {modal && (
        <Modal title={modal} close={() => set('')} wide={modal === 'Store preview'}>
          {modal === 'Store preview' ? (
            <>
              <Storefront shop={{ ...s, template }} save={save} preview />
              <button
                className="primary"
                onClick={() => {
                  update({ template })
                  set('')
                }}
              >
                Use {themes[template][0]}
              </button>
            </>
          ) : modal === 'UP review guide' ? (
            <Guide />
          ) : modal === 'Load sample store' ? (
            <>
              <p>This replaces the details and catalog in this draft with fictional entries.</p>
              <button
                className="primary"
                onClick={() => {
                  sample()
                  set('')
                }}
              >
                Load sample store
              </button>
            </>
          ) : (
            <>
              <p>Save your latest changes before closing?</p>
              <button
                className="primary"
                onClick={() => {
                  set('')
                  persist(true)
                }}
              >
                Save & exit
              </button>
              <button onClick={exit}>Discard unsaved changes</button>
            </>
          )}
        </Modal>
      )}
    </main>
  )
}
