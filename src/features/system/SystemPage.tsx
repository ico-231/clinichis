import { useCallback, useEffect, useRef, useState } from 'react'
import { useClinicActions, useClinicState } from '@/store/ClinicStore'
import { PageHeader } from '@/components/layout/PageHeader'
import { ConfirmDiscardModal } from '@/components/ui/ConfirmDiscardModal'
import { EmptyState } from '@/components/ui/EmptyState'
import { cn } from '@/lib/cn'
import { AccountSection, AppearanceSection, ClinicSection, EmrLogSection, FeeSection, GeneralSection, OrgSection, StaffSection, SystemDirtyContext } from './systemSections'

type Key = 'clinic' | 'account' | 'appearance' | 'einvoice' | 'general' | 'staff' | 'org' | 'fee' | 'emrlog'

const GROUPS: { title?: string; items: { key: Key; label: string }[] }[] = [
  {
    items: [
      { key: 'clinic', label: 'Thông tin phòng khám' },
      { key: 'account', label: 'Tài khoản cá nhân' },
      { key: 'appearance', label: 'Giao diện' },
      { key: 'einvoice', label: 'Hoá đơn điện tử' },
    ],
  },
  {
    title: 'Phòng khám',
    items: [
      { key: 'general', label: 'Cài đặt chung' },
      { key: 'staff', label: 'Nhân viên' },
      { key: 'org', label: 'Cơ cấu tổ chức' },
      { key: 'fee', label: 'Tiền công khám' },
    ],
  },
  { title: 'Lịch sử truy cập', items: [{ key: 'emrlog', label: 'Truy cập bệnh án điện tử' }] },
]

/** Quản lý › Hệ thống (ảnh 155–176) */
export function SystemPage() {
  const { ui } = useClinicState()
  const { setUI, setNavigationGuard } = useClinicActions()
  const isKey = (k: unknown): k is Key => GROUPS.some((g) => g.items.some((i) => i.key === k))
  const [key, setKey] = useState<Key>(() => (isKey(ui.systemSection) ? ui.systemSection : 'clinic'))
  // Mục đang mở còn thay đổi chưa lưu ⇒ bấm sang mục khác thì hỏi lại
  const dirty = useRef(false)
  const reportDirty = useCallback((d: boolean) => {
    dirty.current = d
  }, [])
  /** Đang hỏi bỏ thay đổi: sang mục khác trong Hệ thống, hoặc rời màn (menu ngang, đăng xuất, đổi vai trò) */
  const [pending, setPending] = useState<{ section: Key } | { proceed: () => void } | null>(null)
  const go = (k: Key) => {
    if (k === key) return
    if (dirty.current) setPending({ section: k })
    else setKey(k)
  }
  // Rời màn Hệ thống khi mục đang mở còn sửa dở: hỏi lại như khi đổi mục (đọc cờ tại lúc bấm nên đăng ký một lần)
  useEffect(() => {
    setNavigationGuard((_route, proceed) => {
      if (!dirty.current) return true
      setPending({ proceed })
      return false
    })
    const onBeforeUnload = (e: BeforeUnloadEvent) => dirty.current && e.preventDefault()
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => {
      setNavigationGuard(null)
      window.removeEventListener('beforeunload', onBeforeUnload)
    }
  }, [setNavigationGuard])
  // Mở đúng mục khi được gọi từ nơi khác (vd. menu tài khoản › Hồ sơ cá nhân), kể cả khi đang ở màn này
  useEffect(() => {
    if (!ui.systemSection) return
    if (isKey(ui.systemSection)) go(ui.systemSection)
    setUI({ systemSection: null })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ui.systemSection])
  const label = GROUPS.flatMap((g) => g.items).find((i) => i.key === key)!.label
  return (
    <div className="flex h-full flex-col bg-canvas">
      <PageHeader title={label} />
      <div className="mx-auto flex min-h-0 w-full max-w-[1920px] flex-1 gap-4 overflow-hidden px-4 sm:px-6 2xl:px-8 pt-1 pb-4 max-md:flex-col">
        {/* Màn hẹp: danh mục thành thanh tab cuộn ngang phía trên */}
        <nav
          className="thin-scroll shrink-0 rounded-[16px] border border-line bg-surface p-2.5 text-[13px] max-md:flex max-md:gap-1 max-md:overflow-x-auto md:w-[220px] md:space-y-3"
          aria-label="Danh mục hệ thống"
        >
          {GROUPS.map((g, i) => (
            <div key={i} className="max-md:contents">
              {g.title && <p className="px-2.5 pb-1 text-[11px] font-bold tracking-[0.04em] text-ink-4 uppercase max-md:hidden">{g.title}</p>}
              {g.items.map((it) => (
                <button
                  key={it.key}
                  type="button"
                  onClick={() => go(it.key)}
                  className={cn(
                    'rounded-[10px] px-3 py-2 text-left transition-colors max-md:shrink-0 max-md:whitespace-nowrap md:w-full',
                    key === it.key ? 'bg-brand-soft font-semibold text-brand-ink' : 'font-medium text-ink-2 hover:bg-canvas hover:text-ink',
                  )}
                >
                  {it.label}
                </button>
              ))}
            </div>
          ))}
        </nav>
        <div className="thin-scroll min-w-0 flex-1 overflow-y-auto rounded-[16px] border border-line bg-surface p-5">
          <SystemDirtyContext.Provider value={reportDirty}>
          {key === 'clinic' && <ClinicSection />}
          {key === 'account' && <AccountSection />}
          {key === 'appearance' && <AppearanceSection />}
          {key === 'general' && <GeneralSection />}
          {key === 'staff' && <StaffSection />}
          {key === 'org' && <OrgSection />}
          {key === 'fee' && <FeeSection />}
          {key === 'emrlog' && <EmrLogSection />}
          </SystemDirtyContext.Provider>
          {key === 'einvoice' && (
            <div className="flex h-full items-center justify-center">
              <EmptyState title="Cài đặt hoá đơn điện tử chưa có trong bản demo" description="Thông tin hoá đơn vẫn nhập được khi thu tiền (bật “Phát hành hoá đơn”)." />
            </div>
          )}
        </div>
      </div>
      <ConfirmDiscardModal
        open={pending !== null}
        title="Bỏ thay đổi chưa lưu?"
        description={`Mục này còn thay đổi chưa lưu. ${pending && 'proceed' in pending ? 'Rời màn này' : 'Sang mục khác'} thì các thay đổi này mất.`}
        cancelLabel="Ở lại"
        confirmLabel="Bỏ thay đổi"
        danger
        onCancel={() => setPending(null)}
        onConfirm={() => {
          dirty.current = false
          setPending(null)
          if (!pending) return
          if ('section' in pending) setKey(pending.section)
          else {
            setNavigationGuard(null)
            pending.proceed()
          }
        }}
      />
    </div>
  )
}
