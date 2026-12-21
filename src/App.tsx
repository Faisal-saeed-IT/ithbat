import { Database, FileCheck2, Image as ImageIcon, PenLine, Printer, ShieldCheck, Smartphone } from 'lucide-react'
import Prototype from './Prototype'
import { isAppMode, useInstall } from './install'

const decisions = [
  { icon: FileCheck2, title: 'إثبات في دقيقة', text: 'كل ما يحتاجه التاجر في شاشة واحدة: بيانات المشتري، رقم العملية، صورة الإشعار، وتوقيع الاستلام، بدون تعقيد.' },
  { icon: ShieldCheck, title: 'ضد بلاغات «التحويل الخاطئ»', text: 'ربط البيعة برقم العملية واسم صاحب الحساب المحوِّل وصورة الإشعار، مع منع تسجيل نفس العملية مرتين.' },
  { icon: PenLine, title: 'توقيع المستلم', text: 'المشتري يوقّع بإصبعه على الشاشة، والفاتورة تتضمن إقراراً صريحاً بأنه استلم البضاعة وأن التحويل ثمنها.' },
  { icon: ImageIcon, title: 'صورة الإشعار محفوظة', text: 'تُضغط صورة إشعار التحويل وتُحفظ مع الفاتورة داخل الجهاز، وتظهر في النسخة المطبوعة.' },
  { icon: Printer, title: 'نسختان جاهزتان للطباعة', text: 'نسخة للمحل ونسخة للمشتري، أو حفظ PDF من المتصفح مباشرة، مع ختم «تم التسليم».' },
  { icon: Database, title: 'بياناتك معك', text: 'الفواتير محفوظة على هاتفك وتعمل بدون إنترنت، مع نسخة احتياطية ومزامنة اختيارية. لا حساب ولا اشتراك.' },
]

export default function App() {
  const appMode = isAppMode()
  const { canInstall, installed, install } = useInstall()
  if (appMode) {
    document.documentElement.classList.add('app-mode')
    return <main className="app-only"><Prototype /></main>
  }
  return (
    <div className="site">
      <header className="site-head">
        <div className="wrap head-inner">
          <strong className="brand">إثبات</strong>
          <span className="pill">مشروع تصميم مفهومي</span>
        </div>
      </header>

      <main className="wrap layout">
        <article className="story">
          <p className="eyebrow">دراسة حالة · تصميم المنتجات الرقمية</p>
          <h1>بعت وسلّمت، وبعدها جاك بلاغ «تحويل خاطئ»؟</h1>
          <p className="lead">إثبات بيخلي التاجر يوثّق البيعة في دقيقة: رقم العملية، بيانات المشتري، صورة الإشعار، توقيع الاستلام وختم المحل، في فاتورة من نسختين.</p>

          <h2>المشكلة</h2>
          <p>المشتري بيستلم البضاعة ويفتح بلاغ، فيتحجز المبلغ، والتاجر ما عنده ورق مرتّب يثبت البيعة.</p>

          <h2>الحل</h2>
          <p>كل بيعة كبيرة ليها ملف إثبات محفوظ في جهازك، تلقاه برقم العملية أو اسم المشتري. جرّب النموذج: املا الفاتورة، خلّي المشتري يوقّع، واطبع نسختين أو احفظ PDF.</p>

          <h2>قراراتنا التصميمية</h2>
          <ul className="decisions">
            {decisions.map(({ icon: Icon, title, text }) => (
              <li key={title}>
                <span className="d-icon" aria-hidden="true"><Icon size={22} /></span>
                <div><h3>{title}</h3><p>{text}</p></div>
              </li>
            ))}
          </ul>

          <h2>ما الذي يمكن بناؤه بعد ذلك؟</h2>
          <p>حسابات متعددة للمحل، تحقق آلي من إشعارات البنوك، وربط مع قاعدة بيانات سحابية. هذا النموذج مشروع تصميمي مفهومي لإظهار طريقتنا في التفكير في المنتج، وليس نظاماً جاهزاً للاستخدام، والفاتورة تدعم موقفك لكنها لا تضمن النتيجة القانونية.</p>

          {!installed && (
            <div className="install-box">
              <h2>ثبّته على هاتفك</h2>
              <p>يعمل كتطبيق بدون إنترنت، بنفس الشكل والخط.</p>
              {canInstall
                ? <button className="btn primary" onClick={install}><Smartphone size={18} aria-hidden="true" /> تثبيت التطبيق</button>
                : <p className="small">افتح الرابط من هاتفك، ثم من قائمة المتصفح اختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».</p>}
            </div>
          )}
        </article>

        <div className="stage">
          <Prototype />
          <p className="hint">نموذج تفاعلي — جرّبه بنفسك</p>
        </div>
      </main>

      <footer className="site-foot">
        <div className="wrap">من أعمال Faisal Tech Studio · تصميم المنتجات الرقمية</div>
      </footer>
    </div>
  )
}
