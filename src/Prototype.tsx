import { useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { createPortal } from 'react-dom'
import { ArrowRight, BookOpen, Check, Download, Plus, Printer, Save, Search, ShieldCheck, Trash2, Upload } from 'lucide-react'
import InvoiceDoc from './InvoiceDoc'
import Sheet from './Sheet'
import SignaturePad from './SignaturePad'
import { compressImage, dateLabel, downloadFile, money, norm, todayInput } from './format'
import { isBook, type Book, type Invoice } from './merge'
import { STORAGE_ERROR, fromLegacy, useBook, type InvoiceInput } from './store'
import { cleanCode, newCode, useSync } from './sync'

type Screen = 'new' | 'list' | 'help' | 'invoice'

const BANKS = ['بنكك (بنك الخرطوم)', 'فوري', 'أوكاش', 'أخرى']

type Fields = {
  shop: string
  place: string
  buyer: string
  nid: string
  phone: string
  sender: string
  bank: string
  ref: string
  date: string
}

type ItemRow = { d: string; q: string; p: string }

/** نموذج فاتورة جديدة: الحقول + الأصناف + صورة الإشعار + التوقيع */
function InvoiceForm({ last, invoices, onSaved }: {
  last?: Invoice
  invoices: Invoice[]
  onSaved: (input: InvoiceInput) => Invoice | null
}) {
  const [fields, setFields] = useState<Fields>({
    shop: last?.shop ?? '', place: last?.place ?? '', buyer: '', nid: '', phone: '', sender: '',
    bank: BANKS[0], ref: '', date: todayInput(),
  })
  const [rows, setRows] = useState<ItemRow[]>([{ d: '', q: '', p: '' }])
  const [proof, setProof] = useState('')
  const [signature, setSignature] = useState<string | null>(null)
  const [error, setError] = useState('')

  const set = (key: keyof Fields) => (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFields((f) => ({ ...f, [key]: e.target.value }))
  }

  const setRow = (idx: number, key: keyof ItemRow) => (e: ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    setRows((list) => list.map((r, i) => (i === idx ? { ...r, [key]: value } : r)))
  }

  const total = rows.reduce((s, r) => s + (Number(r.q) || 0) * (Number(r.p) || 0), 0)

  const addRow = () => setRows((list) => [...list, { d: '', q: '', p: '' }])
  const removeRow = (idx: number) => setRows((list) => (list.length > 1 ? list.filter((_, i) => i !== idx) : list))

  const onProof = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setError('')
    try {
      setProof(await compressImage(file))
    } catch {
      setProof('')
      setError('ما قدرنا نقرأ الصورة. جرّب صورة أخرى.')
    }
  }

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError('')
    if (!signature) {
      setError('خلي المشتري يوقّع أول.')
      return
    }
    const ref = fields.ref.trim()
    if (invoices.some((v) => v.ref === ref && v.bank === fields.bank)) {
      setError('رقم العملية دا مسجّل قبل كدا. راجع الإشعار، ممكن يكون مكرر.')
      return
    }
    const items = rows.map((r) => ({ d: r.d.trim(), q: Number(r.q), p: Number(r.p) }))
    if (items.some((it) => !it.d || !Number.isFinite(it.q) || it.q <= 0 || !Number.isFinite(it.p) || it.p < 0)) {
      setError('راجع أصناف الفاتورة: الاسم والكمية والسعر مطلوبة.')
      return
    }
    const saved = onSaved({
      shop: fields.shop.trim(),
      place: fields.place.trim(),
      buyer: fields.buyer.trim(),
      nid: fields.nid.trim(),
      phone: fields.phone.trim(),
      sender: fields.sender.trim(),
      bank: fields.bank,
      ref,
      date: fields.date,
      items,
      sign: signature,
      proof,
    })
    if (!saved) setError(STORAGE_ERROR)
  }

  return (
    <section className="page">
      <header className="home-head">
        <span className="muted">إثبات</span>
        <strong className="big">فاتورة جديدة</strong>
        <span className="muted small">وثّق البيعة قبل ما يفتح المشتري بلاغ</span>
      </header>

      <form className="form" onSubmit={submit}>
        <label className="label">اسم المحل
          <input className="field" name="shop" value={fields.shop} onChange={set('shop')} required autoComplete="organization" />
        </label>
        <label className="label">المكان
          <input className="field" name="place" value={fields.place} onChange={set('place')} required />
        </label>

        <h3 className="section-title form-title">المشتري</h3>
        <label className="label">اسم المشتري المستلم
          <input className="field" name="buyer" value={fields.buyer} onChange={set('buyer')} required />
        </label>
        <label className="label">الرقم الوطني للمشتري
          <input className="field" name="nid" inputMode="numeric" value={fields.nid} onChange={set('nid')} required />
        </label>
        <label className="label">هاتف المشتري
          <input className="field" name="phone" type="tel" dir="ltr" value={fields.phone} onChange={set('phone')} required />
        </label>

        <h3 className="section-title form-title">التحويل</h3>
        <label className="label">اسم صاحب الحساب المحوِّل
          <input className="field" name="sender" value={fields.sender} onChange={set('sender')} required />
        </label>
        <label className="label">وسيلة التحويل
          <select className="field" name="bank" value={fields.bank} onChange={set('bank')}>
            {BANKS.map((b) => <option key={b}>{b}</option>)}
          </select>
        </label>
        <label className="label">رقم العملية
          <input className="field" name="ref" dir="ltr" value={fields.ref} onChange={set('ref')} required />
        </label>
        <label className="label">تاريخ العملية
          <input className="field" name="date" type="date" value={fields.date} onChange={set('date')} required />
        </label>

        <h3 className="section-title form-title">البضاعة</h3>
        <div className="items">
          {rows.map((r, idx) => (
            <div className="item-row" key={idx}>
              <input className="field" placeholder="الصنف" aria-label={`الصنف ${idx + 1}`} value={r.d} onChange={setRow(idx, 'd')} required />
              <input className="field" type="number" inputMode="decimal" min="0.01" step="any" placeholder="الكمية" aria-label={`الكمية ${idx + 1}`} value={r.q} onChange={setRow(idx, 'q')} required />
              <input className="field" type="number" inputMode="decimal" min="0" step="any" placeholder="السعر" aria-label={`سعر الوحدة ${idx + 1}`} value={r.p} onChange={setRow(idx, 'p')} required />
              {rows.length > 1 && (
                <button type="button" className="icon-btn small-btn" onClick={() => removeRow(idx)} aria-label={`حذف الصنف ${idx + 1}`}>
                  <Trash2 size={16} aria-hidden="true" />
                </button>
              )}
            </div>
          ))}
        </div>
        <button type="button" className="btn ghost" onClick={addRow}><Plus size={18} aria-hidden="true" /> إضافة صنف</button>
        <div className="total-row" aria-live="polite">
          <span>الإجمالي</span>
          <strong>{money(total)}</strong>
        </div>

        <h3 className="section-title form-title">الإثبات</h3>
        <label className="label">صورة إشعار التحويل
          <span className="file-pick">
            <span className="btn ghost file-btn"><Upload size={18} aria-hidden="true" /> اختيار صورة</span>
            <span className="muted small">{proof ? 'تم اختيار الصورة' : 'PNG أو JPG'}</span>
            <input className="sr-only" type="file" accept="image/*" onChange={onProof} />
          </span>
        </label>
        {proof && (
          <div className="proof-mini">
            <img src={proof} alt="معاينة إشعار التحويل" />
            <button type="button" className="link" onClick={() => setProof('')}>إزالة الصورة</button>
          </div>
        )}

        <h3 className="section-title form-title">توقيع المستلم</h3>
        <SignaturePad onChange={setSignature} />
        {signature && <p className="ok-note"><Check size={16} aria-hidden="true" /> تم التقاط التوقيع</p>}

        {error && <p className="alert" role="alert">{error}</p>}
        <button type="submit" className="btn primary block save-btn"><Save size={18} aria-hidden="true" /> حفظ الفاتورة</button>
      </form>
    </section>
  )
}

