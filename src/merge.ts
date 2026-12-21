// دمج نسختين من سجل الفواتير: يُستخدم في الهاتف وفي الخادم. الأحدث يغلب، والحذف يُحفظ حتى لا يعود المحذوف.
export type InvoiceItem = { d: string; q: number; p: number }

export type Invoice = {
  id: string
  no: string
  createdAt: number
  shop: string
  place: string
  buyer: string
  nid: string
  phone: string
  sender: string
  bank: string
  ref: string
  date: string
  items: InvoiceItem[]
  total: number
  sign: string
  proof: string
  u?: number
}

export type Book = { invoices: Invoice[]; deleted?: Record<string, number> }

export const EMPTY: Book = { invoices: [] }

export function merge(a: Book, b: Book): Book {
  const deleted: Record<string, number> = { ...a.deleted }
  for (const [id, t] of Object.entries(b.deleted ?? {})) deleted[id] = Math.max(t, deleted[id] ?? 0)

  const map = new Map<string, Invoice>()
  for (const r of [...a.invoices, ...b.invoices]) {
    const old = map.get(r.id)
    if (!old || (r.u ?? 0) > (old.u ?? 0)) map.set(r.id, r)
  }
  const invoices = [...map.values()]
    .filter((r) => !deleted[r.id] || (r.u ?? 0) > deleted[r.id])
    .sort((x, y) => y.createdAt - x.createdAt || x.id.localeCompare(y.id))
  return { invoices, deleted }
}

export const isInvoice = (v: unknown): v is Invoice => {
  const i = v as Invoice
  return !!i && typeof i.id === 'string' && typeof i.no === 'string'
    && typeof i.shop === 'string' && typeof i.buyer === 'string'
    && typeof i.ref === 'string' && typeof i.bank === 'string'
    && Array.isArray(i.items)
    && i.items.every((it) => typeof it?.d === 'string' && Number.isFinite(it.q) && Number.isFinite(it.p))
    && Number.isFinite(i.total) && Number.isFinite(i.createdAt) && typeof i.sign === 'string'
}

export const isBook = (v: unknown): v is Book => {
  const b = v as Book
  return !!b && Array.isArray(b.invoices) && b.invoices.every(isInvoice)
}
