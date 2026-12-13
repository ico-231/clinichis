import { expect, test, type Page } from '@playwright/test'
import { chipCount, openScreen, trackErrors } from './helpers'

/** Bé dưới 16 tuổi bắt buộc có người thân (cùng luật ngăn Người bệnh) */
async function fillRelative(page: Page, name = 'Lê Thị Mẹ') {
  await page.locator('main section', { hasText: 'Thông tin người thân' }).getByRole('textbox', { name: /^Họ và tên/ }).fill(name)
}

/** Tiếp nhận một người bệnh mới, trả về họ tên đã in hoa như app lưu */
async function registerNewPatient(page: Page, name: string, phone: string) {
  await page.getByRole('button', { name: 'Thêm mới' }).click()
  const main = page.locator('main')
  await main.getByRole('textbox', { name: 'Họ và tên*' }).fill(name)
  await main.getByRole('textbox', { name: 'Điện thoại*' }).fill(phone)
  await main.getByRole('textbox', { name: 'Ngày sinh*' }).fill('01/02/2020')
  await main.getByRole('combobox', { name: 'Tỉnh/Thành phố: Chọn tỉnh/thành phố' }).click()
  await page.getByRole('option', { name: 'TP. Hồ Chí Minh' }).click()
  await fillRelative(page)
  await main.getByRole('button', { name: 'Đăng ký khám' }).click()
  return name.toLocaleUpperCase('vi-VN')
}

test.describe('Lễ tân', () => {
  test('tiếp nhận người bệnh mới → có trong danh sách, còn nguyên sau khi tải lại trang', async ({ page }) => {
    const errors = trackErrors(page)
    await page.goto('/')
    const before = await chipCount(page, 'Đã đăng ký khám')

    const upper = await registerNewPatient(page, 'Trần Thử Nghiệm', '0912345678')
    const toast = page.getByRole('status').filter({ hasText: `Đã đăng ký khám: ${upper}` })
    await expect(toast).toBeVisible()
    // Công khám mặc định → chia đều cho bác sĩ Nhi tổng quát, thông báo ghi bác sĩ + phòng để báo người nhà
    await expect(toast).toContainText(/(BS\.CKII Phạm Thu Hà · Phòng khám Nhi 1|ThS\.BS Trần Quốc Huy · Phòng khám Nhi 2)/)
    await expect(page.getByRole('heading', { level: 1, name: 'Lễ tân' })).toBeVisible()
    await expect(page.locator('main tbody tr', { hasText: upper })).toContainText('Đã đăng ký')
    expect(await chipCount(page, 'Đã đăng ký khám')).toBe(before + 1)

    // Dữ liệu lưu trong bộ nhớ của tab (sessionStorage): tải lại vẫn còn
    await page.reload()
    await expect(page.locator('main tbody tr', { hasText: upper })).toHaveCount(1)
    expect(errors).toEqual([])
  })

  test('mỗi tab một bộ dữ liệu mẫu: tải lại giữ thao tác, tab mới là dữ liệu mẫu mới + Quản trị viên, không đụng tab cũ', async ({ page }) => {
    const errors = trackErrors(page)
    // Trình duyệt từng mở bản cũ: dữ liệu demo / vai trò nằm trong localStorage ⇒ được dọn khi mở app
    await page.addInitScript(() => {
      if (!sessionStorage.getItem('e2e-seeded-legacy')) {
        sessionStorage.setItem('e2e-seeded-legacy', '1')
        localStorage.setItem('clinic-his:state', '{"cũ":true}')
        localStorage.setItem('clinic-his:role', 'doctor')
      }
    })
    await page.goto('/')
    const upper = await registerNewPatient(page, 'Bé Tab Một', '0911222333')
    await expect(page.locator('main tbody tr', { hasText: upper })).toHaveCount(1)
    const account = page.getByRole('button', { name: /^Tài khoản:/ })
    await account.click()
    await page.getByRole('menuitem', { name: 'Đổi vai trò' }).click()
    await page.getByRole('dialog', { name: 'Đổi vai trò' }).getByRole('button', { name: /^Lễ tân/ }).click()
    await expect(account).toContainText('Lễ tân')
    expect(await page.evaluate(() => [localStorage.getItem('clinic-his:state'), localStorage.getItem('clinic-his:role')])).toEqual([null, null])

    // Tải lại: vẫn là tab đó ⇒ giữ người bệnh vừa tiếp nhận và vai trò
    await page.reload()
    await expect(page.locator('main tbody tr', { hasText: upper })).toHaveCount(1)
    await expect(account).toContainText('Lễ tân')

    // Tab mới (cùng trình duyệt): dữ liệu mẫu mới, vào thẳng với Quản trị viên
    const tab2 = await page.context().newPage()
    const errors2 = trackErrors(tab2)
    await tab2.goto('/')
    await expect(tab2.getByRole('heading', { level: 1, name: 'Lễ tân' })).toBeVisible()
    await expect(tab2.getByRole('button', { name: /^Tài khoản:/ })).toContainText('Quản trị viên')
    await expect(tab2.locator('main tbody tr').first()).toBeVisible()
    await expect(tab2.locator('main tbody tr', { hasText: upper })).toHaveCount(0)
    await tab2.close()

    // Tab cũ không bị tab mới ghi đè
    await page.reload()
    await expect(page.locator('main tbody tr', { hasText: upper })).toHaveCount(1)
    expect(errors).toEqual([])
    expect(errors2).toEqual([])
  })

  test('bỏ trống trường bắt buộc thì không đăng ký được', async ({ page }) => {
    await page.goto('/')
    const before = await chipCount(page, 'Tất cả')
    await page.getByRole('button', { name: 'Thêm mới' }).click()
    await page.locator('main').getByRole('button', { name: 'Đăng ký khám' }).click()
    // Vẫn ở form tiếp nhận
    await expect(page.locator('main').getByText('Tiếp nhận người bệnh mới')).toBeVisible()
    // Con trỏ tới ô lỗi đầu tiên (Họ và tên), không nằm lại ở nút cuối màn
    await expect(page.locator('main').getByRole('textbox', { name: /^Họ và tên/ }).first()).toBeFocused()
    // Điền tên rồi bấm lại: con trỏ tới ô lỗi tiếp theo (Điện thoại)
    await page.locator('main').getByRole('textbox', { name: /^Họ và tên/ }).first().fill('Thử Lỗi')
    await page.locator('main').getByRole('button', { name: 'Đăng ký khám' }).click()
    await expect(page.locator('main').getByRole('textbox', { name: /^Điện thoại/ }).first()).toBeFocused()
    // Đã gõ tên nên quay lại danh sách thì hỏi bỏ thay đổi
    await page.locator('main').getByRole('button', { name: 'Danh sách lễ tân' }).click()
    await page.getByRole('alertdialog').getByRole('button', { name: 'Có' }).click()
    expect(await chipCount(page, 'Tất cả')).toBe(before)
  })

  test('CCCD, Mã BHYT sai và bé dưới 16 tuổi thiếu người thân: không đăng ký được (như ngăn Người bệnh)', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('button', { name: 'Thêm mới' }).click()
    const main = page.locator('main')
    await main.getByRole('textbox', { name: 'Họ và tên*' }).fill('Đinh Thử Luật')
    await main.getByRole('textbox', { name: 'Điện thoại*' }).fill('0912000333')
    await main.getByRole('textbox', { name: 'Ngày sinh*' }).fill('01/02/2020')
    await main.getByRole('combobox', { name: 'Tỉnh/Thành phố: Chọn tỉnh/thành phố' }).click()
    await page.getByRole('option', { name: 'TP. Hồ Chí Minh' }).click()
    await main.getByRole('textbox', { name: 'CCCD' }).fill('07920')
    await main.getByRole('textbox', { name: 'Mã BHYT' }).fill('TE179')
    await main.getByRole('button', { name: 'Đăng ký khám' }).click()
    await expect(main.getByText('CCCD gồm 12 chữ số')).toBeVisible()
    await expect(main.getByText('Mã BHYT gồm 15 ký tự (vd: TE1790123456789)')).toBeVisible()
    await expect(main.getByText('Người bệnh dưới 16 tuổi cần thông tin người thân')).toBeVisible()
    await expect(main.getByText('Tiếp nhận người bệnh mới')).toBeVisible()
    // Sửa xong thì lỗi tự mất
    await main.getByRole('textbox', { name: 'CCCD' }).fill('079201001234')
    await main.getByRole('textbox', { name: 'Mã BHYT' }).fill('TE1790123456789')
    await fillRelative(page)
    await expect(main.getByText('CCCD gồm 12 chữ số')).toHaveCount(0)
    await expect(main.getByText('Người bệnh dưới 16 tuổi cần thông tin người thân')).toHaveCount(0)
  })
})

