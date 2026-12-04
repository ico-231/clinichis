/**
 * Đơn vị hành chính trước / sau sắp xếp ngày 01/7/2025 (bản demo).
 * - 34 tỉnh/thành mới và 63 tỉnh/thành cũ: theo Nghị quyết 202/2025/QH15.
 * - Phường/xã cũ → mới chỉ có cho vài nơi dữ liệu mẫu dùng tới. Nguồn: bộ dữ liệu mở vietnamadminunits
 *   (github.com/tranngocminhhieu/vietnamadminunits, lấy từ danh mục hành chính của Tổng cục Thống kê).
 *   Phường cũ bị chia cho nhiều phường mới: phường đứng đầu danh sách là gợi ý chính (bộ dữ liệu chọn theo vị trí).
 */
/** 34 tỉnh/thành từ 01/7/2025 */
export const NEW_PROVINCES: readonly string[] = [
  'Tỉnh An Giang',
  'Tỉnh Bắc Ninh',
  'Tỉnh Cao Bằng',
  'Tỉnh Cà Mau',
  'TP. Cần Thơ',
  'Tỉnh Gia Lai',
  'TP. Hà Nội',
  'Tỉnh Hà Tĩnh',
  'TP. Hải Phòng',
  'TP. Hồ Chí Minh',
  'TP. Huế',
  'Tỉnh Hưng Yên',
  'Tỉnh Khánh Hòa',
  'Tỉnh Lai Châu',
  'Tỉnh Lào Cai',
  'Tỉnh Lâm Đồng',
  'Tỉnh Lạng Sơn',
  'Tỉnh Nghệ An',
  'Tỉnh Ninh Bình',
  'Tỉnh Phú Thọ',
  'Tỉnh Quảng Ngãi',
  'Tỉnh Quảng Ninh',
  'Tỉnh Quảng Trị',
  'Tỉnh Sơn La',
  'Tỉnh Tây Ninh',
  'Tỉnh Thanh Hóa',
  'Tỉnh Thái Nguyên',
  'Tỉnh Tuyên Quang',
  'Tỉnh Vĩnh Long',
  'TP. Đà Nẵng',
  'Tỉnh Đắk Lắk',
  'Tỉnh Điện Biên',
  'Tỉnh Đồng Nai',
  'Tỉnh Đồng Tháp'
]

/** Phường/xã mới có trong bản demo (tỉnh không có trong bảng: chưa nạp phường/xã) */
export const NEW_WARDS: Readonly<Record<string, readonly string[]>> = {
  'Tỉnh An Giang': [
    'Xã Châu Phú'
  ],
  'Tỉnh Gia Lai': [
    'Xã Nhơn Châu',
    'Phường Quy Nhơn',
    'Phường Quy Nhơn Bắc',
    'Phường Quy Nhơn Nam',
    'Phường Quy Nhơn Tây',
    'Phường Quy Nhơn Đông'
  ],
  'TP. Hà Nội': [
    'Phường Ba Đình',
    'Phường Cầu Giấy',
    'Phường Cửa Nam',
    'Phường Hoàn Kiếm',
    'Phường Hồng Hà',
    'Phường Nghĩa Đô',
    'Phường Ngọc Hà',
    'Phường Phú Diễn',
    'Phường Tây Hồ',
    'Phường Thanh Xuân',
    'Phường Từ Liêm',
    'Phường Văn Miếu - Quốc Tử Giám',
    'Phường Yên Hòa',
    'Phường Đại Mỗ'
  ],
  'TP. Hồ Chí Minh': [
    'Phường An Hội Tây',
    'Phường An Hội Đông',
    'Phường An Lạc',
    'Phường An Nhơn',
    'Phường An Đông',
    'Phường Bàn Cờ',
    'Phường Bảy Hiền',
    'Phường Bến Thành',
    'Phường Bình Dương',
    'Phường Bình Hưng Hòa',
    'Phường Bình Tân',
    'Phường Bình Trị Đông',
    'Phường Cầu Ông Lãnh',
    'Phường Chánh Hiệp',
    'Phường Chợ Lớn',
    'Phường Chợ Quán',
    'Phường Diên Hồng',
    'Phường Gò Vấp',
    'Phường Hạnh Thông',
    'Phường Hòa Hưng',
    'Phường Nhiêu Lộc',
    'Phường Phú An',
    'Phường Phú Lợi',
    'Phường Phú Thuận',
    'Phường Sài Gòn',
    'Phường Tân Bình',
    'Phường Tân Hòa',
    'Phường Tân Hưng',
    'Phường Tân Mỹ',
    'Xã Tân Nhựt',
    'Phường Tân Sơn',
    'Phường Tân Sơn Hòa',
    'Phường Tân Sơn Nhất',
    'Phường Tân Tạo',
    'Phường Tân Thuận',
    'Xã Tân Vĩnh Lộc',
    'Phường Tân Định',
    'Phường Thông Tây Hội',
    'Phường Thủ Dầu Một',
    'Phường Thủ Đức',
    'Phường Vườn Lài',
    'Phường Xuân Hòa'
  ],
  'Tỉnh Đồng Nai': [
    'Phường Tam Hiệp',
    'Phường Trảng Dài'
  ]
}

