import { useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from 'react'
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
import { readDataSource } from './dataSource'
import { diffForServer, loadServerState, pushChanges } from './serverSync'
import { SyncContext, type DataSync } from './syncContext'

export type { ClinicActions } from './storeLogic'
export { paidAmount, remainingAmount } from './billing'

const STORAGE_KEY = 'clinic-his:state'
const SAVE_DELAY_MS = 400
/** Dữ liệu chung: gom thao tác trong khoảng này rồi mới gửi lên máy chủ */
const SERVER_PUSH_DELAY_MS = 600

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
  /** Chế độ dữ liệu dùng chung (đọc một lần; đổi chế độ thì tải lại trang) */
  const [source] = useState(readDataSource)
  const [sync, setSync] = useState<Pick<DataSync, 'status' | 'error'>>({ status: source ? 'loading' : 'ready' })

  // Hydrate trên client (an toàn khi chuyển sang Next.js SSR). Chế độ dữ liệu chung không đọc localStorage.
  useEffect(() => {
    if (source) return
    const persisted = loadPersisted()
    if (persisted) dispatch({ type: 'HYDRATE', state: persisted })
    else markDemoDay()
    setHydrated(true)
  }, [source])

  /* ---------- Chế độ dữ liệu dùng chung: tải từ máy chủ, ghi phần đã đổi lên (không đụng localStorage) ---------- */
  /** Bản đã khớp với máy chủ: so với state hiện tại để biết phải ghi gì */
  const synced = useRef<ClinicState | null>(null)
  const loadSeq = useRef(0)
  const pushing = useRef(false)
  const loadServer = useCallback(async () => {
    if (!source) return
    const seq = ++loadSeq.current
    synced.current = null
    setSync({ status: 'loading' })
    try {
      const next = await loadServerState(source.key, stateRef.current)
      if (seq !== loadSeq.current) return
      synced.current = next
      stateRef.current = next
      dispatch({ type: 'HYDRATE', state: next })
      setSync({ status: 'ready' })
    } catch (err) {
      if (seq === loadSeq.current) setSync({ status: 'load-error', error: err instanceof Error ? err.message : String(err) })
    }
  }, [source])
  useEffect(() => {
    void loadServer()
  }, [loadServer])

  const pushNow = useCallback(async () => {
    const base = synced.current
    if (!source || !base || pushing.current) return
    const target = stateRef.current
    const diff = diffForServer(base, target)
    if (diff.empty) return
    pushing.current = true
    setSync({ status: 'saving' })
    let ok = false
    try {
      await pushChanges(source.key, diff)
      // Bấm "Tải lại dữ liệu chung" trong lúc đang ghi ⇒ bản vừa tải về mới là mốc, không ghi đè mốc
      if (synced.current === base) synced.current = target
      ok = true
      setSync({ status: 'ready' })
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err)
      setSync({ status: 'error', error: message })
      window.dispatchEvent(new CustomEvent('clinic:sync-error', { detail: message }))
    } finally {
      pushing.current = false
    }
    // Có thao tác mới trong lúc đang ghi ⇒ ghi tiếp
    if (ok && stateRef.current !== target) void pushNow()
  }, [source])
  useEffect(() => {
    if (!source || !synced.current) return
    const timer = window.setTimeout(() => void pushNow(), SERVER_PUSH_DELAY_MS)
    return () => window.clearTimeout(timer)
  }, [state, source, pushNow])
  // Đóng tab khi còn thay đổi chưa ghi lên máy chủ ⇒ trình duyệt hỏi lại
  useEffect(() => {
    if (!source) return
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (pushing.current || (synced.current && !diffForServer(synced.current, stateRef.current).empty)) e.preventDefault()
    }
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [source])
  const loadRef = useRef(loadServer)
  useEffect(() => {
    loadRef.current = loadServer
  }, [loadServer])
  const syncValue = useMemo<DataSync>(
    () => ({ mode: source ? 'server' : 'local', ...sync, reload: () => void loadServer(), retry: () => void pushNow() }),
    [source, sync, loadServer, pushNow],
  )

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
      // Dữ liệu chung: "Khôi phục dữ liệu mẫu" = tải lại từ máy chủ (không ghi đè dữ liệu chung bằng dữ liệu mẫu)
      if (action.type === 'RESET_DEMO' && readDataSource()) return void loadRef.current()
      if (action.type === 'RESET_DEMO') markDemoDay()
      stateRef.current = reducer(stateRef.current, action)
      dispatch(action)
    }
    return createActions(syncDispatch, () => stateRef.current)
  }, [])

  return (
    <StateContext.Provider value={state}>
      <ActionsContext.Provider value={actions}>
        <SyncContext.Provider value={syncValue}>{children}</SyncContext.Provider>
      </ActionsContext.Provider>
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
