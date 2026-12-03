import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { CircleAlert, CircleCheck, Info, X } from 'lucide-react'
import { Portal } from './Portal'
import { cn } from '@/lib/cn'

type ToastTone = 'success' | 'info' | 'warning'
interface ToastItem {
  id: number
  title: string
  description?: ReactNode
  tone: ToastTone
}

const TOAST_WIDTH = 340
const EDGE = 16

type Box = Pick<DOMRect, 'top' | 'bottom' | 'left' | 'right' | 'height'>

/**
 * Khoảng nâng toast lên để không che thanh nút cuối màn (chân màn Khám / Tiếp nhận, chân ngăn kéo, hộp thoại)
 * nằm sát đáy màn hình và chồng lên cột toast ở góc phải.
 */
export function bottomBarLift(bars: Box[], vw: number, vh: number) {
  const left = vw - EDGE - Math.min(TOAST_WIDTH, vw - 2 * EDGE)
  let lift = 0
  for (const r of bars) {
    if (!r.height || r.bottom < vh - 48 || r.right < left || r.left > vw - EDGE) continue
    lift = Math.max(lift, vh - r.top)
  }
  return lift
}

const ToastContext = createContext<(t: Omit<ToastItem, 'id' | 'tone'> & { tone?: ToastTone }) => void>(() => {})

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([])
  const [lift, setLift] = useState(0)
  const timers = useRef(new Map<number, number>())
  const measure = useCallback(() => {
    const bars = [...document.querySelectorAll('footer, [data-bottom-bar]')].map((el) => el.getBoundingClientRect())
    setLift(bottomBarLift(bars, window.innerWidth, window.innerHeight))
  }, [])
  // Đo lại sau khi giao diện đổi cùng lúc với toast (vd. lưu xong đóng ngăn kéo) và khi đổi cỡ cửa sổ
  useLayoutEffect(() => {
    if (items.length) measure()
  }, [items, measure])
  useEffect(() => {
    if (!items.length) return
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [items.length, measure])
  const dismiss = useCallback((id: number) => {
    window.clearTimeout(timers.current.get(id))
    timers.current.delete(id)
    setItems((list) => list.filter((t) => t.id !== id))
  }, [])
  /** Hẹn giờ tự đóng; cảnh báo hiện lâu hơn để kịp đọc (vd. "Bộ nhớ đầy", "Cảnh báo dị ứng") */
  const schedule = useCallback(
    (id: number, ms: number) => {
      window.clearTimeout(timers.current.get(id))
      timers.current.set(id, window.setTimeout(() => dismiss(id), ms))
    },
    [dismiss],
  )
  const push = useCallback(
    (t: Omit<ToastItem, 'id' | 'tone'> & { tone?: ToastTone }) => {
      const id = Date.now() + Math.random()
      const tone = t.tone ?? 'success'
      setItems((list) => [...list.slice(-3), { ...t, tone, id }])
      schedule(id, tone === 'warning' ? 10_000 : 5_000)
    },
    [schedule],
  )
  const icons = {
    success: <CircleCheck className="h-4.5 w-4.5 text-brand-ink" />,
    info: <Info className="h-4.5 w-4.5 text-info-ink" />,
    warning: <CircleAlert className="h-4.5 w-4.5 text-warn-ink" />,
  }
  return (
    <ToastContext.Provider value={push}>
      {children}
      <Portal>
        <div
          role="status"
          aria-live="polite"
          style={{ bottom: EDGE + (lift ? lift + 8 : 0) }}
          className="pointer-events-none fixed right-4 z-[90] flex w-[min(340px,calc(100vw-2rem))] flex-col gap-2"
        >
          {items.map((t) => (
            <div
              key={t.id}
              // Rê chuột vào thì dừng đếm giờ, rời ra thì đóng sau ít giây
              onMouseEnter={() => window.clearTimeout(timers.current.get(t.id))}
              onMouseLeave={() => schedule(t.id, 3_000)}
              className={cn('pointer-events-auto flex animate-pop-in gap-3 rounded-xl border border-line bg-surface p-3 shadow-pop', t.tone === 'warning' && 'border-warn-line')}
            >
              <span className="mt-px">{icons[t.tone]}</span>
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-semibold text-ink">{t.title}</p>
                {t.description && <div className="mt-0.5 text-xs text-ink-3">{t.description}</div>}
              </div>
              <button type="button" onClick={() => dismiss(t.id)} className="-mt-1 -mr-1 grid h-6 w-6 shrink-0 place-items-center rounded-md text-ink-3 hover:bg-subtle hover:text-ink" aria-label="Đóng">
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      </Portal>
    </ToastContext.Provider>
  )
}

export const useToast = () => useContext(ToastContext)
