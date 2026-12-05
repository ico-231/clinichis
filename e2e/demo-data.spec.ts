import { expect, test } from '@playwright/test'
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
