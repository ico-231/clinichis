import { expect, test } from '@playwright/test'
import { openScreen, trackErrors } from './helpers'

test('in bệnh án: chỉ in vùng in, không bị khung cuộn / lớp phủ cắt mất phần sau', async ({ page }) => {
  const errors = trackErrors(page)
  await page.goto('/')
  await openScreen(page, 'Hồ sơ', 'Bệnh án điện tử')
  await page.locator('main tbody tr').first().getByRole('button', { name: /^Thao tác khác/ }).click()
  await page.getByRole('menuitem', { name: 'In bệnh án' }).click()
  await expect(page.locator('.print-area')).toBeVisible()
  await page.emulateMedia({ media: 'print' })
  const info = await page.evaluate(() => {
    const area = document.querySelector<HTMLElement>('.print-area')!
    const clippers: string[] = []
    for (let el = area.parentElement; el; el = el.parentElement) {
      const cs = getComputedStyle(el)
      if (cs.overflowY !== 'visible' || cs.position === 'fixed' || cs.maxHeight !== 'none') clippers.push(`${el.tagName}.${el.className}`.slice(0, 80))
    }
    const app = document.getElementById('root')!
    return { clippers, appHidden: getComputedStyle(app).display === 'none', full: area.getBoundingClientRect().height >= area.scrollHeight - 1 }
  })
  expect(info.clippers).toEqual([])
  expect(info.appHidden).toBe(true)
  expect(info.full).toBe(true)
  expect(errors).toEqual([])
})
