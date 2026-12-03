import { useContext, useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from 'react'
import { createSeedState, defaultReceptionView } from './seed'
import { ActionsContext, StateContext } from './storeContext'
import { migrateState } from './migrations'
import { INITIAL_COMBOS } from './paraclinicalCatalog'
import { INITIAL_PRESCRIPTION_TEMPLATES } from './drugCatalog'
import { syncCatalogs, syncRuntime } from './catalogSync'
import { todayISO } from '@/lib/date'
import { isNavRoute } from '@/navigation'
import { adoptSavedState, createActions, reducer, type Action } from './storeLogic'
import { DEMO_DAY_KEY, daysBetweenISO, saveWithDemoDay, shiftDemoDates } from './demoShift'
import type { ClinicState } from './types'

export type { ClinicActions } from './storeLogic'
export { paidAmount, remainingAmount } from './billing'

const STORAGE_KEY = 'clinic-his:state'
const SAVE_DELAY_MS = 400

/** Ghi "ngày của bộ dữ liệu mẫu" (nạp mẫu mới / khôi phục / sau khi dời ngày) */
function markDemoDay(day = todayISO()) {
  try {
    window.localStorage.setItem(DEMO_DAY_KEY, day)
  } catch {
    /* bỏ qua */
  }
}

/**
 * Khôi phục state đã lưu; bộ lọc ngày luôn quay về hôm nay khi mở lại ứng dụng.
 * Mở lại bản demo sau vài ngày: dời mọi mốc ngày cho khớp hôm nay (không thì Lễ tân / Khám bệnh hôm nay trống).
 */
function loadPersisted(): ClinicState | null {
  try {
    let raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const today = todayISO()
    const demoDay = window.localStorage.getItem(DEMO_DAY_KEY)
    const lag = demoDay && /^\d{4}-\d{2}-\d{2}$/.test(demoDay) ? daysBetweenISO(demoDay, today) : 0
    if (lag > 0) raw = shiftDemoDates(raw, lag)
    const parsed = migrateState(JSON.parse(raw), (key, value) => {
      try {
        window.localStorage.setItem(key, value)
      } catch {
        /* không đủ chỗ sao lưu – bỏ qua */
      }
    })
    if (!parsed) return null
    if (!demoDay || lag > 0) markDemoDay(today)
    const defaults = defaultReceptionView()
    return {
      ...parsed,
      paraclinicalCombos: parsed.paraclinicalCombos ?? INITIAL_COMBOS,
      prescriptionTemplates: parsed.prescriptionTemplates ?? INITIAL_PRESCRIPTION_TEMPLATES,
      defaultProviderId: parsed.defaultProviderId ?? 'lab_internal',
      ui: {
        ...parsed.ui,
        // Mục đã bỏ khỏi menu (Cuộc gọi, Tin nhắn, Thông tin phòng khám, Phát triển thương hiệu) => về Lễ tân
        activeRoute: isNavRoute(parsed.ui.activeRoute) ? parsed.ui.activeRoute : 'reception',
        reception: {
          ...defaults,
          ...parsed.ui.reception,
          filters: {
            ...defaults.filters,
            ...parsed.ui.reception.filters,
            // Bộ lọc Nguồn cũ (theo từng kênh) => đổi sang 2 nhóm Tại phòng khám / Bên ngoài
            source: ['all', 'onsite', 'external'].includes(parsed.ui.reception.filters?.source) ? parsed.ui.reception.filters.source : 'all',
            doctorId: 'all',
            roomId: 'all',
            patientType: 'all',
            dateFrom: today,
            dateTo: today,
          },
          page: 1,
        },
      },
    }
  } catch {
    // Dữ liệu lưu bị hỏng: sao lưu bản gốc trước khi app nạp mẫu mới và ghi đè
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY)
      if (raw) window.localStorage.setItem(`${STORAGE_KEY}:broken-backup`, raw)
    } catch {
      /* không đủ chỗ sao lưu – bỏ qua */
    }
    return null
  }
}


// Context nằm ở module riêng (storeContext.ts): sửa file này khi dev (HMR) không tạo context mới làm vỡ cây component

