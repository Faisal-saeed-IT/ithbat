import { useCallback, useState } from 'react'
import { isBook, merge, type Book, type Invoice, type InvoiceItem } from './merge'

export type { Book, Invoice, InvoiceItem }

const KEY = 'ithbat:v1'
const LEGACY_KEY = 'ithbat'

export const STORAGE_ERROR = 'ما قدرنا نحفظ: الذاكرة ممتلئة أو التخزين مقفول. نزّل نسخة احتياطية من السجل.'

const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36)

/** يحوّل نسخة التطبيق القديمة (مصفوفة فواتير) إلى شكل السجل الجديد */
export const fromLegacy = (list: unknown[]): Book => {
  const invoices: Invoice[] = list
    .filter((v): v is Record<string, unknown> => !!v && typeof v === 'object')
    .map((r, idx) => {
      const no = typeof r.no === 'string' ? r.no : `INV-legacy-${idx}`
      const ts = Number(no.replace(/^INV-/, '')) || Date.now() - idx
      const rawItems = Array.isArray(r.items) ? r.items : []
      const items: InvoiceItem[] = rawItems.map((it) => {
        const row = (it ?? {}) as Record<string, unknown>
        return { d: String(row.d ?? ''), q: Number(row.q) || 0, p: Number(row.p) || 0 }
      })
      return {
        id: `legacy-${no}-${idx}`,
        no,
        createdAt: ts,
        shop: String(r.shop ?? ''),
        place: String(r.place ?? ''),
        buyer: String(r.buyer ?? ''),
        nid: String(r.nid ?? ''),
        phone: String(r.phone ?? ''),
        sender: String(r.sender ?? ''),
        bank: String(r.bank ?? ''),
        ref: String(r.ref ?? ''),
        date: String(r.date ?? ''),
        items,
        total: Number(r.total) || items.reduce((s, it) => s + it.q * it.p, 0),
        sign: String(r.sign ?? ''),
        proof: String(r.proof ?? ''),
        u: ts,
      }
    })
  return { invoices: invoices.sort((a, b) => b.createdAt - a.createdAt) }
}

const load = (): Book | null => {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const parsed: unknown = JSON.parse(raw)
      if (isBook(parsed)) return parsed
    }
    const old = localStorage.getItem(LEGACY_KEY)
    if (old) {
      const arr: unknown = JSON.parse(old)
      if (Array.isArray(arr)) {
        const book = fromLegacy(arr)
        try { localStorage.setItem(KEY, JSON.stringify(book)) } catch { /* ignore */ }
        return book
      }
    }
  } catch { /* التخزين غير متاح */ }
  return null
}

export type InvoiceInput = Omit<Invoice, 'id' | 'no' | 'createdAt' | 'total' | 'u'>

export function useBook() {
  const [saved] = useState(load)
  const [book, setBook] = useState<Book>(saved ?? { invoices: [] })
  const [storageError, setStorageError] = useState('')

  const commit = useCallback((next: Book): boolean => {
    try {
      localStorage.setItem(KEY, JSON.stringify(next))
      setStorageError('')
      setBook(next)
      return true
    } catch {
      setStorageError(STORAGE_ERROR)
      return false
    }
  }, [])

  const add = useCallback((input: InvoiceInput): Invoice | null => {
    const now = Date.now()
    const invoice: Invoice = {
      ...input,
      id: uid(),
      no: `INV-${now}`,
      createdAt: now,
      total: input.items.reduce((s, i) => s + i.q * i.p, 0),
      u: now,
    }
    const next: Book = { ...book, invoices: [invoice, ...book.invoices] }
    return commit(next) ? invoice : null
  }, [book, commit])

  const replaceAll = useCallback((next: Book): boolean => {
    const now = Date.now()
    const keep = new Set(next.invoices.map((r) => r.id))
    const deleted: Record<string, number> = { ...book.deleted }
    for (const r of book.invoices) if (!keep.has(r.id)) deleted[r.id] = now
    const invoices = next.invoices.map((r) => ({ ...r, u: r.u ?? now }))
    return commit({ invoices, deleted })
  }, [book, commit])

  const applyRemote = useCallback((remote: Book) => {
    commit(merge(book, remote))
  }, [book, commit])

  return { book, invoices: book.invoices, add, replaceAll, applyRemote, storageError }
}
