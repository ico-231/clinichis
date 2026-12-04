import { lazy, Suspense, useEffect, useRef, type ComponentType } from 'react'
import { Loader2 } from 'lucide-react'
import { TopNav } from './TopNav'
import { ErrorBoundary } from './ErrorBoundary'
import { useToast } from '@/components/ui/Toast'
import { hasOpenOverlay } from '@/components/ui/Modal'
import { applyTheme } from '@/lib/theme'
import { useClinicActions, useClinicState } from '@/store/ClinicStore'
import { ReceptionPage } from '@/features/reception/ReceptionPage'
import { PlaceholderPage } from '@/features/placeholder/PlaceholderPage'
import { findNav } from '@/navigation'
import { canAccess, homeRoute, roleLabel, rolesFor, setRole, useRole } from '@/store/roles'
import { RoleLoginPage } from './RolePicker'
import { ServerDataGate } from './ServerData'
import { useDataSync } from '@/store/syncContext'
import type { RouteKey } from '@/store/types'

/** Tải màn hình theo nhu cầu (tách bundle) – Lễ tân tải sẵn vì là màn mặc định */
const page = <K extends string>(loader: () => Promise<Record<K, ComponentType>>, name: K) => lazy(() => loader().then((m) => ({ default: m[name] })))

const ExaminationPage = page(() => import('@/features/examination/ExaminationPage'), 'ExaminationPage')
const ImagingPage = page(() => import('@/features/paraclinical/routes'), 'ImagingPage')
const LabPage = page(() => import('@/features/paraclinical/routes'), 'LabPage')
const ClsReportPage = page(() => import('@/features/paraclinical/ClsReportPage'), 'ClsReportPage')
const ClsSettingsPage = page(() => import('@/features/paraclinical/ClsSettingsPage'), 'ClsSettingsPage')
const PatientsPage = page(() => import('@/features/patients/PatientsPage'), 'PatientsPage')
const EmrPage = page(() => import('@/features/emr/EmrPage'), 'EmrPage')
const DashboardPage = page(() => import('@/features/dashboard/DashboardPage'), 'DashboardPage')
const ReportsPage = page(() => import('@/features/reports/ReportsPage'), 'ReportsPage')
const SchedulePage = page(() => import('@/features/schedule/SchedulePage'), 'SchedulePage')
const AppointmentsPage = page(() => import('@/features/schedule/AppointmentsPage'), 'AppointmentsPage')
const SystemPage = page(() => import('@/features/system/SystemPage'), 'SystemPage')

/**
 * Điều hướng dựa trên state (không phụ thuộc router) để dễ chuyển sang
 * Next.js App Router sau này: mỗi RouteKey tương ứng một app/(clinic)/<route>/page.tsx.
 * Route không có trong bảng (chưa có ảnh tham chiếu) hiển thị trang chờ.
 */
const SCREENS: Partial<Record<RouteKey, ComponentType>> = {
  reception: ReceptionPage,
  examination: ExaminationPage,
  imaging: ImagingPage,
  lab: LabPage,
  'paraclinical-reports': ClsReportPage,
  'paraclinical-settings': ClsSettingsPage,
  patients: PatientsPage,
  emr: EmrPage,
  dashboard: DashboardPage,
  reports: ReportsPage,
  schedule: SchedulePage,
  appointments: AppointmentsPage,
  system: SystemPage,
}

function Loading() {
  return (
    <div className="flex h-full items-center justify-center gap-2 text-[13px] text-ink-4" role="status">
      <Loader2 className="h-4 w-4 animate-spin" /> Đang tải màn hình...
    </div>
  )
}

