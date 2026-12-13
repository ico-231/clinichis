import { expect, test, type Locator } from '@playwright/test'
import { expectNoCrash, openScreen, trackErrors } from './helpers'

/** Người dùng 05/12: mục nào cũng có dữ liệu mẫu như thật; không còn trang "chưa có trong bản demo" */
test.describe('Dữ liệu mẫu đầy đủ', () => {
  test('5 mục trước đây là trang chờ đều có nội dung', async ({ page }) => {
    const errors = trackErrors(page)
    await page.goto('/')
    const main = page.locator('main')

    await openScreen(page, 'Quản lý', 'Báo cáo')
    await main.getByRole('button', { name: 'Đối soát thanh toán', exact: true }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'Đối soát thanh toán' })).toBeVisible()
    await expect(main.locator('tbody tr').first()).toBeVisible()
    await expect(main.getByText('Tổng cộng')).toBeVisible()
    await main.getByRole('button', { name: 'Báo cáo khám mới', exact: true }).click()
    await expect(main.getByText('Lượt khám mới')).toBeVisible()
    await expect(main.locator('tbody tr').first()).toBeVisible()

    await openScreen(page, 'Quản lý', 'Hệ thống')
    await main.getByRole('button', { name: 'Hoá đơn điện tử', exact: true }).click()
    await expect(main.getByText('Ký hiệu hoá đơn')).toBeVisible()
    await expect(main.getByText('Đã phát hành').first()).toBeVisible()

    await openScreen(page, 'Cận lâm sàng', 'Thiết lập')
    await page.getByRole('tab', { name: 'Phân loại' }).click()
    await expect(main.locator('tbody tr', { hasText: 'Huyết học' })).toBeVisible()
    await page.getByRole('tab', { name: 'Combo' }).click()
    await expect(main.locator('tbody tr', { hasText: 'Sốt cấp (CTM + CRP)' })).toBeVisible()

    await expect(page.getByText(/chưa có trong bản demo/)).toHaveCount(0)
    await expectNoCrash(page)
    expect(errors).toEqual([])
  })

  test('lượt đang khám hôm nay đã điền sẵn hỏi bệnh, sinh hiệu, chỉ định CLS có kết quả', async ({ page }) => {
    const errors = trackErrors(page)
    await page.goto('/')
    await openScreen(page, 'Phòng khám', 'Khám bệnh')
    const main = page.locator('main')
    await main.locator('tbody tr', { hasText: 'Đang khám' }).first().getByRole('button').first().click()
    await expect(main.getByRole('textbox', { name: 'Quá trình bệnh lý' })).not.toHaveValue('')
    await expect(main.getByRole('textbox', { name: 'Triệu chứng' })).not.toHaveValue('')
    await expect(main.getByText('Có kết quả').first()).toBeVisible()
    expect(errors).toEqual([])
  })
})

/* ------------------------------------------------------------------ */
/* Các mục dựng ngày 05/12: kiểm sâu hơn nội dung và thao tác          */
/* ------------------------------------------------------------------ */

/** Số dạng vi-VN ("1.234.000", "-50.000", "320.000đ", "12 phiếu") → number */
const num = (s: string) => Number(s.replace(/\u2212/g, '-').replace(/[^\d-]/g, '') || NaN)

/** Ô số của thẻ chỉ số (Stat): đoạn văn ngay sau nhãn */
const statValue = (scope: Locator, label: string) =>
  scope
    .locator('p')
    .filter({ hasText: new RegExp(`^${label}$`) })
    .first()
    .locator('xpath=following-sibling::p[1]')

const todayVN = () => new Date().toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' })