export function ClinicProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, createSeedState)
  // Danh mục chỉnh sửa được phải có hiệu lực trước khi các màn con render
  syncCatalogs(state.services, state.clsServices)
  syncRuntime(state.system, state.clinicProfile)
  // Bản state mới nhất kể cả khi React chưa render lại: mỗi dispatch chạy reducer ngay tại đây,
  // để hai thao tác liên tiếp trong cùng một sự kiện (vd. thu tiền hai lần) không đọc state cũ
  const stateRef = useRef(state)
  const lastRendered = useRef(state)
  if (lastRendered.current !== state) {
    lastRendered.current = state
    stateRef.current = state
  }
  const [hydrated, setHydrated] = useState(false)

  // Hydrate trên client (an toàn khi chuyển sang Next.js SSR)
  useEffect(() => {
    const persisted = loadPersisted()
    if (persisted) dispatch({ type: 'HYDRATE', state: persisted })
    else markDemoDay()
    setHydrated(true)
  }, [])

  // Lưu localStorage có gom nhịp: gõ ô tìm kiếm / nhập liệu liên tục không phải serialize cả state
  // (có thể vài MB nếu có ảnh kết quả) sau mỗi phím. Đóng tab / chuyển nền thì ghi ngay.
  const pendingSave = useRef<ClinicState | null>(null)
  /** State vừa nạp từ tab khác: không ghi ngược lại (tránh hai tab ghi qua lại) */
  const skipSave = useRef(false)
  useEffect(() => {
    if (!hydrated) return
    if (skipSave.current) {
      skipSave.current = false
      return
    }
    const flush = () => {
      const next = pendingSave.current
      if (!next) return
      pendingSave.current = null
      try {
        saveWithDemoDay(window.localStorage, STORAGE_KEY, JSON.stringify(next), todayISO())
      } catch {
        // Bộ nhớ trình duyệt đầy (thường do ảnh / tệp kết quả lớn) – báo cho giao diện hiển thị cảnh báo
        window.dispatchEvent(new CustomEvent('clinic:storage-full'))
      }
    }
    pendingSave.current = state
    const timer = window.setTimeout(flush, SAVE_DELAY_MS)
    const onHide = () => document.visibilityState === 'hidden' && flush()
    window.addEventListener('pagehide', flush)
    document.addEventListener('visibilitychange', onHide)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('pagehide', flush)
      document.removeEventListener('visibilitychange', onHide)
    }
  }, [state, hydrated])
  // Mở app ở nhiều tab: tab khác lưu thì nạp lại dữ liệu mới nhất (giữ màn đang mở của tab này),
  // để tab lưu sau không ghi đè mất thao tác của tab kia
  useEffect(() => {
    if (!hydrated) return
    const onStorage = (e: StorageEvent) => {
      if (e.key !== STORAGE_KEY) return
      const next = adoptSavedState(e.newValue, stateRef.current)
      if (!next) return
      pendingSave.current = null
      skipSave.current = true
      stateRef.current = next
      dispatch({ type: 'HYDRATE', state: next })
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [hydrated])

  // Gỡ Provider (HMR) => ghi nốt bản đang chờ
  useEffect(
    () => () => {
      if (pendingSave.current) {
        try {
          saveWithDemoDay(window.localStorage, STORAGE_KEY, JSON.stringify(pendingSave.current), todayISO())
        } catch {
          /* bỏ qua */
        }
      }
    },
    [],
  )

  const actions = useMemo(() => {
    const syncDispatch: React.Dispatch<Action> = (action) => {
      if (action.type === 'RESET_DEMO') markDemoDay()
      stateRef.current = reducer(stateRef.current, action)
      dispatch(action)
    }
    return createActions(syncDispatch, () => stateRef.current)
  }, [])

  return (
    <StateContext.Provider value={state}>
      <ActionsContext.Provider value={actions}>{children}</ActionsContext.Provider>
    </StateContext.Provider>
  )
}

export function useClinicState() {
  const ctx = useContext(StateContext)
  if (!ctx) throw new Error('useClinicState phải nằm trong <ClinicProvider>')
  return ctx
}

export function useClinicActions() {
  const ctx = useContext(ActionsContext)
  if (!ctx) throw new Error('useClinicActions phải nằm trong <ClinicProvider>')
  return ctx
}