export default function Prototype() {
  const { book, invoices, add, replaceAll, applyRemote, storageError } = useBook()
  const sync = useSync(book, applyRemote)
  const go = new URLSearchParams(window.location.search).get('go')
  const [screen, setScreen] = useState<Screen>(go === 'list' || go === 'help' ? go : 'new')
  const [selectedId, setSelectedId] = useState('')
  const [query, setQuery] = useState('')
  const [toast, setToast] = useState('')
  const [joinCode, setJoinCode] = useState<string | null>(null)
  const [ask, setAsk] = useState<{ title: string; ok: string; run: () => void } | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const screenRef = useRef<HTMLDivElement>(null)

  const selected = invoices.find((v) => v.id === selectedId)
  const q = norm(query)
  const filtered = useMemo(() => invoices.filter((v) => {
    if (!q) return true
    return norm(v.buyer).includes(q) || norm(v.ref).includes(q) || norm(v.shop).includes(q) || v.phone.includes(query.trim())
  }), [invoices, q, query])

  const flash = (text: string) => {
    setToast(text)
    window.setTimeout(() => setToast(''), 2200)
  }

  const goTo = (next: Screen) => {
    setScreen(next)
    screenRef.current?.scrollTo({ top: 0 })
  }

  const openInvoice = (v: Invoice) => {
    setSelectedId(v.id)
    goTo('invoice')
  }

  const exportBackup = () => {
    downloadFile(`ithbat-backup-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(book, null, 2), 'application/json')
    flash('تم حفظ النسخة الاحتياطية')
  }

  const importBackup = async (file: File | undefined) => {
    if (!file) return
    try {
      const data: unknown = JSON.parse(await file.text())
      let next: Book | null = null
      if (isBook(data)) next = data
      else if (Array.isArray(data)) next = fromLegacy(data)
      if (!next) throw new Error('bad')
      if (replaceAll(next)) flash(invoices.length ? 'تم استيراد البيانات ودمجها' : 'تم استيراد البيانات')
      else flash(STORAGE_ERROR)
    } catch {
      flash('الملف غير صالح')
    }
    if (fileRef.current) fileRef.current.value = ''
  }

  return (
    <div className="phone" role="group" aria-label="نموذج تفاعلي لتطبيق إثبات">
      <div className="phone-notch" aria-hidden="true" />
      <div className="screen" ref={screenRef}>
        {storageError && <div className="alert screen-alert" role="alert">{storageError}</div>}

        {screen === 'new' && (
          <InvoiceForm
            last={invoices[0]}
            invoices={invoices}
            onSaved={(input) => {
              const saved = add(input)
              if (saved) {
                setSelectedId(saved.id)
                goTo('invoice')
                flash('تم حفظ الفاتورة')
              }
              return saved
            }}
          />
        )}

        {screen === 'list' && (
          <section className="page">
            <header className="home-head">
              <span className="muted">السجل</span>
              <strong className="big">{invoices.length ? `${invoices.length} فاتورة` : 'سجل الفواتير'}</strong>
              <span className="muted small">ابحث برقم العملية أو اسم المشتري</span>
            </header>

            <label className="search">
              <Search size={18} aria-hidden="true" />
              <input type="search" placeholder="ابحث بالاسم أو رقم العملية" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="بحث في السجل" />
            </label>

            <ul className="rows">
              {filtered.map((v) => (
                <li key={v.id}>
                  <button type="button" className="row" onClick={() => openInvoice(v)}>
                    <span className="avatar" aria-hidden="true">{v.buyer.trim()[0] || 'ف'}</span>
                    <span className="row-main">
                      <strong>{v.buyer || 'بدون اسم'}</strong>
                      <span className="muted small">عملية {v.ref} · {v.bank}</span>
                      <span className="muted small">{v.date ? dateLabel(v.date) : v.no}</span>
                    </span>
                    <span className="row-amount"><strong>{money(v.total)}</strong></span>
                  </button>
                </li>
              ))}
              {filtered.length === 0 && (
                <li className="empty">
                  {invoices.length === 0 ? 'ما في فواتير هنا. ابدأ من «فاتورة جديدة».' : 'ما في فاتورة بهذا البحث.'}
                </li>
              )}
            </ul>

            <div className="card-box">
              <h3 className="section-title">نسخة احتياطية</h3>
              <p className="muted small">احفظ نسخة من فواتيرك لتستعيدها إن غيّرت الهاتف أو مسحت بيانات المتصفح.</p>
              <div className="actions">
                <button type="button" className="btn ghost" onClick={exportBackup}><Download size={18} aria-hidden="true" /> تصدير</button>
                <button type="button" className="btn ghost" onClick={() => fileRef.current?.click()}><Upload size={18} aria-hidden="true" /> استيراد</button>
              </div>
              <input ref={fileRef} type="file" accept="application/json,.json" className="sr-only" onChange={(e) => importBackup(e.target.files?.[0])} aria-label="ملف النسخة الاحتياطية" />
            </div>

            <div className="card-box">
              <h3 className="section-title">المزامنة بين الهواتف</h3>
              {sync.code ? (
                <>
                  <p className="muted small">أدخل هذا الرمز في الهاتف الآخر. من يملكه يرى الفواتير كاملة بما فيها الأرقام الوطنية والتوقيعات، ولا يوجد تشفير من طرف إلى طرف، فلا تشاركه إلا مع من تثق به.</p>
                  <p className="code">{sync.code.match(/.{4}/g)?.join('-')}</p>
                  <p className="muted small" role="status">{sync.status || 'جارٍ الاتصال…'}</p>
                  <button type="button" className="btn ghost block" onClick={() => setAsk({ title: 'إيقاف المزامنة على هذا الهاتف؟ تأكد من حفظ الرمز.', ok: 'إيقاف', run: () => sync.connect('') })}>إيقاف المزامنة</button>
                </>
              ) : (
                <>
                  <p className="muted small">نسخة من سجل فواتيرك على الإنترنت وتظهر في أكثر من هاتف. اختيارية وتحتاج تفعيل Cloudflare KV.</p>
                  <div className="actions">
                    <button type="button" className="btn ghost" onClick={() => { sync.connect(newCode()); flash('تم تفعيل المزامنة') }}>تفعيل</button>
                    <button type="button" className="btn ghost" onClick={() => setJoinCode('')}>لديّ رمز</button>
                  </div>
                </>
              )}
            </div>
          </section>
        )}

        {screen === 'help' && (
          <section className="page">
            <header className="home-head">
              <span className="muted">دليل سريع</span>
              <strong className="big">لو لقيت قروشك محجوزة</strong>
              <span className="muted small">خطوات عملية بالترتيب</span>
            </header>
            <ol className="steps">
              <li>اسأل البنك عن سبب الحجز والجهة الطلبته وتفاصيل البلاغ.</li>
              <li>امشي النيابة المفتوح فيها البلاغ.</li>
              <li>قدّم الفاتورة الموقعة وصورة الإشعار وأي شهود أو رسائل.</li>
              <li>تابع قرار النيابة برد المبلغ أو فك الحجز.</li>
            </ol>
            <div className="card-box warn">
              <p className="small">دي معلومات عامة ما اتأكدنا منها من مصدر قانوني سوداني، وما بتغني عن محامي. الفاتورة بتدعم موقفك لكنها ما بتضمن النتيجة.</p>
            </div>
          </section>
        )}

        {screen === 'invoice' && selected && (
          <section className="page">
            <header className="bar">
              <button type="button" className="icon-btn" onClick={() => goTo('list')} aria-label="رجوع إلى السجل">
                <ArrowRight size={22} aria-hidden="true" />
              </button>
              <strong>فاتورة {selected.buyer}</strong>
            </header>
            <InvoiceDoc invoice={selected} copy="نسخة المحل" />
            {selected.proof && <img className="proof-preview" src={selected.proof} alt="إشعار التحويل" />}
            <button type="button" className="btn primary block" onClick={() => window.print()}><Printer size={18} aria-hidden="true" /> طباعة أو حفظ PDF</button>
            <p className="muted small">تُطبع نسختان: نسخة المحل ونسخة المشتري، مع صورة الإشعار في صفحة مستقلة.</p>
          </section>
        )}
      </div>

      <nav className="tabs" aria-label="التنقل">
        <button type="button" className={screen === 'new' ? 'tab on' : 'tab'} onClick={() => goTo('new')}>
          <Plus size={22} aria-hidden="true" />فاتورة جديدة
        </button>
        <button type="button" className={screen === 'list' || screen === 'invoice' ? 'tab on' : 'tab'} onClick={() => goTo('list')}>
          <BookOpen size={22} aria-hidden="true" />السجل
        </button>
        <button type="button" className={screen === 'help' ? 'tab on' : 'tab'} onClick={() => goTo('help')}>
          <ShieldCheck size={22} aria-hidden="true" />لو اتحجزت
        </button>
      </nav>

      {screen === 'invoice' && selected && createPortal(
        <div id="print">
          <InvoiceDoc invoice={selected} copy="نسخة المحل" />
          <InvoiceDoc invoice={selected} copy="نسخة المشتري" />
          {selected.proof && <img className="proof" src={selected.proof} alt="إشعار التحويل" />}
        </div>,
        document.body,
      )}

      {ask && <Sheet title={ask.title} ok={ask.ok} danger onClose={() => setAsk(null)} onOk={() => { ask.run(); setAsk(null) }} />}

      {joinCode !== null && (
        <Sheet
          title="ربط بسجل موجود"
          ok="ربط"
          disabled={!/^[a-z2-9]{24}$/.test(cleanCode(joinCode))}
          onClose={() => setJoinCode(null)}
          onOk={() => { sync.connect(cleanCode(joinCode)); setJoinCode(null); goTo('list'); flash('تم تفعيل المزامنة') }}
        >
          <p className="muted small">إن كان في هذا الهاتف فواتير فستُدمج مع السجل الآخر.</p>
          <input className="field" dir="ltr" placeholder="xxxx-xxxx-xxxx-xxxx-xxxx-xxxx" value={joinCode} onChange={(e) => setJoinCode(e.target.value)} aria-label="رمز المزامنة" />
        </Sheet>
      )}

      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  )
}