test.describe('Huỷ lượt — hoàn tiền theo dòng', () => {
  test('thu công khám ở quầy → huỷ không hoàn → hoàn sau ở ngăn chi tiết lượt', async ({ page }) => {
    const errors = trackErrors(page)
    await page.goto('/')
    await page.getByRole('button', { name: 'Thêm mới' }).click()
    const main = page.locator('main')
    await main.getByRole('textbox', { name: 'Họ và tên*' }).fill('Lý Thử Hoàn')
    await main.getByRole('textbox', { name: 'Điện thoại*' }).fill('0912000555')
    await main.getByRole('textbox', { name: 'Ngày sinh*' }).fill('01/02/2020')
    await main.getByRole('combobox', { name: 'Tỉnh/Thành phố: Chọn tỉnh/thành phố' }).click()
    await page.getByRole('option', { name: 'TP. Hồ Chí Minh' }).click()
    await fillRelative(page)
    await main.getByRole('combobox', { name: /^Công khám:/ }).click()
    await page.getByRole('option', { name: /Khám nhi tổng quát/ }).click()
    await main.getByRole('button', { name: 'Thu tiền', exact: true }).click()
    await page.getByRole('dialog', { name: 'Thu tiền tiếp nhận' }).getByRole('button', { name: 'Xác nhận thu 150.000đ' }).click()
    await main.getByRole('button', { name: 'Đăng ký khám' }).click()

    const row = page.locator('main tbody tr', { hasText: 'LÝ THỬ HOÀN' })
    await row.getByRole('button', { name: /^Mở lượt khám YMD/ }).click()
    await page.getByRole('button', { name: 'Huỷ lượt', exact: true }).click()
    const cancel = page.getByRole('dialog', { name: 'Huỷ lượt khám' })
    await cancel.getByRole('button', { name: 'Đăng ký nhầm' }).click()
    // Mặc định hoàn công khám (bé chưa khám); bỏ tích = giữ tiền
    await expect(cancel.getByText('Số tiền hoàn')).toBeVisible()
    await cancel.getByText('Khám nhi tổng quát').click()
    await expect(cancel.getByText('Giữ lại 150.000đ', { exact: false })).toBeVisible()
    await cancel.getByRole('button', { name: 'Xác nhận huỷ' }).click()
    await expect(cancel).toHaveCount(0)

    // Người nhà xin lại tiền: hoàn ở ngăn chi tiết lượt
    await page.getByRole('button', { name: 'Hoàn tiền · 150.000đ' }).click()
    const refund = page.getByRole('dialog', { name: 'Hoàn tiền' })
    await refund.getByRole('button', { name: 'Hoàn 150.000đ' }).click()
    await expect(page.getByRole('status').filter({ hasText: 'Đã hoàn tiền' })).toBeVisible()
    await expect(page.getByRole('button', { name: /^Hoàn tiền · / })).toHaveCount(0)
    await page.keyboard.press('Escape')
    await expect(row).toContainText('Đã hoàn tiền')

    // Báo cáo Doanh thu: dòng hoàn ghi hình thức hoàn để thu ngân đối soát quỹ
    await openScreen(page, 'Quản lý', 'Báo cáo')
    await page.locator('main').getByRole('button', { name: 'Doanh thu bán hàng', exact: true }).click()
    await page.locator('main').getByRole('button', { name: /^Mở chi tiết ngày/ }).first().click()
    await expect(page.locator('main tbody').getByText(/^Hoàn tiền \(Tiền mặt\) · /).first()).toBeVisible()
    expect(errors).toEqual([])
  })
})

test.describe('Lễ tân — cột', () => {
  test('ẩn cột đang sắp xếp thì bỏ sắp xếp theo cột đó; hiện lại không còn mũi tên', async ({ page }) => {
    await page.goto('/')
    const main = page.locator('main')
    const th = main.locator('thead th').filter({ hasText: 'Giờ khám' })
    await th.getByRole('button').click()
    await expect(th).toHaveAttribute('aria-sort', 'ascending')
    const toggleCol = async () => {
      await main.getByRole('button', { name: 'Ẩn/hiện cột' }).click()
      await page.getByRole('menuitemcheckbox', { name: 'Giờ Khám' }).click()
      await page.keyboard.press('Escape')
    }
    await toggleCol()
    await expect(th).toHaveCount(0)
    await toggleCol()
    await expect(th).toHaveAttribute('aria-sort', 'none')
  })
})

test.describe('Lễ tân — lượt trùng', () => {
  test('bệnh cũ đã có lượt chưa khám trong ngày: hỏi lại trước khi tạo lượt thứ hai', async ({ page }) => {
    const errors = trackErrors(page)
    await page.goto('/')
    const upper = await registerNewPatient(page, 'Lê Thử Trùng', '0912000111')
    await expect(page.getByRole('status').filter({ hasText: `Đã đăng ký khám: ${upper}` })).toBeVisible()
    const rows = page.locator('main tbody tr', { hasText: upper })
    await expect(rows).toHaveCount(1)

    const pick = async () => {
      await page.locator('main').getByRole('button', { name: 'Thêm cũ' }).click()
      const box = page.getByRole('dialog', { name: 'Tìm người bệnh cũ' })
      await box.getByRole('textbox').fill('0912000111')
      await box.getByRole('button', { name: new RegExp(upper) }).click()
    }
    await pick()
    const main = page.locator('main')
    await main.getByRole('button', { name: 'Đăng ký khám' }).click()
    const ask = page.getByRole('dialog', { name: 'Bé đã có lượt khám trong ngày' })
    await expect(ask).toContainText('Đã đăng ký')
    // Quay lại: không tạo gì, vẫn ở form
    await ask.getByRole('button', { name: 'Quay lại' }).click()
    await expect(ask).toHaveCount(0)
    await expect(main.getByRole('button', { name: 'Đăng ký khám' })).toBeVisible()
    // Vẫn tạo: lượt thứ hai
    await main.getByRole('button', { name: 'Đăng ký khám' }).click()
    await ask.getByRole('button', { name: 'Vẫn tạo lượt mới' }).click()
    await expect(page.getByRole('status').filter({ hasText: `Đã đăng ký khám: ${upper}` }).last()).toBeVisible()
    await expect(rows).toHaveCount(2)
    expect(errors).toEqual([])
  })

  test('tìm bệnh cũ bằng SĐT của bố / mẹ (khác số của bé): ra đúng bé, hiện số người thân đã khớp', async ({ page }) => {
    const errors = trackErrors(page)
    await page.goto('/')
    await page.waitForFunction(() => !!JSON.parse(sessionStorage.getItem('clinic-his:state') ?? '{}').visits)
    const target = await page.evaluate(() => {
      const s = JSON.parse(sessionStorage.getItem('clinic-his:state') ?? '{}')
      const p = s.patients.find((x: { phone: string; relative?: { phone?: string } }) => x.relative?.phone && x.relative.phone !== x.phone)
      return { fullName: p.fullName as string, relPhone: (p.relative.phone as string).replace(/\D/g, '') }
    })
    await page.locator('main').getByRole('button', { name: 'Thêm cũ' }).click()
    const box = page.getByRole('dialog', { name: 'Tìm người bệnh cũ' })
    await box.getByRole('textbox').fill(target.relPhone)
    const hit = box.getByRole('button', { name: new RegExp(target.fullName, 'i') }).first()
    await expect(hit).toBeVisible()
    await expect(hit).toContainText('SĐT người thân')
    await page.keyboard.press('Escape')
    expect(errors).toEqual([])
  })

  test('nhận bệnh cũ: chỉ ghi mục đã sửa, họ tên trong hồ sơ không bị đổi sang IN HOA', async ({ page }) => {
    const errors = trackErrors(page)
    await page.goto('/')
    // Một người bệnh mẫu có tên viết thường, chưa có lượt mở hôm nay (để không bị hỏi lượt trùng)
    await page.waitForFunction(() => !!JSON.parse(sessionStorage.getItem('clinic-his:state') ?? '{}').visits)
    const target = await page.evaluate(() => {
      const s = JSON.parse(sessionStorage.getItem('clinic-his:state') ?? '{}')
      const d = new Date()
      const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
      const open = new Set(
        s.visits.filter((v: { date: string; status: string }) => v.date === today && !['done', 'cancelled'].includes(v.status)).map((v: { patientId: string }) => v.patientId),
      )
      const p = s.patients.find((x: { id: string; fullName: string }) => x.fullName !== x.fullName.toLocaleUpperCase('vi') && !open.has(x.id))
      return { id: p.id as string, fullName: p.fullName as string, phone: p.phone as string, address: p.address as string }
    })
    await page.locator('main').getByRole('button', { name: 'Thêm cũ' }).click()
    const box = page.getByRole('dialog', { name: 'Tìm người bệnh cũ' })
    await box.getByRole('textbox').fill(target.phone)
    await box.getByRole('button', { name: new RegExp(target.fullName, 'i') }).first().click()
    const main = page.locator('main')
    await main.getByRole('textbox', { name: 'Điện thoại*' }).fill('0977000111')
    await main.getByRole('button', { name: 'Đăng ký khám' }).click()
    await expect(page.getByRole('status').filter({ hasText: 'Đã cập nhật hồ sơ: điện thoại' })).toBeVisible()

    // App ghi bộ nhớ của tab theo nhịp: chờ tới khi lưu xong
    await expect
      .poll(() =>
        page.evaluate((id) => {
          const s = JSON.parse(sessionStorage.getItem('clinic-his:state') ?? '{}')
          const p = s.patients.find((x: { id: string }) => x.id === id)
          return { fullName: p.fullName as string, phone: p.phone as string, address: p.address as string }
        }, target.id),
      )
      .toEqual({ fullName: target.fullName, phone: '0977000111', address: target.address })
    expect(errors).toEqual([])
  })

  test('ô Dị ứng ở form tiếp nhận: bệnh mới ghi vào hồ sơ; nhận bệnh cũ thì điền sẵn, sửa thì chỉ ghi dị ứng', async ({ page }) => {
    const errors = trackErrors(page)
    await page.goto('/')
    const main = page.locator('main')
    // Anh chị em có thể dùng chung SĐT ⇒ tìm theo cả tên
    const allergiesOf = (phone: string, name: string) =>
      page.evaluate(([ph, nm]) => {
        const s = JSON.parse(sessionStorage.getItem('clinic-his:state') ?? '{}')
        const p = s.patients?.find((x: { phone: string; fullName: string }) => x.phone === ph && x.fullName.toLocaleUpperCase('vi') === nm.toLocaleUpperCase('vi'))
        return p ? (p.allergies as string) : null
      }, [phone, name])

    // Bệnh mới: gõ dị ứng ở form tiếp nhận ⇒ lưu vào hồ sơ
    await page.getByRole('button', { name: 'Thêm mới' }).click()
    await main.getByRole('textbox', { name: 'Họ và tên*' }).fill('Phan Dị Ứng')
    await main.getByRole('textbox', { name: 'Điện thoại*' }).fill('0912000333')
    await main.getByRole('textbox', { name: 'Ngày sinh*' }).fill('01/02/2020')
    await main.getByRole('combobox', { name: 'Tỉnh/Thành phố: Chọn tỉnh/thành phố' }).click()
    await page.getByRole('option', { name: 'TP. Hồ Chí Minh' }).click()
    await main.getByRole('textbox', { name: 'Dị ứng' }).fill('  Amoxicillin  ')
    await fillRelative(page)
    await main.getByRole('button', { name: 'Đăng ký khám' }).click()
    await expect(page.getByRole('status').filter({ hasText: 'Đã đăng ký khám: PHAN DỊ ỨNG' })).toBeVisible()
    await expect.poll(() => allergiesOf('0912000333', 'Phan Dị Ứng')).toBe('Amoxicillin')

    // Bệnh cũ có dị ứng, chưa có lượt mở hôm nay: chọn hồ sơ ⇒ ô Dị ứng điền sẵn; sửa ⇒ báo đã cập nhật "dị ứng"
    const target = await page.evaluate(() => {
      const s = JSON.parse(sessionStorage.getItem('clinic-his:state') ?? '{}')
      const d = new Date()
      const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
      const open = new Set(
        s.visits.filter((v: { date: string; status: string }) => v.date === today && !['done', 'cancelled'].includes(v.status)).map((v: { patientId: string }) => v.patientId),
      )
      const p = s.patients.find((x: { id: string; allergies?: string }) => x.allergies && !open.has(x.id))
      return { fullName: p.fullName as string, phone: p.phone as string, allergies: p.allergies as string }
    })
    await main.getByRole('button', { name: 'Thêm cũ' }).click()
    const box = page.getByRole('dialog', { name: 'Tìm người bệnh cũ' })
    await box.getByRole('textbox').fill(target.phone)
    await box.getByRole('button', { name: new RegExp(target.fullName, 'i') }).first().click()
    const allergyBox = main.getByRole('textbox', { name: 'Dị ứng' })
    await expect(allergyBox).toHaveValue(target.allergies)
    await allergyBox.fill(`${target.allergies}, Ibuprofen`)
    await main.getByRole('button', { name: 'Đăng ký khám' }).click()
    await expect(page.getByRole('status').filter({ hasText: 'Đã cập nhật hồ sơ: dị ứng' })).toBeVisible()
    await expect.poll(() => allergiesOf(target.phone, target.fullName)).toBe(`${target.allergies}, Ibuprofen`)
    expect(errors).toEqual([])
  })
})

