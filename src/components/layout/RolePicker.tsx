import { useEffect } from 'react'
import { Plus } from 'lucide-react'
import { Modal } from '@/components/ui/Modal'
import { CLINIC } from '@/store/catalog'
import { ROLES, type Role } from '@/store/roles'
import { cn } from '@/lib/cn'

/** Danh sách vai trò để chọn (dùng ở màn đăng nhập và hộp Đổi vai trò) */
function RoleList({ current, onPick }: { current?: Role | null; onPick: (role: Role) => void }) {
  return (
    <ul className="space-y-1.5">
      {ROLES.map((r) => (
        <li key={r.id}>
          <button
            type="button"
            onClick={() => onPick(r.id)}
            aria-current={current === r.id ? 'true' : undefined}
            className={cn(
              'flex w-full items-center justify-between gap-3 rounded-[12px] border px-4 py-3 text-left transition-colors',
              current === r.id ? 'border-brand bg-brand-wash' : 'border-line bg-surface hover:border-brand-line hover:bg-subtle',
            )}
          >
            <span>
              <span className="block text-[14px] font-semibold text-ink">{r.label}</span>
              <span className="block text-[12.5px] text-ink-3">{r.description}</span>
            </span>
            {current === r.id && <span className="shrink-0 text-[12px] font-semibold text-brand-ink">Đang dùng</span>}
          </button>
        </li>
      ))}
    </ul>
  )
}

/** Màn đăng nhập bản demo: chọn vai trò, không mật khẩu (hiện sau khi bấm Đăng xuất) */
export function RoleLoginPage({ onPick }: { onPick: (role: Role) => void }) {
  useEffect(() => {
    document.title = 'Đăng nhập · ClinicHIS'
  }, [])
  return (
    <main className="flex min-h-dvh items-center justify-center bg-canvas p-4">
      <div className="w-full max-w-[440px] rounded-[18px] border border-line bg-surface p-6 shadow-sm">
        <div className="mb-5 flex items-center gap-2.5">
          <span className="flex h-[38px] w-[38px] items-center justify-center rounded-[12px] bg-brand text-white">
            <Plus className="h-5 w-5" strokeWidth={2.4} />
          </span>
          <div>
            <h1 className="text-[17px] font-bold text-ink">{CLINIC.name}</h1>
            <p className="text-[12.5px] text-ink-3">Đăng nhập bản demo</p>
          </div>
        </div>
        <p className="mb-3 text-[13px] text-ink-2">Chọn vai trò để vào. Bản demo không có mật khẩu; mỗi vai trò thấy các màn hình của mình.</p>
        <RoleList onPick={onPick} />
      </div>
    </main>
  )
}

/** Hộp Đổi vai trò mở từ menu tài khoản */
export function RoleSwitchModal({ open, current, onClose, onPick }: { open: boolean; current: Role | null; onClose: () => void; onPick: (role: Role) => void }) {
  return (
    <Modal open={open} onClose={onClose} title="Đổi vai trò" description="Mỗi vai trò thấy các màn hình của mình trên menu." size="sm">
      <RoleList current={current} onPick={onPick} />
    </Modal>
  )
}
