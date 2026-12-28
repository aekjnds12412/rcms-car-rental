# RCMS – Hệ thống Quản lí Cho thuê Ô tô

Ứng dụng web cho doanh nghiệp cho thuê ô tô **RCMS** (*Rental Car Management System*), phục vụ đồ án môn **Phân tích Thiết kế Hệ thống** & **Quản trị Doanh nghiệp CNTT**.

- **Truy cập trực tuyến 24/24 (GitHub Pages):** https://aekjnds12412.github.io/rcms-car-rental/
- **Quy mô vận hành:** 1 cửa hàng – 1 bãi đỗ trung tâm duy nhất (`BAI01`) tại **Số 02 Võ Oanh, Phường 25, Quận Bình Thạnh, TP.HCM** (sức chứa 28 ô, có trạm sạc xe điện).

---

## Tính năng chính

- **Đăng nhập & Đăng ký lưu SQLite 3 với phân quyền chặt (RBAC):**
  - Tài khoản đăng ký mới công khai luôn là **Khách hàng (`KH`)**, không thể chuyển vai trò hoặc xem hồ sơ của người khác.
  - Chạy kép **SQLite 3**: tự động chạy bằng `sql.js` WebAssembly ngay trên trình duyệt khi mở qua GitHub Pages 24/24, và tự động ghi file vật lý `rcms_auth.db` khi chạy trên máy với `server.py`.
- **Đội xe 12 dòng đời mới (18 xe vật lý) với ảnh chụp thực tế:**
  - **8 dòng 5 chỗ:** Toyota Vios 1.5G CVT, VinFast VF 6 Plus (Xe điện), Honda Civic RS 1.5 Turbo, Mazda CX-5 Premium, Ford Ranger Stormtrak 4x4, Toyota Camry 2.0G AT, VinFast VF 8 Plus (Xe điện), Mercedes-Benz E200 Exclusive (VIP).
  - **4 dòng 7 chỗ:** Mitsubishi Xpander Cross, Honda CR-V 1.5L Turbo, Hyundai Santa Fe 7 Chỗ, Kia Carnival Signature 7S (VIP).
  - **Mức giá niêm yết:** `700.000đ – 2.800.000đ / ngày`.
- **Xem chi tiết & chọn đích danh từng xe:** Khách bấm vào ảnh/tên xe để xem thông số, biểu giá phụ phí và **chọn đúng biển số & màu xe** đang sẵn sàng tại bãi `BAI01` trước khi đặt cọc.
- **2 hình thức thuê:** Thuê xe tự lái (nhận & trả tại bãi, cần CCCD/GPLX) và Thuê xe có tài xế công ty (đón tận nơi).
- **Thanh toán chuyển khoản VietQR (MB Bank – Napas 247):** Hiển thị mã VietQR quét trực tiếp, sao chép nhanh STK & nội dung chuyển khoản, nhân viên quầy đối soát trước khi xác nhận.
- **Đầy đủ 7 phân hệ nghiệp vụ, 15 kho dữ liệu (`D1–D15`) & 26 quy tắc nghiệp vụ (`BR-01..BR-26`):** Chốt giá tại phiếu đặt, cọc ≤ 90% giá 1 ngày, hoàn cọc 100% khi hủy sớm mốc 24h, điểm uy tín `0–100`, hạng **VIP giảm 10%**, bảo trì định kỳ, theo dõi phạt nguội CSGT, chấm công/tính lương và xuất CSDL chuẩn **MySQL 8 (`.sql`)**, **JSON** và **SQLite (`.db`)**.

---

## 6 Nhóm vai trò trong hệ thống

Mỗi vai trò có tài khoản riêng và chỉ truy cập đúng phân hệ được cấp quyền:

| Vai trò | Mã vai trò | Tài khoản mẫu | Phân hệ phụ trách |
| --- | :---: | --- | --- |
| **Khách hàng** | `KH` | `khach_toan` *(hoặc tự đăng ký)* | Tìm xe, xem chi tiết & chọn biển số, đặt xe cọc VietQR, hủy sớm/muộn, xác nhận hợp đồng, theo dõi uy tín & voucher VIP |
| **Nhân viên quầy/bãi** | `NV` | `nhanvien_minh` | Đối soát chuyển khoản QR, phân công tài xế, lập hợp đồng, giao/nhận xe & tính phí, thu tiền mặt, quản lí xe, KH, phạt nguội CSGT, bãi `BAI01`, chấm công |
| **Tài xế công ty** | `TX` | `taixe_thinh` | Nhận/từ chối chuyến được phân công, theo dõi lịch chạy & phiếu tiền công |
| **Quản lí vận hành** | `QL` | `quanli_trinh` | Báo cáo doanh thu/hiệu suất/bảo trì, quản lí loại xe & biểu giá, nhân sự/phân ca/lương, chạy tác vụ định kỳ, quản trị kho `D1–D15` & SQLite |
| **Bộ phận kỹ thuật** | `BPKT` | `kythuat_khai` | Tiếp nhận phiếu bảo trì định kỳ/hư hỏng và cập nhật kết quả hoàn tất |
| **Cổng thanh toán** | `CTT` | `thanhtoan_ky` | Mô phỏng 3 luồng Thu cọc, Hoàn cọc xung đột/hủy sớm và Thanh toán hóa đơn |

*(Mật khẩu mặc định của các tài khoản mẫu demo trong bộ seed SQLite là `Rcms@2026`.)*

---

## Cách chạy trên máy cục bộ (có lưu file `rcms_auth.db`)

Yêu cầu: **Python 3** (không cần cài thêm thư viện ngoài).

```powershell
python server.py
```

Sau đó mở trình duyệt tại `http://localhost:8765/`. Mọi tài khoản đăng ký mới sẽ được lưu trực tiếp vào tệp SQLite `rcms_auth.db` trong thư mục dự án.

---

## Cấu trúc thư mục

```text
├── index.html          # Giao diện chính (Đăng nhập/Đăng ký + Trang chủ KH + Cổng vận hành)
├── server.py           # Máy chủ Python tích hợp SQLite 3 cục bộ (rcms_auth.db)
├── css/
│   └── styles.css      # Thiết kế giao diện đáp ứng (Desktop & Mobile)
├── js/
│   ├── auth-sqlite.js  # Xác thực SQLite 3 (chạy kép Server & sql.js WASM)
│   ├── seed.js         # Dữ liệu khởi tạo 12 dòng xe, 18 xe & kho D1–D15
│   ├── store.js        # Lưu trữ LocalStorage & bộ xuất MySQL 8 (.sql)
│   ├── engine.js       # Bộ xử lí nghiệp vụ 7 phân hệ & 26 quy tắc BR-01..BR-26
│   ├── views-customer.js # Trang chủ, tìm kiếm, chi tiết chọn xe & thanh toán VietQR
│   ├── views-ops.js    # Giao diện Nhân viên, Tài xế, Kỹ thuật & Cổng thanh toán
│   ├── views-manager.js  # Giao diện Quản lí, Báo cáo & Kho dữ liệu D1–D15 / SQLite
│   ├── icons.js        # Bộ icon SVG ngoại tuyến
│   └── app.js          # Bộ điều khiển ứng dụng & khóa phân quyền RBAC
├── images/             # 12 ảnh chụp xe ô tô thực tế & mã VietQR MB Bank
└── vendor/             # sql.js WebAssembly (SQLite 3 chạy trên trình duyệt)
```
