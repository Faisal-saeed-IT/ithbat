import type { Invoice } from './merge'
import { dateLabel, money } from './format'

export default function InvoiceDoc({ invoice: v, copy }: { invoice: Invoice; copy: string }) {
  return (
    <article className="inv">
      <h3>{v.shop} — فاتورة مبيعات وإقرار استلام ({copy})</h3>
      <p>
        {v.place} | {v.no}
        <br />
        المشتري: {v.buyer} | الرقم الوطني: {v.nid} | هاتف: {v.phone}
        <br />
        المحوِّل: {v.sender} | {v.bank} | رقم العملية: {v.ref} | التاريخ: {v.date ? dateLabel(v.date) : '—'}
      </p>
      <table>
        <thead>
          <tr>
            <th>الصنف</th>
            <th>الكمية</th>
            <th>سعر الوحدة</th>
            <th>الإجمالي</th>
          </tr>
        </thead>
        <tbody>
          {v.items.map((i, idx) => (
            <tr key={idx}>
              <td>{i.d}</td>
              <td>{i.q}</td>
              <td>{money(i.p)}</td>
              <td>{money(i.q * i.p)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <h3>المجموع: {money(v.total)}</h3>
      <p>أقر أنا المشتري أني استلمت البضاعة أعلاه كاملة، وأن التحويل المذكور ثمنٌ لها.</p>
      <p>توقيع المستلم:</p>
      {v.sign && <img className="sign-img" src={v.sign} alt="التوقيع" />}
      <span className="stamp">{v.shop}<br />تم التسليم</span>
    </article>
  )
}
