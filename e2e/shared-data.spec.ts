import { expect, test, type Page } from '@playwright/test'

/**
 * Chế độ dữ liệu dùng chung (Q17). Bản build E2E không có API ⇒ giả lập /api bằng page.route,
 * máy chủ giả trả lại đúng dữ liệu mẫu của trình duyệt.
 */
async function mockServer(page: Page) {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1, name: 'Lễ tân' })).toBeVisible()
  // Dữ liệu mẫu được ghi vào bộ nhớ của tab sau một nhịp ngắn
  await page.waitForFunction(() => sessionStorage.getItem('clinic-his:state'))
  const seed = await page.evaluate(() => {
    const s = JSON.parse(sessionStorage.getItem('clinic-his:state') ?? '{}') as { patients: unknown[]; visits: unknown[] }
    return { patients: s.patients, visits: s.visits }
  })
  const server = { key: 'ma-dung', failWrites: false, written: [] as { visits?: { status: string; id: string }[] }[] }
  await page.route('**/api/**', async (route) => {
    const req = route.request()
    if (req.headers()['x-clinic-key'] !== server.key) return route.fulfill({ status: 401, json: { error: { message: 'Sai mã' } } })
    const path = new URL(req.url()).pathname
    if (path === '/api/settings/system') return route.fulfill({ json: { data: null } })
    if (path === '/api/sync' && req.method() === 'GET') return route.fulfill({ json: { ...seed, nextOffset: null, catalog: {}, settings: {} } })
    if (path === '/api/sync' && req.method() === 'POST') {
      if (server.failWrites) return route.fulfill({ status: 503, json: { error: { message: 'Máy chủ đang bận.' } } })
      server.written.push(req.postDataJSON())
      return route.fulfill({ json: { ok: true } })
    }
    return route.fulfill({ json: { ok: true } })
  })
  return server
}

async function accountMenu(page: Page, item: string) {
  await page.getByRole('button', { name: /^Tài khoản:/ }).click()
  await page.getByRole('menuitem', { name: item }).click()
}

test('dữ liệu dùng chung: sai mã thì báo, ghi hỏng thì hỏi lại trước khi tải lại, lưu lại được, về dữ liệu trên máy', async ({ page }) => {
  // Bốn lần tải lại trang, mỗi lần nạp lại cả dữ liệu mẫu (~900 lượt khám): chạy một mình ~30 giây, máy bận thì lâu hơn 60 giây mặc định
  test.setTimeout(150_000)
  const server = await mockServer(page)

  // Sai mã: báo ngay trong hộp, không đổi chế độ
  await accountMenu(page, 'Dữ liệu dùng chung')
  const dialog = page.getByRole('dialog', { name: 'Dữ liệu dùng chung' })
  await dialog.getByLabel('Mã truy cập').fill('ma-sai')
  await dialog.getByRole('button', { name: 'Kết nối' }).click()
  await expect(dialog.getByText('Sai mã truy cập.')).toBeVisible()

  // Đúng mã: tải lại trang, dùng dữ liệu máy chủ
  await dialog.getByLabel('Mã truy cập').fill(server.key)
  await dialog.getByRole('button', { name: 'Kết nối' }).click()
  const status = page.getByRole('button', { name: /^Dữ liệu chung · / })
  await expect(status).toHaveText('Dữ liệu chung · Đã lưu')

  // Máy chủ không nhận ghi ⇒ báo "Chưa lưu được"
  server.failWrites = true
  await page.locator('main').getByRole('button', { name: 'Bảng điều phối' }).click()
  const card = page.locator('main article').filter({ has: page.getByRole('button', { name: 'Tiếp nhận' }) }).first()
  const name = ((await card.getByRole('button').first().textContent()) ?? '').trim()
  await card.getByRole('button', { name: 'Tiếp nhận' }).click()
  await expect(status).toHaveText('Dữ liệu chung · Chưa lưu được')

  // Tải lại lúc còn thay đổi chưa lưu ⇒ hỏi lại; Huỷ thì giữ nguyên thay đổi
  await accountMenu(page, 'Tải lại dữ liệu chung')
  const confirm = page.getByRole('alertdialog', { name: 'Tải lại dữ liệu chung?' })
  await expect(confirm).toContainText('Còn thay đổi chưa lưu lên máy chủ')
  await confirm.getByRole('button', { name: 'Huỷ' }).click()
  await expect(confirm).toHaveCount(0)
  await expect(page.locator('main section').filter({ has: page.getByText('Chờ khám', { exact: true }) }).getByRole('button', { name, exact: true })).toBeVisible()

  // Máy chủ nhận lại ⇒ bấm "Chưa lưu được" để lưu lại; lượt vừa đổi đã lên máy chủ
  server.failWrites = false
  await status.click()
  await expect(status).toHaveText('Dữ liệu chung · Đã lưu')
  expect(server.written.flatMap((b) => b.visits ?? []).some((v) => v.status === 'waiting')).toBe(true)

  // Không còn gì chưa lưu ⇒ tải lại không hỏi
  await accountMenu(page, 'Tải lại dữ liệu chung')
  await expect(page.getByRole('alertdialog')).toHaveCount(0)
  await expect(status).toHaveText('Dữ liệu chung · Đã lưu')

  // Về dữ liệu trên máy: không còn trạng thái dữ liệu chung
  await accountMenu(page, 'Về dữ liệu trên máy này')
  await expect(page.getByRole('heading', { level: 1, name: 'Lễ tân' })).toBeVisible()
  await expect(status).toHaveCount(0)
})