export function AppShell() {
  const { ui } = useClinicState()
  const { resetDemoData, navigate } = useClinicActions()
  const role = useRole()
  const sync = useDataSync()
  const toast = useToast()
  useEffect(() => applyTheme(ui.theme ?? 'light'), [ui.theme])
  // Tiêu đề tab theo màn đang mở (dễ phân biệt khi mở nhiều tab / lịch sử trình duyệt)
  useEffect(() => {
    const nav = findNav(ui.activeRoute)
    const label = ui.activeRoute === 'paraclinical-settings' ? 'Thiết lập CLS' : nav?.label
    document.title = label ? `${label} · ClinicHIS` : 'ClinicHIS — Phòng khám Nhi Khoa'
  }, [ui.activeRoute, role])
  // Chuyển màn: đưa tiêu điểm vào vùng nội dung (người dùng bàn phím / trình đọc màn hình không phải Tab lại qua menu).
  // Bỏ qua lần mở đầu, khi đang có hộp thoại, hoặc khi màn mới đã tự đặt con trỏ vào một ô.
  const prevRoute = useRef(ui.activeRoute)
  useEffect(() => {
    if (prevRoute.current === ui.activeRoute) return
    prevRoute.current = ui.activeRoute
    const main = document.getElementById('main-content')
    const active = document.activeElement
    if (!main || hasOpenOverlay() || (active && active !== main && main.contains(active))) return
    main.focus({ preventScroll: true })
  }, [ui.activeRoute])
  useEffect(() => {
    const onFull = () =>
      toast({ title: 'Bộ nhớ trình duyệt đã đầy', description: 'Thay đổi mới nhất chưa được lưu. Hãy xoá bớt ảnh / tệp kết quả lớn.', tone: 'warning' })
    window.addEventListener('clinic:storage-full', onFull)
    return () => window.removeEventListener('clinic:storage-full', onFull)
  }, [toast])
  useEffect(() => {
    const onSyncError = (e: Event) =>
      toast({ title: 'Chưa lưu được lên máy chủ', description: `${(e as CustomEvent<string>).detail} Thao tác tiếp theo sẽ tự lưu lại.`, tone: 'warning' })
    window.addEventListener('clinic:sync-error', onSyncError)
    return () => window.removeEventListener('clinic:sync-error', onSyncError)
  }, [toast])
  const Screen = SCREENS[ui.activeRoute]
  // Dữ liệu chung đang tải / tải hỏng: chưa hiện màn nào (tránh thao tác trên dữ liệu mẫu rồi bị ghi lên máy chủ)
  if (sync.mode === 'server' && (sync.status === 'loading' || sync.status === 'load-error')) return <ServerDataGate />
  if (!role)
    return (
      <RoleLoginPage
        onPick={(r) => {
          setRole(r)
          navigate(homeRoute(r))
        }}
      />
    )
  const allowed = canAccess(role, ui.activeRoute)
  // h-dvh: trên điện thoại khung đúng bằng phần nhìn thấy, thanh địa chỉ không che thanh nút cuối màn
  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-canvas text-ink">
      {/* Người dùng bàn phím: Tab đầu tiên cho phép bỏ qua menu */}
      <a
        href="#main-content"
        onClick={(e) => {
          // Không đổi URL (#main-content), chỉ chuyển tiêu điểm vào vùng nội dung
          e.preventDefault()
          document.getElementById('main-content')?.focus()
        }}
        className="fixed top-2 left-2 z-[100] -translate-y-[200%] rounded-lg bg-brand px-3 py-2 text-[13px] font-semibold text-white shadow-lg transition-transform focus:translate-y-0"
      >
        Bỏ qua menu, tới nội dung chính
      </a>
      <TopNav />
      <main id="main-content" tabIndex={-1} className="min-h-0 flex-1 overflow-hidden outline-none">
        {/* key theo route: chuyển màn khác là thử hiển thị lại từ đầu */}
        <ErrorBoundary key={ui.activeRoute} onResetData={resetDemoData}>
          {allowed ? (
            <Suspense fallback={<Loading />}>{Screen ? <Screen key={ui.activeRoute} /> : <PlaceholderPage key={ui.activeRoute} route={ui.activeRoute} />}</Suspense>
          ) : (
            <NoAccess route={ui.activeRoute} roleName={roleLabel(role)} onHome={() => navigate(homeRoute(role))} />
          )}
        </ErrorBoundary>
      </main>
    </div>
  )
}

/** Màn không thuộc vai trò đang dùng (mở qua nút chuyển màn trong một màn khác) */
function NoAccess({ route, roleName, onHome }: { route: RouteKey; roleName: string; onHome: () => void }) {
  const label = findNav(route)?.label ?? 'Màn này'
  const who = rolesFor(route)
  return (
    <div className="flex h-full flex-col items-center justify-center gap-2 p-6 text-center">
      <p className="text-[15px] font-semibold text-ink">{label} không thuộc vai trò {roleName}</p>
      <p className="max-w-md text-[13px] text-ink-3">
        Màn này dành cho {who.length ? who.join(', ') : 'Quản trị viên'}. Đổi vai trò ở menu tài khoản (góc phải) để dùng.
      </p>
      <button type="button" onClick={onHome} className="mt-1 rounded-[10px] bg-brand px-3 py-1.5 text-[13px] font-semibold text-white hover:bg-brand-strong">
        Về màn của vai trò {roleName}
      </button>
    </div>
  )
}
