# Kiểm toán ranh giới dữ liệu NPP và công ty (2026-12-03)

Phạm vi: đọc mã `apps/api` (schema Prisma, controller, service). Chưa chạy thử trên API thật, chưa kiểm giao diện admin, chưa kiểm truy cập trực tiếp cơ sở dữ liệu.

## 1. Đã đạt

- Các bảng riêng của NPP đều có `nppOrgId` và chỉ có route `@Roles('NPP')`: bảng giá theo màu, kho nhôm, phụ kiện, kính, mã vạch, điều chỉnh kho. Truy vấn đều lọc theo `nppOrgId` của người đăng nhập.
- NPP này không đọc được dữ liệu NPP khác: đơn hàng dùng `assertCanAccessOrder` và `scopedOrderWhere` theo `nppOrgId`, báo giá lọc theo `createdById`.
- Công nợ nội bộ NPP và xưởng bị loại khỏi `GET /debts` của Admin (`excludeNppInternal`).
- Công ty chỉ có vai trò `ADMIN`/`STAFF` mới gọi được các route tạo đơn gửi NPP (`admin/npp-shipments`), không có route nào cho nhân viên sửa kho hay bảng giá của NPP.

## 2. Lỗ hổng: nhà máy xem được số liệu bán ra của NPP

| # | Chỗ | Bằng chứng | Lộ gì |
|---|---|---|---|
| A | `GET /orders`, `GET /orders/:id`, `GET /orders/:id/pdf` | `hasGlobalOrderAccess` trả đúng cho `ADMIN`, `STAFF`, `isCeo` (`orders.service.ts:141`). Đơn có `nppOrgId` là đơn NPP giao cho xưởng. | Giá NPP bán cho xưởng (`unitPricePerKg` theo màu và `colorWeighings`), `totalAmount`, `finalUnitPricePerKg`, `pricingNote`, tên/điện thoại/địa chỉ khách, khối lượng thực cân |
| B | `GET /quotations`, `GET /quotations/:id` | `hasGlobalQuotationAccess` cho `ADMIN`, `STAFF`, `isCeo`; `listQuotations` không lọc người tạo cho họ (`quotations.service.ts:140`) | Báo giá NPP lập cho khách: tên, điện thoại, địa chỉ, đơn giá, tổng tiền, lợi nhuận |
| C | Bảng điều khiển NPP (`admin-iam.service.ts` hàm `nppControl`) | Tính `orderCount` và `orderTotal` từ mọi đơn có `nppOrgId`, gồm cả đơn NPP bán cho xưởng | Doanh số cộng dồn từng NPP |
| D | Công nợ | Công nợ NPP và xưởng đã ẩn, nhưng tổng tiền đơn và giá nằm ở A nên suy ngược ra được | Làm mất tác dụng việc ẩn công nợ |
| E | `GET /cash-transactions`, `GET /reports/monthly-pnl` | Chưa kiểm xem có gồm giao dịch thuộc sổ riêng NPP hay không | Cần xác nhận |

Lưu ý: đơn công ty bán cho NPP (`sourceType = ADMIN_TO_NPP`) thì công ty buộc phải thấy. Phần cần che là đơn NPP bán xuống xưởng và báo giá NPP lập cho khách.

## 3. Điểm nhỏ

- `glass-cutting.service.ts:67` `schemePrefix()` đọc mã vạch theo `id` mà không kèm `nppOrgId`. Chỉ lộ tiền tố mã, nguy cơ thấp, nên vá cho đồng bộ.
- Quyền kỹ thuật: người giữ máy chủ (MINI 02) và cơ sở dữ liệu vẫn đọc được mọi thứ. Không có cách kỹ thuật nào xoá hẳn điều này nếu không mã hoá theo khoá riêng từng NPP.

## 4. Đề xuất sửa (chờ chủ dự án quyết)

1. Với `ADMIN`/`STAFF`: đơn có `nppOrgId` mà không phải `ADMIN_TO_NPP` chỉ trả bản rút gọn (mã đơn, trạng thái, loại hàng, số cây), bỏ giá, khách, ghi chú giá, `colorWeighings`; PDF cũng vậy.
2. Báo giá do tài khoản NPP lập: ẩn khỏi danh sách và chi tiết của `ADMIN`/`STAFF`.
3. `nppControl`: `orderTotal` chỉ cộng đơn `ADMIN_TO_NPP`.
4. Kiểm `cash-transactions` và `monthly-pnl`.
5. Viết test tự động: tài khoản `ADMIN`/`STAFF` gọi các route trên thì không thấy trường nhạy cảm; NPP A không thấy dữ liệu NPP B. Chạy mỗi lần build.
6. Nhật ký truy cập dữ liệu NPP và trang "Cam kết dữ liệu" trong app.
