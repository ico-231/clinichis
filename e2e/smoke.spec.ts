import { expect, test } from '@playwright/test'
import { expectNoCrash, openScreen, trackErrors } from './helpers'

/** 13 mục menu: [nhóm, mục, tiêu đề tab mong đợi] */
const SCREENS: [string, string, string][] = [
  ['Tổng quan', 'Tổng quan', 'Tổng quan'],
  ['Phòng khám', 'Lễ tân', 'Lễ tân'],
  ['Phòng khám', 'Khám bệnh', 'Khám bệnh'],
  ['Lịch', 'Lịch hẹn', 'Lịch hẹn'],
  ['Lịch', 'Lịch làm việc', 'Lịch làm việc'],
  ['Hồ sơ', 'Bệnh án điện tử', 'Bệnh án điện tử'],
  ['Hồ sơ', 'Người bệnh', 'Người bệnh'],
  ['Cận lâm sàng', 'Chẩn đoán hình ảnh', 'Chẩn đoán hình ảnh'],
  ['Cận lâm sàng', 'Xét nghiệm', 'Xét nghiệm'],
  ['Cận lâm sàng', 'Báo cáo CLS', 'Báo cáo CLS'],
  ['Cận lâm sàng', 'Thiết lập', 'Thiết lập CLS'],
  ['Quản lý', 'Báo cáo', 'Báo cáo'],
  ['Quản lý', 'Hệ thống', 'Hệ thống'],
]

test('mở lần lượt 13 màn trong menu, không màn nào lỗi', async ({ page }) => {
  const errors = trackErrors(page)
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1, name: 'Lễ tân' })).toBeVisible()

  for (const [group, item, title] of SCREENS) {
    await test.step(`${group} › ${item}`, async () => {
      await openScreen(page, group, item)
      await expect(page).toHaveTitle(`${title} · ClinicHIS`)
      await expect(page.getByText('Đang tải màn hình...')).toHaveCount(0)
      await expectNoCrash(page)
    })
  }
  expect(errors).toEqual([])
})

test('menu không còn mục Kê đơn', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('navigation', { name: 'Menu chính' }).getByRole('button', { name: /^Phòng khám/ }).click()
  await expect(page.getByRole('menuitem', { name: /^Khám bệnh/ })).toBeVisible()
  await expect(page.getByRole('menuitem', { name: /^Kê đơn/ })).toHaveCount(0)
})

test('màn hẹp (dưới 1024px) dùng menu dạng ngăn kéo', async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 800 })
  const errors = trackErrors(page)
  await page.goto('/')
  await expect(page.getByRole('navigation', { name: 'Menu chính' })).toHaveCount(0)
  await page.getByRole('button', { name: /menu/i }).first().click()
  const drawer = page.getByRole('dialog')
  await expect(drawer).toBeVisible()
  await drawer.getByRole('button', { name: /^Người bệnh/ }).click()
  await expect(page).toHaveTitle('Người bệnh · ClinicHIS')
  await expect(drawer).toHaveCount(0)
  expect(errors).toEqual([])
})

test('điện thoại (375px): Hồ sơ người bệnh và Bệnh án xếp dọc, không tràn ngang; khung vừa màn hình', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  const errors = trackErrors(page)
  const noOverflow = async () => expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375)
  await page.goto('/')
  // Khung ứng dụng cao đúng bằng phần nhìn thấy (h-dvh), không cao hơn
  expect(await page.evaluate(() => document.querySelector('#main-content')!.parentElement!.getBoundingClientRect().height)).toBeLessThanOrEqual(812)

  await page.getByRole('button', { name: 'Mở menu' }).click()
  await page.getByRole('dialog').getByRole('button', { name: /^Người bệnh/ }).click()
  await page.locator('main tbody tr').first().click()
  await expect(page.getByRole('heading', { level: 1, name: 'Hồ sơ người bệnh' })).toBeVisible()
  const aside = await page.locator('main aside').first().boundingBox()
  const section = await page.locator('main section').first().boundingBox()
  expect(aside!.width).toBeGreaterThan(300)
  expect(section!.y).toBeGreaterThanOrEqual(aside!.y + aside!.height)
  await noOverflow()

  await page.getByRole('button', { name: 'Mở menu' }).click()
  await page.getByRole('dialog').getByRole('button', { name: /^Bệnh án điện tử/ }).click()
  await page.locator('main tbody tr').first().getByRole('button', { name: /^Sửa bệnh án/ }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Chi tiết bệnh án điện tử' })).toBeVisible()
  await noOverflow()
  expect(errors).toEqual([])
})
