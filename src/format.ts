let currency = 'ج.س'
export const setCurrency = (c: string) => { currency = c }
export const money = (n: number) => `${Math.abs(Math.round(n)).toLocaleString('en-US')} ${currency}`

/** توحيد النص العربي للبحث: الهمزات والتاء المربوطة والتشكيل */
export const norm = (v: string) =>
  v.replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[\u064B-\u0652]/g, '').trim().toLowerCase()

export const dateLabel = (value: string | number) => {
  if (!value) return '—'
  const d = typeof value === 'number' ? new Date(value) : new Date(`${value}T00:00:00`)
  if (Number.isNaN(d.getTime())) return String(value)
  return new Intl.DateTimeFormat('ar-EG-u-nu-latn', { day: 'numeric', month: 'short', year: 'numeric' }).format(d)
}

export const todayInput = () => {
  const d = new Date()
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

export const downloadFile = (name: string, content: string, type: string) => {
  const blob = new Blob([content], { type })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** يضغط صورة إشعار التحويل إلى JPEG بحد أقصى 900 بكسل للضلع الأطول */
export const compressImage = (file: File, max = 900, quality = 0.7): Promise<string> =>
  new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      try {
        const k = Math.min(1, max / Math.max(img.width, img.height))
        const cv = document.createElement('canvas')
        cv.width = Math.max(1, Math.round(img.width * k))
        cv.height = Math.max(1, Math.round(img.height * k))
        const ctx = cv.getContext('2d')
        if (!ctx) throw new Error('canvas')
        ctx.drawImage(img, 0, 0, cv.width, cv.height)
        URL.revokeObjectURL(url)
        resolve(cv.toDataURL('image/jpeg', quality))
      } catch (err) {
        URL.revokeObjectURL(url)
        reject(err)
      }
    }
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('image')) }
    img.src = url
  })
