import { expect, test } from '@playwright/test'
import { trackErrors } from './helpers'

test('vai trò: mặc định Quản trị viên; đổi sang Lễ tân thì menu chỉ còn màn của lễ tân; đăng xuất → chọn vai trò', async ({ page }) => {
  const errors = trackErrors(page)
  await page.goto('/')
  const nav = page.getByRole('navigation', { name: 'Menu chính' })
  // Lần đầu mở bản demo: vào thẳng với vai trò Quản trị viên, đủ menu
  await expect(nav.getByRole('button', { name: 'Quản lý' })).toBeVisible()
  const account = page.getByRole('button', { name: /^Tài khoản:/ })
  await expect(account).toContainText('Quản trị viên')

  await account.click()
  await page.getByRole('menuitem', { name: 'Đổi vai trò' }).click()
  await page.getByRole('dialog', { name: 'Đổi vai trò' }).getByRole('button', { name: /^Lễ tân/ }).click()
  await expect(account).toContainText('Lễ tân')
  await expect(nav.getByRole('button', { name: 'Quản lý' })).toHaveCount(0)
  await expect(nav.getByRole('button', { name: 'Cận lâm sàng' })).toHaveCount(0)
  await expect(nav.getByRole('button', { name: 'Phòng khám' })).toBeVisible()

  // Đăng xuất → màn chọn vai trò; chọn Bác sĩ → vào Khám bệnh
  await account.click()
  await page.getByRole('menuitem', { name: 'Đăng xuất' }).click()
  await expect(page.getByText('Đăng nhập bản demo')).toBeVisible()
  await page.getByRole('button', { name: /^Bác sĩ/ }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Khám bệnh' })).toBeVisible()
  await expect(account).toContainText('Bác sĩ')

  // Tải lại trang vẫn giữ vai trò
  await page.reload()
  await expect(page.getByRole('button', { name: /^Tài khoản:/ })).toContainText('Bác sĩ')
  expect(errors).toEqual([])
})
