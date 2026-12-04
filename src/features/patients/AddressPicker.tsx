import { Sparkles } from 'lucide-react'
import { Select } from '@/components/ui/Select'
import { UnderlineSelect } from '@/features/reception/UnderlineControls'
import {
  addressFromStored,
  applyOld,
  convertOld,
  formatOldAddress,
  needsNewAddress,
  NEW_PROVINCE_LIST,
  newWardsOf,
  OLD_PROVINCE_LIST,
  oldDistrictsOf,
  oldWardsOf,
  type AddressMode,
  type AddressValue,
} from '@/store/addressCatalog'
import type { OldAddress } from '@/store/types'
import { cn } from '@/lib/cn'

type Variant = 'underline' | 'boxed'

const opts = (list: readonly string[]) => list.map((x) => ({ value: x, label: x }))

/** Ô chọn theo kiểu của từng form: gạch chân (Tiếp nhận, ảnh 011) hoặc có viền (ngăn Người bệnh) */
function Pick(p: { variant: Variant; label: string; required?: boolean; value: string; options: string[]; onChange: (v: string) => void; placeholder: string; error?: string; disabled?: boolean; className?: string }) {
  return p.variant === 'underline' ? (
    <UnderlineSelect className={p.className} label={p.label} required={p.required} searchable placeholder={p.placeholder} value={p.value} options={opts(p.options)} onChange={p.onChange} error={p.error} disabled={p.disabled} />
  ) : (
    <Select className={p.className} label={p.label} required={p.required} placeholder={p.placeholder} value={p.value} options={opts(p.options)} onChange={p.onChange} error={p.error} disabled={p.disabled} />
  )
}

/** Công tắc Địa chỉ mới / Địa chỉ cũ (cách Giao Hàng Nhanh, Bưu điện cho nhập sau sắp xếp 01/7/2025) */
export function AddressModeToggle({ value, onChange, className }: { value: AddressValue; onChange: (v: AddressValue) => void; className?: string }) {
  const items: { v: AddressMode; text: string }[] = [
    { v: 'new', text: 'Địa chỉ mới' },
    { v: 'old', text: 'Địa chỉ cũ (trước 01/7/2025)' },
  ]
  return (
    <div role="radiogroup" aria-label="Nhập địa chỉ theo" className={cn('inline-flex rounded-[9px] border border-line bg-subtle p-0.5', className)}>
      {items.map((it) => (
        <button
          key={it.v}
          type="button"
          role="radio"
          aria-checked={value.mode === it.v}
          // Chuyển sang địa chỉ mới: giữ tỉnh / phường mới đã đổi được, bỏ địa chỉ cũ
          onClick={() => onChange(it.v === 'new' ? { ...value, mode: 'new' } : applyOld({ ...value, mode: 'old' }))}
          className={cn(
            'rounded-[7px] px-2.5 py-1 text-[12px] font-semibold transition',
            value.mode === it.v ? 'bg-surface text-brand-ink shadow-sm ring-1 ring-line' : 'text-ink-3 hover:text-ink',
          )}
        >
          {it.text}
        </button>
      ))}
    </div>
  )
}

/**
 * Các ô tỉnh / (quận, huyện) / phường, xã. Trả về các ô rời để đặt vào lưới của form.
 * Địa chỉ mới: Tỉnh/Thành phố > Phường/Xã. Địa chỉ cũ: Tỉnh/Thành phố > Quận/Huyện > Phường/Xã.
 */
export function AddressCells({ value, onChange, variant, cellClassName, provinceError }: { value: AddressValue; onChange: (v: AddressValue) => void; variant: Variant; cellClassName?: string; provinceError?: string }) {
  if (value.mode === 'new') {
    return (
      <>
        <Pick variant={variant} className={cellClassName} label="Tỉnh/Thành phố" required placeholder="Chọn tỉnh/thành phố" value={value.province} options={[...NEW_PROVINCE_LIST]} onChange={(province) => onChange({ ...value, province, ward: '' })} error={provinceError} />
        <Pick variant={variant} className={cellClassName} label="Phường/Xã" placeholder="Chọn phường/xã" disabled={!value.province} value={value.ward} options={newWardsOf(value.province, value.ward)} onChange={(ward) => onChange({ ...value, ward })} />
      </>
    )
  }
  const districts = oldDistrictsOf(value.oldProvince)
  const set = (p: Partial<AddressValue>) => onChange(applyOld({ ...value, ...p }))
  return (
    <>
      <Pick variant={variant} className={cellClassName} label="Tỉnh/Thành phố (cũ)" required placeholder="Chọn tỉnh/thành phố" value={value.oldProvince} options={[...OLD_PROVINCE_LIST]} onChange={(oldProvince) => set({ oldProvince, oldDistrict: '', oldWard: '' })} error={provinceError} />
      <Pick variant={variant} className={cellClassName} label="Quận/Huyện" placeholder={value.oldProvince && !districts.length ? 'Chưa có trong bản demo' : 'Chọn quận/huyện'} disabled={!districts.length} value={value.oldDistrict} options={districts} onChange={(oldDistrict) => set({ oldDistrict, oldWard: '' })} />
      <Pick variant={variant} className={cellClassName} label="Phường/Xã (cũ)" placeholder="Chọn phường/xã" disabled={!value.oldDistrict} value={value.oldWard} options={oldWardsOf(value.oldProvince, value.oldDistrict)} onChange={(oldWard) => set({ oldWard })} />
    </>
  )
}

