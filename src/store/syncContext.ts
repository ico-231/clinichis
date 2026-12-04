import { createContext, useContext } from 'react'

/** Trạng thái nguồn dữ liệu (tách file riêng như storeContext.ts để HMR không tạo context mới) */
export interface DataSync {
  mode: 'local' | 'server'
  /** loading: đang tải dữ liệu chung · load-error: tải hỏng · saving: đang ghi lên · error: ghi hỏng (còn thay đổi chưa lưu) */
  status: 'ready' | 'loading' | 'load-error' | 'saving' | 'error'
  error?: string
  /** Tải lại dữ liệu chung (bỏ thay đổi chưa ghi được) */
  reload: () => void
  /** Ghi lại phần chưa lưu */
  retry: () => void
}

export const SyncContext = createContext<DataSync>({ mode: 'local', status: 'ready', reload: () => {}, retry: () => {} })

export const useDataSync = () => useContext(SyncContext)