test.describe('Các mục dựng ngày 05/12', () => {
  test('Đối soát thanh toán: bảng theo ngày × hình thức, trạng thái đối soát, dòng Tổng cộng khớp', async ({ page }) => {
    const errors = trackErrors(page)
    await page.goto('/')
    const main = page.locator('main')
    await openScreen(page, 'Quản lý', 'Báo cáo')
    await main.getByRole('button', { name: 'Đối soát thanh toán', exact: true }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'Đối soát thanh toán' })).toBeVisible()

    // Cột: ngày × 4 hình thức thanh toán
    const head = main.locator('thead')
    for (const h of ['Ngày', 'Số phiếu thu', 'Tiền mặt', 'Chuyển khoản', 'Thẻ ngân hàng', 'Ví điện tử', 'Hoàn tiền', 'Thực thu', 'Trạng thái']) {
      await expect(head.getByRole('columnheader', { name: h, exact: true })).toBeVisible()
    }

    const dayRows = main.locator('tbody tr').filter({ has: page.getByRole('button', { name: /phiếu thu ngày/ }) })
    const totalRow = main.locator('tbody tr', { hasText: 'Tổng cộng' })
    await expect(totalRow).toBeVisible()
    await expect(dayRows.first()).toBeVisible()

    // Tổng cộng = cộng các dòng ngày, ở từng cột số (số phiếu, 4 hình thức, hoàn tiền, thực thu)
    const n = await dayRows.count()
    const sums = Array<number>(7).fill(0)
    for (let i = 0; i < n; i++) {
      const cells = await dayRows.nth(i).locator('td').allInnerTexts()
      for (let c = 2; c <= 8; c++) sums[c - 2] += num(cells[c])
      // Thực thu của ngày = cộng 4 hình thức (đã trừ hoàn tiền)
      expect(num(cells[8])).toBe(num(cells[3]) + num(cells[4]) + num(cells[5]) + num(cells[6]))
    }
    const totals = (await totalRow.locator('td').allInnerTexts()).slice(2, 9).map(num)
    expect(totals).toEqual(sums)
    expect(totals[6]).toBeGreaterThan(0)
    await expect(statValue(main, 'Thực thu trong kỳ')).toHaveText(new RegExp(`^${totals[6].toLocaleString('vi-VN').replace(/\./g, '\\.')}đ$`))

    // Ngày đã qua: đã khớp; hôm nay: tiền mặt "Chờ kết ca", không dùng tiền mặt "Chờ đối soát"
    await expect(dayRows.last().getByText('Đã khớp')).toBeVisible()
    const today = todayVN()
    await main.getByRole('button', { name: `Mở phiếu thu ngày ${today}` }).click()
    await expect(main.getByRole('button', { name: `Thu gọn phiếu thu ngày ${today}` })).toBeVisible()
    const detail = main.locator('tbody tr.bg-canvas')
    await expect(detail.first()).toBeVisible()
    const cashRows = detail.filter({ hasText: 'Tiền mặt' })
    const nonCashRows = detail.filter({ hasText: /Chuyển khoản|Thẻ ngân hàng|Ví điện tử/ })
    await expect(cashRows.first()).toBeVisible()
    await expect(nonCashRows.first()).toBeVisible()
    await expect(cashRows.filter({ hasNotText: 'Chờ kết ca' })).toHaveCount(0)
    await expect(nonCashRows.filter({ hasNotText: 'Chờ đối soát' })).toHaveCount(0)
    // Thẻ "Chờ đối soát" đếm đúng số phiếu không dùng tiền mặt của hôm nay
    await expect(statValue(main, 'Chờ đối soát')).toHaveText(`${await nonCashRows.count()} phiếu`)

    // Đổi kỳ sang "Hôm nay": còn đúng một dòng ngày, không lỗi
    await main.getByRole('button', { name: /7 ngày trước/ }).click()
    await page.getByRole('button', { name: 'Hôm nay', exact: true }).last().click()
    await expect(dayRows).toHaveCount(1)
    await expect(dayRows.first()).toContainText(today)

    await expectNoCrash(page)
    expect(errors).toEqual([])
  })

  test('Báo cáo khám mới: số lượt, theo nguồn / dịch vụ, danh sách; đổi kỳ và lọc nguồn thì số đổi theo', async ({ page }) => {
    const errors = trackErrors(page)
    await page.goto('/')
    const main = page.locator('main')
    await openScreen(page, 'Quản lý', 'Báo cáo')
    await main.getByRole('button', { name: 'Báo cáo khám mới', exact: true }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'Báo cáo khám mới' })).toBeVisible()

    const count = statValue(main, 'Lượt khám mới')
    const rows = main.locator('tbody tr')
    const card = (title: string) => main.getByText(title, { exact: true }).locator('xpath=../..')
    const bySource = card('Theo nguồn tiếp nhận').locator('li')
    const byService = card('Theo dịch vụ khám').locator('li')

    // Kỳ mặc định 30 ngày: số lượt = số dòng danh sách = tổng theo nguồn
    await expect(count).toHaveText(/^\d[\d.]*$/)
    await expect(rows.first()).toBeVisible()
    const month = num(await count.innerText())
    expect(month).toBeGreaterThan(0)
    await expect(rows).toHaveCount(month)
    await expect(bySource.first()).toBeVisible()
    await expect(byService.first()).toBeVisible()
    const sourceVals = (await bySource.locator('b').allInnerTexts()).map(num)
    expect(sourceVals.reduce((s, x) => s + x, 0)).toBe(month)

    // Lọc theo nguồn đông nhất: danh sách còn đúng số của nguồn đó (thẻ "Lượt khám mới" vẫn là cả kỳ)
    const topLabel = (await bySource.first().locator('span span').first().innerText()).trim()
    await main.getByRole('button', { name: /^Nguồn tiếp nhận:/ }).click()
    await page.getByRole('option', { name: topLabel, exact: true }).click()
    await expect(main.getByRole('button', { name: `Nguồn tiếp nhận: ${topLabel}` })).toBeVisible()
    await expect(rows).toHaveCount(sourceVals[0])
    await expect(count).toHaveText(String(month).replace(/\B(?=(\d{3})+(?!\d))/g, '.'))
    await main.getByRole('button', { name: /^Nguồn tiếp nhận:/ }).click()
    await page.getByRole('option', { name: 'Tất cả', exact: true }).click()
    await expect(rows).toHaveCount(month)

    // Đổi kỳ sang "Hôm qua": số giảm theo, danh sách khớp số mới (không có lượt nào ⇒ một dòng "trống")
    await main.getByRole('button', { name: /30 ngày trước/ }).click()
    await page.getByRole('button', { name: 'Hôm qua', exact: true }).last().click()
    await expect(main.getByRole('button', { name: /Hôm qua/ })).toBeVisible()
    const yesterday = num(await count.innerText())
    expect(yesterday).toBeLessThan(month)
    await expect(rows).toHaveCount(yesterday || 1)

    await expectNoCrash(page)
    expect(errors).toEqual([])
  })

  test('Hoá đơn điện tử: hiện nhà cung cấp, MST, mẫu số, ký hiệu; sửa rồi Lưu thì giữ sau khi tải lại', async ({ page }) => {
    const errors = trackErrors(page)
    await page.goto('/')
    const main = page.locator('main')
    const openEInvoice = async () => {
      await openScreen(page, 'Quản lý', 'Hệ thống')
      await main.getByRole('button', { name: 'Hoá đơn điện tử', exact: true }).click()
    }
    await openEInvoice()

    const provider = main.getByRole('combobox', { name: /^Nhà cung cấp hoá đơn điện tử/ })
    const taxCode = main.getByRole('textbox', { name: /^Mã số thuế đơn vị bán/ })
    const sellerName = main.getByRole('textbox', { name: /^Tên đơn vị bán/ })
    const template = main.getByRole('combobox', { name: /^Mẫu số hoá đơn/ })
    const series = main.getByRole('textbox', { name: /^Ký hiệu hoá đơn/ })
    await expect(provider).toHaveValue('Viettel S-Invoice')
    await expect(taxCode).toHaveValue(/^\d{10}(\d{3})?$/)
    await expect(template).toHaveValue('1')
    await expect(series).toHaveValue(/^[CK]\d{2}[TDLMNBGH][A-Z]{2}$/)
    await expect(main.locator('p', { hasText: /^Viettel S-Invoice$/ })).toBeVisible()

    // Ký hiệu sai dạng thì không lưu
    await series.fill('X1')
    await expect(main.getByText('Dạng C26TPK: C/K + năm + loại + 2 chữ')).toBeVisible()
    await main.getByRole('button', { name: 'Lưu thay đổi' }).click()
    await expect(page.getByText('Ký hiệu hoá đơn chưa đúng dạng (vd. C26TPK)')).toBeVisible()
    const yy = String(new Date().getFullYear()).slice(2)
    await series.fill(`C${yy}TNK`)

    // Sửa nhà cung cấp + tên đơn vị bán, Lưu (không nhập mật khẩu kết nối)
    const newName = 'Công ty TNHH Phòng khám Nhi Khoa E2E'
    await provider.selectOption('VNPT Invoice')
    await sellerName.fill(newName)
    await main.getByRole('button', { name: 'Lưu thay đổi' }).click()
    await expect(page.getByText('Đã lưu cài đặt hoá đơn điện tử')).toBeVisible()
    await expect(main.locator('p', { hasText: /^VNPT Invoice$/ })).toBeVisible()
    await expect(main.getByText(`Ký hiệu C${yy}TNK`)).toBeVisible()

    // Dữ liệu demo ghi trễ vào sessionStorage ⇒ chờ có bản đã lưu rồi mới tải lại
    await page.waitForFunction(
      (name) => JSON.parse(sessionStorage.getItem('clinic-his:state') ?? '{}').system?.einvoice?.sellerName === name,
      newName,
    )
    await page.reload()
    await openEInvoice()
    await expect(provider).toHaveValue('VNPT Invoice')
    await expect(sellerName).toHaveValue(newName)
    await expect(series).toHaveValue(`C${yy}TNK`)
    await expect(main.locator('input[type="password"]')).toHaveValue('')

    await expectNoCrash(page)
    expect(errors).toEqual([])
  })

  test('Thiết lập CLS: Phân loại có số dịch vụ / khoảng giá; Combo thêm, sửa tên, xoá', async ({ page }) => {
    const errors = trackErrors(page)
    await page.goto('/')
    const main = page.locator('main')
    await openScreen(page, 'Cận lâm sàng', 'Thiết lập')

    // Phân loại
    await page.getByRole('tab', { name: 'Phân loại' }).click()
    for (const h of ['Phân loại', 'Số dịch vụ', 'Khoảng giá', 'Chỉ định 30 ngày']) {
      await expect(main.getByRole('columnheader', { name: h, exact: true })).toBeVisible()
    }
    const blood = main.locator('tbody tr', { hasText: 'Huyết học' })
    await expect(blood).toBeVisible()
    const cells = blood.locator('td')
    await expect(cells.nth(3)).toHaveText(/^\d+/)
    const services = num((await cells.nth(3).innerText()).split('(')[0])
    const paused = num((await cells.nth(3).innerText()).match(/\+(\d+)/)?.[1] ?? '0')
    expect(services).toBeGreaterThan(0)
    await expect(cells.nth(5)).toHaveText(/^\d[\d.]*( – \d[\d.]*)?$/)
    // "Xem dịch vụ" mở Danh mục CLS đã lọc theo phân loại, đủ số dịch vụ
    await blood.getByRole('button', { name: 'Xem dịch vụ' }).click()
    await expect(page.getByRole('tab', { name: 'Danh mục CLS' })).toHaveAttribute('aria-selected', 'true')
    await expect(main.getByRole('button', { name: 'Phân loại: Huyết học' })).toBeVisible()
    await expect(main.locator('tbody tr')).toHaveCount(Math.min(services + paused, 20))
    await expect(main.locator('tbody tr').filter({ hasNotText: 'Huyết học' })).toHaveCount(0)

    // Combo: thêm
    await page.getByRole('tab', { name: 'Combo' }).click()
    const name = 'Combo kiểm thử E2E'
    const renamed = 'Combo kiểm thử E2E (đã sửa)'
    await main.getByRole('button', { name: 'Thêm combo' }).click()
    const add = page.getByRole('dialog', { name: 'Thêm combo cận lâm sàng' })
    await expect(add).toBeVisible()
    // Bấm lưu khi chưa đủ: báo lỗi, không đóng
    await add.getByRole('button', { name: 'Thêm combo' }).click()
    await expect(add.getByText('Nhập tên combo')).toBeVisible()
    await expect(add.getByText('Chọn ít nhất 2 dịch vụ')).toBeVisible()
    await add.getByRole('textbox', { name: /^Tên combo/ }).fill(name)
    const picks = add.locator('label').filter({ has: page.locator('input[type="checkbox"]') })
    await picks.nth(0).click()
    await picks.nth(1).click()
    await expect(add.getByRole('checkbox').nth(0)).toBeChecked()
    await expect(add.getByRole('checkbox').nth(1)).toBeChecked()
    await expect(add.getByText(/đã chọn 2/)).toBeVisible()
    await add.getByRole('button', { name: 'Thêm combo' }).click()
    await expect(add).toHaveCount(0)
    const row = main.locator('tbody tr').filter({ has: page.getByText(name, { exact: true }) })
    await expect(row).toHaveCount(1)
    await expect(row.locator('td').nth(4)).toHaveText(/^[1-9][\d.]*$/)

    // Sửa tên
    await row.getByRole('button', { name: `Hành động với ${name}` }).click()
    await page.getByRole('menuitem', { name: 'Chỉnh sửa' }).click()
    const edit = page.getByRole('dialog', { name: 'Chỉnh sửa combo' })
    await expect(edit.getByRole('textbox', { name: /^Tên combo/ })).toHaveValue(name)
    await edit.getByRole('textbox', { name: /^Tên combo/ }).fill(renamed)
    await edit.getByRole('button', { name: 'Lưu', exact: true }).click()
    await expect(edit).toHaveCount(0)
    const row2 = main.locator('tbody tr').filter({ has: page.getByText(renamed, { exact: true }) })
    await expect(row2).toHaveCount(1)
    await expect(row).toHaveCount(0)

    // Xoá (có hộp xác nhận)
    await row2.getByRole('button', { name: `Hành động với ${renamed}` }).click()
    await page.getByRole('menuitem', { name: 'Xoá' }).click()
    const confirm = page.getByRole('alertdialog', { name: 'Bạn có chắc muốn xoá?' })
    await expect(confirm).toContainText(renamed)
    await confirm.getByRole('button', { name: 'Xác nhận' }).click()
    await expect(page.getByRole('alertdialog')).toHaveCount(0)
    await expect(row2).toHaveCount(0)
    await expect(main.locator('tbody tr', { hasText: 'Sốt cấp (CTM + CRP)' })).toBeVisible()

    await expectNoCrash(page)
    expect(errors).toEqual([])
  })
})