/** 63 tỉnh/thành trước 01/7/2025 → tỉnh/thành mới */
export const OLD_PROVINCES: Readonly<Record<string, string>> = {
  'Tỉnh An Giang': 'Tỉnh An Giang',
  'Tỉnh Bà Rịa - Vũng Tàu': 'TP. Hồ Chí Minh',
  'Tỉnh Bắc Giang': 'Tỉnh Bắc Ninh',
  'Tỉnh Bắc Kạn': 'Tỉnh Thái Nguyên',
  'Tỉnh Bắc Ninh': 'Tỉnh Bắc Ninh',
  'Tỉnh Bạc Liêu': 'Tỉnh Cà Mau',
  'Tỉnh Bến Tre': 'Tỉnh Vĩnh Long',
  'Tỉnh Bình Dương': 'TP. Hồ Chí Minh',
  'Tỉnh Bình Phước': 'Tỉnh Đồng Nai',
  'Tỉnh Bình Thuận': 'Tỉnh Lâm Đồng',
  'Tỉnh Bình Định': 'Tỉnh Gia Lai',
  'Tỉnh Cao Bằng': 'Tỉnh Cao Bằng',
  'Tỉnh Cà Mau': 'Tỉnh Cà Mau',
  'TP. Cần Thơ': 'TP. Cần Thơ',
  'Tỉnh Gia Lai': 'Tỉnh Gia Lai',
  'Tỉnh Hà Giang': 'Tỉnh Tuyên Quang',
  'Tỉnh Hà Nam': 'Tỉnh Ninh Bình',
  'TP. Hà Nội': 'TP. Hà Nội',
  'Tỉnh Hà Tĩnh': 'Tỉnh Hà Tĩnh',
  'Tỉnh Hải Dương': 'TP. Hải Phòng',
  'TP. Hải Phòng': 'TP. Hải Phòng',
  'Tỉnh Hậu Giang': 'TP. Cần Thơ',
  'Tỉnh Hòa Bình': 'Tỉnh Phú Thọ',
  'TP. Hồ Chí Minh': 'TP. Hồ Chí Minh',
  'TP. Huế': 'TP. Huế',
  'Tỉnh Hưng Yên': 'Tỉnh Hưng Yên',
  'Tỉnh Khánh Hòa': 'Tỉnh Khánh Hòa',
  'Tỉnh Kiên Giang': 'Tỉnh An Giang',
  'Tỉnh Kon Tum': 'Tỉnh Quảng Ngãi',
  'Tỉnh Lai Châu': 'Tỉnh Lai Châu',
  'Tỉnh Lào Cai': 'Tỉnh Lào Cai',
  'Tỉnh Lâm Đồng': 'Tỉnh Lâm Đồng',
  'Tỉnh Lạng Sơn': 'Tỉnh Lạng Sơn',
  'Tỉnh Long An': 'Tỉnh Tây Ninh',
  'Tỉnh Nam Định': 'Tỉnh Ninh Bình',
  'Tỉnh Nghệ An': 'Tỉnh Nghệ An',
  'Tỉnh Ninh Bình': 'Tỉnh Ninh Bình',
  'Tỉnh Ninh Thuận': 'Tỉnh Khánh Hòa',
  'Tỉnh Phú Thọ': 'Tỉnh Phú Thọ',
  'Tỉnh Phú Yên': 'Tỉnh Đắk Lắk',
  'Tỉnh Quảng Bình': 'Tỉnh Quảng Trị',
  'Tỉnh Quảng Nam': 'TP. Đà Nẵng',
  'Tỉnh Quảng Ngãi': 'Tỉnh Quảng Ngãi',
  'Tỉnh Quảng Ninh': 'Tỉnh Quảng Ninh',
  'Tỉnh Quảng Trị': 'Tỉnh Quảng Trị',
  'Tỉnh Sóc Trăng': 'TP. Cần Thơ',
  'Tỉnh Sơn La': 'Tỉnh Sơn La',
  'Tỉnh Tây Ninh': 'Tỉnh Tây Ninh',
  'Tỉnh Thanh Hóa': 'Tỉnh Thanh Hóa',
  'Tỉnh Thái Bình': 'Tỉnh Hưng Yên',
  'Tỉnh Thái Nguyên': 'Tỉnh Thái Nguyên',
  'Tỉnh Tiền Giang': 'Tỉnh Đồng Tháp',
  'Tỉnh Trà Vinh': 'Tỉnh Vĩnh Long',
  'Tỉnh Tuyên Quang': 'Tỉnh Tuyên Quang',
  'Tỉnh Vĩnh Long': 'Tỉnh Vĩnh Long',
  'Tỉnh Vĩnh Phúc': 'Tỉnh Phú Thọ',
  'Tỉnh Yên Bái': 'Tỉnh Lào Cai',
  'TP. Đà Nẵng': 'TP. Đà Nẵng',
  'Tỉnh Đắk Lắk': 'Tỉnh Đắk Lắk',
  'Tỉnh Đắk Nông': 'Tỉnh Lâm Đồng',
  'Tỉnh Điện Biên': 'Tỉnh Điện Biên',
  'Tỉnh Đồng Nai': 'Tỉnh Đồng Nai',
  'Tỉnh Đồng Tháp': 'Tỉnh Đồng Tháp'
}

