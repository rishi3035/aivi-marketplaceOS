'use client'
import { visibility, uploadFile } from './storage'
import { useEffect, useRef, useState, ReactNode, CSSProperties } from 'react'
import {
  X,
  Search,
  Check,
  Store,
  ChevronDown,
  Package,
  ShoppingBag,
  CloudUpload,
  Copy,
  Download,
  Printer,
  ImagePlus,
  Camera,
  Plus,
  MapPin,
} from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import { type Shop, type Item, sampleIndex, sampleItems, sitePath } from './model'

export function Modal({
  title,
  close,
  children,
  wide = false,
}: {
  title: string
  close: () => void
  children: ReactNode
  wide?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current!
    d.showModal()
    return () => d.close()
  }, [])
  return (
    <dialog
      ref={ref}
      className={wide ? 'wide' : ''}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) close()
      }}
      aria-label={title}
    >
      <div className="modalinner">
        <div className="row between">
          <h2>{title}</h2>
          <button aria-label="Close" className="icon soft" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
export function Field({
  label,
  value,
  set,
  placeholder = '',
  type = 'text',
  hint = '',
  required = false,
}: {
  label: string
  value: string
  set: (v: string) => void
  placeholder?: string
  type?: string
  hint?: string
  required?: boolean
}) {
  return (
    <label className="field">
      {label}
      {required ? ' *' : ''}
      <input
        type={type}
        step={type === 'number' ? 'any' : undefined}
        min={type === 'number' ? 0 : undefined}
        value={value}
        placeholder={placeholder}
        maxLength={240}
        required={required}
        onChange={(e) => set(e.target.value)}
      />
      {hint && <small>{hint}</small>}
    </label>
  )
}
export function Select({
  label,
  value,
  set,
  options,
}: {
  label: string
  value: string
  set: (v: string) => void
  options: string[]
}) {
  return (
    <div className="select">
      <select aria-label={label} value={value} onChange={(e) => set(e.target.value)}>
        {options.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
      <ChevronDown size={16} />
    </div>
  )
}
export function SearchBox({
  value,
  set,
  placeholder,
}: {
  value: string
  set: (s: string) => void
  placeholder: string
}) {
  return (
    <label className="search">
      <Search />
      <input
        type="search"
        value={value}
        placeholder={placeholder}
        aria-label={placeholder}
        onChange={(e) => set(e.target.value)}
      />
    </label>
  )
}
export function Empty({ children }: { children: ReactNode }) {
  return <div className="empty">{children}</div>
}
export function Status({ shop }: { shop: Shop }) {
  return (
    <span className={'badge ' + (shop.published ? 'green' : 'amber')}>
      <i />
      {shop.published ? 'Published' : 'Draft'}
    </span>
  )
}
export function ProductImg({ p }: { p: Item }) {
  const i = sampleIndex(p)
  return i < 0 ? (
    <div className="generic">
      <Package />
    </div>
  ) : (
    <div
      className="product-img"
      style={{ backgroundPosition: (i % 3) * 50 + '% ' + Math.floor(i / 3) * 50 + '%' }}
    />
  )
}
export function download(name: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
export function Upload({
  text,
  save,
  doc = false,
  multiple = false,
  photo = false,
  busy,
}: {
  text: string
  save: (files: { name: string; url: string }[]) => void
  doc?: boolean
  multiple?: boolean
  photo?: boolean
  busy: (v: boolean) => void
}) {
  const [message, set] = useState('')
  const [loading, wait] = useState(false)
  const accept = 'image/jpeg,image/png,image/webp' + (doc ? ',application/pdf' : '')
  async function upload(el: HTMLInputElement) {
    const files = Array.from(el.files || [])
    el.value = ''
    if (!files.length) return
    wait(true)
    busy(true)
    set('')
    try {
      if (files.length > 5) throw Error('Choose up to five pictures.')
      const out = []
      for (const f of files) {
        if (f.size > 4 * 1024 * 1024 || !accept.split(',').includes(f.type))
          throw Error('Use JPEG, PNG, WebP' + (doc ? ' or PDF' : '') + ' up to 4 MB.')
        out.push({ url: await uploadFile(f, photo), name: f.name })
      }
      save(out)
    } catch (err) {
      set((err as Error).message)
    } finally {
      wait(false)
      busy(false)
    }
  }
  return (
    <div>
      <div className="row wrap">
        <label className="upload">
          {doc ? <CloudUpload /> : <ImagePlus />}
          {loading ? 'Uploading…' : text}
          <input
            type="file"
            disabled={loading}
            multiple={multiple}
            accept={accept}
            onChange={(e) => upload(e.currentTarget)}
          />
        </label>
        <label className="upload camera">
          <Camera />
          Camera
          <input
            type="file"
            disabled={loading}
            capture="environment"
            accept="image/*"
            onChange={(e) => upload(e.currentTarget)}
          />
        </label>
      </div>
      {message && <p className="error">{message}</p>}
    </div>
  )
}
export function qrURL(shop: Shop) {
  return location.origin + sitePath(shop)
}
export function Counter({ shop, close }: { shop: Shop; close: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const [copied, set] = useState(false)
  const url = qrURL(shop)
  return (
    <Modal title="Counter QR" close={close}>
      <div className="counter" ref={ref}>
        <h2>{shop.name}</h2>
        <p>Scan to see our catalog</p>
        <QRCodeSVG size={222} value={url} marginSize={4} level="M" />
        <p className="url">{url}</p>
        <small>{visibility()}</small>
      </div>
      <div className="row wrap center noprint">
        <button
          className="outline"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(url)
              set(true)
            } catch {
              window.prompt('Copy store link', url)
            }
          }}
        >
          {copied ? <Check /> : <Copy />}
          {copied ? 'Copied' : 'Copy link'}
        </button>
        <button className="outline" onClick={() => window.print()}>
          <Printer />
          Print
        </button>
        <button
          className="primary"
          onClick={() =>
            download(shop.id + '-qr.svg', ref.current!.querySelector('svg')!.outerHTML, 'image/svg+xml')
          }
        >
          <Download />
          Save QR
        </button>
      </div>
    </Modal>
  )
}
export const themes = [
  ['Mint Clinic', 'Fresh green', 'split', '#08755d', '#e4f6ed', 'round'],
  ['Blue Cross', 'Clinical blue', 'cover', '#1952ae', '#e9f2ff', 'clean'],
  ['Botanica', 'Warm editorial', 'editor', '#875230', '#faf0df', 'serif'],
  ['Lilac Care', 'Soft violet', 'centered', '#6744a2', '#f2edff', 'round'],
  ['Pulse', 'Compact list', 'line', '#ae2843', '#ffeaf0', 'clean'],
  ['Night Shift', 'Deep midnight', 'dark', '#204162', '#e5eff8', 'round'],
  ['Citrus', 'Sunlit coral', 'reverse', '#b7491a', '#fff0de', 'round'],
  ['Apothecary', 'Classic green', 'paper', '#265242', '#f3f5e9', 'serif'],
  ['Skyline', 'Cool cyan', 'band', '#006981', '#e5f8fb', 'clean'],
  ['Rosewood', 'Muted blush', 'poster', '#86394e', '#fceaf0', 'serif'],
  ['Minimal', 'Black and white', 'mono', '#202226', '#f3f4f7', 'clean'],
  ['Indigo', 'Bold contrast', 'arch', '#4137a3', '#e8e8ff', 'round'],
]
export function themeProps(i: number) {
  const [, , layout, accent, tint, style] = themes[i]
  return {
    className: 'theme ' + layout + ' ' + style,
    style: { '--accent': accent, '--tint': tint } as CSSProperties,
  }
}
export function Mast({ s }: { s: Shop }) {
  return (
    <div className="mast">
      <div className="mastcopy">
        <span>
          <Plus />
          {s.kind} pharmacy
        </span>
        <h1>{s.name || 'Your pharmacy'}</h1>
        <div className="row wrap">
          <MapPin />
          {[s.street, s.city, s.pin].filter(Boolean).join(', ') || 'Uttar Pradesh'}
        </div>
        <p>
          {s.hours} · {s.phone || 'Store contact'}
        </p>
      </div>
      <img src={s.photos[0] || '/scene.webp'} alt="" />
    </div>
  )
}
export function Templates({
  shop,
  choose,
  preview,
  selected,
}: {
  shop?: Shop
  choose: (i: number) => void
  preview: (i: number) => void
  selected?: number
}) {
  return (
    <div className="tiles">
      {themes.map(([name, desc], i) => {
        const sample =
          shop ||
          ({
            name: 'Your pharmacy',
            photos: [],
            city: 'Lucknow',
            kind: 'Retail',
            street: 'Civil Lines',
            hours: '9 AM – 9 PM',
            pin: '',
            phone: '0000000000',
          } as unknown as Shop)
        const fake = shop
          ? sample
          : {
              ...sample,
              name: ['GreenCross Pharmacy', 'MedPlus Care', 'Wellness Chemist'][i % 3],
              photos: ['/pharmacy' + (i % 3) + '.webp'],
            }
        return (
          <div key={i} className={'tile ' + (selected === i ? 'chosen' : '')}>
            <button className="thumb" onClick={() => preview(i)} aria-label={'Preview ' + name}>
              <div {...themeProps(i)}>
                <div className="tinynav">
                  <Store /> {sample.name || 'Your pharmacy'}
                  <ShoppingBag />
                </div>
                <Mast s={fake} />
                <div className="tinyitems">
                  {[0, 1, 2, 3].map((j) => (
                    <ProductImg key={j} p={sampleItems[(j + i) % 8]} />
                  ))}
                </div>
              </div>
            </button>
            <div className="row between tiletext">
              <div>
                <h3>{name}</h3>
                <small>{desc}</small>
              </div>
              <button className={selected === i ? 'primary' : 'outline'} onClick={() => choose(i)}>
                {selected === i ? (
                  <>
                    <Check />
                    Selected
                  </>
                ) : shop ? (
                  'Select'
                ) : (
                  'Use template'
                )}
              </button>
            </div>
          </div>
        )
      })}
    </div>
  )
}