test.describe('Khám bệnh', () => {
  test('khám người bệnh đang chờ: sinh hiệu, chẩn đoán ICD, kê thuốc, hoàn thành', async ({ page }) => {
    const errors = trackErrors(page)
    await page.goto('/')
    await openScreen(page, 'Phòng khám', 'Khám bệnh')
    await expect(page.getByRole('heading', { level: 1, name: 'Khám bệnh' })).toBeVisible()
    const waiting = await chipCount(page, 'Chờ khám')
    const done = await chipCount(page, 'Đã khám')
    expect(waiting).toBeGreaterThan(0)

    await page.locator('main').getByRole('button', { name: /^Chờ khám \(/ }).click()
    await page.locator('main tbody tr').first().click()

    const main = page.locator('main')
    await expect(main.getByRole('complementary', { name: 'Hàng chờ khám' })).toBeVisible()
    await main.getByRole('textbox', { name: 'Chiều cao (cm)' }).fill('95')
    await main.getByRole('textbox', { name: 'Cân nặng (kg)' }).fill('14')

    const dxSearch = main.getByRole('textbox', { name: /Tìm hoặc thêm chẩn đoán/ })
    await dxSearch.fill('J02')
    await page.getByRole('option', { name: /J02\.9/ }).click()
    // Chip chẩn đoán vừa chọn (lịch sử bệnh bên cạnh có thể có "(J02.9) …" của lượt cũ)
    await expect(main.getByText('J02.9 Viêm họng cấp tính, không xác định', { exact: true })).toBeVisible()
    // Đã chọn mã thì đóng danh sách là xoá chữ tìm (không còn "J02" lơ lửng như chưa nhập xong)
    await page.keyboard.press('Escape')
    await expect(dxSearch).toHaveValue('')
    // Ô trống: Enter (lúc danh sách đóng hay mở) không chọn ngầm mã đầu danh sách
    const dxChips = main.locator('#sec-diagnosis').getByRole('button', { name: /^Bỏ / })
    await expect(dxChips).toHaveCount(1)
    // Chuột để ngoài danh sách (di chuột lên một dòng thì dòng đó được tô, Enter chọn dòng đó — đúng ý)
    await page.mouse.move(5, 5)
    await dxSearch.press('Enter')
    await expect(page.getByRole('listbox')).toBeVisible()
    await dxSearch.press('Enter')
    await expect(dxChips).toHaveCount(1)
    // Gõ chữ thì dòng đầu được tô, Enter chọn dòng đó như trước
    await dxSearch.fill('J06.9')
    await dxSearch.press('Enter')
    await expect(dxChips).toHaveCount(2)
    await main.locator('#sec-diagnosis').getByRole('button', { name: /^Bỏ Nhiễm trùng đường hô hấp trên/ }).click()
    await expect(dxChips).toHaveCount(1)
    // Chẩn đoán tự do gõ lại khác hoa thường / thừa dấu cách: không thêm lần hai
    await dxSearch.fill('sốt  cao kéo dài')
    await page.getByRole('button', { name: /không mã ICD/ }).click()
    await dxSearch.fill('Sốt cao kéo dài')
    await page.getByRole('button', { name: /không mã ICD/ }).click()
    await expect(dxChips).toHaveCount(2)
    await expect(main.locator('#sec-diagnosis').getByRole('button', { name: 'Bỏ sốt cao kéo dài' })).toHaveCount(1)
    await page.keyboard.press('Escape')

    await main.getByRole('textbox', { name: 'Tìm theo tên thuốc, hoạt chất' }).fill('Para')
    await page.getByRole('option', { name: /Paracetamol 250mg/ }).click()
    await expect(main.getByRole('spinbutton', { name: 'Số lượng Paracetamol 250mg' })).toHaveValue('6')
    // TT 26/2025: mỗi lần kê tối đa 30 ngày — chỉ nhắc, không chặn
    const days = main.getByRole('spinbutton', { name: 'Số ngày dùng Paracetamol 250mg' })
    await days.fill('35')
    await expect(main.getByText('Quá 30 ngày / lần kê')).toBeVisible()
    await days.fill('3')
    await expect(main.getByText('Quá 30 ngày / lần kê')).toHaveCount(0)
    // Đơn in: đường dùng + số lần / ngày, số lượng một chữ số có số 0 phía trước, hạn lĩnh thuốc 05 ngày
    await main.getByRole('button', { name: 'In đơn thuốc' }).click()
    const doc = page.locator('.print-area')
    await expect(doc).toContainText('Uống, ngày 2 lần — Sáng: 1 Gói, Chiều: 1 Gói × 3 ngày')
    await expect(doc).toContainText('06 Gói')
    await expect(doc).toContainText('trong 05 ngày kể từ ngày kê đơn')
    await page.getByRole('dialog', { name: 'Đơn thuốc' }).getByRole('button', { name: 'Đóng', exact: true }).last().click()

    await main.getByRole('button', { name: 'Hoàn thành' }).click()
    await expect(page.getByRole('status').filter({ hasText: 'Đã hoàn thành khám' })).toContainText('J02.9')

    // Đếm lại ở danh sách: chờ giảm 1, đã khám tăng 1
    await main.getByRole('button', { name: 'Danh sách' }).click()
    await expect.poll(() => chipCount(page, 'Chờ khám')).toBe(waiting - 1)
    expect(await chipCount(page, 'Đã khám')).toBe(done + 1)
    expect(errors).toEqual([])
  })
})

test.describe('Khám bệnh — đơn thuốc cần chẩn đoán', () => {
  test('đã kê thuốc mà chưa có chẩn đoán: không hoàn thành được, đưa tới ô chẩn đoán', async ({ page }) => {
    const errors = trackErrors(page)
    await page.goto('/')
    await openScreen(page, 'Phòng khám', 'Khám bệnh')
    await page.locator('main').getByRole('button', { name: /^Chờ khám \(/ }).click()
    await page.locator('main tbody tr').first().click()
    const main = page.locator('main')
    await main.getByRole('textbox', { name: 'Chiều cao (cm)' }).fill('95')
    await main.getByRole('textbox', { name: 'Cân nặng (kg)' }).fill('14')
    await main.getByRole('textbox', { name: 'Tìm theo tên thuốc, hoạt chất' }).fill('Para')
    await page.getByRole('option', { name: /Paracetamol 250mg/ }).click()
    await main.getByRole('button', { name: 'Hoàn thành' }).click()
    await expect(page.getByRole('status').filter({ hasText: 'Nhập chẩn đoán trước khi hoàn thành' })).toBeVisible()
    await expect(page.getByRole('alertdialog')).toHaveCount(0)
    await expect(page.getByRole('status').filter({ hasText: 'Đã hoàn thành khám' })).toHaveCount(0)
    expect(errors).toEqual([])
  })
})

test.describe('Thông báo nổi', () => {
  test('lưu ở màn khám rồi mở hộp Thu tiền: thông báo không đè lên nút ở chân hộp', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 600 })
    const errors = trackErrors(page)
    await page.goto('/')
    await openScreen(page, 'Phòng khám', 'Khám bệnh')
    await page.locator('main').getByRole('button', { name: /^Chờ khám \(/ }).click()
    await page.locator('main tbody tr').first().click()
    const main = page.locator('main')
    // Chọn công khám có phí để có nút Thu tiền
    await main.getByRole('button', { name: /^Công khám:/ }).click()
    await page.getByRole('option', { name: /Khám nhi tổng quát/ }).click()
    await main.getByRole('textbox', { name: 'Chiều cao (cm)' }).fill('96')
    await main.getByRole('button', { name: 'Lưu', exact: true }).click()
    const toast = page.getByRole('status').filter({ hasText: 'Đã lưu thông tin khám' })
    await expect(toast).toBeVisible()
    await main.getByRole('button', { name: 'Thu tiền', exact: true }).click()
    const footer = page.getByRole('dialog', { name: 'Thu tiền' }).locator('[data-bottom-bar]')
    await expect(footer).toBeVisible()
    // Đợi hộp thoại hết hiệu ứng mở rồi so vị trí
    await page.waitForTimeout(400)
    const a = (await toast.locator('> div').first().boundingBox())!
    const b = (await footer.boundingBox())!
    const overlap = a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height
    expect(overlap).toBe(false)
    expect(errors).toEqual([])
  })
})

