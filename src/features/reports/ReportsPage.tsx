import { useMemo, useState, type ReactNode } from 'react'
import { RowToggle } from '@/components/ui/RowToggle'
import { Download, Info, MoreHorizontal, Printer, Receipt, RotateCw, Search, Upload } from 'lucide-react'
import { PageHeader } from '@/components/layout/PageHeader'
import { Button } from '@/components/ui/Button'
import { DateRangePicker, presetRange, rangeLabel, type DateRange } from '@/components/ui/DateRangePicker'
import { DropdownMenu, MenuItem } from '@/components/ui/DropdownMenu'
import { EmptyState } from '@/components/ui/EmptyState'
import { Pagination } from '@/components/ui/Pagination'
import { Select } from '@/components/ui/Select'
import { DatePicker } from '@/components/ui/DatePicker'
import { TextField } from '@/components/ui/Field'
import { useToast } from '@/components/ui/Toast'
import { Donut, HBars, MiniArea, SERIES, StackedBarLine, CATEGORICAL } from '@/components/charts/Charts'
import { useClinicState } from '@/store/ClinicStore'
import { useVisitRows } from '@/store/selectors'
import { DOCTORS, doctorLabel, GENDER_LABEL, PAYMENT_METHOD_LABEL, serviceById, SOURCE_LABEL } from '@/store/catalog'
import { clsCharge, receiptRefund } from '@/store/billing'
import { ICD10 } from '@/store/icd10'
import { addDays, ageLabel, formatDateTimeVN, formatDateVN, todayISO } from '@/lib/date'
import { formatDecimal, formatMoney, formatNumber, formatPhone, normalizeText } from '@/lib/format'
import { downloadText } from '@/lib/csv'
import { cn } from '@/lib/cn'
import { ReceiptModal } from '../billing/ReceiptModal'
import { LegendRow } from '../dashboard/DashboardPage'
import { AGE_GROUP_LABEL, ageGroupOf, countBy, localDate, dailyAttendance, groupUnpaid, inRange, isAttended, netOf, pctChange, previousRange, revenueEntries, unpaidReportLines, type AgeGroup } from './reportData'
import { useExport } from './useExport'
import type { PaymentMethod, Visit, VisitSource } from '@/store/types'

type ReportKey = 'overview' | 'sales' | 'icd' | 'unpaid' | 'reconcile' | 'invoices' | 'newExam' | 'exam' | 'book' | 'downloads'

const MENU: { key: ReportKey; label: string; ready: boolean }[] = [
  { key: 'overview', label: 'Báo cáo tổng quan', ready: true },
  { key: 'sales', label: 'Doanh thu bán hàng', ready: true },
  { key: 'icd', label: 'Chẩn đoán ICD', ready: true },
  { key: 'unpaid', label: 'Dịch vụ chưa thu', ready: true },
  { key: 'reconcile', label: 'Đối soát thanh toán', ready: true },
  { key: 'invoices', label: 'Hoá đơn phòng khám', ready: true },
  { key: 'newExam', label: 'Báo cáo khám mới', ready: true },
  { key: 'exam', label: 'Báo cáo khám bệnh', ready: true },
  { key: 'book', label: 'Sổ khám bệnh', ready: true },
  { key: 'downloads', label: 'Lịch sử tải về', ready: true },
]