/** Phường/xã cũ (bản demo): tỉnh cũ → quận/huyện → phường/xã → các phường/xã mới (đầu tiên là gợi ý chính) */
export const OLD_WARDS: Readonly<Record<string, Readonly<Record<string, Readonly<Record<string, readonly string[]>>>>>> = {
  'Tỉnh An Giang': {
    'Huyện Châu Phú': {
      'Xã Bình Long': [
        'Xã Châu Phú'
      ],
      'Thị trấn Cái Dầu': [
        'Xã Châu Phú'
      ]
    }
  },
  'Tỉnh Bình Dương': {
    'TP. Thủ Dầu Một': {
      'Phường Chánh Mỹ': [
        'Phường Chánh Hiệp',
        'Phường Thủ Dầu Một'
      ],
      'Phường Chánh Nghĩa': [
        'Phường Thủ Dầu Một'
      ],
      'Phường Hiệp An': [
        'Phường Chánh Hiệp',
        'Phường Phú An'
      ],
      'Phường Hiệp Thành': [
        'Phường Phú Lợi',
        'Phường Thủ Dầu Một'
      ],
      'Phường Hòa Phú': [
        'Phường Bình Dương'
      ],
      'Phường Phú Cường': [
        'Phường Thủ Dầu Một'
      ],
      'Phường Phú Hòa': [
        'Phường Phú Lợi'
      ],
      'Phường Phú Lợi': [
        'Phường Phú Lợi'
      ],
      'Phường Phú Mỹ': [
        'Phường Bình Dương'
      ],
      'Phường Phú Tân': [
        'Phường Bình Dương'
      ],
      'Phường Phú Thọ': [
        'Phường Thủ Dầu Một'
      ],
      'Phường Tân An': [
        'Phường Phú An'
      ],
      'Phường Tương Bình Hiệp': [
        'Phường Chánh Hiệp'
      ],
      'Phường Định Hòa': [
        'Phường Chánh Hiệp'
      ]
    }
  },
  'Tỉnh Bình Định': {
    'TP. Quy Nhơn': {
      'Phường Bùi Thị Xuân': [
        'Phường Quy Nhơn Tây'
      ],
      'Phường Ghềnh Ráng': [
        'Phường Quy Nhơn Nam'
      ],
      'Phường Hải Cảng': [
        'Phường Quy Nhơn'
      ],
      'Phường Ngô Mây': [
        'Phường Quy Nhơn Nam'
      ],
      'Phường Nguyễn Văn Cừ': [
        'Phường Quy Nhơn Nam'
      ],
      'Phường Nhơn Bình': [
        'Phường Quy Nhơn Đông'
      ],
      'Xã Nhơn Châu': [
        'Xã Nhơn Châu'
      ],
      'Xã Nhơn Hải': [
        'Phường Quy Nhơn Đông'
      ],
      'Xã Nhơn Hội': [
        'Phường Quy Nhơn Đông'
      ],
      'Xã Nhơn Lý': [
        'Phường Quy Nhơn Đông'
      ],
      'Phường Nhơn Phú': [
        'Phường Quy Nhơn Bắc'
      ],
      'Xã Phước Mỹ': [
        'Phường Quy Nhơn Tây'
      ],
      'Phường Quang Trung': [
        'Phường Quy Nhơn Nam'
      ],
      'Phường Thị Nại': [
        'Phường Quy Nhơn'
      ],
      'Phường Trần Phú': [
        'Phường Quy Nhơn'
      ],
      'Phường Trần Quang Diệu': [
        'Phường Quy Nhơn Bắc'
      ],
      'Phường Đống Đa': [
        'Phường Quy Nhơn'
      ]
    }
  },
  'TP. Hà Nội': {
    'Quận Cầu Giấy': {
      'Phường Dịch Vọng': [
        'Phường Cầu Giấy',
        'Phường Nghĩa Đô'
      ],
      'Phường Dịch Vọng Hậu': [
        'Phường Cầu Giấy',
        'Phường Nghĩa Đô'
      ],
      'Phường Mai Dịch': [
        'Phường Phú Diễn',
        'Phường Nghĩa Đô',
        'Phường Từ Liêm'
      ],
      'Phường Nghĩa Tân': [
        'Phường Nghĩa Đô'
      ],
      'Phường Nghĩa Đô': [
        'Phường Nghĩa Đô',
        'Phường Ngọc Hà',
        'Phường Tây Hồ'
      ],
      'Phường Quan Hoa': [
        'Phường Nghĩa Đô',
        'Phường Cầu Giấy'
      ],
      'Phường Trung Hòa': [
        'Phường Yên Hòa',
        'Phường Đại Mỗ',
        'Phường Thanh Xuân'
      ],
      'Phường Yên Hòa': [
        'Phường Yên Hòa',
        'Phường Cầu Giấy'
      ]
    },
    'Quận Hoàn Kiếm': {
      'Phường Chương Dương': [
        'Phường Hồng Hà'
      ],
      'Phường Cửa Nam': [
        'Phường Văn Miếu - Quốc Tử Giám',
        'Phường Ba Đình',
        'Phường Cửa Nam',
        'Phường Hoàn Kiếm'
      ],
      'Phường Cửa Đông': [
        'Phường Hoàn Kiếm',
        'Phường Ba Đình'
      ],
      'Phường Hàng Bài': [
        'Phường Cửa Nam'
      ],
      'Phường Hàng Bạc': [
        'Phường Hoàn Kiếm'
      ],
      'Phường Hàng Bông': [
        'Phường Hoàn Kiếm',
        'Phường Cửa Nam'
      ],
      'Phường Hàng Bồ': [
        'Phường Hoàn Kiếm'
      ],
      'Phường Hàng Buồm': [
        'Phường Hoàn Kiếm'
      ],
      'Phường Hàng Gai': [
        'Phường Hoàn Kiếm'
      ],
      'Phường Hàng Mã': [
        'Phường Hoàn Kiếm'
      ],
      'Phường Hàng Trống': [
        'Phường Hoàn Kiếm',
        'Phường Cửa Nam'
      ],
      'Phường Hàng Đào': [
        'Phường Hoàn Kiếm'
      ],
      'Phường Lý Thái Tổ': [
        'Phường Hoàn Kiếm'
      ],
      'Phường Phan Chu Trinh': [
        'Phường Cửa Nam'
      ],
      'Phường Phúc Tân': [
        'Phường Hồng Hà'
      ],
      'Phường Tràng Tiền': [
        'Phường Cửa Nam',
        'Phường Hoàn Kiếm'
      ],
      'Phường Trần Hưng Đạo': [
        'Phường Cửa Nam'
      ],
      'Phường Đồng Xuân': [
        'Phường Hoàn Kiếm',
        'Phường Ba Đình'
      ]
    }
  },
  'TP. Hồ Chí Minh': {
    'Quận 1': {
      'Phường Bến Nghé': [
        'Phường Sài Gòn'
      ],
      'Phường Bến Thành': [
        'Phường Bến Thành'
      ],
      'Phường Cầu Kho': [
        'Phường Cầu Ông Lãnh'
      ],
      'Phường Cầu Ông Lãnh': [
        'Phường Bến Thành',
        'Phường Cầu Ông Lãnh'
      ],
      'Phường Cô Giang': [
        'Phường Cầu Ông Lãnh'
      ],
      'Phường Nguyễn Cư Trinh': [
        'Phường Cầu Ông Lãnh'
      ],
      'Phường Nguyễn Thái Bình': [
        'Phường Bến Thành',
        'Phường Sài Gòn'
      ],
      'Phường Phạm Ngũ Lão': [
        'Phường Bến Thành'
      ],
      'Phường Tân Định': [
        'Phường Tân Định'
      ],
      'Phường Đa Kao': [
        'Phường Sài Gòn',
        'Phường Tân Định'
      ]
    },
    'Quận 3': {
      'Phường 1': [
        'Phường Bàn Cờ'
      ],
      'Phường 2': [
        'Phường Bàn Cờ'
      ],
      'Phường 3': [
        'Phường Bàn Cờ'
      ],
      'Phường 4': [
        'Phường Bàn Cờ',
        'Phường Xuân Hòa'
      ],
      'Phường 5': [
        'Phường Bàn Cờ'
      ],
      'Phường 9': [
        'Phường Nhiêu Lộc'
      ],
      'Phường 11': [
        'Phường Nhiêu Lộc'
      ],
      'Phường 12': [
        'Phường Nhiêu Lộc'
      ],
      'Phường 14': [
        'Phường Nhiêu Lộc'
      ],
      'Phường Võ Thị Sáu': [
        'Phường Xuân Hòa'
      ]
    },
    'Quận 5': {
      'Phường 1': [
        'Phường Chợ Quán'
      ],
      'Phường 2': [
        'Phường Chợ Quán'
      ],
      'Phường 4': [
        'Phường Chợ Quán'
      ],
      'Phường 5': [
        'Phường An Đông'
      ],
      'Phường 7': [
        'Phường An Đông'
      ],
      'Phường 9': [
        'Phường An Đông'
      ],
      'Phường 11': [
        'Phường Chợ Lớn'
      ],
      'Phường 12': [
        'Phường Chợ Lớn'
      ],
      'Phường 13': [
        'Phường Chợ Lớn'
      ],
      'Phường 14': [
        'Phường Chợ Lớn'
      ]
    },
    'Quận 7': {
      'Phường Bình Thuận': [
        'Phường Tân Thuận'
      ],
      'Phường Phú Mỹ': [
        'Phường Tân Mỹ',
        'Phường Phú Thuận'
      ],
      'Phường Phú Thuận': [
        'Phường Phú Thuận'
      ],
      'Phường Tân Hưng': [
        'Phường Tân Hưng'
      ],
      'Phường Tân Kiểng': [
        'Phường Tân Hưng'
      ],
      'Phường Tân Phong': [
        'Phường Tân Hưng'
      ],
      'Phường Tân Phú': [
        'Phường Tân Mỹ'
      ],
      'Phường Tân Quy': [
        'Phường Tân Hưng'
      ],
      'Phường Tân Thuận Tây': [
        'Phường Tân Thuận'
      ],
      'Phường Tân Thuận Đông': [
        'Phường Tân Thuận'
      ]
    },
    'Quận 10': {
      'Phường 1': [
        'Phường Vườn Lài'
      ],
      'Phường 2': [
        'Phường Vườn Lài'
      ],
      'Phường 4': [
        'Phường Vườn Lài'
      ],
      'Phường 6': [
        'Phường Diên Hồng'
      ],
      'Phường 8': [
        'Phường Diên Hồng'
      ],
      'Phường 9': [
        'Phường Vườn Lài'
      ],
      'Phường 10': [
        'Phường Vườn Lài'
      ],
      'Phường 12': [
        'Phường Hòa Hưng'
      ],
      'Phường 13': [
        'Phường Hòa Hưng'
      ],
      'Phường 14': [
        'Phường Diên Hồng',
        'Phường Hòa Hưng'
      ],
      'Phường 15': [
        'Phường Hòa Hưng'
      ]
    },
    'Quận Bình Tân': {
      'Phường An Lạc': [
        'Phường An Lạc'
      ],
      'Phường An Lạc A': [
        'Phường An Lạc'
      ],
      'Phường Bình Hưng Hòa': [
        'Phường Bình Hưng Hòa'
      ],
      'Phường Bình Hưng Hòa A': [
        'Phường Bình Trị Đông',
        'Phường Bình Hưng Hòa'
      ],
      'Phường Bình Hưng Hòa B': [
        'Phường Bình Tân'
      ],
      'Phường Bình Trị Đông': [
        'Phường Bình Trị Đông'
      ],
      'Phường Bình Trị Đông A': [
        'Phường Bình Trị Đông',
        'Phường Bình Tân'
      ],
      'Phường Bình Trị Đông B': [
        'Phường An Lạc'
      ],
      'Phường Tân Tạo': [
        'Phường Tân Tạo',
        'Phường Bình Tân',
        'Xã Tân Vĩnh Lộc'
      ],
      'Phường Tân Tạo A': [
        'Phường Tân Tạo',
        'Xã Tân Nhựt'
      ]
    },
    'Quận Gò Vấp': {
      'Phường 1': [
        'Phường Hạnh Thông'
      ],
      'Phường 3': [
        'Phường Hạnh Thông'
      ],
      'Phường 5': [
        'Phường An Nhơn'
      ],
      'Phường 6': [
        'Phường An Nhơn'
      ],
      'Phường 8': [
        'Phường Thông Tây Hội'
      ],
      'Phường 10': [
        'Phường Gò Vấp'
      ],
      'Phường 11': [
        'Phường Thông Tây Hội'
      ],
      'Phường 12': [
        'Phường An Hội Tây'
      ],
      'Phường 14': [
        'Phường An Hội Tây'
      ],
      'Phường 15': [
        'Phường An Hội Đông'
      ],
      'Phường 16': [
        'Phường An Hội Đông'
      ],
      'Phường 17': [
        'Phường Gò Vấp'
      ]
    },
    'Quận Tân Bình': {
      'Phường 1': [
        'Phường Tân Sơn Hòa'
      ],
      'Phường 2': [
        'Phường Tân Sơn Hòa'
      ],
      'Phường 3': [
        'Phường Tân Sơn Hòa'
      ],
      'Phường 4': [
        'Phường Tân Sơn Nhất'
      ],
      'Phường 5': [
        'Phường Tân Sơn Nhất'
      ],
      'Phường 6': [
        'Phường Tân Hòa'
      ],
      'Phường 7': [
        'Phường Tân Sơn Nhất'
      ],
      'Phường 8': [
        'Phường Tân Hòa'
      ],
      'Phường 9': [
        'Phường Tân Hòa'
      ],
      'Phường 10': [
        'Phường Bảy Hiền'
      ],
      'Phường 11': [
        'Phường Bảy Hiền'
      ],
      'Phường 12': [
        'Phường Bảy Hiền'
      ],
      'Phường 13': [
        'Phường Tân Bình'
      ],
      'Phường 14': [
        'Phường Tân Bình'
      ],
      'Phường 15': [
        'Phường Tân Sơn',
        'Phường Tân Bình'
      ]
    },
    'TP. Thủ Đức': {
      'Phường Linh Chiểu': [
        'Phường Thủ Đức'
      ]
    }
  },
  'Tỉnh Đồng Nai': {
    'TP. Biên Hòa': {
      'Phường Tân Hiệp': [
        'Phường Tam Hiệp'
      ],
      'Phường Tân Mai': [
        'Phường Tam Hiệp'
      ],
      'Phường Trảng Dài': [
        'Phường Trảng Dài'
      ]
    }
  }
}