test.describe('Thu tiền', () => {
  test('thu đủ tiền một lượt chưa thanh toán → dòng chuyển "Đã thanh toán"', async ({ page }) => {
    const errors = trackErrors(page)
    await page.goto('/')
    const row = page.locator('main tbody tr', { hasText: 'Chưa thanh toán' }).first()
    const code = (await row.locator('td').nth(1).innerText()).trim()
    expect(code).toMatch(/^YMD\d+$/)

    // Ô "Chưa thanh toán" là nút thật: bấm là mở hộp Thu tiền
    await row.getByRole('button', { name: `Thu tiền lượt ${code}` }).click()
    const dialog = page.getByRole('dialog', { name: 'Thu tiền' })
    await expect(dialog).toBeVisible()
    await expect(dialog.getByText(code)).toBeVisible()
    await dialog.getByRole('button', { name: 'Thanh toán', exact: true }).click()
    await expect(dialog).toHaveCount(0)

    // Đóng phiếu thu rồi xem lại dòng trong bảng
    await page.keyboard.press('Escape')
    await expect(page.locator('main tbody tr', { hasText: code })).toContainText('Đã thanh toán')
    expect(errors).toEqual([])
  })

  test('ô giảm giá không vượt giá dòng / 100%: gõ thừa số 0 thì ô dừng ở đúng số thật được giảm', async ({ page }) => {
    const errors = trackErrors(page)
    await page.goto('/')
    const row = page.locator('main tbody tr', { hasText: 'Chưa thanh toán' }).first()
    const code = (await row.locator('td').nth(1).innerText()).trim()
    await row.getByRole('button', { name: `Thu tiền lượt ${code}` }).click()
    const dialog = page.getByRole('dialog', { name: 'Thu tiền' })
    // Dòng dịch vụ đầu tiên, giữ cố định theo tên (tên ô giảm giá đổi khi chuyển VNĐ / %)
    const firstLine = dialog.locator('tbody tr').filter({ has: page.getByRole('textbox', { name: /^Giảm giá .+ \(VNĐ\)$/ }) }).first()
    const name = (await firstLine.locator('td').nth(1).innerText()).trim()
    const line = dialog.locator('tbody tr').filter({ has: page.getByRole('cell', { name, exact: true }) })
    const price = (await line.locator('td').nth(4).innerText()).trim()
    const discount = line.getByRole('textbox', { name: /^Giảm giá / })
    await discount.fill('999999999')
    await expect(discount).toHaveValue(price)
    await expect(line.locator('td').last()).toHaveText('0')
    // Chuyển sang %: gõ 150 thì dừng ở 100
    await line.getByRole('button', { name: /theo %$/ }).click()
    await discount.fill('150')
    await expect(discount).toHaveValue('100')
    await expect(line.locator('td').last()).toHaveText('0')
    expect(errors).toEqual([])
  })
})

test.describe('Cận lâm sàng', () => {
  test('chỉ định xét nghiệm nhập ở quầy tới phòng Xét nghiệm ngay khi tiếp nhận', async ({ page }) => {
    const errors = trackErrors(page)
    await page.goto('/')
    await page.getByRole('button', { name: 'Thêm mới' }).click()
    const main = page.locator('main')
    await main.getByRole('textbox', { name: 'Họ và tên*' }).fill('Phan Xét Nghiệm')
    await main.getByRole('textbox', { name: 'Điện thoại*' }).fill('0912000111')
    await main.getByRole('textbox', { name: 'Ngày sinh*' }).fill('01/02/2020')
    await main.getByRole('combobox', { name: 'Tỉnh/Thành phố: Chọn tỉnh/thành phố' }).click()
    await page.getByRole('option', { name: 'TP. Hồ Chí Minh' }).click()
    await fillRelative(page)

    await main.getByRole('button', { name: 'Thêm chỉ định' }).first().click()
    const dialog = page.getByRole('dialog')
    await dialog.getByRole('button', { name: /^Xét nghiệm/ }).first().click()
    await dialog.getByRole('button', { name: /^Thêm chỉ định / }).first().click()
    await dialog.getByRole('button', { name: 'Tạo chỉ định' }).click()
    await expect(dialog).toHaveCount(0)

    await main.getByRole('button', { name: 'Khám bệnh' }).click()
    await expect(page.getByRole('heading', { level: 2, name: 'Khám bệnh' })).toBeVisible()
    // Màn khám chỉ có một h1: lượt đang khám
    await expect(page.locator('main h1')).toHaveCount(1)
    await openScreen(page, 'Cận lâm sàng', 'Xét nghiệm')
    const row = page.locator('main tbody tr', { hasText: /PHAN XÉT NGHIỆM/i })
    await expect(row).toHaveCount(1)
    // Nút trên từng dòng đọc kèm mã phiếu / tên dịch vụ: trình đọc màn hình phân biệt được các dòng
    await expect(row.getByRole('button', { name: /^Trạng thái thực hiện phiếu I\d+: Chờ thực hiện$/ })).toBeVisible()
    await row.getByRole('button', { name: /^Mở chỉ định I\d+$/ }).click()
    await expect(page.locator('main').getByRole('button', { name: /^Trả kết quả \S/ })).toBeVisible()
    expect(errors).toEqual([])
  })

  test('lưu combo hai lần cùng tên: lần sau thêm số, không có hai combo trùng tên', async ({ page }) => {
    const errors = trackErrors(page)
    await page.goto('/')
    await page.getByRole('button', { name: 'Thêm mới' }).click()
    const main = page.locator('main')
    const saveAsCombo = async () => {
      await main.getByRole('button', { name: 'Thêm chỉ định' }).first().click()
      const dialog = page.getByRole('dialog')
      await dialog.getByRole('button', { name: /^Xét nghiệm/ }).first().click()
      await dialog.getByRole('button', { name: /^Thêm chỉ định / }).first().click()
      await dialog.getByRole('checkbox', { name: 'Lưu thành combo thường dùng' }).check()
      await dialog.getByRole('textbox', { name: 'Tên combo' }).fill('Combo thử sốt')
      await dialog.getByRole('button', { name: 'Tạo chỉ định' }).click()
      await expect(dialog).toHaveCount(0)
    }
    await saveAsCombo()
    await expect(page.getByRole('status').filter({ hasText: 'Đã lưu "Combo thử sốt" vào mục Combo' })).toBeVisible()
    await saveAsCombo()
    await expect(page.getByRole('status').filter({ hasText: 'Đã lưu "Combo thử sốt 2" vào mục Combo' })).toBeVisible()
    expect(errors).toEqual([])
  })
})

