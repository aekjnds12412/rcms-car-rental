/* VeloFleet - Persistent LocalStorage Store, Formatters & SQL Exporter */
(function (global) {
  'use strict';
  const VF = (global.VF = global.VF || {});
  const STORAGE_KEY = 'rcms_car_rental_v6';

  VF.state = null;

  VF.loadState = function () {
    try {
      const raw = global.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.d1_loai_xe && parsed.d2_xe && parsed.d11_bai_do) {
          VF.state = parsed;
          return VF.state;
        }
      }
    } catch (err) {
      console.warn('Không thể đọc LocalStorage, khởi tạo dữ liệu mẫu:', err);
    }
    VF.state = VF.createSeedData();
    VF.saveState();
    return VF.state;
  };

  VF.saveState = function () {
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(VF.state));
    } catch (err) {
      console.warn('Không thể ghi LocalStorage:', err);
    }
  };

  VF.resetState = function () {
    VF.state = VF.createSeedData();
    VF.saveState();
    return VF.state;
  };

  VF.nextCode = function (arr, field, prefix, padLen) {
    const pad = padLen || 3;
    let maxNum = 0;
    for (const item of arr) {
      const val = String(item[field] || '');
      const m = val.match(/(\d+)$/);
      if (m) {
        const n = parseInt(m[1], 10);
        if (n > maxNum) maxNum = n;
      }
    }
    return prefix + String(maxNum + 1).padStart(pad, '0');
  };

  VF.pushNotification = function (actor, title, message, targetId) {
    const now = VF.nowIso();
    VF.state.notifications.unshift({
      id: VF.nextCode(VF.state.notifications, 'id', 'NT', 3),
      actor: actor,
      targetId: targetId || '',
      title: title,
      message: message,
      createdAt: now,
      read: false
    });
  };

  VF.esc = function (str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  };

  VF.vnd = function (amount) {
    const n = Math.round(Number(amount) || 0);
    return n.toLocaleString('vi-VN') + 'đ';
  };

  VF.nowIso = function () {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  };

  VF.todayStr = function () {
    return VF.nowIso().slice(0, 10);
  };

  VF.fmtDateTime = function (iso) {
    if (!iso) return '—';
    const s = String(iso);
    if (s.length >= 16) {
      const [y, m, d] = s.slice(0, 10).split('-');
      return `${d}/${m}/${y} ${s.slice(11, 16)}`;
    }
    if (s.length === 10) {
      const [y, m, d] = s.split('-');
      return `${d}/${m}/${y}`;
    }
    return s;
  };

  /* Generate MySQL 8 SQL projection matching Chapter 5 (15 stores D1-D15 + support tables) */
  VF.exportMySQL = function () {
    const s = VF.state;
    const q = (v) => {
      if (v === null || v === undefined) return 'NULL';
      if (typeof v === 'boolean') return v ? '1' : '0';
      if (typeof v === 'number') return String(v);
      return "'" + String(v).replace(/\\/g, '\\\\').replace(/'/g, "''") + "'";
    };
    const lines = [
      '-- RCMS (Rental Car Management System) - MySQL 8 Projection',
      `-- Exported at: ${new Date().toISOString()}`,
      '-- 15 Logical Stores (D1-D15) + Support Tables',
      'SET FOREIGN_KEY_CHECKS = 0;',
      '',
      'CREATE TABLE IF NOT EXISTS d11_bai_do (maBai VARCHAR(20) PRIMARY KEY, tenBai VARCHAR(200) NOT NULL, diaChi VARCHAR(300) NOT NULL, sucChua INT NOT NULL, tramSac VARCHAR(20) NOT NULL);',
      'CREATE TABLE IF NOT EXISTS d1_loai_xe (maLoaiXe VARCHAR(20) PRIMARY KEY, tenLoaiXe VARCHAR(150) NOT NULL, nhienLieu VARCHAR(20) NOT NULL, hang VARCHAR(80) NOT NULL, soCho INT NOT NULL, cauHinh TEXT, giaThueNgay BIGINT NOT NULL, phuPhiQuaGio BIGINT NOT NULL, phuPhiThieuNhienLieu BIGINT NOT NULL, phiTaiXeNgay BIGINT NOT NULL, tienCoc BIGINT NOT NULL);',
      'CREATE TABLE IF NOT EXISTS d2_xe (maXe VARCHAR(20) PRIMARY KEY, bienSo VARCHAR(30) UNIQUE NOT NULL, maLoaiXe VARCHAR(20) NOT NULL, maBai VARCHAR(20) NOT NULL DEFAULT "BAI01", mau VARCHAR(60), namSX INT, soKm INT NOT NULL, mucNhienLieu INT NOT NULL, trangThai VARCHAR(40) NOT NULL, viTriO VARCHAR(20), FOREIGN KEY (maLoaiXe) REFERENCES d1_loai_xe(maLoaiXe), FOREIGN KEY (maBai) REFERENCES d11_bai_do(maBai));',
      'CREATE TABLE IF NOT EXISTS d3_phieu_bao_tri (maPhieuBT VARCHAR(20) PRIMARY KEY, maXe VARCHAR(20) NOT NULL, lyDo VARCHAR(40) NOT NULL, noiDungYeuCau TEXT, ngayLap VARCHAR(40), trangThai VARCHAR(40), ngayHoanThanh VARCHAR(40), noiDungDaLam TEXT, chiPhi BIGINT DEFAULT 0, FOREIGN KEY (maXe) REFERENCES d2_xe(maXe));',
      'CREATE TABLE IF NOT EXISTS d4_khach_hang (maKH VARCHAR(20) PRIMARY KEY, hoTen VARCHAR(150) NOT NULL, ngaySinh VARCHAR(40), sdt VARCHAR(30), email VARCHAR(150), soCCCD VARCHAR(30), soGPLX VARCHAR(30), diemUyTin INT NOT NULL, hangKH VARCHAR(20) NOT NULL, trangThai VARCHAR(30) NOT NULL);',
      'CREATE TABLE IF NOT EXISTS d12_tai_xe (maTaiXe VARCHAR(20) PRIMARY KEY, hoTen VARCHAR(150) NOT NULL, ngaySinh VARCHAR(40), sdt VARCHAR(30), soCCCD VARCHAR(30), soGPLX VARCHAR(30), hangGPLX VARCHAR(20), donGiaCongNgay BIGINT NOT NULL, diemUyTin INT NOT NULL, trangThai VARCHAR(30) NOT NULL);',
      'CREATE TABLE IF NOT EXISTS d6_nhan_vien (maNV VARCHAR(20) PRIMARY KEY, hoTen VARCHAR(150) NOT NULL, ngaySinh VARCHAR(40), sdt VARCHAR(30), chucVu VARCHAR(120), luongGio BIGINT NOT NULL, trangThai VARCHAR(30) NOT NULL);',
      'CREATE TABLE IF NOT EXISTS d14_phan_ca (maNV VARCHAR(20) NOT NULL, ngayLam VARCHAR(20) NOT NULL, gioVaoQuyDinh VARCHAR(10), gioRaQuyDinh VARCHAR(10), PRIMARY KEY (maNV, ngayLam), FOREIGN KEY (maNV) REFERENCES d6_nhan_vien(maNV));',
      'CREATE TABLE IF NOT EXISTS d7_cham_cong (maNV VARCHAR(20) NOT NULL, ngayLam VARCHAR(20) NOT NULL, gioVaoThucTe VARCHAR(10), gioRaThucTe VARCHAR(10), soGioLam DOUBLE, soPhutTre INT, PRIMARY KEY (maNV, ngayLam), FOREIGN KEY (maNV) REFERENCES d6_nhan_vien(maNV));',
      'CREATE TABLE IF NOT EXISTS d15_di_tre (maDiTre VARCHAR(20) PRIMARY KEY, maNV VARCHAR(20) NOT NULL, ngayLam VARCHAR(20) NOT NULL, gioVaoQuyDinh VARCHAR(10), gioVaoThucTe VARCHAR(10), soPhutTre INT, trangThai VARCHAR(30), danhGiaLyDo VARCHAR(60), ketQuaXuLy VARCHAR(40), lanThu INT, FOREIGN KEY (maNV) REFERENCES d6_nhan_vien(maNV));',
      'CREATE TABLE IF NOT EXISTS d13_voucher (maVoucher VARCHAR(40) PRIMARY KEY, maKH VARCHAR(20) NOT NULL, tiLeGiam DOUBLE NOT NULL, ngayCap VARCHAR(40), hanDung VARCHAR(40), trangThai VARCHAR(30) NOT NULL, maDatXeDaDung VARCHAR(20), FOREIGN KEY (maKH) REFERENCES d4_khach_hang(maKH));',
      'CREATE TABLE IF NOT EXISTS d8_phieu_dat_xe (maDatXe VARCHAR(20) PRIMARY KEY, maKH VARCHAR(20) NOT NULL, maLoaiXe VARCHAR(20) NOT NULL, maXe VARCHAR(20) NOT NULL, hinhThucThue VARCHAR(30) NOT NULL, thoiGianNhan VARCHAR(40), thoiGianTraDuKien VARCHAR(40), diemDon VARCHAR(250), maTaiXe VARCHAR(20), trangThaiPhanCong VARCHAR(40), donGiaThue BIGINT, tienThueDuKien BIGINT, tienCoc BIGINT, maVoucher VARCHAR(40), trangThai VARCHAR(40), matCoc BOOLEAN, FOREIGN KEY (maKH) REFERENCES d4_khach_hang(maKH), FOREIGN KEY (maLoaiXe) REFERENCES d1_loai_xe(maLoaiXe), FOREIGN KEY (maXe) REFERENCES d2_xe(maXe), FOREIGN KEY (maTaiXe) REFERENCES d12_tai_xe(maTaiXe), FOREIGN KEY (maVoucher) REFERENCES d13_voucher(maVoucher));',
      'CREATE TABLE IF NOT EXISTS d9_hop_dong_thue (maHD VARCHAR(20) PRIMARY KEY, maDatXe VARCHAR(20) UNIQUE NOT NULL, ngayLap VARCHAR(40), maKH VARCHAR(20) NOT NULL, maXe VARCHAR(20) NOT NULL, hinhThucThue VARCHAR(30), maTaiXe VARCHAR(20), tienCocDaThu BIGINT, trangThai VARCHAR(40), thoiDiemGiao VARCHAR(40), thoiDiemTra VARCHAR(40), maNVLap VARCHAR(20), maNVGiao VARCHAR(20), maNVNhan VARCHAR(20), FOREIGN KEY (maDatXe) REFERENCES d8_phieu_dat_xe(maDatXe), FOREIGN KEY (maKH) REFERENCES d4_khach_hang(maKH), FOREIGN KEY (maXe) REFERENCES d2_xe(maXe));',
      'CREATE TABLE IF NOT EXISTS d10_hoa_don (maHoaDon VARCHAR(20) PRIMARY KEY, ngayLap VARCHAR(40), maHD VARCHAR(20) UNIQUE NOT NULL, maKH VARCHAR(20) NOT NULL, maXe VARCHAR(20) NOT NULL, soNgayThue INT, tienThue BIGINT, phuThuUyTin BIGINT, giamGia BIGINT, phiTaiXe BIGINT, phuPhiTreGio BIGINT, phuPhiHuHong BIGINT, phuPhiNhienLieu BIGINT, tongTien BIGINT, tienCocDaTru BIGINT, soTienThanhToan BIGINT, hinhThucThanhToan VARCHAR(40), maGiaoDich VARCHAR(60), maNVThu VARCHAR(20), FOREIGN KEY (maHD) REFERENCES d9_hop_dong_thue(maHD), FOREIGN KEY (maKH) REFERENCES d4_khach_hang(maKH), FOREIGN KEY (maXe) REFERENCES d2_xe(maXe));',
      'CREATE TABLE IF NOT EXISTS d5_vi_pham (maViPham VARCHAR(20) PRIMARY KEY, doiTuong VARCHAR(20), maKH VARCHAR(20), maTaiXe VARCHAR(20), maHD VARCHAR(20), loaiViPham VARCHAR(40), moTa TEXT, soTien BIGINT, diemTru INT, cachXuLy VARCHAR(100), ngayGhiNhan VARCHAR(40), FOREIGN KEY (maHD) REFERENCES d9_hop_dong_thue(maHD));',
      ''
    ];

    const b = s.d11_bai_do;
    lines.push(`INSERT INTO d11_bai_do VALUES (${q(b.maBai)}, ${q(b.tenBai)}, ${q(b.diaChi)}, ${q(b.sucChua)}, ${q(b.tramSac)});`);
    s.d1_loai_xe.forEach((r) => lines.push(`INSERT INTO d1_loai_xe VALUES (${q(r.maLoaiXe)}, ${q(r.tenLoaiXe)}, ${q(r.nhienLieu)}, ${q(r.hang)}, ${q(r.soCho)}, ${q(r.cauHinh)}, ${q(r.giaThueNgay)}, ${q(r.phuPhiQuaGio)}, ${q(r.phuPhiThieuNhienLieu)}, ${q(r.phiTaiXeNgay)}, ${q(r.tienCoc)});`));
    s.d2_xe.forEach((r) => lines.push(`INSERT INTO d2_xe VALUES (${q(r.maXe)}, ${q(r.bienSo)}, ${q(r.maLoaiXe)}, 'BAI01', ${q(r.mau)}, ${q(r.namSX)}, ${q(r.soKm)}, ${q(r.mucNhienLieu)}, ${q(r.trangThai)}, ${q(r.viTriO)});`));
    s.d3_phieu_bao_tri.forEach((r) => lines.push(`INSERT INTO d3_phieu_bao_tri VALUES (${q(r.maPhieuBT)}, ${q(r.maXe)}, ${q(r.lyDo)}, ${q(r.noiDungYeuCau)}, ${q(r.ngayLap)}, ${q(r.trangThai)}, ${q(r.ngayHoanThanh)}, ${q(r.noiDungDaLam)}, ${q(r.chiPhi)});`));
    s.d4_khach_hang.forEach((r) => lines.push(`INSERT INTO d4_khach_hang VALUES (${q(r.maKH)}, ${q(r.hoTen)}, ${q(r.ngaySinh)}, ${q(r.sdt)}, ${q(r.email)}, ${q(r.soCCCD)}, ${q(r.soGPLX)}, ${q(r.diemUyTin)}, ${q(r.hangKH)}, ${q(r.trangThai)});`));
    s.d12_tai_xe.forEach((r) => lines.push(`INSERT INTO d12_tai_xe VALUES (${q(r.maTaiXe)}, ${q(r.hoTen)}, ${q(r.ngaySinh)}, ${q(r.sdt)}, ${q(r.soCCCD)}, ${q(r.soGPLX)}, ${q(r.hangGPLX)}, ${q(r.donGiaCongNgay)}, ${q(r.diemUyTin)}, ${q(r.trangThai)});`));
    s.d6_nhan_vien.forEach((r) => lines.push(`INSERT INTO d6_nhan_vien VALUES (${q(r.maNV)}, ${q(r.hoTen)}, ${q(r.ngaySinh)}, ${q(r.sdt)}, ${q(r.chucVu)}, ${q(r.luongGio)}, ${q(r.trangThai)});`));
    s.d14_phan_ca.forEach((r) => lines.push(`INSERT INTO d14_phan_ca VALUES (${q(r.maNV)}, ${q(r.ngayLam)}, ${q(r.gioVaoQuyDinh)}, ${q(r.gioRaQuyDinh)});`));
    s.d7_cham_cong.forEach((r) => lines.push(`INSERT INTO d7_cham_cong VALUES (${q(r.maNV)}, ${q(r.ngayLam)}, ${q(r.gioVaoThucTe)}, ${q(r.gioRaThucTe)}, ${q(r.soGioLam)}, ${q(r.soPhutTre)});`));
    s.d15_di_tre.forEach((r) => lines.push(`INSERT INTO d15_di_tre VALUES (${q(r.maDiTre)}, ${q(r.maNV)}, ${q(r.ngayLam)}, ${q(r.gioVaoQuyDinh)}, ${q(r.gioVaoThucTe)}, ${q(r.soPhutTre)}, ${q(r.trangThai)}, ${q(r.danhGiaLyDo)}, ${q(r.ketQuaXuLy)}, ${q(r.lanThu)});`));
    s.d13_voucher.forEach((r) => lines.push(`INSERT INTO d13_voucher VALUES (${q(r.maVoucher)}, ${q(r.maKH)}, ${q(r.tiLeGiam)}, ${q(r.ngayCap)}, ${q(r.hanDung)}, ${q(r.trangThai)}, ${q(r.maDatXeDaDung || null)});`));
    s.d8_phieu_dat_xe.forEach((r) => lines.push(`INSERT INTO d8_phieu_dat_xe VALUES (${q(r.maDatXe)}, ${q(r.maKH)}, ${q(r.maLoaiXe)}, ${q(r.maXe)}, ${q(r.hinhThucThue)}, ${q(r.thoiGianNhan)}, ${q(r.thoiGianTraDuKien)}, ${q(r.diemDon)}, ${q(r.maTaiXe || null)}, ${q(r.trangThaiPhanCong)}, ${q(r.donGiaThue)}, ${q(r.tienThueDuKien)}, ${q(r.tienCoc)}, ${q(r.maVoucher || null)}, ${q(r.trangThai)}, ${q(r.matCoc)});`));
    s.d9_hop_dong_thue.forEach((r) => lines.push(`INSERT INTO d9_hop_dong_thue VALUES (${q(r.maHD)}, ${q(r.maDatXe)}, ${q(r.ngayLap)}, ${q(r.maKH)}, ${q(r.maXe)}, ${q(r.hinhThucThue)}, ${q(r.maTaiXe || null)}, ${q(r.tienCocDaThu)}, ${q(r.trangThai)}, ${q(r.thoiDiemGiao)}, ${q(r.thoiDiemTra)}, ${q(r.maNVLap)}, ${q(r.maNVGiao)}, ${q(r.maNVNhan)});`));
    s.d10_hoa_don.forEach((r) => lines.push(`INSERT INTO d10_hoa_don VALUES (${q(r.maHoaDon)}, ${q(r.ngayLap)}, ${q(r.maHD)}, ${q(r.maKH)}, ${q(r.maXe)}, ${q(r.soNgayThue)}, ${q(r.tienThue)}, ${q(r.phuThuUyTin)}, ${q(r.giamGia)}, ${q(r.phiTaiXe)}, ${q(r.phuPhiTreGio)}, ${q(r.phuPhiHuHong)}, ${q(r.phuPhiNhienLieu)}, ${q(r.tongTien)}, ${q(r.tienCocDaTru)}, ${q(r.soTienThanhToan)}, ${q(r.hinhThucThanhToan)}, ${q(r.maGiaoDich)}, ${q(r.maNVThu)});`));
    s.d5_vi_pham.forEach((r) => lines.push(`INSERT INTO d5_vi_pham VALUES (${q(r.maViPham)}, ${q(r.doiTuong)}, ${q(r.maKH || null)}, ${q(r.maTaiXe || null)}, ${q(r.maHD)}, ${q(r.loaiViPham)}, ${q(r.moTa)}, ${q(r.soTien)}, ${q(r.diemTru)}, ${q(r.cachXuLy)}, ${q(r.ngayGhiNhan)});`));
    lines.push('SET FOREIGN_KEY_CHECKS = 1;');
    return lines.join('\n');
  };
})(window);
