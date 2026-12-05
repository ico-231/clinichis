import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it } from 'vitest'
import { EmrPrintDoc } from './EmrPrintDoc'
import { emrDefaults } from './emrData'
import { syncRuntime } from '@/store/catalogSync'
import type { ClinicProfile, Patient, Visit } from '@/store/types'

const visit = { id: 'v1', code: 'YMD202612050000001', date: '2026-12-05', time: '08:00', queueNumber: 1, doctorId: 'd1', status: 'done', paraclinicalOrders: [], payments: [] } as unknown as Visit
const patient = { id: 'p1', code: 'BN000001', fullName: 'NGUYỄN VĂN AN', dob: '2022-06-10', gender: 'male', phone: '0901234567', address: '', createdAt: '2026-01-01T00:00:00Z' } as Patient
const text = () =>
  renderToStaticMarkup(createElement(EmrPrintDoc, { visit, patient, emr: emrDefaults(visit, patient) }))
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')

describe('Bản in bệnh án ngoại trú', () => {
  afterEach(() => syncRuntime())

  it('ghi Sở Y tế theo tỉnh / thành của phòng khám (Thông tin phòng khám), không cố định TP. HCM', () => {
    expect(text()).toContain('Sở Y tế TP. Hồ Chí Minh')
    syncRuntime(undefined, { clinicName: 'Phòng khám Nhi Khoa', address: '12 Láng Hạ', ward: '', province: 'Hà Nội', phone: '' } as unknown as ClinicProfile)
    const t = text()
    expect(t).toContain('Sở Y tế Hà Nội')
    expect(t).not.toContain('TP. HCM')
  })
})