/** Dòng gợi ý địa chỉ mới khi nhập theo địa chỉ cũ: tự đính kèm, phường bị chia thì cho chọn */
export function AddressSuggestion({ value, onChange, variant, className }: { value: AddressValue; onChange: (v: AddressValue) => void; variant: Variant; className?: string }) {
  if (value.mode !== 'old' || !value.oldProvince) return null
  const c = convertOld({ province: value.oldProvince, district: value.oldDistrict, ward: value.oldWard })
  if (!c) return null
  const hasOldWards = oldDistrictsOf(value.oldProvince).length > 0
  const newWards = newWardsOf(c.province)
  const full = [value.ward, c.province].filter(Boolean).join(', ')
  return (
    <div role="status" aria-live="polite" className={cn('rounded-lg border border-brand-line bg-brand-wash px-3 py-2 text-[12.5px] text-ink-2', className)}>
      <p className="flex flex-wrap items-center gap-x-1.5">
        <Sparkles className="h-3.5 w-3.5 shrink-0 text-brand-ink" aria-hidden />
        <span>Địa chỉ mới:</span>
        <b className="text-ink">{full}</b>
        {c.wards.length === 1 && <span className="text-ink-4">· tự đính kèm, lưu cùng địa chỉ cũ</span>}
      </p>
      {c.wards.length > 1 && (
        <div className="mt-1.5">
          <p className="text-ink-3">
            {value.oldWard} nay thuộc {c.wards.length} phường/xã. Chọn đúng nơi ở:
          </p>
          <div role="radiogroup" aria-label="Phường/xã mới" className="mt-1 flex flex-wrap gap-1.5">
            {c.wards.map((w, i) => (
              <button
                key={w}
                type="button"
                role="radio"
                aria-checked={value.ward === w}
                onClick={() => onChange({ ...value, ward: w })}
                className={cn(
                  'rounded-full border px-2.5 py-0.5 text-[12px] font-medium transition',
                  value.ward === w ? 'border-brand bg-surface text-brand-ink' : 'border-line bg-surface text-ink-3 hover:text-ink',
                )}
              >
                {w}
                {i === 0 && <span className="ml-1 text-ink-4">(gợi ý)</span>}
              </button>
            ))}
          </div>
        </div>
      )}
      {c.wards.length === 0 && hasOldWards && !value.oldWard && <p className="mt-1 text-ink-3">Chọn quận/huyện và phường/xã cũ để app gợi ý phường/xã mới.</p>}
      {c.wards.length === 0 && !hasOldWards && (
        <div className="mt-1.5 max-w-sm">
          {newWards.length ? (
            <Pick variant={variant} label="Phường/Xã mới" placeholder="Chọn phường/xã" value={value.ward} options={newWardsOf(c.province, value.ward)} onChange={(ward) => onChange({ ...value, ward })} />
          ) : (
            <p className="text-ink-3">Bản demo chưa có danh mục phường/xã của tỉnh này, lưu theo tỉnh/thành mới.</p>
          )}
        </div>
      )}
    </div>
  )
}

/** Địa chỉ trên hồ sơ: địa chỉ mới, kèm địa chỉ cũ nếu có; hồ sơ còn lưu kiểu cũ thì gợi ý địa chỉ mới */
export function AddressText({ patient }: { patient: { address: string; province?: string; ward?: string; oldAddress?: OldAddress } }) {
  const legacy = needsNewAddress(patient)
  const hint = legacy ? addressFromStored(patient) : null
  return (
    <span>
      {patient.address || <span className="text-ink-4">Chưa cập nhật</span>}
      {patient.oldAddress && <span className="block text-[12px] text-ink-4">Địa chỉ cũ: {formatOldAddress(patient.oldAddress)}</span>}
      {hint?.province && (
        <span className="block text-[12px] text-ink-4">
          Theo đơn vị hành chính cũ. Địa chỉ mới gợi ý: {[hint.ward, hint.province].filter(Boolean).join(', ')} (bấm Chỉnh sửa để cập nhật)
        </span>
      )}
    </span>
  )
}
