'use client'
import { useState } from 'react'
import {
  Check,
  Plus,
  FileSpreadsheet,
  Download,
  Pencil,
  Package,
  PackagePlus,
  Trash2,
  CalendarCheck,
  Layers,
  ShoppingBag,
} from 'lucide-react'
import {
  type Shop,
  type Item,
  type Save,
  inr,
  sampleIndex,
  sampleItems,
  infoItems,
  clean,
  overdue,
  shortDate,
  validate,
  importRows,
  groupByGeneric,
  catalogPatch,
  today,
  demoCSV,
} from './model'
import { Modal, SearchBox, Select, Empty, ProductImg, download } from './ui'

export function Inventory({ shop: s, save, admin = false }: { shop: Shop; save: Save; admin?: boolean }) {
  const [modal, set] = useState('')
  const [target, select] = useState<Item>()
  const [error, err] = useState('')
  const [q, search] = useState('')
  const [category, filter] = useState('All categories')
  const [grouped, group] = useState(true)
  const [page, limit] = useState(36)
  const [imported, rows] = useState<Item[]>([])
  const [reading, read] = useState(false)
  const categories = Array.from(new Set(s.items.map((p) => p.category)))
  const results = s.items.filter(
    (p) =>
      (category === 'All categories' || p.category === category) &&
      clean([p.name, p.generic, p.sku, p.maker, p.category].join(' ')).includes(clean(q)),
  )
  const groups = grouped ? groupByGeneric(results) : results.map((p) => [p])
  function open(m: string, p?: Item) {
    err('')
    select(p)
    rows([])
    set(m)
  }
  async function commit(next: Item[]) {
    if (next.length > 2000) {
      err('The demo allows 2,000 items per store.')
      return
    }
    if (await save(catalogPatch(s, next))) {
      set('')
      filter('All categories')
      search('')
      limit(36)
    } else err('Could not save changes. Close this window and check the workspace status.')
  }
  async function fileImport(file?: File) {
    if (!file) return
    rows([])
    err('')
    read(true)
    try {
      if (file.size > 3000000) throw Error('Use a spreadsheet under 3 MB.')
      let data: string[][]
      if (/\.xlsx$/i.test(file.name)) {
        const { readSheet } = await import('read-excel-file/browser')
        data = (await readSheet(file)).map((r) => r.map((c) => String(c ?? '')))
      } else {
        const { default: Papa } = await import('papaparse')
        const parsed = Papa.parse<string[]>(await file.text(), { skipEmptyLines: 'greedy' })
        if (parsed.errors.length) throw Error('Check the delimiter or quotation marks in the CSV.')
        data = parsed.data
      }
      rows(importRows(data, s.items))
    } catch (e) {
      err((e as Error).message)
    } finally {
      read(false)
    }
  }
  const missing = sampleItems.filter((p) => !s.items.some((x) => clean(x.sku) === clean(p.sku)))
  const isFixed = target && sampleIndex(target) >= 0
  function submit(f: FormData) {
    const v = (k: string) => String(f.get(k) ?? '').trim()
    if (modal === 'Restock') {
      const live = s.items.find((p) => p.sku === target!.sku)
      if (!live || live.stock !== target!.stock)
        return err('Stock changed. Reopen this item to see the current count.')
      const updated = {
        ...target!,
        stock: target!.stock + (v('operation') === 'remove' ? -1 : 1) * Number(v('stock')),
      }
      if (validate(updated)) return err(validate(updated))
      return commit(s.items.map((p) => (p.sku === updated.sku ? updated : p)))
    }
    const product: Item = {
      sku: target?.sku || v('sku') || 'SKU-' + crypto.randomUUID().slice(0, 8).toUpperCase(),
      name: v('name'),
      maker: v('maker'),
      generic: v('generic'),
      category: v('category'),
      unit: v('unit'),
      stock: +v('stock'),
      price: +v('price'),
      mrp: +(v('mrp') || v('price')),
      cost: v('cost') ? +v('cost') : null,
      sample: !!isFixed,
    }
    if (validate(product)) return err(validate(product))
    if (!target && s.items.some((x) => clean(x.sku) === clean(product.sku)))
      return err('That SKU already exists. Restock it or enter a unique SKU.')
    return commit(target ? s.items.map((p) => (p.sku === target.sku ? product : p)) : [product, ...s.items])
  }
  const textFields = ['name', 'generic', 'maker', 'category', 'unit', 'sku'] as const
  return (
    <div className="stack">
      <div className="row between wrap">
        <div>
          <h2>
            {admin ? 'Inventory' : 'Product catalog'} <span className="count">{s.items.length}</span>
          </h2>
          <p>
            {admin
              ? 'Changes appear in your demo store after saving.'
              : 'Add your items or load a sample to try checkout.'}
          </p>
        </div>
        <div className="row wrap">
          <button className="outline" onClick={() => open('Import catalog')}>
            <FileSpreadsheet />
            Import
          </button>
          <button className="primary" onClick={() => open('Add product')}>
            <Plus />
            Add product
          </button>
        </div>
      </div>
      <div className="note row between wrap">
        <div>
          <strong>{overdue(s) ? 'Stock review due' : 'Stock reviewed'}</strong> · {shortDate(s.stockDate)}
          <p>All custom products are display-only. Try checkout with sample essentials.</p>
        </div>
        <div className="row wrap">
          {missing.length > 0 && (
            <button className="outline" onClick={() => open('Sample catalog')}>
              <ShoppingBag />
              Load samples
            </button>
          )}
          {admin && s.items.length > 0 && (
            <button className="outline" onClick={() => save({ ...s, stockDate: today() })}>
              <CalendarCheck />
              Confirm stock
            </button>
          )}
        </div>
      </div>
      {s.items.length > 0 && (
        <div className="row wrap toolbar">
          <SearchBox placeholder="Search name, generic, company or SKU" value={q} set={search} />
          <Select
            value={category}
            set={filter}
            label="Category"
            options={['All categories', ...categories]}
          />
          <button
            aria-pressed={grouped}
            className={grouped ? 'selected' : 'outline'}
            onClick={() => group(!grouped)}
          >
            <Layers />
            Group by generic
          </button>
        </div>
      )}
      <div>
        {!results.length ? (
          <Empty>
            <Package />
            {s.items.length ? 'No matching items.' : 'Your catalog is empty.'}
          </Empty>
        ) : (
          groups.slice(0, page).map((items) => (
            <div key={items[0].sku}>
              {grouped && items[0].generic && (
                <div className="group">
                  {items[0].generic} · {items.length} {items.length === 1 ? 'listing' : 'listings'}
                </div>
              )}
              {items.map((p) => (
                <div className="inventoryrow" key={p.sku}>
                  <ProductImg p={p} />
                  <div className="grow">
                    <strong>{p.name}</strong>
                    <small>{[p.maker, p.unit, p.sku].filter(Boolean).join(' · ')}</small>
                    <small>
                      {p.category} · {sampleIndex(p) >= 0 ? 'Demo checkout' : 'Display only'}
                    </small>
                  </div>
                  <div className="prices">
                    {inr(p.price)}
                    <small className={p.stock === 0 ? 'error' : ''}>
                      {p.stock ? p.stock + ' in stock' : 'Out of stock'}
                    </small>
                  </div>
                  <div className="row tight">
                    <button className="outline" onClick={() => open('Restock', p)}>
                      <PackagePlus />
                      <span className="desk">Adjust stock</span>
                    </button>
                    <button
                      className="icon soft"
                      aria-label={'Edit ' + p.name}
                      onClick={() => open('Edit product', p)}
                    >
                      <Pencil />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ))
        )}
      </div>
      {groups.length > page && (
        <button className="outline" onClick={() => limit(page + 36)}>
          Show more
        </button>
      )}
      {modal && (
        <Modal title={modal} close={() => set('')}>
          {modal === 'Import catalog' ? (
            <>
              <p>
                Choose a CSV or Excel workbook (.xlsx). The first sheet needs Name, Stock and Price or MRP.
                Use a separate row and SKU for each brand, strength and pack.
              </p>
              <button className="link" onClick={() => download('marketos-catalog.csv', demoCSV, 'text/csv')}>
                <Download />
                Download sample CSV
              </button>
              <a className="link" download href="/marketos-catalog.xlsx">
                Download Excel template
              </a>
              <label className="drop">
                <FileSpreadsheet />
                {reading ? 'Reading…' : 'Choose a catalog file'}
                <input
                  type="file"
                  accept=".xlsx,.csv,.tsv"
                  disabled={reading}
                  onChange={(e) => {
                    fileImport(e.target.files?.[0])
                    e.target.value = ''
                  }}
                />
              </label>
              {imported.length > 0 && (
                <>
                  <strong>{imported.length} products ready to add</strong>
                  {imported.slice(0, 3).map((p) => (
                    <div key={p.sku}>
                      {p.name} · {p.stock} units · {inr(p.price)}
                    </div>
                  ))}
                  <button className="primary" onClick={() => commit([...imported, ...s.items])}>
                    Import products
                  </button>
                </>
              )}
            </>
          ) : modal === 'Sample catalog' ? (
            <>
              <p>
                Add {missing.length} everyday items for demo checkout. Empty catalogs also get three
                display-only examples with the same generic name.
              </p>
              <button
                className="primary"
                onClick={() => commit([...s.items, ...missing, ...(s.items.length ? [] : infoItems)])}
              >
                Add sample products
              </button>
            </>
          ) : modal === 'Remove item' ? (
            <>
              <p>Remove {target!.name} from this store? Past orders will keep their original details.</p>
              <button className="danger" onClick={() => commit(s.items.filter((p) => p.sku !== target!.sku))}>
                Remove item
              </button>
            </>
          ) : (
            <form
              className="stack"
              onSubmit={(e) => {
                e.preventDefault()
                submit(new FormData(e.currentTarget))
              }}
            >
              {modal === 'Restock' ? (
                <>
                  <p>
                    {target!.name} · {target!.stock} currently in stock
                  </p>
                  <label className="field">
                    Action
                    <select name="operation">
                      <option value="add">Add units received</option>
                      <option value="remove">Subtract units</option>
                    </select>
                  </label>
                  <label className="field">
                    Quantity
                    <input name="stock" type="number" min={1} required autoFocus />
                  </label>
                </>
              ) : (
                <>
                  {isFixed && <p>Sample products have fixed descriptions. You can adjust stock and price.</p>}
                  <div className="fields">
                    {textFields.map((k, i) => (
                      <label className="field" key={k}>
                        {
                          [
                            'Brand / product name *',
                            'Generic / composition',
                            'Manufacturer',
                            'Category *',
                            'Strength / pack size',
                            'SKU',
                          ][i]
                        }
                        <input
                          name={k}
                          required={k === 'name' || k === 'category'}
                          maxLength={120}
                          list={k === 'category' ? 'cats' : k === 'generic' ? 'salts' : undefined}
                          readOnly={isFixed || (!!target && k === 'sku')}
                          defaultValue={target?.[k]}
                          placeholder={
                            [
                              'Product name',
                              'Group related brands',
                              'Company',
                              'Choose or type',
                              'Pack information',
                              'Auto-generated if blank',
                            ][i]
                          }
                        />
                      </label>
                    ))}
                    <datalist id="cats">
                      {[
                        ...new Set([
                          ...categories,
                          'Medicines',
                          'First aid',
                          'Personal care',
                          'Devices',
                          'Skin care',
                        ]),
                      ].map((x) => (
                        <option key={x}>{x}</option>
                      ))}
                    </datalist>
                    <datalist id="salts">
                      {[...new Set(s.items.map((p) => p.generic).filter(Boolean))].map((x) => (
                        <option key={x}>{x}</option>
                      ))}
                    </datalist>
                    {(['stock', 'price', 'mrp', 'cost'] as const).map((k, i) => (
                      <label className="field" key={k}>
                        {['Stock *', 'Selling price (₹) *', 'MRP (₹)', 'Purchase price (₹)'][i]}
                        <input
                          name={k}
                          type="number"
                          min={0}
                          step={i ? 0.01 : 1}
                          required={i < 2}
                          defaultValue={target?.[k] ?? undefined}
                          placeholder={i === 2 ? 'Defaults to price' : '0'}
                        />
                      </label>
                    ))}
                  </div>
                </>
              )}
              <div className="row between wrap">
                {target && modal !== 'Restock' && (
                  <button type="button" className="link error" onClick={() => open('Remove item', target)}>
                    <Trash2 />
                    Remove
                  </button>
                )}
                <button className="primary">
                  <Check />
                  {modal === 'Restock' ? 'Update stock' : 'Save product'}
                </button>
              </div>
            </form>
          )}
          {error && (
            <p role="alert" className="error">
              {error}
            </p>
          )}
        </Modal>
      )}
    </div>
  )
}