/** Quản lý › Báo cáo (ảnh 133–153) */
export function ReportsPage() {
  const [key, setKey] = useState<ReportKey>('overview')
  const item = MENU.find((m) => m.key === key)!
  return (
    <div className="flex h-full flex-col bg-canvas">
      <PageHeader title={item.label} />
      <div className="mx-auto flex min-h-0 w-full max-w-[1920px] flex-1 gap-4 overflow-hidden px-4 sm:px-6 2xl:px-8 pt-1 pb-4 max-md:flex-col">
        {/* Màn hẹp: danh mục thành thanh tab cuộn ngang phía trên */}
        <nav
          className="thin-scroll shrink-0 rounded-lg border border-line bg-surface p-2 text-[13px] max-md:flex max-md:gap-1 max-md:overflow-x-auto md:w-[210px] md:space-y-0.5"
          aria-label="Danh mục báo cáo"
        >
          {MENU.map((m) => (
            <button
              key={m.key}
              type="button"
              onClick={() => setKey(m.key)}
              className={cn(
                'rounded-md px-3 py-2 text-left transition-colors max-md:shrink-0 max-md:whitespace-nowrap md:w-full',
                key === m.key ? 'bg-brand-soft font-semibold text-brand-ink' : 'font-medium text-ink-2 hover:bg-canvas hover:text-ink',
              )}
            >
              {m.label}
            </button>
          ))}
        </nav>
        <div className="thin-scroll min-w-0 flex-1 overflow-y-auto pr-0.5">
          {key === 'overview' && <OverviewReport />}
          {key === 'sales' && <SalesReport />}
          {key === 'icd' && <IcdReport />}
          {key === 'unpaid' && <UnpaidReport />}
          {key === 'reconcile' && <ReconcileReport />}
          {key === 'invoices' && <InvoicesReport />}
          {key === 'newExam' && <NewExamReport />}
          {key === 'exam' && <ExamReport />}
          {key === 'book' && <ExamBook />}
          {key === 'downloads' && <DownloadHistory />}
          {!item.ready && (
            <div className="flex h-full items-center justify-center rounded-lg border border-line bg-surface">
              <EmptyState title={`${item.label} chưa có trong bản demo`} description="Các báo cáo khác ở danh sách bên trái đã dùng được." />
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Khung dùng chung                                                    */
/* ------------------------------------------------------------------ */

function Card({ title, right, children, className }: { title?: ReactNode; right?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div className={cn('rounded-lg border border-line bg-surface p-4', className)}>
      {(title || right) && (
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <p className="text-[14.5px] font-bold text-ink">{title}</p>
          {right}
        </div>
      )}
      {children}
    </div>
  )
}

function Stat({ label, value, hint, accent }: { label: string; value: ReactNode; hint?: string; accent?: string }) {
  return (
    <div className="rounded-lg border border-line bg-surface px-4 py-3.5">
      <p className="flex items-center gap-1.5 text-[12.5px] font-medium text-ink-3">
        {label}
        {hint && <Info className="h-3.5 w-3.5 text-ink-4" aria-label={hint} />}
      </p>
      <p className={cn('mt-1 text-[21px] font-extrabold tracking-[-0.02em] tabular-nums', accent ?? 'text-ink')}>{value}</p>
    </div>
  )
}

/** `right`: thứ tự các cột số / tiền — tiêu đề căn phải cho thẳng hàng với số bên dưới */
function Table({ head, children, minWidth = 760, right = [] }: { head: ReactNode[]; children: ReactNode; minWidth?: number; right?: number[] }) {
  return (
    <div className="thin-scroll overflow-x-auto rounded-md border border-line bg-surface">
      <table className="w-full text-[13px]" style={{ minWidth }}>
        <thead className="border-b border-line bg-subtle text-[12.5px] font-semibold text-ink-3">
          <tr>
            {head.map((h, i) => (
              <th key={i} className={cn('px-3 py-2.5 font-semibold whitespace-nowrap', right.includes(i) ? 'text-right' : 'text-left')}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  )
}

const td = 'border-t border-line-soft px-3 py-2.5'
const tdR = cn(td, 'text-right tabular-nums')

function Toolbar({ children }: { children: ReactNode }) {
  return <div className="mb-3 flex flex-wrap items-end gap-2 pt-2">{children}</div>
}

/** Ô ngày của kỳ báo cáo: "Từ ngày" không sau "Đến ngày" (như Lễ tân / Lịch hẹn) */
function DateBox({ label, value, onChange, min, max }: { label: string; value: string; onChange: (v: string) => void; min?: string; max?: string }) {
  return <DatePicker label={label} value={value} min={min} max={max} onChange={onChange} className="w-[160px]" />
}

function ExportBtn({ onClick, label = 'Xuất Excel' }: { onClick: () => void; label?: string }) {
  return (
    <Button variant={label === 'Xuất Excel' ? 'primary' : 'outline'} leftIcon={label === 'Xuất Excel' ? <Upload className="h-3.5 w-3.5" /> : <Download className="h-3.5 w-3.5" />} onClick={onClick} className="ml-auto">
      {label}
    </Button>
  )
}

/* ------------------------------------------------------------------ */
/* Báo cáo tổng quan (133–136)                                         */
/* ------------------------------------------------------------------ */

function OverviewReport() {
  const { visits, patients } = useClinicState()
  const [range, setRange] = useState<DateRange>(() => presetRange('30d'))
  const [freqMonths, setFreqMonths] = useState<'3' | '6' | '12'>('6')
  const d = useMemo(() => {
    const att = visits.filter((v) => isAttended(v) && inRange(v.date, range.from, range.to))
    const byId = new Map(patients.map((p) => [p.id, p]))
    const pids = [...new Set(att.map((v) => v.patientId))]
    const pts = pids.map((id) => byId.get(id)!).filter(Boolean)
    const newIds = new Set(att.filter((v) => v.patientType === 'new').map((v) => v.patientId))
    const allRev = revenueEntries(visits)
    const rev = allRev.filter((e) => inRange(e.date, range.from, range.to))
    const revenue = rev.reduce((s, e) => s + netOf(e), 0)
    const prev = previousRange(range.from, range.to)
    const prevAtt = visits.filter((v) => isAttended(v) && inRange(v.date, prev.from, prev.to))
    const prevPts = new Set(prevAtt.map((v) => v.patientId)).size
    const prevRev = allRev.filter((e) => inRange(e.date, prev.from, prev.to)).reduce((s, e) => s + netOf(e), 0)
    const months = Number(freqMonths)
    const monthly = Array.from({ length: months }, (_, i) => {
      const dt = new Date(range.to)
      dt.setDate(1)
      dt.setMonth(dt.getMonth() - (months - 1 - i))
      const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`
      return visits.filter((v) => isAttended(v) && v.date.startsWith(key)).length
    })
    const groups = (Object.keys(AGE_GROUP_LABEL) as AgeGroup[]).map((g) => ({ g, value: pts.filter((p) => ageGroupOf(p, range.to) === g).length }))
    return {
      series: dailyAttendance(visits, range.from, range.to),
      total: pts.length,
      newCount: pts.filter((p) => newIds.has(p.id)).length,
      oldCount: pts.filter((p) => !newIds.has(p.id)).length,
      avgVisits: pts.length ? att.length / pts.length : 0,
      prevAvgVisits: prevPts ? prevAtt.length / prevPts : 0,
      avgSpend: pts.length ? revenue / pts.length : 0,
      prevAvgSpend: prevPts ? prevRev / prevPts : 0,
      monthly,
      male: pts.filter((p) => p.gender === 'male').length,
      female: pts.filter((p) => p.gender === 'female').length,
      groups,
      cls: countBy(att.flatMap((v) => (v.paraclinicalOrders ?? []).filter((o) => o.sentAt)), (o) => o.name).slice(0, 6),
      drugs: countBy(att.flatMap((v) => v.exam?.prescription ?? []), (i) => i.name).slice(0, 6),
    }
  }, [visits, patients, range, freqMonths])

  const change = (cur: number, prev: number) => {
    // Kỳ trước không có số liệu thì không so sánh được (tránh "▲ 100%" gây hiểu nhầm)
    if (!prev) return <span className="text-[11.5px] text-ink-4">Kỳ trước chưa có số liệu</span>
    const p = pctChange(cur, prev)
    return <span className={cn('text-[11.5px] font-medium tabular-nums', p >= 0 ? 'text-brand-ink' : 'text-accent-ink')}>{p >= 0 ? '▲' : '▼'} {Math.abs(p)}% so với cùng kỳ</span>
  }

  return (
    <div className="space-y-3.5">
      <div className="flex justify-end">
        <DateRangePicker value={range} onChange={setRange} />
      </div>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {(
          [
            ['Tổng người bệnh', d.total, 'var(--chart-info)', d.series.map((x) => x.old + x.new)],
            ['Khách hàng mới', d.newCount, 'var(--chart-new)', d.series.map((x) => x.new)],
            ['Khách hàng cũ', d.oldCount, 'var(--chart-visits)', d.series.map((x) => x.old)],
          ] as const
        ).map(([t, v, c, vals]) => (
          <Card key={t} title={t} right={<b className="text-[18px] font-extrabold text-ink tabular-nums">{formatNumber(v)}</b>}>
            <MiniArea values={[...vals]} color={c} label={`${t} theo ngày`} />
          </Card>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-[1.6fr_1fr]">
        <Card title="Lượt người bệnh đến khám">
          <StackedBarLine data={d.series} />
          <div className="mt-2">
            <LegendRow />
          </div>
        </Card>
        <Card title="Tỉ lệ khách mới/cũ">
          <Donut
            label="Tỉ lệ người bệnh mới và cũ"
            slices={[
              { label: 'Người bệnh mới', value: d.newCount, color: SERIES.new },
              { label: 'Người bệnh cũ', value: d.oldCount, color: SERIES.old },
            ]}
          />
        </Card>
      </div>
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-[1.4fr_1fr_1fr]">
        <Card
          title="Tần suất & tỉ lệ giữ khách"
          right={
            <select value={freqMonths} onChange={(e) => setFreqMonths(e.target.value as '3' | '6' | '12')} className="h-8 rounded-md border border-line-strong bg-surface px-2.5 text-[12.5px] font-medium text-ink outline-none focus:border-brand" aria-label="Khoảng thời gian">
              <option value="3">3 tháng</option>
              <option value="6">6 tháng</option>
              <option value="12">12 tháng</option>
            </select>
          }
        >
          <div className="grid grid-cols-2 gap-3 text-[12.5px]">
            <div>
              <p className="text-ink-3">Số lần khám trung bình</p>
              <p className="text-[18px] font-bold text-ink tabular-nums">
                {formatDecimal(d.avgVisits.toFixed(2))} <span className="text-[12px] font-medium text-brand-ink">lần/người bệnh</span>
              </p>
              {change(d.avgVisits, d.prevAvgVisits)}
            </div>
            <div>
              <p className="text-ink-3">Số tiền chi trả trung bình</p>
              <p className="text-[18px] font-bold text-ink tabular-nums">{formatNumber(Math.round(d.avgSpend))}</p>
              {change(d.avgSpend, d.prevAvgSpend)}
            </div>
          </div>
          <MiniArea values={d.monthly} color={SERIES.visits} label="Lượt khám theo tháng" />
        </Card>
        <Card title="Giới tính">
          <Donut
            size={150}
            label="Tỉ lệ người bệnh theo giới tính"
            slices={[
              { label: 'Nam', value: d.male, color: CATEGORICAL[0] },
              { label: 'Nữ', value: d.female, color: CATEGORICAL[4] },
            ]}
          />
        </Card>
        <Card title="Độ tuổi">
          <Donut size={150} label="Tỉ lệ người bệnh theo độ tuổi" slices={d.groups.map((g, i) => ({ label: AGE_GROUP_LABEL[g.g], value: g.value, color: CATEGORICAL[i] }))} />
        </Card>
      </div>
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        <Card title="Các loại CLS phổ biến">
          <HBars items={d.cls} />
        </Card>
        <Card title="Các loại thuốc phổ biến được kê">
          <HBars items={d.drugs} color={SERIES.new} />
        </Card>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Doanh thu bán hàng (135, 137–140)                                   */
/* ------------------------------------------------------------------ */

function SalesReport() {
  const { visits } = useClinicState()
  const exportCsv = useExport()
  const [range, setRange] = useState<DateRange>(() => presetRange('30d'))
  const [method, setMethod] = useState<'all' | PaymentMethod>('all')
  const [open, setOpen] = useState<string | null>(null)
  const rows = useMemo(() => {
    const rev = revenueEntries(visits).filter((e) => inRange(e.date, range.from, range.to) && (method === 'all' || e.method === method))
    const byDay = new Map<string, typeof rev>()
    rev.forEach((e) => byDay.set(e.date, [...(byDay.get(e.date) ?? []), e]))
    return [...byDay.entries()]
      .sort((a, b) => b[0].localeCompare(a[0]))
      .map(([date, list]) => {
        const gross = list.filter((e) => e.kind === 'payment').reduce((s, e) => s + e.amount + e.discount, 0)
        const discount = list.reduce((s, e) => s + (e.kind === 'payment' ? e.discount : 0), 0)
        const refund = list.filter((e) => e.kind === 'refund').reduce((s, e) => s + e.amount, 0)
        return { date, list, count: list.filter((e) => e.kind === 'payment').length, gross, discount, refund, net: gross - discount - refund }
      })
  }, [visits, range, method])
  const sum = (k: 'count' | 'gross' | 'discount' | 'net') => rows.reduce((s, r) => s + r[k], 0)

  return (
    <>
      <Toolbar>
        <div>
          <span className="mb-1 block text-[11.5px] font-medium text-ink-3">Loại kỳ báo cáo</span>
          <DateRangePicker value={range} onChange={setRange} />
        </div>
        <Select label="Phạm vi doanh thu" value="clinic" options={[{ value: 'clinic', label: 'Phòng khám' }]} onChange={() => {}} className="w-[150px]" />
        <Select
          label="Phương thức thanh toán"
          value={method}
          options={[{ value: 'all', label: 'Tất cả' }, ...(Object.keys(PAYMENT_METHOD_LABEL) as PaymentMethod[]).map((m) => ({ value: m, label: PAYMENT_METHOD_LABEL[m] }))]}
          onChange={setMethod}
          className="w-[170px]"
        />
        <ExportBtn
          onClick={() =>
            exportCsv({
              report: 'Doanh thu bán hàng',
              rangeLabel: `${formatDateVN(range.from)} - ${formatDateVN(range.to)}`,
              filename: `doanh-thu-${range.from}-${range.to}`,
              header: ['Ngày', 'Số đơn bán', 'Doanh thu gốc', 'Giảm giá', 'Hoàn tiền', 'Doanh thu thuần'],
              rows: rows.map((r) => [formatDateVN(r.date), r.count, r.gross, r.discount, r.refund, r.net]),
            })
          }
        />
      </Toolbar>
      <div className="mb-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Tổng số đơn bán" value={formatNumber(sum('count'))} hint="Số phiếu thu trong kỳ" />
        <Stat label="Doanh thu gốc" value={formatMoney(sum('gross'))} hint="Trước giảm giá" />
        <Stat label="Giảm giá" value={formatMoney(sum('discount'))} accent="text-accent-ink" />
        <Stat label="Doanh thu thuần" value={formatMoney(sum('net'))} accent="text-brand-ink" hint="Sau giảm giá và hoàn tiền" />
      </div>
      <Card title="Doanh thu theo ngày">
        <Table head={['', 'Thời gian', 'Số đơn bán', 'Phòng khám', 'Doanh thu gốc', 'Giảm giá', 'Hoàn tiền', 'Doanh thu thuần']} right={[2, 3, 4, 5, 6, 7]}>
          {rows.length === 0 && (
            <tr>
              <td colSpan={8}>
                <EmptyState />
              </td>
            </tr>
          )}
          {rows.map((r) => (
            <FragmentRows key={r.date}>
              <tr className="cursor-pointer transition-colors hover:bg-brand-wash" onClick={() => setOpen(open === r.date ? null : r.date)}>
                <td className={td}>
                  <RowToggle open={open === r.date} onToggle={() => setOpen(open === r.date ? null : r.date)} label={`chi tiết ngày ${formatDateVN(r.date)}`} />
                </td>
                <td className={cn(td, 'font-medium text-ink tabular-nums')}>{formatDateVN(r.date)}</td>
                <td className={tdR}>{r.count}</td>
                <td className={tdR}>{formatNumber(r.gross)}</td>
                <td className={tdR}>{formatNumber(r.gross)}</td>
                <td className={cn(tdR, 'font-medium text-accent-ink')}>{formatNumber(r.discount)}</td>
                <td className={tdR}>{formatNumber(r.refund)}</td>
                <td className={cn(tdR, 'font-semibold text-brand-ink')}>{formatNumber(r.net)}</td>
              </tr>
              {open === r.date &&
                r.list.map((e, i) => (
                  <tr key={i} className="bg-canvas text-[12.5px]">
                    <td className={td} />
                    <td className={cn(td, 'font-medium text-ink tabular-nums')} colSpan={2}>
                      {e.code ?? '—'} · {e.visit.code}
                    </td>
                    <td className={cn(td, 'text-ink-3')} colSpan={2}>
                      {/* Phiếu hoàn ghi cả hình thức hoàn (tiền mặt / chuyển khoản) để thu ngân đối soát quỹ */}
                      {e.kind === 'refund' ? `Hoàn tiền (${PAYMENT_METHOD_LABEL[e.method]})` : PAYMENT_METHOD_LABEL[e.method]} · {formatDateTimeVN(e.at)}
                    </td>
                    <td className={tdR}>{formatNumber(e.discount)}</td>
                    <td className={tdR}>{e.kind === 'refund' ? formatNumber(e.amount) : 0}</td>
                    <td className={cn(tdR, 'font-medium text-ink')}>{formatNumber(netOf(e))}</td>
                  </tr>
                ))}
            </FragmentRows>
          ))}
          {rows.length > 0 && (
            <tr className="bg-canvas/70 font-semibold">
              <td className={td} />
              <td className={td}>Tổng cộng</td>
              <td className={tdR}>{sum('count')}</td>
              <td className={tdR}>{formatNumber(sum('gross'))}</td>
              <td className={tdR}>{formatNumber(sum('gross'))}</td>
              <td className={cn(tdR, 'text-accent-ink')}>{formatNumber(sum('discount'))}</td>
              <td className={tdR}>{formatNumber(rows.reduce((s, r) => s + r.refund, 0))}</td>
              <td className={cn(tdR, 'text-brand-ink')}>{formatNumber(sum('net'))}</td>
            </tr>
          )}
        </Table>
      </Card>
    </>
  )
}

/** Nhãn hoàn tiền của một phiếu thu: hoàn hết / hoàn một phần (kèm số) */
const refundLabel = (r: { amount: number; full: boolean }) => (r.full ? 'Đã hoàn tiền' : `Hoàn một phần · ${formatNumber(r.amount)}`)

function FragmentRows({ children }: { children: ReactNode }) {
  return <>{children}</>
}

/* ------------------------------------------------------------------ */
/* Chẩn đoán ICD (141)                                                 */
/* ------------------------------------------------------------------ */

function IcdReport() {
  const { visits } = useClinicState()
  const exportCsv = useExport()
  const [from, setFrom] = useState(() => addDays(todayISO(), -29))
  const [to, setTo] = useState(todayISO)
  const [q, setQ] = useState('')
  const [code, setCode] = useState('all')
  const [kind, setKind] = useState<'all' | 'main' | 'side'>('all')
  const rows = useMemo(() => {
    const list = visits
      .filter((v) => v.status === 'done' && inRange(v.date, from, to))
      .flatMap((v) => (v.exam?.diagnoses ?? []).map((d, i) => ({ d, main: i === 0 })))
      .filter((x) => kind === 'all' || (kind === 'main') === x.main)
      .filter((x) => code === 'all' || x.d.code === code)
      .filter((x) => !q || normalizeText(`${x.d.code} ${x.d.name}`).includes(normalizeText(q)))
    return countBy(list, (x) => (x.d.code ? `${x.d.code} – ${x.d.name}` : x.d.name))
  }, [visits, from, to, q, code, kind])
  return (
    <>
      <Toolbar>
        <DateBox label="Từ ngày" value={from} max={to} onChange={setFrom} />
        <DateBox label="Đến ngày" value={to} min={from} onChange={setTo} />
        <TextField label="Tên chẩn đoán" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm theo tên chẩn đoán" wrapperClassName="w-[220px]" />
        <Select label="ICD-10" value={code} options={[{ value: 'all', label: 'Lọc theo mã ICD' }, ...ICD10.map((d) => ({ value: d.code, label: `${d.code} – ${d.name}` }))]} onChange={setCode} className="w-[200px]" menuMinWidth={360} />
        <Select
          label="Loại chẩn đoán"
          value={kind}
          options={[
            { value: 'all', label: 'Tất cả' },
            { value: 'main', label: 'Bệnh chính' },
            { value: 'side', label: 'Bệnh kèm theo' },
          ]}
          onChange={setKind}
          className="w-[140px]"
        />
        <ExportBtn
          label="Tải về"
          onClick={() =>
            exportCsv({
              report: 'Chẩn đoán ICD',
              rangeLabel: `${formatDateVN(from)} - ${formatDateVN(to)}`,
              filename: `chan-doan-icd-${from}-${to}`,
              header: ['#', 'Tên chẩn đoán', 'Số lượng'],
              rows: rows.map((r, i) => [i + 1, r.label, r.value]),
            })
          }
        />
      </Toolbar>
      <Table head={['#', 'Tên chẩn đoán', 'Số lượng']} minWidth={600} right={[2]}>
        {rows.length === 0 && (
          <tr>
            <td colSpan={3}>
              <EmptyState />
            </td>
          </tr>
        )}
        {rows.map((r, i) => (
          <tr key={r.label}>
            <td className={td}>{i + 1}</td>
            <td className={td}>{r.label}</td>
            <td className={tdR}>{r.value}</td>
          </tr>
        ))}
      </Table>
    </>
  )
}

/* ------------------------------------------------------------------ */
/* Dịch vụ chưa thu (142)                                              */
/* ------------------------------------------------------------------ */

function UnpaidReport() {
  const rows = useVisitRows()
  const exportCsv = useExport()
  const [from, setFrom] = useState(() => addDays(todayISO(), -6))
  const [to, setTo] = useState(todayISO)
  const [doctor, setDoctor] = useState('all')
  const items = useMemo(
    () =>
      rows
        .filter(({ visit: v }) => isAttended(v) && inRange(v.date, from, to) && (doctor === 'all' || v.doctorId === doctor))
        .flatMap(({ visit, patient }) => unpaidReportLines(visit).map((l) => ({ visit, patient, line: l }))),
    [rows, from, to, doctor],
  )
  const groups = useMemo(() => groupUnpaid(items), [items])
  const total = groups.reduce((s, d) => s + d.total, 0)
  const patientCount = new Set(items.map((x) => x.patient.id)).size
  return (
    <>
      <Toolbar>
        <DateBox label="Từ ngày" value={from} max={to} onChange={setFrom} />
        <DateBox label="Đến ngày" value={to} min={from} onChange={setTo} />
        <Select label="Bác sĩ" value={doctor} options={[{ value: 'all', label: 'Tất cả' }, ...DOCTORS.map((d) => ({ value: d.id, label: `${d.title} ${d.name}` }))]} onChange={setDoctor} className="w-[200px]" />
        <ExportBtn
          label="Tải về"
          onClick={() =>
            exportCsv({
              report: 'Dịch vụ chưa thu',
              rangeLabel: `${formatDateVN(from)} - ${formatDateVN(to)}`,
              filename: `dich-vu-chua-thu-${from}-${to}`,
              header: ['Ngày', 'Bác sĩ', 'Người bệnh', 'Mã NB', 'Dịch vụ', 'ĐVT', 'Đơn giá', 'Số lượng', 'Thành tiền'],
              rows: groups.flatMap((d) =>
                d.doctors.flatMap((doc) =>
                  doc.byPatient.flatMap((p) =>
                    p.items.map((x) => [formatDateVN(d.date), doctorLabel(doc.doctorId), x.patient.fullName, x.patient.code, x.line.name, x.line.unit, x.line.unitPrice, x.line.quantity, x.line.unitPrice * x.line.quantity]),
                  ),
                ),
              ),
            })
          }
        />
      </Toolbar>
      <Table head={['#', 'Tên', 'ĐVT', 'Đơn giá', 'Số lượng', 'Thành tiền']} minWidth={700} right={[3, 4, 5]}>
        {groups.length === 0 && (
          <tr>
            <td colSpan={6}>
              <EmptyState title="Không có dịch vụ chưa thu" />
            </td>
          </tr>
        )}
        {groups.map((d) => (
          <FragmentRows key={d.date}>
            <tr className="bg-inverse font-semibold text-on-inverse">
              <td className="px-3 py-2" colSpan={5}>
                – NGÀY: {formatDateVN(d.date)} ({d.patients})
              </td>
              <td className="px-3 py-2 text-right tabular-nums">{formatNumber(d.total)}</td>
            </tr>
            {d.doctors.map((doc) => (
              <FragmentRows key={doc.doctorId}>
                <tr className="bg-subtle font-semibold text-ink">
                  <td className="px-3 py-2 pl-6" colSpan={5}>
                    – BÁC SĨ: {doctorLabel(doc.doctorId).toUpperCase()} ({doc.patients})
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums">{formatNumber(doc.total)}</td>
                </tr>
                {doc.byPatient.map((p) => (
                  <FragmentRows key={p.patient.id}>
                    <tr className="bg-canvas font-semibold text-ink">
                      <td className="px-3 py-2 pl-9" colSpan={5}>
                        – NGƯỜI BỆNH: {p.patient.fullName.toLocaleUpperCase('vi')} ({p.patient.code})
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums">{formatNumber(p.total)}</td>
                    </tr>
                    {p.items.map((x, i) => (
                      <tr key={`${x.visit.id}${x.line.refId}`} className="transition-colors hover:bg-brand-wash">
                        <td className={cn(td, 'text-ink-3 tabular-nums')}>{i + 1}</td>
                        <td className={cn(td, 'font-medium text-ink')}>{x.line.name}</td>
                        <td className={cn(td, 'text-ink-2')}>{x.line.unit}</td>
                        <td className={tdR}>{formatNumber(x.line.unitPrice)}</td>
                        <td className={tdR}>{x.line.quantity}</td>
                        <td className={cn(tdR, 'font-medium text-ink')}>{formatNumber(x.line.unitPrice * x.line.quantity)}</td>
                      </tr>
                    ))}
                  </FragmentRows>
                ))}
              </FragmentRows>
            ))}
          </FragmentRows>
        ))}
        {groups.length > 0 && (
          <tr className="font-semibold">
            <td className={td} colSpan={5}>
              Tổng cộng {patientCount} người bệnh
            </td>
            <td className={tdR}>{formatNumber(total)}</td>
          </tr>
        )}
      </Table>
    </>
  )
}

/* ------------------------------------------------------------------ */
/* Hoá đơn phòng khám (143–148)                                        */
/* ------------------------------------------------------------------ */

function InvoicesReport() {
  const { visits, patients } = useClinicState()
  const exportCsv = useExport()
  const [range, setRange] = useState<DateRange>(() => presetRange('today'))
  const [method, setMethod] = useState<'all' | PaymentMethod>('all')
  const [status, setStatus] = useState<'all' | 'not_issued' | 'issued'>('all')
  const [q, setQ] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [open, setOpen] = useState<{ visitId: string; paymentId: string } | null>(null)
  const byId = useMemo(() => new Map(patients.map((p) => [p.id, p])), [patients])
  const rows = useMemo(
    () =>
      visits
        .flatMap((v) => {
          // Phiếu thu đã hoàn (huỷ lượt): vẫn hiện nhưng đánh dấu — hoàn hết thì gạch số tiền, hoàn một phần thì ghi số đã hoàn
          return v.payments.filter((p) => p.kind === 'payment').map((p) => ({ v, p, refund: receiptRefund(v, p), patient: byId.get(v.patientId) }))
        })
        .filter(({ p }) => inRange(localDate(p.at), range.from, range.to))
        .filter(({ p }) => method === 'all' || p.method === method)
        .filter(({ p }) => status === 'all' || (p.invoice?.status === 'issued' ? 'issued' : 'not_issued') === status)
        .filter(({ v, p, patient }) => !q || normalizeText(`${patient?.fullName} ${p.code} ${v.code}`).includes(normalizeText(q)))
        .sort((a, b) => b.p.at.localeCompare(a.p.at)),
    [visits, byId, range, method, status, q],
  )
  const pageCount = Math.ceil(rows.length / pageSize)
  const pageRows = rows.slice((page - 1) * pageSize, page * pageSize)
  return (
    <>
      <Toolbar>
        <div>
          <span className="mb-1 block text-[11.5px] font-medium text-ink-3">Kỳ</span>
          <DateRangePicker value={range} onChange={(r) => (setRange(r), setPage(1))} />
        </div>
        <Select
          label="Phương thức thanh toán"
          value={method}
          options={[{ value: 'all', label: 'Tất cả' }, ...(Object.keys(PAYMENT_METHOD_LABEL) as PaymentMethod[]).map((m) => ({ value: m, label: PAYMENT_METHOD_LABEL[m] }))]}
          onChange={(v) => (setMethod(v), setPage(1))}
          className="w-[170px]"
        />
        <Select
          label="Trạng thái HĐĐT"
          value={status}
          options={[
            { value: 'all', label: 'Tất cả' },
            { value: 'not_issued', label: 'Chưa phát hành' },
            { value: 'issued', label: 'Đã phát hành' },
          ]}
          onChange={(v) => (setStatus(v), setPage(1))}
          className="w-[150px]"
        />
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-4" />
          <input value={q} onChange={(e) => (setQ(e.target.value), setPage(1))} placeholder="Tìm tên khách hàng, mã hoá đơn" aria-label="Tìm theo tên khách hàng, mã hoá đơn" className="h-9 w-[280px] rounded-md border border-line-strong bg-surface pr-3 pl-9 text-[13.5px] text-ink outline-none transition placeholder:text-ink-4 hover:border-ink-5 focus:border-brand focus:ring-2 focus:ring-brand/15" />
        </div>
        <ExportBtn
          label="Tải về"
          onClick={() =>
            exportCsv({
              report: 'Hoá đơn phòng khám',
              rangeLabel: rangeLabel(range),
              filename: `hoa-don-${range.from}-${range.to}`,
              header: ['Mã hoá đơn', 'Khách hàng', 'Ngày thanh toán', 'PT thanh toán', 'Tổng tiền', 'Trạng thái HĐĐT'],
              rows: rows.map(({ p, refund, patient }) => [
                p.code ?? p.id,
                patient?.fullName ?? '',
                formatDateTimeVN(p.at),
                PAYMENT_METHOD_LABEL[p.method],
                p.amount,
                `${p.invoice?.status === 'issued' ? 'Đã phát hành' : 'Chưa phát hành'}${refund.amount > 0 ? ` · ${refundLabel(refund)} ${formatDateTimeVN(refund.at ?? p.at)}` : ''}`,
              ]),
            })
          }
        />
      </Toolbar>
      <Table head={['#', 'Mã hoá đơn', 'Khách hàng', 'Ngày thanh toán', 'PT thanh toán', 'Tổng tiền', 'Trạng thái HĐĐT', '']} right={[5]}>
        {pageRows.length === 0 && (
          <tr>
            <td colSpan={8}>
              <EmptyState />
            </td>
          </tr>
        )}
        {pageRows.map(({ v, p, refund, patient }, i) => (
          <tr key={p.id} className="transition-colors hover:bg-brand-wash">
            <td className={cn(td, 'text-ink-3 tabular-nums')}>{(page - 1) * pageSize + i + 1}</td>
            <td className={td}>
              <button type="button" onClick={() => setOpen({ visitId: v.id, paymentId: p.id })} className="font-semibold text-info-ink hover:underline tabular-nums">
                {p.code ?? p.id.toUpperCase()}
              </button>
            </td>
            <td className={cn(td, 'font-semibold text-ink uppercase')}>{patient?.fullName}</td>
            <td className={cn(td, 'text-ink-2 tabular-nums')}>{formatDateTimeVN(p.at).split(' ').reverse().join(' ')}</td>
            <td className={cn(td, 'text-ink-2')}>{PAYMENT_METHOD_LABEL[p.method]}</td>
            <td className={cn(tdR, 'font-semibold', refund.full ? 'text-ink-3 line-through' : 'text-ink')}>{formatNumber(p.amount)}</td>
            <td className={td}>
              <span className={cn('inline-block rounded-full px-2.5 py-0.5 text-[11.5px]', p.invoice?.status === 'issued' ? 'bg-ok-soft font-semibold text-ok-ink' : 'bg-subtle font-medium text-ink-3')}>
                {p.invoice?.status === 'issued' ? 'Đã phát hành' : 'Chưa phát hành'}
              </span>
              {refund.amount > 0 && (
                <span className="ml-1.5 inline-block rounded-full bg-danger-soft px-2.5 py-0.5 text-[11.5px] font-medium text-danger-ink" title={`Hoàn ${formatNumber(refund.amount)} lúc ${formatDateTimeVN(refund.at ?? p.at)}`}>
                  {refundLabel(refund)}
                </span>
              )}
            </td>
            <td className={td}>
              <DropdownMenu
                align="end"
                renderTrigger={({ ref, toggle }) => (
                  <button ref={ref} type="button" onClick={toggle} className="rounded-lg p-1.5 text-ink-2 hover:bg-subtle" aria-label={`Thao tác: hoá đơn ${p.code ?? p.id.toUpperCase()}`} title="Thao tác">
                    <MoreHorizontal className="h-4 w-4" />
                  </button>
                )}
              >
                <MenuItem icon={<Receipt className="h-3.5 w-3.5" />} onSelect={() => setOpen({ visitId: v.id, paymentId: p.id })}>
                  Xem chi tiết
                </MenuItem>
                <MenuItem icon={<Printer className="h-3.5 w-3.5" />} onSelect={() => setOpen({ visitId: v.id, paymentId: p.id })}>
                  In phiếu bán hàng
                </MenuItem>
                <MenuItem icon={<Upload className="h-3.5 w-3.5" />} disabled={p.invoice?.status === 'issued'} onSelect={() => setOpen({ visitId: v.id, paymentId: p.id })}>
                  Phát hành hoá đơn điện tử
                </MenuItem>
              </DropdownMenu>
            </td>
          </tr>
        ))}
      </Table>
      <div className="mt-2.5 rounded-md border border-line bg-surface px-4">
        <Pagination page={page} pageCount={pageCount} pageSize={pageSize} total={rows.length} onPageChange={setPage} onPageSizeChange={(n) => (setPageSize(n), setPage(1))} />
      </div>
      {open && <ReceiptModal visitId={open.visitId} paymentId={open.paymentId} onClose={() => setOpen(null)} />}
    </>
  )
}

/* ------------------------------------------------------------------ */
/* Báo cáo khám bệnh (149–150)                                         */
/* ------------------------------------------------------------------ */

function ExamReport() {
  const rows = useVisitRows()
  const exportCsv = useExport()
  const [from, setFrom] = useState(todayISO)
  const [to, setTo] = useState(todayISO)
  const [doctor, setDoctor] = useState('all')
  const [openDay, setOpenDay] = useState<string | null>(null)
  const items = useMemo(
    () =>
      rows
        .filter(({ visit: v }) => v.status === 'done' && inRange(v.date, from, to) && (doctor === 'all' || v.doctorId === doctor))
        .map(({ visit, patient }) => {
          const ck = visit.consultationFee ?? 0
          const cls = clsCharge(visit.paraclinicalOrders, visit.payments)
          const disc = visit.payments.filter((p) => p.kind === 'payment').reduce((s, p) => s + (p.discount ?? 0) + (p.lines ?? []).reduce((a, l) => a + l.discount, 0), 0)
          return { visit, patient, ck, cls, drug: 0, disc, total: ck + cls - disc }
        }),
    [rows, from, to, doctor],
  )
  const days = [...new Set(items.map((i) => i.visit.date))].sort().reverse()
  const sum = (list: typeof items, k: 'ck' | 'cls' | 'drug' | 'disc' | 'total') => list.reduce((s, i) => s + i[k], 0)
  return (
    <>
      <Toolbar>
        <DateBox label="Từ ngày" value={from} max={to} onChange={setFrom} />
        <DateBox label="Đến ngày" value={to} min={from} onChange={setTo} />
        <Select label="Bác sĩ" value={doctor} options={[{ value: 'all', label: 'Tất cả' }, ...DOCTORS.map((d) => ({ value: d.id, label: `${d.title} ${d.name}` }))]} onChange={setDoctor} className="w-[200px]" />
        <ExportBtn
          label="Tải về"
          onClick={() =>
            exportCsv({
              report: 'Báo cáo khám bệnh',
              rangeLabel: `${formatDateVN(from)} - ${formatDateVN(to)}`,
              filename: `bao-cao-kham-benh-${from}-${to}`,
              header: ['Ngày', 'Bác sĩ', 'Người bệnh', 'Chẩn đoán', 'Tiền CK', 'Tiền CLS', 'Tiền thuốc', 'Giảm giá', 'Tổng cộng'],
              rows: items.map((i) => [formatDateVN(i.visit.date), doctorLabel(i.visit.doctorId), i.patient.fullName, (i.visit.exam?.diagnoses ?? []).map((d) => d.code || d.name).join('; '), i.ck, i.cls, i.drug, i.disc, i.total]),
            })
          }
        />
      </Toolbar>
      <Table head={['#', 'Người bệnh', 'Chẩn đoán', 'Tiền CK', 'Tiền CLS', 'Tiền thuốc', 'Giảm giá', 'Tổng cộng']} right={[3, 4, 5, 6, 7]}>
        {days.length === 0 && (
          <tr>
            <td colSpan={8}>
              <EmptyState />
            </td>
          </tr>
        )}
        {days.map((d) => {
          const list = items.filter((i) => i.visit.date === d)
          const byDoc = [...new Set(list.map((i) => i.visit.doctorId))]
          return (
            <FragmentRows key={d}>
              <tr className="cursor-pointer bg-brand-tint font-semibold text-brand-ink transition-colors hover:bg-brand-soft" onClick={() => setOpenDay(openDay === d ? null : d)}>
                <td className="px-3 py-2">
                  <RowToggle open={openDay === d} onToggle={() => setOpenDay(openDay === d ? null : d)} label={`chi tiết ngày ${formatDateVN(d)}`} className="text-brand-ink" />
                </td>
                <td className="px-3 py-2 tabular-nums" colSpan={2}>
                  Ngày: {formatDateVN(d)} ({list.length})
                </td>
                <td className="px-3 py-2 text-right tabular-nums">{formatNumber(sum(list, 'ck'))}</td>
                <td className="px-3 py-2 text-right tabular-nums">{formatNumber(sum(list, 'cls'))}</td>
                <td className="px-3 py-2 text-right tabular-nums">0</td>
                <td className="px-3 py-2 text-right tabular-nums">{formatNumber(sum(list, 'disc'))}</td>
                <td className="px-3 py-2 text-right tabular-nums">{formatNumber(sum(list, 'total'))}</td>
              </tr>
              {openDay === d &&
                byDoc.map((did) => {
                  const dl = list.filter((i) => i.visit.doctorId === did)
                  return (
                    <FragmentRows key={did}>
                      <tr className="bg-canvas font-semibold text-ink">
                        <td />
                        <td className="px-3 py-2" colSpan={2}>
                          Bác sĩ: {doctorLabel(did)} ({dl.length})
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums">{formatNumber(sum(dl, 'ck'))}</td>
                        <td className="px-3 py-2 text-right tabular-nums">{formatNumber(sum(dl, 'cls'))}</td>
                        <td className="px-3 py-2 text-right tabular-nums">0</td>
                        <td className="px-3 py-2 text-right tabular-nums">{formatNumber(sum(dl, 'disc'))}</td>
                        <td className="px-3 py-2 text-right tabular-nums">{formatNumber(sum(dl, 'total'))}</td>
                      </tr>
                      {dl.map((i, n) => (
                        <tr key={i.visit.id}>
                          <td className={td}>{n + 1}</td>
                          <td className={td}>
                            <span className="uppercase">{i.patient.fullName}</span> | {GENDER_LABEL[i.patient.gender]} | {ageLabel(i.patient.dob, d)} ({i.patient.dob.slice(0, 4)})
                          </td>
                          <td className={cn(td, 'max-w-[220px] truncate')}>{(i.visit.exam?.diagnoses ?? []).map((x) => x.code || x.name).join('; ')}</td>
                          <td className={tdR}>{formatNumber(i.ck)}</td>
                          <td className={tdR}>{formatNumber(i.cls)}</td>
                          <td className={tdR}>0</td>
                          <td className={tdR}>{formatNumber(i.disc)}</td>
                          <td className={tdR}>{formatNumber(i.total)}</td>
                        </tr>
                      ))}
                    </FragmentRows>
                  )
                })}
            </FragmentRows>
          )
        })}
        {days.length > 0 && (
          <>
            <tr className="font-semibold">
              <td className={td} colSpan={3}>
                Tổng cộng
              </td>
              <td className={tdR}>{formatNumber(sum(items, 'ck'))}</td>
              <td className={tdR}>{formatNumber(sum(items, 'cls'))}</td>
              <td className={tdR}>0</td>
              <td className={tdR}>{formatNumber(sum(items, 'disc'))}</td>
              <td className={tdR}>{formatNumber(sum(items, 'total'))}</td>
            </tr>
            <tr className="font-semibold">
              <td className={td} colSpan={4}>
                Tổng ngày khám: {days.length}
              </td>
              <td className={cn(td, 'text-right')} colSpan={4}>
                Tổng số người bệnh đã khám: {new Set(items.map((i) => i.patient.id)).size}
              </td>
            </tr>
          </>
        )}
      </Table>
    </>
  )
}

/* ------------------------------------------------------------------ */
/* Sổ khám bệnh (151–152)                                              */
/* ------------------------------------------------------------------ */

function ExamBook() {
  const rows = useVisitRows()
  const exportCsv = useExport()
  const [from, setFrom] = useState(todayISO)
  const [to, setTo] = useState(todayISO)
  const [doctor, setDoctor] = useState('all')
  const items = useMemo(
    () => rows.filter(({ visit: v }) => v.status === 'done' && inRange(v.date, from, to) && (doctor === 'all' || v.doctorId === doctor)).sort((a, b) => `${a.visit.date}${a.visit.time}`.localeCompare(`${b.visit.date}${b.visit.time}`)),
    [rows, from, to, doctor],
  )
  const days = [...new Set(items.map((i) => i.visit.date))]
  const head = ['TT', 'MSBN', 'Họ và tên', 'Điện thoại', 'Tuổi Nam', 'Tuổi Nữ', 'Số thẻ BHYT', 'Địa chỉ', 'Nghề nghiệp', 'Dân tộc', 'Triệu chứng', 'Chẩn đoán', 'Phương pháp điều trị', 'Y, Bs khám bệnh', 'Ghi chú']
  // Bề rộng từng cột: mã / tên / số / tuổi / bác sĩ giữ một dòng; cột chữ dài có bề rộng tối thiểu để dòng không cao vống (bảng cuộn ngang)
  const colCls = [
    'whitespace-nowrap tabular-nums',
    'whitespace-nowrap',
    'whitespace-nowrap',
    'whitespace-nowrap tabular-nums',
    'whitespace-nowrap',
    'whitespace-nowrap',
    'whitespace-nowrap tabular-nums',
    'min-w-[240px]',
    'min-w-[120px]',
    'whitespace-nowrap',
    'min-w-[280px] max-w-[360px]',
    'min-w-[110px] max-w-[200px]',
    'min-w-[300px] max-w-[400px]',
    'whitespace-nowrap',
    'min-w-[170px] max-w-[240px]',
  ]
  const rowOf = ({ visit: v, patient: p }: (typeof items)[number], i: number) => {
    // Bé dưới 24 tháng ghi số tháng (như cột Ngày sinh ở Lễ tân), không ghi "0 tuổi"
    const age = `${ageLabel(p.dob, v.date)} (${p.dob.slice(0, 4)})`
    return [
      i + 1,
      p.code,
      // Sổ ghi tên in hoa như ảnh tham chiếu (hồ sơ cũ lưu chữ thường, hồ sơ mới lưu in hoa)
      p.fullName.toLocaleUpperCase('vi'),
      formatPhone(p.phone),
      p.gender === 'male' ? age : '',
      p.gender === 'female' ? age : '',
      p.insuranceNumber ?? '',
      p.address,
      p.occupation ?? '',
      p.ethnicity ?? '',
      v.symptoms || v.reason,
      (v.exam?.diagnoses ?? []).map((d) => d.code || d.name).join('; '),
      (v.exam?.prescription ?? []).map((x) => `${x.name} (${x.quantity} ${x.quantityUnit}/${x.days} ngày)`).join('; '),
      doctorLabel(v.doctorId),
      v.note,
    ]
  }
  return (
    <>
      <Toolbar>
        <DateBox label="Từ ngày" value={from} max={to} onChange={setFrom} />
        <DateBox label="Đến ngày" value={to} min={from} onChange={setTo} />
        <Select label="Bác sĩ" value={doctor} options={[{ value: 'all', label: 'Tất cả' }, ...DOCTORS.map((d) => ({ value: d.id, label: `${d.title} ${d.name}` }))]} onChange={setDoctor} className="w-[200px]" />
        <ExportBtn
          label="Tải về"
          onClick={() =>
            exportCsv({ report: 'Sổ khám bệnh', rangeLabel: `${formatDateVN(from)} - ${formatDateVN(to)}`, filename: `so-kham-benh-${from}-${to}`, header: head, rows: items.map(rowOf) })
          }
        />
      </Toolbar>
      <Table head={head.map((h, i) => <span key={h}>{h}<span className="block text-[10.5px] font-normal text-ink-4">({i + 1})</span></span>)} minWidth={2200}>
        {days.length === 0 && (
          <tr>
            <td colSpan={head.length}>
              <EmptyState />
            </td>
          </tr>
        )}
        {days.map((d) => {
          const list = items.filter((i) => i.visit.date === d)
          return (
            <FragmentRows key={d}>
              <tr className="bg-canvas font-semibold text-ink">
                <td className="px-3 py-2 tabular-nums" colSpan={head.length}>
                  • Ngày: {formatDateVN(d)} ({new Set(list.map((x) => x.patient.id)).size} người bệnh)
                </td>
              </tr>
              {list.map((x, i) => (
                <tr key={x.visit.id} className="align-top transition-colors hover:bg-brand-wash">
                  {rowOf(x, i).map((c, k) => (
                    <td key={k} className={cn(td, 'text-[12.5px]', colCls[k])}>
                      {c}
                    </td>
                  ))}
                </tr>
              ))}
            </FragmentRows>
          )
        })}
      </Table>
    </>
  )
}

/* ------------------------------------------------------------------ */
/* Lịch sử tải về (153)                                                */
/* ------------------------------------------------------------------ */

function DownloadHistory() {
  const { reportDownloads } = useClinicState()
  const toast = useToast()
  const [from, setFrom] = useState(() => addDays(todayISO(), -7))
  const [to, setTo] = useState(todayISO)
  const [report, setReport] = useState('all')
  const [status, setStatus] = useState('all')
  const [fileType, setFileType] = useState('all')
  const list = (reportDownloads ?? []).filter(
    (d) => inRange(localDate(d.at), from, to) && (report === 'all' || d.report === report) && (status === 'all' || d.status === status) && (fileType === 'all' || d.fileType.toLowerCase() === fileType),
  )
  const reports = [...new Set((reportDownloads ?? []).map((d) => d.report))]
  return (
    <>
      <Toolbar>
        <DateBox label="Từ ngày" value={from} max={to} onChange={setFrom} />
        <DateBox label="Đến ngày" value={to} min={from} onChange={setTo} />
        <Select label="Loại báo cáo" value={report} options={[{ value: 'all', label: 'Tất cả' }, ...reports.map((r) => ({ value: r, label: r }))]} onChange={setReport} className="w-[180px]" />
        <Select label="Trạng thái" value={status} options={[{ value: 'all', label: 'Tất cả' }, { value: 'success', label: 'Thành công' }, { value: 'failed', label: 'Thất bại' }]} onChange={setStatus} className="w-[120px]" />
        <Select label="Loại tập tin" value={fileType} options={[{ value: 'all', label: 'Tất cả' }, { value: 'csv', label: 'Excel (CSV)' }]} onChange={setFileType} className="w-[130px]" />
      </Toolbar>
      <Table head={['#', 'Tên báo cáo', 'Loại tập tin', 'Trạng thái', 'Ngày cập nhật', 'Hành động']} minWidth={700}>
        {list.length === 0 && (
          <tr>
            <td colSpan={6}>
              <EmptyState description="Các báo cáo đã xuất sẽ hiển thị tại đây." />
            </td>
          </tr>
        )}
        {list.map((d, i) => (
          <tr key={d.id} className="transition-colors hover:bg-brand-wash">
            <td className={cn(td, 'text-ink-3 tabular-nums')}>{i + 1}</td>
            <td className={cn(td, 'font-medium text-ink')}>{d.name}</td>
            <td className={td}>
              <span className="inline-block rounded-full bg-brand-soft px-2.5 py-0.5 text-[11.5px] font-semibold text-brand-ink">Excel (CSV)</span>
            </td>
            <td className={td}>
              <span className="inline-block rounded-full bg-brand px-2.5 py-0.5 text-[11.5px] font-semibold text-white">Thành công</span>
            </td>
            <td className={cn(td, 'text-ink-2 tabular-nums')}>{formatDateTimeVN(d.at)}</td>
            <td className={td}>
              <Button
                size="sm"
                variant="outline"
                leftIcon={<RotateCw className="h-3.5 w-3.5" />}
                disabled={!d.content}
                onClick={() => {
                  if (!d.content) return
                  downloadText(d.content, `${d.report}.csv`)
                  toast({ title: 'Đã tải lại báo cáo', tone: 'success' })
                }}
              >
                Tải lại
              </Button>
            </td>
          </tr>
        ))}
      </Table>
    </>
  )
}

/* ------------------------------------------------------------------ */
/* Đối soát thanh toán (thu ngân đối chiếu quỹ tiền mặt + sao kê ngân hàng / cổng thanh toán) */
/* ------------------------------------------------------------------ */

const METHODS: PaymentMethod[] = ['cash', 'transfer', 'card', 'ewallet']

/**
 * Trạng thái đối soát (mô phỏng, suy ra từ ngày thu): tiền mặt khớp khi kết ca; chuyển khoản / thẻ / ví đối chiếu với
 * sao kê vào ngày làm việc hôm sau ⇒ khoản thu hôm nay còn "Chờ đối soát".
 */
const reconciled = (e: { date: string; method: PaymentMethod }, today: string) => e.date < today
const reconcileLabel = (e: { date: string; method: PaymentMethod }, today: string) =>
  reconciled(e, today) ? (e.method === 'cash' ? 'Đã kết ca' : 'Khớp sao kê') : e.method === 'cash' ? 'Chờ kết ca' : 'Chờ đối soát'

function ReconcileReport() {
  const { visits, patients } = useClinicState()
  const exportCsv = useExport()
  const today = todayISO()
  const [range, setRange] = useState<DateRange>(() => presetRange('7d'))
  const [cashier, setCashier] = useState('all')
  const [method, setMethod] = useState<'all' | PaymentMethod>('all')
  const [open, setOpen] = useState<string | null>(null)
  const nameOf = useMemo(() => new Map(patients.map((p) => [p.id, p.fullName])), [patients])
  const all = useMemo(() => revenueEntries(visits).filter((e) => inRange(e.date, range.from, range.to)), [visits, range])
  const cashiers = useMemo(() => [...new Set(all.map((e) => e.cashier).filter((c): c is string => !!c))].sort(), [all])
  const list = all.filter((e) => (cashier === 'all' || e.cashier === cashier) && (method === 'all' || e.method === method)).sort((a, b) => b.at.localeCompare(a.at))
  const signed = (e: (typeof list)[number]) => (e.kind === 'refund' ? -e.amount : e.amount)
  const rows = [...new Set(list.map((e) => e.date))].map((date) => {
    const day = list.filter((e) => e.date === date)
    const by = Object.fromEntries(METHODS.map((m) => [m, day.filter((e) => e.method === m).reduce((s, e) => s + signed(e), 0)])) as Record<PaymentMethod, number>
    return {
      date,
      day,
      by,
      receipts: day.filter((e) => e.kind === 'payment').length,
      refund: day.filter((e) => e.kind === 'refund').reduce((s, e) => s + e.amount, 0),
      net: day.reduce((s, e) => s + signed(e), 0),
      pending: day.filter((e) => !reconciled(e, today) && e.method !== 'cash').length,
      cashOpen: day.some((e) => !reconciled(e, today) && e.method === 'cash'),
    }
  })
  const total = list.reduce((s, e) => s + signed(e), 0)
  const cash = list.filter((e) => e.method === 'cash').reduce((s, e) => s + signed(e), 0)
  const pending = list.filter((e) => !reconciled(e, today) && e.method !== 'cash')

  return (
    <>
      <Toolbar>
        <div>
          <span className="mb-1 block text-[11.5px] font-medium text-ink-3">Kỳ đối soát</span>
          <DateRangePicker value={range} onChange={setRange} />
        </div>
        <Select label="Thu ngân" value={cashier} options={[{ value: 'all', label: 'Tất cả' }, ...cashiers.map((c) => ({ value: c, label: c }))]} onChange={setCashier} className="w-[190px]" />
        <Select
          label="Phương thức thanh toán"
          value={method}
          options={[{ value: 'all', label: 'Tất cả' }, ...METHODS.map((m) => ({ value: m, label: PAYMENT_METHOD_LABEL[m] }))]}
          onChange={setMethod}
          className="w-[170px]"
        />
        <ExportBtn
          onClick={() =>
            exportCsv({
              report: 'Đối soát thanh toán',
              rangeLabel: rangeLabel(range),
              filename: `doi-soat-thanh-toan-${range.from}-${range.to}`,
              header: ['Ngày', 'Mã phiếu', 'Mã khám', 'Người bệnh', 'Loại', 'Phương thức', 'Thu ngân', 'Thời điểm', 'Số tiền', 'Trạng thái đối soát'],
              rows: list.map((e) => [formatDateVN(e.date), e.code ?? '', e.visit.code, nameOf.get(e.visit.patientId) ?? '', e.kind === 'refund' ? 'Hoàn tiền' : 'Thu tiền', PAYMENT_METHOD_LABEL[e.method], e.cashier ?? '', formatDateTimeVN(e.at), signed(e), reconcileLabel(e, today)]),
            })
          }
        />
      </Toolbar>
      <div className="mb-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Thực thu trong kỳ" value={formatMoney(total)} accent="text-brand-ink" hint="Đã trừ hoàn tiền" />
        <Stat label="Tiền mặt (quỹ)" value={formatMoney(cash)} hint="Tiền mặt thu trừ tiền mặt hoàn, khớp khi kết ca" />
        <Stat label="Không dùng tiền mặt" value={formatMoney(total - cash)} hint="Chuyển khoản, thẻ, ví điện tử" />
        <Stat label="Chờ đối soát" value={`${formatNumber(pending.length)} phiếu`} accent={pending.length ? 'text-accent-ink' : undefined} hint="Khoản không dùng tiền mặt thu hôm nay, đối chiếu sao kê vào ngày làm việc kế tiếp" />
      </div>
      <Card title="Đối soát theo ngày">
        <Table head={['', 'Ngày', 'Số phiếu thu', ...METHODS.map((m) => PAYMENT_METHOD_LABEL[m]), 'Hoàn tiền', 'Thực thu', 'Trạng thái']} right={[2, 3, 4, 5, 6, 7, 8]} minWidth={980}>
          {rows.length === 0 && (
            <tr>
              <td colSpan={10}>
                <EmptyState />
              </td>
            </tr>
          )}
          {rows.map((r) => (
            <FragmentRows key={r.date}>
              <tr className="cursor-pointer transition-colors hover:bg-brand-wash" onClick={() => setOpen(open === r.date ? null : r.date)}>
                <td className={td}>
                  <RowToggle open={open === r.date} onToggle={() => setOpen(open === r.date ? null : r.date)} label={`phiếu thu ngày ${formatDateVN(r.date)}`} />
                </td>
                <td className={cn(td, 'font-medium text-ink tabular-nums')}>{formatDateVN(r.date)}</td>
                <td className={tdR}>{r.receipts}</td>
                {METHODS.map((m) => (
                  <td key={m} className={tdR}>
                    {formatNumber(r.by[m])}
                  </td>
                ))}
                <td className={tdR}>{formatNumber(r.refund)}</td>
                <td className={cn(tdR, 'font-semibold text-brand-ink')}>{formatNumber(r.net)}</td>
                <td className={td}>
                  <ReconcileBadge done={!r.pending && !r.cashOpen} label={r.pending ? `Chờ đối soát (${r.pending})` : r.cashOpen ? 'Chờ kết ca' : 'Đã khớp'} />
                </td>
              </tr>
              {open === r.date &&
                r.day.map((e, i) => (
                  <tr key={i} className="bg-canvas text-[12.5px]">
                    <td className={td} />
                    <td className={cn(td, 'tabular-nums text-ink-3')}>{formatDateTimeVN(e.at).slice(0, 5)}</td>
                    <td className={cn(td, 'font-medium text-ink')} colSpan={3}>
                      {e.code ?? '—'} · {nameOf.get(e.visit.patientId) ?? ''}
                    </td>
                    <td className={cn(td, 'text-ink-3')} colSpan={2}>
                      {e.kind === 'refund' ? `Hoàn tiền (${PAYMENT_METHOD_LABEL[e.method]})` : PAYMENT_METHOD_LABEL[e.method]} · {e.cashier ?? '—'}
                    </td>
                    <td className={tdR} />
                    <td className={cn(tdR, 'font-medium', e.kind === 'refund' ? 'text-accent-ink' : 'text-ink')}>{formatNumber(signed(e))}</td>
                    <td className={td}>
                      <ReconcileBadge done={reconciled(e, today)} label={reconcileLabel(e, today)} />
                    </td>
                  </tr>
                ))}
            </FragmentRows>
          ))}
          {rows.length > 0 && (
            <tr className="bg-canvas/70 font-semibold">
              <td className={td} />
              <td className={td}>Tổng cộng</td>
              <td className={tdR}>{rows.reduce((s, r) => s + r.receipts, 0)}</td>
              {METHODS.map((m) => (
                <td key={m} className={tdR}>
                  {formatNumber(rows.reduce((s, r) => s + r.by[m], 0))}
                </td>
              ))}
              <td className={tdR}>{formatNumber(rows.reduce((s, r) => s + r.refund, 0))}</td>
              <td className={cn(tdR, 'text-brand-ink')}>{formatNumber(total)}</td>
              <td className={td} />
            </tr>
          )}
        </Table>
      </Card>
    </>
  )
}

function ReconcileBadge({ done, label }: { done: boolean; label: string }) {
  return (
    <span className={cn('inline-flex items-center rounded-full px-2 py-0.5 text-[11.5px] font-semibold whitespace-nowrap', done ? 'bg-ok-soft text-ok-ink' : 'bg-accent-soft text-accent-ink')}>{label}</span>
  )
}

/* ------------------------------------------------------------------ */
/* Báo cáo khám mới: lượt khám của người bệnh lần đầu đến phòng khám    */
/* ------------------------------------------------------------------ */

function NewExamReport() {
  const rows = useVisitRows()
  const exportCsv = useExport()
  const [range, setRange] = useState<DateRange>(() => presetRange('30d'))
  const [doctor, setDoctor] = useState('all')
  const [source, setSource] = useState<'all' | VisitSource>('all')
  const inScope = useMemo(() => rows.filter(({ visit: v }) => isAttended(v) && inRange(v.date, range.from, range.to) && (doctor === 'all' || v.doctorId === doctor)), [rows, range, doctor])
  const items = inScope.filter(({ visit: v }) => v.patientType === 'new' && (source === 'all' || v.source === source)).sort((a, b) => b.visit.date.localeCompare(a.visit.date) || b.visit.time.localeCompare(a.visit.time))
  const allNew = inScope.filter(({ visit: v }) => v.patientType === 'new')
  const paid = (v: Visit) => v.payments.reduce((s, p) => s + (p.kind === 'refund' ? -p.amount : p.amount), 0)
  const bySource = (Object.keys(SOURCE_LABEL) as VisitSource[]).map((s) => ({ label: SOURCE_LABEL[s], value: allNew.filter(({ visit }) => visit.source === s).length })).filter((x) => x.value > 0).sort((a, b) => b.value - a.value)
  const byService = countBy(allNew.map(({ visit }) => visit), (v) => serviceById(v.serviceId)?.name ?? 'Khác').slice(0, 6)

  return (
    <>
      <Toolbar>
        <div>
          <span className="mb-1 block text-[11.5px] font-medium text-ink-3">Loại kỳ báo cáo</span>
          <DateRangePicker value={range} onChange={setRange} />
        </div>
        <Select label="Bác sĩ" value={doctor} options={[{ value: 'all', label: 'Tất cả' }, ...DOCTORS.map((d) => ({ value: d.id, label: `${d.title} ${d.name}` }))]} onChange={setDoctor} className="w-[200px]" />
        <Select label="Nguồn tiếp nhận" value={source} options={[{ value: 'all', label: 'Tất cả' }, ...(Object.keys(SOURCE_LABEL) as VisitSource[]).map((s) => ({ value: s, label: SOURCE_LABEL[s] }))]} onChange={setSource} className="w-[190px]" />
        <ExportBtn
          onClick={() =>
            exportCsv({
              report: 'Báo cáo khám mới',
              rangeLabel: rangeLabel(range),
              filename: `bao-cao-kham-moi-${range.from}-${range.to}`,
              header: ['Ngày khám', 'Mã người bệnh', 'Họ tên', 'Giới tính', 'Ngày sinh', 'Điện thoại', 'Nguồn tiếp nhận', 'Bác sĩ', 'Dịch vụ', 'Chẩn đoán', 'Đã thu'],
              rows: items.map(({ visit: v, patient: p }) => [formatDateVN(v.date), p.code, p.fullName, GENDER_LABEL[p.gender], formatDateVN(p.dob), p.phone, SOURCE_LABEL[v.source], doctorLabel(v.doctorId), serviceById(v.serviceId)?.name ?? '', (v.exam?.diagnoses ?? []).map((d) => d.code || d.name).join('; '), paid(v)]),
            })
          }
        />
      </Toolbar>
      <div className="mb-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Lượt khám mới" value={formatNumber(allNew.length)} hint="Người bệnh đến khám lần đầu trong kỳ" accent="text-brand-ink" />
        <Stat label="Tỉ lệ trên tổng lượt khám" value={`${inScope.length ? formatDecimal(((allNew.length / inScope.length) * 100).toFixed(1)) : 0}%`} />
        <Stat label="Đặt lịch trước" value={formatNumber(allNew.filter(({ visit }) => visit.category === 'booked').length)} hint="Qua website, ứng dụng, Zalo, tổng đài" />
        <Stat label="Đã thu từ khách mới" value={formatMoney(allNew.reduce((s, { visit }) => s + paid(visit), 0))} />
      </div>
      <div className="mb-3 grid grid-cols-1 gap-3 lg:grid-cols-2">
        <Card title="Theo nguồn tiếp nhận">
          <HBars items={bySource} />
        </Card>
        <Card title="Theo dịch vụ khám">
          <HBars items={byService} color="var(--chart-visits)" />
        </Card>
      </div>
      <Table head={['#', 'Ngày khám', 'Người bệnh', 'Điện thoại', 'Nguồn tiếp nhận', 'Bác sĩ', 'Chẩn đoán', 'Đã thu']} right={[7]} minWidth={980}>
        {items.length === 0 && (
          <tr>
            <td colSpan={8}>
              <EmptyState />
            </td>
          </tr>
        )}
        {items.map(({ visit: v, patient: p }, i) => (
          <tr key={v.id}>
            <td className={td}>{i + 1}</td>
            <td className={cn(td, 'whitespace-nowrap tabular-nums')}>
              {formatDateVN(v.date)} <span className="text-ink-4">{v.time}</span>
            </td>
            <td className={td}>
              <span className="font-medium text-ink uppercase">{p.fullName}</span>
              <span className="block text-[12px] whitespace-nowrap text-ink-3">
                {p.code} · {GENDER_LABEL[p.gender]} · {ageLabel(p.dob, v.date)}
              </span>
            </td>
            <td className={cn(td, 'whitespace-nowrap tabular-nums')}>{formatPhone(p.relative?.phone || p.phone)}</td>
            <td className={td}>{SOURCE_LABEL[v.source]}</td>
            <td className={cn(td, 'whitespace-nowrap')}>{doctorLabel(v.doctorId)}</td>
            <td className={cn(td, 'max-w-[220px] truncate')}>{(v.exam?.diagnoses ?? []).map((x) => x.code || x.name).join('; ') || <span className="text-ink-4">{v.status === 'done' ? '—' : 'Đang khám'}</span>}</td>
            <td className={tdR}>{formatNumber(paid(v))}</td>
          </tr>
        ))}
      </Table>
    </>
  )
}