test.describe('Báo cáo', () => {
  test('chọn kỳ "Tuỳ chọn": bấm ngày trong lịch không làm đóng bảng chọn, Esc chỉ đóng lịch', async ({ page }) => {
    const errors = trackErrors(page)
    await page.goto('/')
    await openScreen(page, 'Quản lý', 'Báo cáo')
    await page.locator('main').getByRole('button', { name: /30 ngày trước/ }).click()
    const apply = page.getByRole('button', { name: 'Áp dụng' })
    await expect(apply).toBeVisible()

    // Mở lịch "Đến ngày" rồi Esc: chỉ lịch đóng
    const dateButton = (label: string) => page.getByText(label, { exact: true }).locator('xpath=..').getByRole('button')
    await dateButton('Đến ngày').click()
    await expect(page.getByRole('button', { name: 'Trước', exact: true })).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('button', { name: 'Trước', exact: true })).toHaveCount(0)
    await expect(apply).toBeVisible()

    // Chọn ngày 10 ở lịch "Từ ngày": bảng chọn vẫn mở, áp dụng được
    await dateButton('Từ ngày').click()
    await page.getByRole('button', { name: '10', exact: true }).click()
    await expect(page.getByText(/Kỳ báo cáo: 10\//)).toBeVisible()
    await apply.click()
    await expect(page.locator('main').getByRole('button', { name: /^10\/\d{2}\/\d{4} – / })).toBeVisible()
    expect(errors).toEqual([])
  })

  test('Sổ khám bệnh: tuổi bé dưới 24 tháng ghi số tháng (như Lễ tân), không ghi "0 tuổi" / "1 tuổi"', async ({ page }) => {
    await page.goto('/')
    await openScreen(page, 'Quản lý', 'Báo cáo')
    await page.locator('main').getByRole('button', { name: 'Sổ khám bệnh', exact: true }).click()
    // Cột 5, 6 (Tuổi Nam / Tuổi Nữ) của các dòng người bệnh trong ngày
    const ages = (await page.locator('main tbody tr').evaluateAll((rows) =>
      rows.flatMap((r) => [...r.querySelectorAll('td')].slice(4, 6).map((td) => td.textContent?.trim() ?? '')).filter(Boolean),
    )) as string[]
    expect(ages.length).toBeGreaterThan(0)
    for (const a of ages) expect(a).toMatch(/^(\d+ ngày|([1-9]|1\d|2[0-3]) tháng|([2-9]|\d{2,}) tuổi) \(\d{4}\)$/)
  })
})

test.describe('Thiết lập CLS — mẫu kết quả', () => {
  test('soạn dở rồi Đóng thì hỏi lại; xoá mẫu phải xác nhận', async ({ page }) => {
    const errors = trackErrors(page)
    await page.goto('/')
    await openScreen(page, 'Cận lâm sàng', 'Thiết lập')
    await page.locator('main tbody tr').first().getByRole('button', { name: 'Hành động' }).click()
    await page.getByRole('menuitem', { name: 'Cài đặt mẫu' }).click()
    const dlg = page.getByRole('dialog', { name: /^Cài đặt mẫu:/ })
    const name = dlg.getByRole('textbox', { name: /^Tên mẫu/ })
    await name.fill('Mẫu thử E2E')
    const ask = page.getByRole('alertdialog', { name: 'Huỷ các thay đổi?' })
    await dlg.getByRole('button', { name: 'Đóng', exact: true }).last().click()
    await expect(ask).toBeVisible()
    await ask.getByRole('button', { name: 'Không' }).click()
    await expect(name).toHaveValue('Mẫu thử E2E')
    await dlg.getByRole('button', { name: 'Lưu mẫu' }).click()
    await expect(page.getByRole('status').filter({ hasText: 'Đã lưu mẫu kết quả' })).toBeVisible()
    // Xoá: hỏi xác nhận, "Huỷ" thì mẫu còn
    await dlg.getByRole('button', { name: 'Xoá mẫu Mẫu thử E2E' }).click()
    const del = page.getByRole('alertdialog', { name: 'Bạn có chắc muốn xoá?' })
    await del.getByRole('button', { name: 'Huỷ' }).click()
    await expect(dlg.getByRole('button', { name: 'Mẫu thử E2E', exact: true })).toBeVisible()
    await dlg.getByRole('button', { name: 'Xoá mẫu Mẫu thử E2E' }).click()
    await del.getByRole('button', { name: 'Xác nhận' }).click()
    await expect(dlg.getByRole('button', { name: 'Mẫu thử E2E', exact: true })).toHaveCount(0)
    // Chưa sửa gì: Đóng không hỏi
    await dlg.getByRole('button', { name: 'Đóng', exact: true }).last().click()
    await expect(dlg).toHaveCount(0)
    expect(errors).toEqual([])
  })
})

test.describe('Lịch hẹn', () => {
  test('"Kỳ trước" đếm theo cùng bộ lọc trạng thái với số kỳ này', async ({ page }) => {
    await page.goto('/')
    await openScreen(page, 'Lịch', 'Lịch hẹn')
    const main = page.locator('main')
    const prevText = async () => Number((await main.getByText(/^Kỳ trước:/).textContent())!.replace(/\D/g, ''))
    // Kỳ này mặc định là hôm nay ⇒ kỳ trước là hôm qua; đếm lịch đặt trước hôm qua theo trạng thái từ dữ liệu đã lưu.
    // App ghi bộ nhớ của tab trễ 400 ms sau thao tác cuối ⇒ tab mới phải chờ có dữ liệu rồi mới đọc (máy CI chậm hay đọc hụt).
    await page.waitForFunction(() => !!JSON.parse(sessionStorage.getItem('clinic-his:state') ?? '{}').visits)
    const expected = (status: string | null) =>
      page.evaluate((st) => {
        const s = JSON.parse(sessionStorage.getItem('clinic-his:state') ?? '{}')
        const d = new Date(Date.now() - 86_400_000).toLocaleDateString('sv')
        return s.visits.filter((v: { category: string; date: string; status: string }) => v.category === 'booked' && v.date === d && (!st || v.status === st)).length
      }, status)
    await expect.poll(prevText).toBe(await expected(null))
    await main.getByRole('button', { name: /^Đã khám \(/ }).click()
    await expect.poll(prevText).toBe(await expected('done'))
    await main.getByRole('button', { name: /^Huỷ khám \(/ }).click()
    await expect.poll(prevText).toBe(await expected('cancelled'))
  })

  test('đặt lịch ngày mai ngay tại quầy → là lịch đặt trước (hiện trong Lịch hẹn)', async ({ page }) => {
    const errors = trackErrors(page)
    await page.goto('/')
    await page.getByRole('button', { name: 'Thêm mới' }).click()
    const main = page.locator('main')
    await main.getByRole('textbox', { name: 'Họ và tên*' }).fill('Võ Hẹn Mai')
    await main.getByRole('textbox', { name: 'Điện thoại*' }).fill('0912000222')
    await main.getByRole('textbox', { name: 'Ngày sinh*' }).fill('01/02/2020')
    await main.getByRole('combobox', { name: 'Tỉnh/Thành phố: Chọn tỉnh/thành phố' }).click()
    await page.getByRole('option', { name: 'TP. Hồ Chí Minh' }).click()
    await fillRelative(page)
    const t = new Date(Date.now() + 86_400_000)
    const tomorrow = `${String(t.getDate()).padStart(2, '0')}/${String(t.getMonth() + 1).padStart(2, '0')}/${t.getFullYear()}`
    const dateBox = main.getByRole('textbox', { name: 'Ngày khám*' })
    await dateBox.fill(tomorrow)
    await dateBox.press('Tab')
    // "Khám bệnh" là vào khám ngay: chỉ cho hôm nay
    await main.getByRole('button', { name: 'Khám bệnh', exact: true }).click()
    await expect(main.getByText('Khám ngay chỉ dùng cho hôm nay; ngày khác bấm Đăng ký khám').first()).toBeVisible()
    // Ngày đã qua: không nhận
    const y = new Date(Date.now() - 86_400_000)
    await dateBox.fill(`${String(y.getDate()).padStart(2, '0')}/${String(y.getMonth() + 1).padStart(2, '0')}/${y.getFullYear()}`)
    await dateBox.press('Tab')
    await main.getByRole('button', { name: 'Đăng ký khám', exact: true }).click()
    await expect(main.getByText('Ngày khám không được trước hôm nay').first()).toBeVisible()
    await dateBox.fill(tomorrow)
    await dateBox.press('Tab')
    await main.getByRole('button', { name: 'Đăng ký khám', exact: true }).click()
    await expect(page.getByRole('status').filter({ hasText: 'VÕ HẸN MAI' })).toBeVisible()
    // Dữ liệu lưu gom nhịp ~400ms: chờ tới khi có trong bộ nhớ của tab
    const saved = () =>
      page.evaluate(() => {
        const st = JSON.parse(sessionStorage.getItem('clinic-his:state') ?? '{}')
        const p = st.patients?.find((x: { fullName: string }) => /VÕ HẸN MAI/i.test(x.fullName))
        const v = p && st.visits.find((x: { patientId: string }) => x.patientId === p.id)
        return v ? `${v.category}/${v.status}` : null
      })
    await expect.poll(saved).toBe('booked/registered')
    // Lượt hẹn ngày mai: hôm nay bấm Tiếp nhận ở menu trạng thái thì báo, lượt vẫn Đã đăng ký (như form: chỉ tiếp nhận trong ngày)
    const row = main.locator('tbody tr').filter({ hasText: 'VÕ HẸN MAI' })
    await row.getByRole('button', { name: 'Đã đăng ký' }).click()
    await page.getByRole('menuitem', { name: 'Tiếp nhận' }).click()
    await expect(page.getByText('chỉ tiếp nhận vào đúng ngày hẹn').first()).toBeVisible()
    await page.waitForTimeout(600)
    await expect.poll(saved).toBe('booked/registered')
    // Huỷ lịch hẹn ngày khác: hộp thoại ghi rõ ngày khám (không chỉ giờ)
    await row.getByRole('button', { name: 'Đã đăng ký' }).click()
    await page.getByRole('menuitem', { name: 'Huỷ lịch' }).click()
    const cancel = page.getByRole('dialog', { name: 'Huỷ lượt khám' })
    await expect(cancel).toContainText(tomorrow)
    await cancel.getByRole('button', { name: 'Quay lại' }).click()
    expect(errors).toEqual([])
  })
})

test.describe('Người bệnh', () => {
  test('đóng ngăn Thêm người bệnh khi đã nhập thì hỏi lại, chọn "Không" giữ nguyên chữ', async ({ page }) => {
    const errors = trackErrors(page)
    await page.goto('/')
    await openScreen(page, 'Hồ sơ', 'Người bệnh')
    await page.locator('main').getByRole('button', { name: 'Thêm', exact: true }).click()
    const drawer = page.getByRole('dialog', { name: 'Thêm người bệnh' })
    const name = drawer.getByRole('textbox', { name: /^Họ và tên/ })
    await name.fill('Thử Đóng')
    await page.keyboard.press('Escape')
    const ask = page.getByRole('alertdialog', { name: 'Huỷ các thay đổi?' })
    await expect(ask).toBeVisible()
    await ask.getByRole('button', { name: 'Không' }).click()
    await expect(name).toHaveValue('THỬ ĐÓNG')
    await drawer.getByRole('button', { name: 'Đóng' }).click()
    await ask.getByRole('button', { name: 'Có' }).click()
    await expect(drawer).toHaveCount(0)
    expect(errors).toEqual([])
  })

  test('bấm Lưu khi còn lỗi: con trỏ tới ô lỗi đầu tiên, ô được đánh dấu lỗi', async ({ page }) => {
    await page.goto('/')
    await openScreen(page, 'Hồ sơ', 'Người bệnh')
    await page.locator('main').getByRole('button', { name: 'Thêm', exact: true }).click()
    const drawer = page.getByRole('dialog', { name: 'Thêm người bệnh' })
    const name = drawer.getByRole('textbox', { name: /^Họ và tên/ })
    const phone = drawer.getByRole('textbox', { name: /^Điện thoại/ })
    await drawer.getByRole('button', { name: 'Lưu', exact: true }).click()
    await expect(name).toBeFocused()
    await expect(name).toHaveAttribute('aria-invalid', 'true')
    await name.fill('Thử Lỗi')
    await drawer.getByRole('button', { name: 'Lưu', exact: true }).click()
    await expect(phone).toBeFocused()
    await expect(name).not.toHaveAttribute('aria-invalid', 'true')
  })

  test('ô Ngày sinh gõ thẳng được ngày, gõ sai thì trả lại ngày cũ', async ({ page }) => {
    await page.goto('/')
    await openScreen(page, 'Hồ sơ', 'Người bệnh')
    await page.locator('main').getByRole('button', { name: 'Thêm', exact: true }).click()
    const drawer = page.getByRole('dialog', { name: 'Thêm người bệnh' })
    const dob = drawer.getByRole('textbox', { name: /^Ngày sinh/ })
    await dob.fill('01022020')
    await expect(dob).toHaveValue('01 / 02 / 2020')
    await dob.fill('3102')
    await dob.blur()
    await expect(dob).toHaveValue('01 / 02 / 2020')
    await expect(drawer.getByRole('button', { name: 'Mở lịch: Ngày sinh' })).toBeVisible()
  })

  test('ô Tuổi theo tháng: gõ 1 rồi 12 thì hiện đúng số đã gõ, ngày sinh lùi đúng số tháng', async ({ page }) => {
    await page.goto('/')
    await openScreen(page, 'Hồ sơ', 'Người bệnh')
    await page.locator('main').getByRole('button', { name: 'Thêm', exact: true }).click()
    const drawer = page.getByRole('dialog', { name: 'Thêm người bệnh' })
    await drawer.getByRole('combobox', { name: 'Đơn vị tuổi' }).selectOption('month')
    const age = drawer.getByRole('textbox', { name: 'Tuổi', exact: true })
    await age.pressSequentially('1')
    await expect(age).toHaveValue('1')
    await age.pressSequentially('2')
    await expect(age).toHaveValue('12')
    const t = new Date()
    const dd = String(t.getDate()).padStart(2, '0')
    const mm = String(t.getMonth() + 1).padStart(2, '0')
    // 12 tháng trước là cùng ngày năm ngoái (trừ 29/02)
    if (`${mm}${dd}` !== '0229') await expect(drawer.getByRole('textbox', { name: /^Ngày sinh/ })).toHaveValue(`${dd} / ${mm} / ${t.getFullYear() - 1}`)
  })

  test('sửa hồ sơ từ ngăn chi tiết lượt: mở đúng ngăn Chỉnh sửa người bệnh (đủ tỉnh / phường, người thân)', async ({ page }) => {
    const errors = trackErrors(page)
    await page.goto('/')
    await page.locator('main tbody tr').first().getByRole('button', { name: /^Mở lượt khám YMD/ }).click()
    const detail = page.getByRole('dialog').first()
    await detail.getByRole('tab', { name: 'Hành chính' }).click()
    await detail.getByRole('button', { name: 'Sửa hồ sơ' }).click()
    const edit = page.getByRole('dialog', { name: 'Chỉnh sửa thông tin người bệnh' })
    await expect(edit).toBeVisible()
    await expect(edit.getByText('Tỉnh/Thành phố')).toBeVisible()
    // Chưa sửa gì: Esc đóng ngăn sửa, ngăn chi tiết lượt vẫn mở
    await page.keyboard.press('Escape')
    await expect(edit).toHaveCount(0)
    await expect(detail.getByRole('button', { name: 'Sửa hồ sơ' })).toBeVisible()
    expect(errors).toEqual([])
  })

  test('tiếp nhận theo địa chỉ cũ (trước 01/7/2025): tự đính kèm địa chỉ mới, phường bị chia thì chọn', async ({ page }) => {
    const errors = trackErrors(page)
    await page.goto('/')
    await page.getByRole('button', { name: 'Thêm mới' }).click()
    const main = page.locator('main')
    await main.getByRole('textbox', { name: 'Họ và tên*' }).fill('Phạm Địa Chỉ Cũ')
    await main.getByRole('textbox', { name: 'Điện thoại*' }).fill('0911222444')
    await main.getByRole('textbox', { name: 'Ngày sinh*' }).fill('01/02/2020')
    await main.getByRole('radio', { name: 'Địa chỉ cũ (trước 01/7/2025)' }).click()
    await main.getByRole('combobox', { name: 'Tỉnh/Thành phố (cũ): Chọn tỉnh/thành phố' }).click()
    await page.getByRole('option', { name: 'TP. Hồ Chí Minh' }).click()
    await main.getByRole('combobox', { name: 'Quận/Huyện: Chọn quận/huyện' }).click()
    await page.getByRole('option', { name: 'Quận 10', exact: true }).click()
    await main.getByRole('combobox', { name: 'Phường/Xã (cũ): Chọn phường/xã' }).click()
    await page.getByRole('option', { name: 'Phường 14', exact: true }).click()
    // Phường 14 (Quận 10) nay thuộc 2 phường: gợi ý chính chọn sẵn, người nhập đổi được
    const hint = main.getByRole('status').filter({ hasText: 'Địa chỉ mới' })
    await expect(hint).toContainText('Phường Diên Hồng, TP. Hồ Chí Minh')
    await hint.getByRole('radio', { name: 'Phường Hòa Hưng' }).click()
    await expect(hint).toContainText('Phường Hòa Hưng, TP. Hồ Chí Minh')
    await main.getByRole('textbox', { name: 'Địa chỉ', exact: true }).first().fill('12 Tô Hiến Thành')
    await fillRelative(page)
    await main.getByRole('button', { name: 'Đăng ký khám' }).click()
    const upper = 'PHẠM ĐỊA CHỈ CŨ'
    await expect(page.getByRole('status').filter({ hasText: `Đã đăng ký khám: ${upper}` })).toBeVisible()

    // Hồ sơ: địa chỉ mới là chính, kèm địa chỉ cũ
    await page.locator('main tbody tr', { hasText: upper }).getByRole('button', { name: /^Mở lượt khám YMD/ }).click()
    const detail = page.getByRole('dialog').first()
    await detail.getByRole('tab', { name: 'Hành chính' }).click()
    await expect(detail.getByText('12 Tô Hiến Thành, Phường Hòa Hưng, TP. Hồ Chí Minh')).toBeVisible()
    await expect(detail.getByText('Địa chỉ cũ: Phường 14, Quận 10, TP. Hồ Chí Minh')).toBeVisible()
    expect(errors).toEqual([])
  })

  test('tìm không ra: báo rõ từ khoá và có nút xoá từ khoá', async ({ page }) => {
    await page.goto('/')
    await openScreen(page, 'Hồ sơ', 'Người bệnh')
    const main = page.locator('main')
    await expect(main.locator('tbody tr').first()).toBeVisible()
    const rowsBefore = await main.locator('tbody tr').count()
    await main.getByRole('textbox', { name: 'Tìm theo số điện thoại hoặc họ tên' }).fill('zzz không có')
    await main.getByRole('button', { name: 'Tìm', exact: true }).click()
    await expect(main.getByText('Không tìm thấy người bệnh')).toBeVisible()
    await main.getByRole('button', { name: 'Xoá từ khoá' }).click()
    await expect(main.locator('tbody tr')).toHaveCount(rowsBefore)
    await expect(main.getByRole('textbox', { name: 'Tìm theo số điện thoại hoặc họ tên' })).toHaveValue('')
  })
})

test.describe('Bệnh án điện tử', () => {
  test('lượt đang khám: chưa đóng / ký số bệnh án được (chẩn đoán còn đổi)', async ({ page }) => {
    const errors = trackErrors(page)
    await page.goto('/')
    await expect(page.locator('main')).toBeVisible()
    // Một bé đang khám trong dữ liệu mẫu (đợi dữ liệu được lưu vào bộ nhớ của tab)
    const inProgressName = () =>
      page.evaluate(() => {
        const s = JSON.parse(sessionStorage.getItem('clinic-his:state') ?? '{}')
        const v = s.visits?.find((x: { status: string; patientId: string }) => x.status === 'in_progress')
        return (s.patients?.find((p: { id: string }) => p.id === v?.patientId)?.fullName as string | undefined) ?? ''
      })
    await expect.poll(inProgressName).not.toBe('')
    const name = await inProgressName()
    await openScreen(page, 'Hồ sơ', 'Bệnh án điện tử')
    const main = page.locator('main')
    await main.getByRole('textbox', { name: 'Tìm theo tên, số điện thoại' }).fill(name)
    await main.getByRole('button', { name: `Sửa bệnh án ${name}` }).first().click()
    await main.getByRole('tab', { name: 'Tổng kết bệnh án' }).click()
    await expect(main.getByText('Lượt khám chưa hoàn thành: đóng / ký số bệnh án sau khi bác sĩ bấm Hoàn thành khám.')).toBeVisible()
    await expect(main.getByRole('switch', { name: 'Ký số' })).toBeDisabled()
    await expect(main.getByRole('switch', { name: 'Đóng bệnh án' })).toBeDisabled()
    // Vẫn lưu nháp bệnh án được
    await main.getByRole('button', { name: 'Lưu bệnh án' }).click()
    await expect(page.getByRole('status').filter({ hasText: 'Đã lưu bệnh án' })).toBeVisible()
    expect(errors).toEqual([])
  })

  test('ô ngày trong bệnh án hiện dd / mm / yyyy như các màn khác, gõ được ngày điều trị', async ({ page }) => {
    const errors = trackErrors(page)
    await page.goto('/')
    await openScreen(page, 'Hồ sơ', 'Bệnh án điện tử')
    await page.locator('main tbody tr').first().getByRole('button', { name: /^Sửa bệnh án/ }).click()
    const main = page.locator('main')
    await expect(main.getByRole('heading', { level: 1, name: 'Chi tiết bệnh án điện tử' })).toBeVisible()
    // Không còn ô ngày gốc của trình duyệt (hiện theo ngôn ngữ máy, vd. 12/04/2026 cho ngày 04/12)
    await expect(main.locator('input[type="date"], input[type="datetime-local"]')).toHaveCount(0)
    const created = main.getByRole('textbox', { name: 'Ngày tạo', exact: true })
    await expect(created).toHaveValue(/^\d{2} \/ \d{2} \/ \d{4}$/)
    // Cột trái hẹp (1024px, điện thoại): ô Ngày tạo vẫn hiện đủ "dd / mm / yyyy", không bị cắt mất số năm
    for (const width of [1280, 1024, 375]) {
      await page.setViewportSize({ width, height: 800 })
      await expect.poll(() => created.evaluate((el: HTMLInputElement) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1)
    }
    await page.setViewportSize({ width: 1440, height: 900 })
    // Nhãn gắn vào ô: trình đọc màn hình đọc đúng tên từng ô (trước đây chỉ là chữ đứng cạnh)
    await expect(main.getByRole('combobox', { name: 'Loại bệnh án' })).toBeVisible()
    await expect(main.getByRole('textbox', { name: 'Lý do vào viện', exact: true })).toBeVisible()
    await expect(main.getByRole('textbox', { name: 'Chẩn đoán ban đầu', exact: true })).toBeVisible()
    const to = main.getByRole('textbox', { name: 'Điều trị đến ngày', exact: true })
    await to.fill('')
    await to.pressSequentially('31122026')
    await expect(to).toHaveValue('31 / 12 / 2026')
    await main.getByRole('button', { name: 'Lưu bệnh án' }).click()
    await expect(page.locator('#emr-preview')).toContainText('31/12/2026')
    expect(errors).toEqual([])
  })

  test('điều trị đến trước điều trị từ thì không lưu, báo rõ; sửa lại thì lưu được', async ({ page }) => {
    const errors = trackErrors(page)
    await page.goto('/')
    await openScreen(page, 'Hồ sơ', 'Bệnh án điện tử')
    await page.locator('main tbody tr').first().getByRole('button', { name: /^Sửa bệnh án/ }).click()
    const main = page.locator('main')
    const setTime = async (name: string, value: string) => {
      const box = main.getByRole('textbox', { name, exact: true })
      await box.fill(value)
      await box.press('Enter')
      await expect(box).toHaveValue(value)
    }
    // Cùng ngày: từ 14:00, đến 09:00 ⇒ không lưu
    await setTime('Giờ – điều trị từ ngày', '14:00')
    await setTime('Giờ – điều trị đến ngày', '09:00')
    await main.getByRole('button', { name: 'Lưu bệnh án' }).click()
    await expect(page.getByRole('status').filter({ hasText: 'Kiểm tra thời gian điều trị' })).toBeVisible()
    await expect(page.getByRole('status').filter({ hasText: 'Đã lưu bệnh án' })).toHaveCount(0)
    // Sửa giờ đến sau giờ từ ⇒ lưu được
    await setTime('Giờ – điều trị đến ngày', '15:30')
    await main.getByRole('button', { name: 'Lưu bệnh án' }).click()
    await expect(page.getByRole('status').filter({ hasText: 'Đã lưu bệnh án' })).toBeVisible()
    expect(errors).toEqual([])
  })

  test('sửa dở rồi Quay lại / chuyển menu thì hỏi lại; "Không" giữ chữ, "Có" bỏ thay đổi', async ({ page }) => {
    const errors = trackErrors(page)
    await page.goto('/')
    await openScreen(page, 'Hồ sơ', 'Bệnh án điện tử')
    await page.locator('main tbody tr').first().getByRole('button', { name: /^Sửa bệnh án/ }).click()
    const main = page.locator('main')
    const specialty = main.getByRole('textbox', { name: 'Chuyên khoa' })
    const before = await specialty.inputValue()
    await specialty.fill('Nhi hô hấp thử')
    const ask = page.getByRole('alertdialog', { name: 'Huỷ các thay đổi?' })
    await main.getByRole('button', { name: 'Quay lại danh sách bệnh án' }).click()
    await expect(ask).toBeVisible()
    await ask.getByRole('button', { name: 'Không' }).click()
    await expect(specialty).toHaveValue('Nhi hô hấp thử')
    // Chuyển sang màn khác bằng menu ngang: cũng hỏi
    await openScreen(page, 'Phòng khám', 'Lễ tân')
    await expect(ask).toBeVisible()
    await ask.getByRole('button', { name: 'Có' }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'Lễ tân' })).toBeVisible()
    // Quay lại bệnh án: chữ sửa dở không được lưu
    await openScreen(page, 'Hồ sơ', 'Bệnh án điện tử')
    await expect(main.getByRole('textbox', { name: 'Chuyên khoa' })).toHaveValue(before)
    expect(errors).toEqual([])
  })

  test('sửa dở rồi Đăng xuất / Đổi vai trò sang vai trò không xem được bệnh án: hỏi lại trước', async ({ page }) => {
    const errors = trackErrors(page)
    await page.goto('/')
    await openScreen(page, 'Hồ sơ', 'Bệnh án điện tử')
    await page.locator('main tbody tr').first().getByRole('button', { name: /^Sửa bệnh án/ }).click()
    const main = page.locator('main')
    const specialty = main.getByRole('textbox', { name: 'Chuyên khoa' })
    await specialty.fill('Nhi thử đăng xuất')
    const ask = page.getByRole('alertdialog', { name: 'Huỷ các thay đổi?' })
    const account = page.getByRole('button', { name: /^Tài khoản:/ })
    await account.click()
    await page.getByRole('menuitem', { name: 'Đăng xuất' }).click()
    await expect(ask).toBeVisible()
    await ask.getByRole('button', { name: 'Không' }).click()
    await expect(specialty).toHaveValue('Nhi thử đăng xuất')
    await expect(account).toBeVisible()
    // Thu ngân không vào được Bệnh án điện tử ⇒ đổi vai trò cũng hỏi; đồng ý thì sang màn của Thu ngân
    await account.click()
    await page.getByRole('menuitem', { name: 'Đổi vai trò' }).click()
    await page.getByRole('dialog', { name: 'Đổi vai trò' }).getByRole('button', { name: /^Thu ngân/ }).click()
    await expect(ask).toBeVisible()
    await ask.getByRole('button', { name: 'Có' }).click()
    await expect(account).toContainText('Thu ngân')
    await expect(page.getByRole('heading', { level: 1, name: 'Bệnh án điện tử' })).toHaveCount(0)
    expect(errors).toEqual([])
  })

  test('"Tải bệnh án" ở menu dòng tải tệp ngay, không mở trang chi tiết', async ({ page }) => {
    await page.goto('/')
    await openScreen(page, 'Hồ sơ', 'Bệnh án điện tử')
    const main = page.locator('main')
    const row = main.locator('tbody tr').first()
    const code = (await row.locator('td').nth(1).textContent())!.trim()
    // Bệnh án chưa lưu lần nào: chưa có gì để tải
    await row.getByRole('button', { name: /^Thao tác khác/ }).click()
    if (await page.getByRole('menuitem', { name: 'Tải bệnh án' }).isDisabled()) {
      await page.keyboard.press('Escape')
      await row.getByRole('button', { name: /^Sửa bệnh án/ }).click()
      await main.getByRole('button', { name: 'Lưu bệnh án' }).click()
      await expect(page.getByRole('status').filter({ hasText: 'Đã lưu bệnh án' })).toBeVisible()
      await main.getByRole('button', { name: 'Quay lại danh sách bệnh án' }).click()
      await main.locator('tbody tr').filter({ hasText: code }).getByRole('button', { name: /^Thao tác khác/ }).click()
    }
    const dl = page.waitForEvent('download')
    await page.getByRole('menuitem', { name: 'Tải bệnh án' }).click()
    expect((await dl).suggestedFilename()).toBe(`benh-an-${code}.html`)
    await expect(page.getByRole('heading', { level: 1, name: 'Bệnh án điện tử' })).toBeVisible()
  })
})

test.describe('Liên thông đơn thuốc quốc gia (mô phỏng)', () => {
  test('lượt đã có toa: bấm Liên thông toa thuốc → có mã đơn thuốc quốc gia 14 ký tự, in trên đơn', async ({ page }) => {
    const errors = trackErrors(page)
    await page.goto('/')
    await openScreen(page, 'Hồ sơ', 'Người bệnh')
    const main = page.locator('main')
    await main.getByRole('textbox', { name: 'Tìm theo số điện thoại hoặc họ tên' }).fill('Phạm Thảo Vy')
    await main.getByRole('button', { name: 'Tìm', exact: true }).click()
    await main.locator('tbody tr', { hasText: 'PHẠM THẢO VY' }).first().click()
    const visitRow = main.locator('tbody tr').filter({ has: page.getByRole('checkbox', { name: 'Có toa thuốc', checked: true }) }).first()
    await visitRow.getByRole('button').first().click()
    const detail = page.getByRole('dialog').first()
    await detail.getByRole('tab', { name: 'Toa thuốc' }).click()
    await detail.getByRole('button', { name: 'Liên thông toa thuốc' }).click()
    await expect(detail.getByRole('button', { name: 'Đã liên thông' })).toBeDisabled()
    // Mã cơ sở mặc định của bản demo là DEMO1: 5 ký tự cơ sở + 7 ký tự + "-c" = 14 ký tự (QĐ 808/QĐ-BYT)
    const printed = detail.getByText(/Mã đơn thuốc quốc gia \(mô phỏng\): DEMO1[a-z0-9]{7}-c/)
    await expect(printed).toBeVisible()
    const code = (await printed.locator('b').textContent()) ?? ''
    expect(code).toHaveLength(14)
    await expect(detail.getByText(`mã ${code}`)).toBeVisible()
    expect(errors).toEqual([])
  })
})

test.describe('Hệ thống', () => {
  test('mục có nút Lưu: sửa dở rồi bấm sang mục khác thì hỏi lại; "Ở lại" giữ chữ, lưu xong thì không hỏi', async ({ page }) => {
    const errors = trackErrors(page)
    await page.goto('/')
    await openScreen(page, 'Quản lý', 'Hệ thống')
    const menu = page.getByRole('navigation', { name: 'Danh mục hệ thống' })
    await menu.getByRole('button', { name: 'Cài đặt chung' }).click()
    const prefix = page.locator('main').getByRole('textbox', { name: /^Tiền tố mặc định/ })
    await prefix.fill('ABC')

    await menu.getByRole('button', { name: 'Nhân viên' }).click()
    const ask = page.getByRole('alertdialog', { name: 'Bỏ thay đổi chưa lưu?' })
    await ask.getByRole('button', { name: 'Ở lại' }).click()
    await expect(ask).toHaveCount(0)
    await expect(prefix).toHaveValue('ABC')

    // Trả lại như cũ ⇒ hết thay đổi ⇒ sang mục khác không hỏi
    await prefix.fill('YMD')
    await menu.getByRole('button', { name: 'Nhân viên' }).click()
    await expect(page.getByRole('alertdialog')).toHaveCount(0)
    await expect(page.locator('h1')).toHaveText('Nhân viên')

    // Sửa rồi "Bỏ thay đổi" ⇒ sang mục mới, quay lại thấy giá trị cũ
    await menu.getByRole('button', { name: 'Cài đặt chung' }).click()
    await prefix.fill('XYZ')
    await menu.getByRole('button', { name: 'Tiền công khám' }).click()
    await ask.getByRole('button', { name: 'Bỏ thay đổi' }).click()
    await expect(page.locator('h1')).toHaveText('Tiền công khám')
    await menu.getByRole('button', { name: 'Cài đặt chung' }).click()
    await expect(prefix).toHaveValue('YMD')

    // Rời hẳn màn Hệ thống bằng menu ngang khi còn sửa dở: cũng hỏi; "Bỏ thay đổi" thì sang màn mới
    await prefix.fill('QWE')
    await openScreen(page, 'Phòng khám', 'Lễ tân')
    await expect(ask).toContainText('Rời màn này')
    await ask.getByRole('button', { name: 'Ở lại' }).click()
    await expect(prefix).toHaveValue('QWE')
    await openScreen(page, 'Phòng khám', 'Lễ tân')
    await ask.getByRole('button', { name: 'Bỏ thay đổi' }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'Lễ tân' })).toBeVisible()
    expect(errors).toEqual([])
  })
})

test.describe('Tổng quan', () => {
  test('"Thông báo hôm nay" chỉ có sự kiện trong ngày (không kèm ngày khác như "11:35 02/12")', async ({ page }) => {
    const errors = trackErrors(page)
    await page.goto('/')
    await openScreen(page, 'Tổng quan')
    const box = page.locator('main section').filter({ has: page.getByRole('heading', { name: 'Thông báo hôm nay' }) })
    await expect(box.getByRole('button', { name: /Người bệnh chờ khám|Có kết quả cận lâm sàng/ }).first()).toBeVisible()
    const text = await box.innerText()
    expect(text).not.toMatch(/\d{2}:\d{2} \d{2}\/\d{2}/)
    expect(errors).toEqual([])
  })
})
