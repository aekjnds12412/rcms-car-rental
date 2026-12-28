# RCMS – Hệ thống Quản lí Cho thuê Ô tô (Web Demo)

Ứng dụng web tĩnh (HTML / CSS / JavaScript thuần + `localStorage`) cho doanh nghiệp cho thuê ô tô **RCMS**, thiết kế trang chủ theo cảm hứng bố cục đỏ đô – hổ phách (gọn gàng, bỏ các khung Facebook/mạng xã hội, dùng ảnh xe ô tô 5–7 chỗ thật), tích hợp đầy đủ **7 phân hệ nghiệp vụ**, **15 kho dữ liệu logic (`D1–D15`)**, **26 quy tắc nghiệp vụ (`BR-01` đến `BR-26`)** và mô phỏng đủ **6 tác nhân ngoài**.

## Cách mở và sử dụng ngay
1. Nhấp đúp mở trực tiếp tệp `index.html` bằng Chrome / Edge / Firefox (chạy độc lập không cần server) hoặc truy cập máy chủ cục bộ `http://localhost:8765`.
2. Dùng thanh **Vai trò** ở góc trên bên phải (hoặc nút **VẬN HÀNH NỘI BỘ**) để chuyển qua lại giữa 6 tác nhân:
   - **Khách hàng (KH):** Trang chủ RCMS (tìm kiếm nhanh, thẻ xe ảnh thật, sidebar Tài khoản & Bãi đỗ), đặt xe & cọc giữ chỗ (`5.1`), hủy sớm/muộn (`5.1.6`), xác nhận hợp đồng trực tuyến, thanh toán trực tuyến (`5.4.2`), hồ sơ & điểm uy tín/VIP (`2.1`).
   - **Nhân viên (NV):** Đối soát QR, phân công tài xế (`3.2.1`), lập hợp đồng (`5.2.1`), giao xe (`5.2.2`), nhận xe trả & tính phí (`5.3`), thu tiền mặt (`5.4.1`), quản lí xe & lịch sử (`1.1`, `1.3`), tra cứu KH & nhập phạt nguội CSGT (`2.2`, `2.3.1`), quản lí bãi đỗ duy nhất `BAI01` (`6.0`), chấm công (`4.2`).
   - **Tài xế (TX):** Nhận/từ chối chuyến (`3.2.2`), xem phiếu tiền công & vi phạm.
   - **Quản lí (QL):** 3 báo cáo thống kê (`7.1` doanh thu, `7.2` hiệu suất xe, `7.3` bảo trì), quản lí loại xe & biểu giá (`1.2`), tài xế & tiền công (`3.1`, `3.3`), nhân viên/phân ca/đi trễ/lương (`4.1`, `4.3`, `4.4`, `4.5`), chạy tác vụ định kỳ (`1.4.1`, `2.4–2.5`, `5.1.8`), xem 15 kho dữ liệu & xuất file `rcms-d1-d15.sql`.
   - **Bộ phận kỹ thuật (BPKT):** Tiếp nhận phiếu bảo trì & cập nhật kết quả hoàn tất (`1.4.2`).
   - **Cổng thanh toán (CTT):** Mô phỏng đủ 3 cặp luồng (Thu cọc, Hoàn cọc, Thanh toán hóa đơn).
