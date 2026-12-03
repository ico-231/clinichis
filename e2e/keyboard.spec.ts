import { expect, test } from '@playwright/test'
import { openScreen, trackErrors } from './helpers'

test.describe('Dùng bằng bàn phím', () => {
  test('mở menu bằng Enter, mũi tên xuống rồi Enter để vào màn', async ({ page }) => {
    const errors = trackErrors(page)
    await page.goto('/')
    const group = page.getByRole('navigation', { name: 'Menu chính' }).getByRole('button', { name: /^Phòng khám/ })
    await group.focus()
    await page.keyboard.press('Enter')
    // Mở menu thì focus nằm ở mục đầu (Lễ tân), mũi tên xuống tới Khám bệnh
    await expect(page.getByRole('menuitem', { name: /^Lễ tân/ })).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await expect(page.getByRole('menuitem', { name: /^Khám bệnh/ })).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(page).toHaveTitle('Khám bệnh · ClinicHIS')
    // Chọn xong thì focus trở về nút nhóm
    await expect(group).toBeFocused()
    expect(errors).toEqual([])
  })

  test('Esc đóng menu và trả focus về nút mở', async ({ page }) => {
    await page.goto('/')
    const group = page.getByRole('navigation', { name: 'Menu chính' }).getByRole('button', { name: /^Hồ sơ/ })
    await group.focus()
    await page.keyboard.press('Enter')
    await expect(page.getByRole('menu')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('menu')).toHaveCount(0)
    await expect(group).toBeFocused()
  })

  test('mở chi tiết lượt khám từ bảng Lễ tân bằng nút Mã KB', async ({ page }) => {
    await page.goto('/')
    const codeBtn = page.locator('main tbody tr').first().getByRole('button', { name: /^Mở lượt khám YMD/ })
    const code = (await codeBtn.innerText()).trim()
    await codeBtn.focus()
    await page.keyboard.press('Enter')
    await expect(page.getByRole('dialog')).toContainText(code)
  })

  test('nút lọc trạng thái báo đang chọn (aria-pressed)', async ({ page }) => {
    await page.goto('/')
    const all = page.locator('main').getByRole('button', { name: /^Tất cả \(/ })
    const waiting = page.locator('main').getByRole('button', { name: /^Chờ khám \(/ })
    await expect(all).toHaveAttribute('aria-pressed', 'true')
    await waiting.click()
    await expect(waiting).toHaveAttribute('aria-pressed', 'true')
    await expect(all).toHaveAttribute('aria-pressed', 'false')
  })

  test('đóng ngăn có ô tự focus thì focus trở về nút đã mở', async ({ page }) => {
    await page.goto('/')
    await openScreen(page, 'Hồ sơ', 'Người bệnh')
    const add = page.locator('main').getByRole('button', { name: 'Thêm', exact: true })
    await add.focus()
    await page.keyboard.press('Enter')
    await expect(page.getByRole('dialog').getByRole('textbox', { name: /^Họ và tên/ })).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(add).toBeFocused()
  })

  test('hộp Thêm bệnh cũ: Enter trên nút "Thêm bệnh mới" mở form trống, không chọn người đang tô sáng', async ({ page }) => {
    const errors = trackErrors(page)
    await page.goto('/')
    await page.locator('main').getByRole('button', { name: 'Thêm bệnh cũ' }).click()
    const box = page.getByRole('dialog', { name: 'Tìm người bệnh cũ' })
    await expect(box.getByRole('textbox')).toBeFocused()
    await box.getByRole('button', { name: 'Thêm bệnh mới' }).focus()
    await page.keyboard.press('Enter')
    await expect(box).toHaveCount(0)
    await expect(page.locator('main').getByRole('textbox', { name: 'Họ và tên*' })).toHaveValue('')
    expect(errors).toEqual([])
  })

  test('Lịch làm việc linh hoạt: Enter trên lịch có sẵn chỉ mở hộp Điều chỉnh, không mở thêm hộp Thêm', async ({ page }) => {
    const errors = trackErrors(page)
    await page.goto('/')
    await openScreen(page, 'Lịch', 'Lịch làm việc')
    const main = page.locator('main')
    await main.getByRole('button', { name: 'Lịch làm việc linh hoạt' }).click()
    // Tạo một lịch ở ô ngày còn thêm được, rồi dùng bàn phím trên chính lịch đó
    const cell = main.getByRole('button', { name: /– bấm để thêm lịch$/ }).first()
    await cell.click()
    const add = page.getByRole('dialog', { name: 'Thêm lịch làm việc linh hoạt' })
    await add.getByPlaceholder('--:--').nth(0).fill('08:00')
    await add.getByPlaceholder('--:--').nth(1).fill('10:00')
    await add.getByPlaceholder('--:--').nth(1).press('Tab')
    await add.getByRole('button', { name: 'Thêm mới' }).click()
    await expect(add).toHaveCount(0)
    const chip = cell.locator('button[title]').first()
    await chip.focus()
    await page.keyboard.press('Enter')
    const edit = page.getByRole('dialog', { name: 'Điều chỉnh lịch làm việc linh hoạt' })
    await expect(edit).toBeVisible()
    await expect(page.getByRole('dialog')).toHaveCount(1)
    // Hộp phải nạp đúng lịch vừa tạo (trước đây nạp nhầm lịch trống của hộp Thêm)
    await expect(edit.getByPlaceholder('--:--').nth(0)).toHaveValue('08:00')
    expect(errors).toEqual([])
  })
})
