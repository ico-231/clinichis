import { useMemo } from 'react'
import { useVisitRows } from '@/store/selectors'
import { isOrderCharged, paidLineKeys } from '@/store/billing'
import { providerById } from '@/store/paraclinicalCatalog'
import type { ParaclinicalOrderItem, Patient, PerformStatus, Visit } from '@/store/types'

type Tone = 'orange' | 'blue' | 'green' | 'gray' | 'red'

export const PERFORM_STATUS: Record<PerformStatus, { label: string; tone: Tone }> = {
  pending: { label: 'Chờ thực hiện', tone: 'orange' },
  in_progress: { label: 'Đang thực hiện', tone: 'blue' },
  done: { label: 'Hoàn thành', tone: 'green' },
  cancelled: { label: 'Đã huỷ', tone: 'gray' },
  no_show: { label: 'NB không đến', tone: 'gray' },
}

export type ResultFilter = 'waiting' | 'has_result' | 'none' | 'processing'
export const RESULT_FILTER_LABEL: Record<ResultFilter, string> = {
  waiting: 'Chờ kết quả',
  has_result: 'Có kết quả',
  none: 'Không trả kết quả',
  processing: 'Đang xử lý',
}

export const performOf = (o: ParaclinicalOrderItem): PerformStatus => o.performStatus ?? 'pending'

/** Trạng thái trả kết quả của một chỉ định (dùng cho bộ lọc) */
export function resultStateOf(o: ParaclinicalOrderItem): ResultFilter {
  if (o.resultStatus === 'has_result') return 'has_result'
  if (performOf(o) === 'cancelled' || performOf(o) === 'no_show') return 'none'
  if (performOf(o) === 'in_progress') return 'processing'
  return 'waiting'
}

/** Trạng thái thực hiện chọn được cho một chỉ định: đã có kết quả thì chỉ còn "Hoàn thành" */
export const performChoices = (o: ParaclinicalOrderItem): PerformStatus[] =>
  o.resultStatus === 'has_result' ? ['done'] : (Object.keys(PERFORM_STATUS) as PerformStatus[])

/** Trạng thái đổi theo cả phiếu sẽ bỏ qua (không ghi đè) chỉ định này */
const isVoidTarget = (to: PerformStatus) => to === 'cancelled' || to === 'no_show'

/**
 * Chỉ định đổi theo khi đổi trạng thái cả phiếu: bỏ chỉ định đã huỷ, đã ở trạng thái đích, đã có kết quả;
 * huỷ / NB không đến thì không đụng chỉ định đã làm xong.
 */
export const groupPerformTargets = (items: ParaclinicalOrderItem[], to: PerformStatus) =>
  items.filter((o) => {
    const cur = performOf(o)
    if (cur === 'cancelled' || cur === to || !performChoices(o).includes(to)) return false
    return !(isVoidTarget(to) && cur === 'done')
  })

/** Gộp trạng thái thực hiện của cả phiếu */
export function groupPerform(items: ParaclinicalOrderItem[]): PerformStatus {
  const st = items.map(performOf)
  const active = st.filter((s) => s !== 'cancelled' && s !== 'no_show')
  if (!active.length) return st.includes('no_show') ? 'no_show' : 'cancelled'
  if (active.every((s) => s === 'done')) return 'done'
  if (active.some((s) => s === 'in_progress' || s === 'done')) return 'in_progress'
  return 'pending'
}

/** Một phiếu chỉ định = các chỉ định cùng lượt khám, cùng loại, cùng nơi thực hiện */
export interface OrderGroup {
  key: string
  code: string
  visit: Visit
  patient: Patient
  providerId: string
  providerName: string
  providerAddress: string
  internal: boolean
  items: ParaclinicalOrderItem[]
  /** Tổng tiền các chỉ định còn tính phí (bỏ chỉ định huỷ / NB không đến chưa thu) */
  total: number
  /** Có chỉ định nào tính phí không (phiếu toàn chỉ định huỷ / NB không đến thì "Không tính tiền") */
  charged: boolean
  /** Mọi chỉ định tính phí đều đã thu */
  paid: boolean
  perform: PerformStatus
  sentAt: string
}

/** Gom chỉ định đã gửi thành phiếu chỉ định (mỗi lượt khám × loại × nơi thực hiện), mới nhất trước */
export function buildOrderGroups(rows: { visit: Visit; patient: Patient }[], category: 'imaging' | 'lab'): OrderGroup[] {
  const groups: OrderGroup[] = []
  for (const { visit, patient } of rows) {
    if (visit.status === 'cancelled') continue
    const sent = (visit.paraclinicalOrders ?? []).filter((o) => o.category === category && o.sentAt)
    if (!sent.length) continue
    const paidKeys = paidLineKeys(visit)
    // Số thứ tự phiếu đánh chung cho mọi loại CLS của lượt (theo thứ tự chỉ định) ⇒ phiếu xét nghiệm và phiếu CĐHA
    // của cùng lượt không trùng mã (trước đây cả hai cùng là I…07, trùng nhau trong Báo cáo CLS)
    const sheetKeys = [...new Set((visit.paraclinicalOrders ?? []).filter((o) => o.sentAt).map((o) => `${o.category}:${o.providerId}`))]
    const byProvider = new Map<string, ParaclinicalOrderItem[]>()
    sent.forEach((o) => byProvider.set(o.providerId, [...(byProvider.get(o.providerId) ?? []), o]))
    ;[...byProvider.entries()].forEach(([providerId, items]) => {
      const i = Math.max(0, sheetKeys.indexOf(`${category}:${providerId}`))
      const p = providerById(providerId)
      const charged = items.filter((o) => isOrderCharged(o, visit.payments))
      groups.push({
        key: `${visit.id}:${category}:${providerId}`,
        code: `I${visit.code.slice(3)}${i > 0 ? `-${i + 1}` : ''}`,
        visit,
        patient,
        providerId,
        providerName: items[0].providerName,
        providerAddress: items[0].providerAddress,
        internal: Boolean(p?.isInternal),
        items,
        total: charged.reduce((s, o) => s + o.unitPrice * o.quantity, 0),
        charged: charged.length > 0,
        paid: charged.length > 0 && charged.every((o) => paidKeys.has(`paraclinical:${o.id}`)),
        perform: groupPerform(items),
        sentAt: items.map((o) => o.sentAt!).sort()[0],
      })
    })
  }
  return groups.sort((a, b) => b.sentAt.localeCompare(a.sentAt))
}

/** Nhãn thanh toán của phiếu chỉ định */
export const groupPayLabel = (g: Pick<OrderGroup, 'charged' | 'paid'>) => (!g.charged ? 'Không tính tiền' : g.paid ? 'Đã thanh toán' : 'Chưa thanh toán')

export function useOrderGroups(category: 'imaging' | 'lab') {
  const rows = useVisitRows()
  return useMemo(() => buildOrderGroups(rows, category), [rows, category])
}
