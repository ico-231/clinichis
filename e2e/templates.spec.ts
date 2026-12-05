import { expect, test } from '@playwright/test'
import { openScreen, trackErrors } from './helpers'

test('quản lý đơn mẫu từ màn khám: đổi tên rồi xoá', async ({ page }) => {
  const errors = trackErrors(page)
  await page.goto('/')
  await openScreen(page, 'Phòng khám', 'Khám bệnh')
  await page.locator('main').getByRole('button', { name: /^Chờ khám \(/ }).click()
  await page.locator('main tbody tr').first().click()

  await page.locator('main').getByRole('button', { name: 'Chọn đơn mẫu' }).click()
  await page.getByRole('button', { name: 'Quản lý đơn mẫu' }).click()
  const dialog = page.getByRole('dialog', { name: 'Quản lý đơn mẫu' })
  await expect(dialog).toBeVisible()

  // Đổi tên đơn mẫu đầu tiên
  const firstRename = dialog.getByRole('button', { name: /^Đổi tên / }).first()
  const oldName = ((await firstRename.getAttribute('aria-label')) ?? '').replace(/^Đổi tên /, '')
  await firstRename.click()
  const input = dialog.getByRole('textbox', { name: 'Tên đơn mẫu' })
  await input.fill('')
  await input.press('Enter')
  await expect(dialog.getByText('Tên đơn mẫu không được để trống')).toBeVisible()
  await input.fill('Mẫu E2E đổi tên')
  await input.press('Enter')
  await expect(dialog.getByText('Mẫu E2E đổi tên')).toBeVisible()
  await expect(dialog.getByRole('button', { name: `Đổi tên ${oldName}`, exact: true })).toHaveCount(0)

  // Xoá: có hỏi lại, xác nhận thì mất khỏi danh sách
  await dialog.getByRole('button', { name: 'Xoá Mẫu E2E đổi tên' }).click()
  const confirm = page.getByRole('alertdialog', { name: 'Xoá đơn mẫu?' })
  await expect(confirm).toBeVisible()
  await confirm.getByRole('button', { name: 'Xoá', exact: true }).click()
  await expect(dialog.getByText('Mẫu E2E đổi tên')).toHaveCount(0)
  expect(errors).toEqual([])
})

test('quản lý đơn mẫu: đóng rồi mở lại thì ô tìm trống', async ({ page }) => {
  await page.goto('/')
  await openScreen(page, 'Phòng khám', 'Khám bệnh')
  await page.locator('main').getByRole('button', { name: /^Chờ khám \(/ }).click()
  await page.locator('main tbody tr').first().click()
  const openManager = async () => {
    await page.locator('main').getByRole('button', { name: 'Chọn đơn mẫu' }).click()
    await page.getByRole('button', { name: 'Quản lý đơn mẫu' }).click()
    return page.getByRole('dialog', { name: 'Quản lý đơn mẫu' })
  }
  let dialog = await openManager()
  await dialog.getByRole('textbox', { name: 'Tìm đơn mẫu' }).fill('không có đơn này')
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  dialog = await openManager()
  await expect(dialog.getByRole('textbox', { name: 'Tìm đơn mẫu' })).toHaveValue('')
})

test('áp cùng đơn mẫu hai lần: lần hai báo thuốc đã có trong đơn, không thêm dòng trùng', async ({ page }) => {
  const errors = trackErrors(page)
  await page.goto('/')
  await openScreen(page, 'Phòng khám', 'Khám bệnh')
  await page.locator('main').getByRole('button', { name: /^Chờ khám \(/ }).click()
  await page.locator('main tbody tr').first().click()
  const main = page.locator('main')
  const pick = async () => {
    await main.getByRole('button', { name: 'Chọn đơn mẫu' }).click()
    await page.getByRole('button', { name: / thuốc · / }).first().click()
  }
  await pick()
  await expect(page.getByRole('status').filter({ hasText: /Đã áp dụng đơn mẫu|trong đơn mẫu/ }).first()).toBeVisible()
  const rows = await main.getByRole('button', { name: /^Xoá / }).count()
  await pick()
  await expect(page.getByRole('status').filter({ hasText: 'thuốc đã có trong đơn' })).toBeVisible()
  await expect(main.getByRole('button', { name: /^Xoá / })).toHaveCount(rows)
  expect(errors).toEqual([])
})
