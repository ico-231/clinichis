import { describe, expect, it } from 'vitest'
import { bottomBarLift } from './Toast'

const box = (left: number, top: number, right: number, bottom: number) => ({ left, top, right, bottom, height: bottom - top })

describe('bottomBarLift — toast không che thanh nút cuối màn', () => {
  it('không có thanh nút ở đáy: giữ sát đáy', () => {
    expect(bottomBarLift([], 1280, 800)).toBe(0)
    // hộp thoại giữa màn: chân hộp cách xa đáy
    expect(bottomBarLift([box(400, 500, 900, 560)], 1280, 800)).toBe(0)
  })

  it('chân màn Khám / Tiếp nhận trải hết chiều ngang: nâng lên trên thanh', () => {
    expect(bottomBarLift([box(0, 744, 1280, 800)], 1280, 800)).toBe(56)
  })

  it('chân ngăn kéo bên phải: nâng; thanh chỉ nằm bên trái, không chồng cột toast: giữ nguyên', () => {
    expect(bottomBarLift([box(860, 740, 1280, 800)], 1280, 800)).toBe(60)
    expect(bottomBarLift([box(0, 740, 600, 800)], 1280, 800)).toBe(0)
  })

  it('thanh bị ẩn (cao 0) không tính; nhiều thanh lấy thanh cao nhất', () => {
    expect(bottomBarLift([box(0, 800, 1280, 800)], 1280, 800)).toBe(0)
    expect(bottomBarLift([box(0, 744, 1280, 800), box(980, 690, 1268, 772)], 1280, 800)).toBe(110)
  })

  it('chân hộp thoại cách đáy hơn 48px nhưng lọt vào chỗ chồng toast đang nằm: nâng lên trên chân hộp', () => {
    // chồng toast cao 70px nằm ở 514–584; chân hộp 520–556
    expect(bottomBarLift([box(860, 520, 1100, 556)], 1280, 600, 70)).toBe(80)
    // chân hộp nằm cao hơn chồng toast: giữ sát đáy
    expect(bottomBarLift([box(860, 432, 1100, 468)], 1280, 600, 70)).toBe(0)
  })
})
