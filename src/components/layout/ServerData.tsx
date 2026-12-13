import { useState } from 'react'
import { CloudAlert, CloudCheck, Loader2 } from 'lucide-react'
import { BrandLogo } from './BrandLogo'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { TextField } from '@/components/ui/Field'
import { CLINIC } from '@/store/catalog'
import { switchDataSource } from '@/store/dataSource'
import { checkAccessKey } from '@/store/serverSync'
import { useDataSync } from '@/store/syncContext'
import { cn } from '@/lib/cn'

/** Hộp "Dữ liệu dùng chung": nhập mã truy cập, thử mã rồi chuyển chế độ (tải lại trang) */
export function ServerDataModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [key, setKey] = useState('')
  const [error, setError] = useState('')
  const [checking, setChecking] = useState(false)
  const close = () => {
    setKey('')
    setError('')
    onClose()
  }
  const submit = async () => {
    const k = key.trim()
    if (!k) return setError('Nhập mã truy cập')
    setChecking(true)
    setError('')
    try {
      await checkAccessKey(k)
      switchDataSource({ mode: 'server', key: k })
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
      setChecking(false)
    }
  }
  return (
    <Modal
      open={open}
      onClose={close}
      title="Dữ liệu dùng chung"
      description="Dùng chung một bộ dữ liệu trên máy chủ thay cho dữ liệu riêng của trình duyệt này."
      size="sm"
      onSubmit={() => void submit()}
      footer={
        <>
          <Button variant="outline" onClick={close}>
            Huỷ
          </Button>
          <Button type="submit" disabled={checking} leftIcon={checking ? <Loader2 className="h-4 w-4 animate-spin" /> : undefined}>
            {checking ? 'Đang kiểm tra...' : 'Kết nối'}
          </Button>
        </>
      }
    >
      <div className="space-y-3 text-[13px] text-ink-2">
        <ul className="list-disc space-y-1 pl-5">
          <li>Mọi máy kết nối bằng cùng mã thấy cùng người bệnh, lượt khám, danh mục; thay đổi tự lưu lên máy chủ.</li>
          <li>Dữ liệu riêng trên trình duyệt này vẫn giữ nguyên, quay về được bất cứ lúc nào ở menu tài khoản.</li>
        </ul>
        <TextField
          label="Mã truy cập"
          type="password"
          autoComplete="off"
          autoFocus
          value={key}
          onChange={(e) => {
            setKey(e.target.value)
            setError('')
          }}
          error={error || undefined}
          hint="Mã do quản trị viên bản demo cấp"
        />
      </div>
    </Modal>
  )
}

/** Màn chờ khi đang tải dữ liệu chung, hoặc tải hỏng (thử lại / quay về dữ liệu trên máy) */
export function ServerDataGate() {
  const sync = useDataSync()
  const failed = sync.status === 'load-error'
  return (
    <main className="flex min-h-dvh items-center justify-center bg-canvas p-4">
      <div className="w-full max-w-[440px] rounded-lg border border-line bg-surface p-6 text-center shadow-sm">
        <span className="mx-auto mb-3 flex h-[38px] w-[38px] items-center justify-center rounded-md bg-brand text-white">
          <BrandLogo className="h-[22px] w-[22px]" />
        </span>
        <h1 className="text-[16px] font-bold text-ink">{CLINIC.name}</h1>
        {failed ? (
          <>
            <p className="mt-2 text-[13px] font-semibold text-danger" role="alert">
              Không tải được dữ liệu dùng chung
            </p>
            <p className="mt-1 text-[13px] text-ink-3">{sync.error}</p>
            <div className="mt-4 flex justify-center gap-2">
              <Button variant="outline" onClick={() => switchDataSource(null)}>
                Về dữ liệu trên máy này
              </Button>
              <Button onClick={sync.reload}>Thử lại</Button>
            </div>
          </>
        ) : (
          <p className="mt-2 flex items-center justify-center gap-2 text-[13px] text-ink-3" role="status">
            <Loader2 className="h-4 w-4 animate-spin" /> Đang tải dữ liệu dùng chung...
          </p>
        )}
      </div>
    </main>
  )
}

/** Trạng thái lưu lên máy chủ, đặt cạnh menu tài khoản (chỉ hiện ở chế độ dữ liệu chung) */
export function SyncStatus() {
  const sync = useDataSync()
  if (sync.mode !== 'server') return null
  const failed = sync.status === 'error'
  const saving = sync.status === 'saving'
  const label = failed ? 'Chưa lưu được' : saving ? 'Đang lưu...' : 'Đã lưu'
  return (
    <button
      type="button"
      onClick={failed ? sync.retry : undefined}
      disabled={!failed}
      title={failed ? `${sync.error ?? ''} Bấm để lưu lại.` : 'Dữ liệu dùng chung trên máy chủ'}
      className={cn(
        'flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[12px] font-semibold whitespace-nowrap',
        failed ? 'border-danger/40 bg-danger/5 text-danger hover:bg-danger/10' : 'border-line bg-subtle text-ink-3',
      )}
    >
      {failed ? <CloudAlert className="h-3.5 w-3.5" /> : saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CloudCheck className="h-3.5 w-3.5" />}
      <span>Dữ liệu chung · {label}</span>
    </button>
  )
}
