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

test('vai trò Lễ tân: không có nút dẫn sang màn ngoài vai trò (Khám bệnh, Hệ thống)', async ({ page }) => {
  const errors = trackErrors(page)
  await page.goto('/')
  const account = page.getByRole('button', { name: /^Tài khoản:/ })
  await account.click()
  await page.getByRole('menuitem', { name: 'Đổi vai trò' }).click()
  await page.getByRole('dialog', { name: 'Đổi vai trò' }).getByRole('button', { name: /^Lễ tân/ }).click()
  await expect(account).toContainText('Lễ tân')

  // Form tiếp nhận: lễ tân chỉ đăng ký, không có "Khám bệnh" (vào màn khám ngay)
  await page.getByRole('button', { name: 'Thêm bệnh mới' }).click()
  await expect(page.getByRole('button', { name: 'Đăng ký khám', exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Khám bệnh', exact: true })).toHaveCount(0)
  await page.getByRole('button', { name: 'Danh sách lễ tân' }).click()

  // Bảng điều phối: cột Đang khám không có "Mở màn khám"
  await page.getByRole('button', { name: 'Bảng điều phối' }).click()
  await expect(page.getByRole('button', { name: 'Gọi vào khám' }).first()).toBeVisible()
  await expect(page.getByRole('button', { name: 'Mở màn khám' })).toHaveCount(0)

  // Tổng quan: mục "Thiết lập thông tin phòng khám" (màn Hệ thống) không bấm được
  await page.getByRole('navigation', { name: 'Menu chính' }).getByRole('button', { name: 'Tổng quan' }).click()
  await expect(page.getByRole('button', { name: 'Thiết lập thông tin phòng khám' })).toBeDisabled()
  await expect(page.getByRole('button', { name: 'Thiết lập lịch làm việc' })).toBeEnabled()
  expect(errors).toEqual([])
})
