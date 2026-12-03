import { describe, expect, it } from 'vitest'
import { groupPerformTargets, performChoices } from './clsData'
import type { ParaclinicalOrderItem } from '@/store/types'

const o = (id: string, patch: Partial<ParaclinicalOrderItem> = {}): ParaclinicalOrderItem => ({
  id,
  serviceId: `svc_${id}`,
  providerId: 'lab_internal',
  providerName: 'Lab nội bộ',
  providerAddress: '',
  name: id,
  groupLabel: '',
  category: 'lab',
  unitPrice: 100_000,
  quantity: 1,
  instruction: '',
  ...patch,
})

describe('Trạng thái thực hiện CLS', () => {
  it('đã có kết quả thì chỉ còn "Hoàn thành"', () => {
    expect(performChoices(o('a', { resultStatus: 'has_result', performStatus: 'done' }))).toEqual(['done'])
    expect(performChoices(o('b'))).toContain('cancelled')
  })

  it('huỷ cả phiếu không đụng chỉ định đã làm xong / đã có kết quả / đã huỷ', () => {
    const items = [
      o('pending'),
      o('doing', { performStatus: 'in_progress' }),
      o('done', { performStatus: 'done' }),
      o('result', { performStatus: 'done', resultStatus: 'has_result' }),
      o('void', { performStatus: 'cancelled' }),
    ]
    expect(groupPerformTargets(items, 'cancelled').map((x) => x.id)).toEqual(['pending', 'doing'])
    expect(groupPerformTargets(items, 'no_show').map((x) => x.id)).toEqual(['pending', 'doing'])
    // Về "Chờ thực hiện": không kéo chỉ định đã có kết quả về
    expect(groupPerformTargets(items, 'pending').map((x) => x.id)).toEqual(['doing', 'done'])
    expect(groupPerformTargets(items, 'done').map((x) => x.id)).toEqual(['pending', 'doing'])
  })
})
