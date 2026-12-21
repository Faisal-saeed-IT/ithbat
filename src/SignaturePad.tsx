import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { Eraser } from 'lucide-react'

export default function SignaturePad({ onChange }: { onChange: (dataUrl: string | null) => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const drawing = useRef(false)
  const inked = useRef(false)
  const [hasInk, setHasInk] = useState(false)

  useEffect(() => {
    const x = canvasRef.current?.getContext('2d')
    if (!x) return
    x.lineWidth = 3
    x.lineCap = 'round'
    x.lineJoin = 'round'
    x.strokeStyle = '#1d2a57'
  }, [])

  const point = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const c = e.currentTarget
    const r = c.getBoundingClientRect()
    return [((e.clientX - r.left) * c.width) / r.width, ((e.clientY - r.top) * c.height) / r.height] as const
  }

  const start = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const c = e.currentTarget
    try { c.setPointerCapture(e.pointerId) } catch { /* ignore */ }
    drawing.current = true
    const x = c.getContext('2d')
    if (!x) return
    x.beginPath()
    x.moveTo(...point(e))
  }

  const move = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current) return
    const c = e.currentTarget
    const x = c.getContext('2d')
    if (!x) return
    x.lineTo(...point(e))
    x.stroke()
    if (!inked.current) {
      inked.current = true
      setHasInk(true)
    }
  }

  const end = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current) return
    drawing.current = false
    const c = e.currentTarget
    try { if (c.hasPointerCapture(e.pointerId)) c.releasePointerCapture(e.pointerId) } catch { /* ignore */ }
    if (inked.current) onChange(c.toDataURL())
  }

  const clear = () => {
    const c = canvasRef.current
    const x = c?.getContext('2d')
    if (!c || !x) return
    x.clearRect(0, 0, c.width, c.height)
    x.lineWidth = 3
    x.lineCap = 'round'
    x.lineJoin = 'round'
    x.strokeStyle = '#1d2a57'
    drawing.current = false
    inked.current = false
    setHasInk(false)
    onChange(null)
  }

  return (
    <div className="sign-pad">
      <div className="sign-frame">
        <canvas
          ref={canvasRef}
          width={600}
          height={220}
          onPointerDown={start}
          onPointerMove={move}
          onPointerUp={end}
          onPointerCancel={end}
          aria-label="توقيع المستلم"
        />
        {!hasInk && <span className="sign-hint" aria-hidden="true">وقّع هنا</span>}
      </div>
      <button type="button" className="btn ghost sign-clear" onClick={clear} disabled={!hasInk}>
        <Eraser size={16} aria-hidden="true" /> مسح التوقيع
      </button>
    </div>
  )
}
