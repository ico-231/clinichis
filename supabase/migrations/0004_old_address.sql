-- 0004 (05/12/2026, [CC]) — địa chỉ cũ của người bệnh (trước sắp xếp đơn vị hành chính 01/7/2025)
-- App 1.0 lưu kèm địa chỉ cũ khi người nhập dùng địa chỉ theo CCCD cũ: { province, district, ward } (tên cũ).
-- Chế độ "Dữ liệu dùng chung" ghi nguyên hồ sơ lên /api/sync ⇒ bảng patients cần cột này; dòng cũ để trống (null).
-- Chỉ thêm cột, không đổi / xoá dữ liệu nào.

alter table patients add column if not exists old_address jsonb;

comment on column patients.old_address is 'Địa chỉ trước 01/7/2025: { province, district, ward } (tên cũ), null nếu không có';
