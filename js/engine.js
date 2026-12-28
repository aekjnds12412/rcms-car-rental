/* VeloFleet - Core Business Engine implementing 7 Modules & 26 Business Rules (BR-01 to BR-26) */
(function (global) {
  'use strict';
  const VF = (global.VF = global.VF || {});
  const E = (VF.engine = {});

  const MS_HOUR = 3600 * 1000;
  const MS_DAY = 24 * MS_HOUR;

  function parseMs(iso) {
    return iso ? new Date(iso).getTime() : NaN;
  }

  function rangesOverlap(s1, e1, s2, e2) {
    return s1 < e2 && s2 < e1;
  }

  function clampReputation(val) {
    return Math.max(0, Math.min(100, Math.round(val)));
  }

  function timeToMin(hhmm) {
    if (!hhmm || !/^\d{2}:\d{2}$/.test(hhmm)) return NaN;
    const [h, m] = hhmm.split(':').map(Number);
    return h * 60 + m;
  }

  /* Helper lookups */
  E.getLoaiXe = (ma) => VF.state.d1_loai_xe.find((x) => x.maLoaiXe === ma);
  E.getXe = (ma) => VF.state.d2_xe.find((x) => x.maXe === ma);
  E.getKH = (ma) => VF.state.d4_khach_hang.find((x) => x.maKH === ma);
  E.getTX = (ma) => VF.state.d12_tai_xe.find((x) => x.maTaiXe === ma);
  E.getNV = (ma) => VF.state.d6_nhan_vien.find((x) => x.maNV === ma);
  E.getPhieu = (ma) => VF.state.d8_phieu_dat_xe.find((x) => x.maDatXe === ma);
  E.getHD = (ma) => VF.state.d9_hop_dong_thue.find((x) => x.maHD === ma);

  /* BR-16: Tỉ lệ phụ thu uy tín khách hàng */
  E.getCustomerSurchargeRate = function (diemUyTin) {
    if (diemUyTin < 20) return 0.50;
    if (diemUyTin < 50) return 0.20;
    return 0;
  };

  /* BR-21: Hệ số điểm uy tín tài xế */
  E.getDriverCoeff = function (diemUyTin) {
    if (diemUyTin >= 50) return 1.0;
    if (diemUyTin >= 20) return 0.8;
    return 0.5;
  };

  /* BR-11: Tính số ngày thuê làm tròn lên theo ngày (tối thiểu 1 ngày) */
  E.calcRentalDays = function (startIso, endIso) {
    const diff = parseMs(endIso) - parseMs(startIso);
    if (!Number.isFinite(diff) || diff <= 0) return 0;
    return Math.max(1, Math.ceil(diff / MS_DAY));
  };

  /* Kiểm tra xe trống trong khoảng thời gian (5.1.2) */
  E.isVehicleAvailable = function (maXe, startIso, endIso, excludeMaDatXe) {
    const xe = E.getXe(maXe);
    if (!xe) return false;
    if (xe.trangThai === 'Chờ bảo trì' || xe.trangThai === 'Đang bảo trì') return false;
    const s1 = parseMs(startIso);
    const e1 = parseMs(endIso);
    const activeStatuses = ['Đã xác nhận', 'Đã lập HĐ'];
    for (const p of VF.state.d8_phieu_dat_xe) {
      if (p.maXe !== maXe) continue;
      if (excludeMaDatXe && p.maDatXe === excludeMaDatXe) continue;
      if (!activeStatuses.includes(p.trangThai)) continue;
      if (p.trangThai === 'Đã lập HĐ') {
        const hd = VF.state.d9_hop_dong_thue.find((h) => h.maDatXe === p.maDatXe);
        if (hd && hd.trangThai === 'Đã thanh toán') continue;
      }
      if (rangesOverlap(s1, e1, parseMs(p.thoiGianNhan), parseMs(p.thoiGianTraDuKien))) {
        return false;
      }
    }
    return true;
  };

  /* 5.1.3 & BR-16 & BR-20: Kiểm tra còn suất tài xế trong khoảng thời gian thực tế */
  E.countAvailableDriverSlots = function (startIso, endIso, excludeMaDatXe) {
    const eligibleDrivers = VF.state.d12_tai_xe.filter((t) => t.trangThai === 'Đang làm' && t.diemUyTin > 0);
    const s1 = parseMs(startIso);
    const e1 = parseMs(endIso);
    let overlappingBookings = 0;
    for (const p of VF.state.d8_phieu_dat_xe) {
      if (p.hinhThucThue !== 'Có tài xế') continue;
      if (excludeMaDatXe && p.maDatXe === excludeMaDatXe) continue;
      if (!['Đã xác nhận', 'Đã lập HĐ'].includes(p.trangThai)) continue;
      if (p.trangThai === 'Đã lập HĐ') {
        const hd = VF.state.d9_hop_dong_thue.find((h) => h.maDatXe === p.maDatXe);
        if (hd && hd.trangThai === 'Đã thanh toán') continue;
      }
      if (rangesOverlap(s1, e1, parseMs(p.thoiGianNhan), parseMs(p.thoiGianTraDuKien))) {
        overlappingBookings++;
      }
    }
    return {
      totalEligible: eligibleDrivers.length,
      booked: overlappingBookings,
      remaining: eligibleDrivers.length - overlappingBookings
    };
  };

  /* Kiểm tra 1 tài xế cụ thể có trống lịch không (3.2.1) */
  E.isDriverAvailable = function (maTaiXe, startIso, endIso, excludeMaDatXe) {
    const tx = E.getTX(maTaiXe);
    if (!tx || tx.trangThai !== 'Đang làm' || tx.diemUyTin <= 0) return false;
    const s1 = parseMs(startIso);
    const e1 = parseMs(endIso);
    for (const p of VF.state.d8_phieu_dat_xe) {
      if (p.maTaiXe !== maTaiXe) continue;
      if (excludeMaDatXe && p.maDatXe === excludeMaDatXe) continue;
      if (!['Đã xác nhận', 'Đã lập HĐ'].includes(p.trangThai)) continue;
      if (!['Chờ xác nhận', 'Đã nhận'].includes(p.trangThaiPhanCong)) continue;
      if (p.trangThai === 'Đã lập HĐ') {
        const hd = VF.state.d9_hop_dong_thue.find((h) => h.maDatXe === p.maDatXe);
        if (hd && hd.trangThai === 'Đã thanh toán') continue;
      }
      if (rangesOverlap(s1, e1, parseMs(p.thoiGianNhan), parseMs(p.thoiGianTraDuKien))) {
        return false;
      }
    }
    return true;
  };

  /* Tính dự kiến tiền thuê (5.1.4 & BR-04, BR-11, BR-16, BR-19) */
  E.estimateBooking = function (input) {
    const lx = E.getLoaiXe(input.maLoaiXe);
    const kh = E.getKH(input.maKH);
    if (!lx || !kh) return null;
    const days = E.calcRentalDays(input.thoiGianNhan, input.thoiGianTraDuKien);
    if (days <= 0) return null;
    const tienThueGoc = days * lx.giaThueNgay;
    const tiLePhuThu = E.getCustomerSurchargeRate(kh.diemUyTin);
    const phuThuUyTin = Math.round(tienThueGoc * tiLePhuThu);
    let tiLeGiam = 0;
    if (input.maVoucher) {
      const vc = VF.state.d13_voucher.find((v) => v.maVoucher === input.maVoucher && v.maKH === kh.maKH && v.trangThai === 'Chưa dùng' && v.hanDung >= VF.todayStr());
      if (vc) tiLeGiam = vc.tiLeGiam;
    }
    const giamGia = Math.round(tienThueGoc * tiLeGiam); /* BR-19: chỉ giảm trên tiền thuê */
    const phiTaiXe = input.hinhThucThue === 'Có tài xế' ? days * lx.phiTaiXeNgay : 0;
    const tongDuKien = Math.max(0, tienThueGoc + phuThuUyTin - giamGia + phiTaiXe);
    return {
      soNgayThue: days,
      donGiaThue: lx.giaThueNgay,
      tienThueGoc,
      tiLePhuThu,
      phuThuUyTin,
      tiLeGiam,
      giamGia,
      phiTaiXeNgay: input.hinhThucThue === 'Có tài xế' ? lx.phiTaiXeNgay : 0,
      phiTaiXe,
      tongDuKien,
      tienCoc: lx.tienCoc
    };
  };

  /* ================= NHÁNH 1.0: QUẢN LÍ XE ================= */

  /* 1.1 Cập nhật hồ sơ xe */
  E.saveVehicle = function (data) {
    const bienSo = (data.bienSo || '').trim().toUpperCase();
    if (!bienSo || !data.maLoaiXe) return { ok: false, error: 'Vui lòng nhập Biển số và chọn Loại xe.' };
    if (!E.getLoaiXe(data.maLoaiXe)) return { ok: false, error: 'Mã loại xe không tồn tại trong D1.' };
    const dup = VF.state.d2_xe.find((x) => x.bienSo.toUpperCase() === bienSo && x.maXe !== data.maXe);
    if (dup) return { ok: false, error: `Biển số ${bienSo} đã tồn tại (${dup.maXe}).` };
    const soKm = Math.max(0, Number(data.soKm) || 0);
    const mucNhienLieu = Math.max(0, Math.min(100, Number(data.mucNhienLieu) || 0));

    if (data.maXe) {
      const existing = E.getXe(data.maXe);
      if (!existing) return { ok: false, error: 'Không tìm thấy mã xe.' };
      Object.assign(existing, {
        bienSo,
        maLoaiXe: data.maLoaiXe,
        mau: data.mau || existing.mau,
        namSX: Number(data.namSX) || existing.namSX,
        soKm,
        mucNhienLieu,
        viTriO: data.viTriO || existing.viTriO
      });
      VF.saveState();
      return { ok: true, maXe: existing.maXe, message: `Đã cập nhật hồ sơ xe ${existing.maXe} (${bienSo}).` };
    }
    const maXe = VF.nextCode(VF.state.d2_xe, 'maXe', 'XE', 2);
    VF.state.d2_xe.push({
      maXe,
      bienSo,
      maLoaiXe: data.maLoaiXe,
      mau: data.mau || 'Trắng',
      namSX: Number(data.namSX) || 2025,
      soKm,
      mucNhienLieu,
      trangThai: 'Sẵn sàng',
      kmBaoTriKeTiep: soKm + 5000,
      ngayBaoTriKeTiep: VF.todayStr(),
      viTriO: data.viTriO || `A-${String(VF.state.d2_xe.length + 1).padStart(2, '0')}`
    });
    VF.saveState();
    return { ok: true, maXe, message: `Đã thêm xe mới ${maXe} (${bienSo}).` };
  };

  /* 1.2 Cập nhật loại xe và giá thuê (BR-04, BR-10) */
  E.saveVehicleType = function (data) {
    const tenLoaiXe = (data.tenLoaiXe || '').trim();
    const giaThueNgay = Number(data.giaThueNgay) || 0;
    const tienCoc = Number(data.tienCoc) || 0;
    if (!tenLoaiXe || giaThueNgay <= 0) return { ok: false, error: 'Tên loại xe và giá thuê ngày phải hợp lệ (> 0).' };
    if (tienCoc <= 0 || tienCoc > Math.floor(giaThueNgay * 0.9)) {
      return { ok: false, error: `Vi phạm BR-10: Tiền cọc phải > 0 và không vượt quá 90% giá thuê 1 ngày (tối đa ${VF.vnd(Math.floor(giaThueNgay * 0.9))}).` };
    }
    const payload = {
      tenLoaiXe,
      nhienLieu: data.nhienLieu === 'Điện' ? 'Điện' : 'Xăng',
      hang: (data.hang || 'Khác').trim(),
      soCho: Number(data.soCho) || 5,
      cauHinh: (data.cauHinh || '').trim(),
      giaThueNgay,
      phuPhiQuaGio: Math.max(0, Number(data.phuPhiQuaGio) || 0),
      phuPhiThieuNhienLieu: Math.max(0, Number(data.phuPhiThieuNhienLieu) || 0),
      phiTaiXeNgay: Math.max(0, Number(data.phiTaiXeNgay) || 0),
      tienCoc,
      hinhStyle: data.hinhStyle || (data.nhienLieu === 'Điện' ? 'ev' : 'sedan'),
      mauDaiDien: data.nhienLieu === 'Điện' ? '#2563EB' : '#334155'
    };
    if (data.maLoaiXe) {
      const lx = E.getLoaiXe(data.maLoaiXe);
      if (!lx) return { ok: false, error: 'Không tìm thấy mã loại xe.' };
      Object.assign(lx, payload);
      VF.saveState();
      return { ok: true, message: `Đã cập nhật biểu giá ${lx.maLoaiXe} (BR-04: không làm thay đổi giao dịch cũ).` };
    }
    const maLoaiXe = VF.nextCode(VF.state.d1_loai_xe, 'maLoaiXe', 'LX', 2);
    VF.state.d1_loai_xe.push(Object.assign({ maLoaiXe }, payload));
    VF.saveState();
    return { ok: true, maLoaiXe, message: `Đã thêm loại xe mới ${maLoaiXe}.` };
  };

  /* 1.4.1 Lập yêu cầu bảo trì (do hư hỏng hoặc quét định kỳ) */
  E.createMaintenanceRequest = function (maXe, lyDo, noiDungYeuCau, maHDLienQuan) {
    const xe = E.getXe(maXe);
    if (!xe) return { ok: false, error: 'Không tìm thấy xe.' };
    const open = VF.state.d3_phieu_bao_tri.find((b) => b.maXe === maXe && b.trangThai === 'Đang mở');
    if (open) return { ok: false, error: `Xe ${xe.bienSo} đã có phiếu bảo trì đang mở (${open.maPhieuBT}).` };
    const maPhieuBT = VF.nextCode(VF.state.d3_phieu_bao_tri, 'maPhieuBT', 'BT', 3);
    VF.state.d3_phieu_bao_tri.unshift({
      maPhieuBT,
      maXe,
      lyDo: lyDo || 'Định kỳ',
      noiDungYeuCau: noiDungYeuCau || 'Kiểm tra và bảo dưỡng theo quy định',
      ngayLap: VF.todayStr(),
      trangThai: 'Đang mở',
      ngayHoanThanh: '',
      noiDungDaLam: '',
      chiPhi: 0,
      maHDLienQuan: maHDLienQuan || ''
    });
    xe.trangThai = lyDo === 'Hư hỏng' ? 'Đang bảo trì' : 'Chờ bảo trì';
    VF.pushNotification('BPKT', `Yêu cầu bảo trì mới – ${maPhieuBT}`, `Xe ${xe.bienSo} (${lyDo}): ${noiDungYeuCau}`);
    VF.saveState();
    return { ok: true, maPhieuBT };
  };

  /* 1.4.1 Batch định kỳ: Quét xe đến hạn bảo trì */
  E.runPeriodicMaintenanceScan = function () {
    const today = VF.todayStr();
    const created = [];
    for (const xe of VF.state.d2_xe) {
      if (xe.trangThai !== 'Sẵn sàng') continue;
      const dueKm = xe.soKm >= (xe.kmBaoTriKeTiep || 999999);
      const dueDate = xe.ngayBaoTriKeTiep && xe.ngayBaoTriKeTiep <= today;
      if (dueKm || dueDate) {
        const res = E.createMaintenanceRequest(xe.maXe, 'Định kỳ', `Đến hạn bảo trì định kỳ (KM: ${xe.soKm}/${xe.kmBaoTriKeTiep}, Hạn: ${xe.ngayBaoTriKeTiep})`);
        if (res.ok) created.push(`${xe.bienSo} (${res.maPhieuBT})`);
      }
    }
    return created;
  };

  /* 1.4.2 Bộ phận kỹ thuật cập nhật kết quả bảo trì */
  E.completeMaintenance = function (maPhieuBT, ngayHoanThanh, noiDungDaLam, chiPhi) {
    const bt = VF.state.d3_phieu_bao_tri.find((b) => b.maPhieuBT === maPhieuBT);
    if (!bt || bt.trangThai !== 'Đang mở') return { ok: false, error: 'Phiếu bảo trì không tồn tại hoặc đã hoàn tất.' };
    if (!noiDungDaLam || !noiDungDaLam.trim()) return { ok: false, error: 'Vui lòng nhập nội dung đã thực hiện.' };
    const cost = Math.max(0, Number(chiPhi) || 0);
    bt.trangThai = 'Hoàn tất';
    bt.ngayHoanThanh = ngayHoanThanh || VF.todayStr();
    bt.noiDungDaLam = noiDungDaLam.trim();
    bt.chiPhi = cost;
    const xe = E.getXe(bt.maXe);
    if (xe) {
      xe.trangThai = 'Sẵn sàng';
      xe.kmBaoTriKeTiep = xe.soKm + 5000;
      const nextD = new Date();
      nextD.setDate(nextD.getDate() + 90);
      xe.ngayBaoTriKeTiep = nextD.toISOString().slice(0, 10);
    }
    VF.pushNotification('NV', `Hoàn tất bảo trì – ${maPhieuBT}`, `Xe ${xe ? xe.bienSo : bt.maXe} đã sẵn sàng khai thác trở lại. Chi phí: ${VF.vnd(cost)}.`);
    VF.saveState();
    return { ok: true, message: `Đã hoàn tất phiếu ${maPhieuBT}, xe chuyển về trạng thái Sẵn sàng.` };
  };

  /* ================= NHÁNH 2.0: QUẢN LÍ KHÁCH HÀNG ================= */

  /* 2.1 Đăng ký / cập nhật hồ sơ khách hàng */
  E.saveCustomer = function (data) {
    const hoTen = (data.hoTen || '').trim();
    const sdt = (data.sdt || '').trim();
    const soCCCD = (data.soCCCD || '').trim();
    if (!hoTen || !sdt || !soCCCD) return { ok: false, error: 'Họ tên, SĐT và Số CCCD là bắt buộc.' };
    if (data.maKH) {
      const kh = E.getKH(data.maKH);
      if (!kh) return { ok: false, error: 'Không tìm thấy khách hàng.' };
      Object.assign(kh, {
        hoTen,
        ngaySinh: data.ngaySinh || kh.ngaySinh,
        sdt,
        email: (data.email || '').trim(),
        soCCCD,
        soGPLX: (data.soGPLX || '').trim()
      });
      VF.saveState();
      return { ok: true, maKH: kh.maKH, message: `Đã cập nhật hồ sơ khách hàng ${kh.maKH}.` };
    }
    const maKH = VF.nextCode(VF.state.d4_khach_hang, 'maKH', 'KH', 3);
    VF.state.d4_khach_hang.push({
      maKH,
      hoTen,
      ngaySinh: data.ngaySinh || '2000-01-01',
      sdt,
      email: (data.email || '').trim(),
      soCCCD,
      soGPLX: (data.soGPLX || '').trim(),
      diemUyTin: 100,
      hangKH: 'Thường',
      trangThai: 'Bình thường'
    });
    VF.saveState();
    return { ok: true, maKH, message: `Đăng ký hồ sơ thành công – Mã khách hàng: ${maKH}.` };
  };

  /* 2.3.2 & 3.4.2 Cập nhật điểm uy tín */
  E.adjustCustomerReputation = function (maKH, delta, reasonText) {
    const kh = E.getKH(maKH);
    if (!kh) return;
    kh.diemUyTin = clampReputation(kh.diemUyTin + delta);
    if (kh.diemUyTin === 0) {
      kh.trangThai = 'Cấm thuê';
      kh.hangKH = 'Thường';
    } else if (kh.trangThai === 'Cấm thuê' && kh.diemUyTin > 0) {
      kh.trangThai = 'Bình thường';
    }
    VF.pushNotification('KH', `Cập nhật điểm uy tín (${delta >= 0 ? '+' : ''}${delta}đ)`, `${reasonText}. Điểm hiện tại: ${kh.diemUyTin}/100 (${kh.trangThai}).`, maKH);
  };

  E.adjustDriverReputation = function (maTaiXe, delta, reasonText) {
    const tx = E.getTX(maTaiXe);
    if (!tx) return;
    tx.diemUyTin = clampReputation(tx.diemUyTin + delta);
    VF.pushNotification('TX', `Cập nhật uy tín tài xế (${delta >= 0 ? '+' : ''}${delta}đ)`, `${reasonText}. Điểm hiện tại: ${tx.diemUyTin}/100.`, maTaiXe);
  };

  /* 2.3.1 -> 2.3.2 / 3.4.1 -> 3.4.2: Ghi nhận phạt nguội CSGT (BR-15, BR-18) */
  E.recordTrafficFine = function (data) {
    const hd = E.getHD(data.maHD);
    if (!hd) return { ok: false, error: 'Không tìm thấy Mã hợp đồng trong D9.' };
    if (!data.soThongBao || !data.loiViPham || !(Number(data.mucPhat) > 0)) {
      return { ok: false, error: 'Vui lòng nhập đầy đủ Số thông báo, Lỗi vi phạm và Mức phạt (> 0).' };
    }
    const mucPhat = Number(data.mucPhat);
    const diemTru = mucPhat >= 1000000 ? 20 : 10; /* BR-15 */
    const maViPham = VF.nextCode(VF.state.d5_vi_pham, 'maViPham', 'VP', 3);
    const chiTiet = {
      soThongBao: data.soThongBao.trim(),
      thoiDiemViPham: data.thoiDiemViPham || VF.nowIso(),
      noiViPham: (data.noiViPham || '').trim(),
      loiViPham: data.loiViPham.trim(),
      mucPhat,
      coQuanRaThongBao: (data.coQuanRaThongBao || 'Phòng CSGT Công an TP.HCM').trim()
    };

    if (hd.hinhThucThue === 'Tự lái') {
      VF.state.d5_vi_pham.unshift({
        maViPham,
        doiTuong: 'KH',
        maKH: hd.maKH,
        maTaiXe: '',
        maHD: hd.maHD,
        loaiViPham: 'Phạt nguội',
        moTa: `${chiTiet.loiViPham} (${chiTiet.soThongBao})`,
        soTien: mucPhat,
        diemTru,
        cachXuLy: 'Người vi phạm tự nộp cho cơ quan CSGT',
        chiTietPhatNguoi: chiTiet,
        ngayGhiNhan: VF.todayStr(),
        maNVNhap: data.maNVNhap || 'NV01'
      });
      E.adjustCustomerReputation(hd.maKH, -diemTru, `Phạt nguội HĐ ${hd.maHD} (${VF.vnd(mucPhat)} – tự nộp CSGT)`);
      VF.saveState();
      return { ok: true, message: `Đã ghi nhận phạt nguội ${maViPham} cho Khách hàng ${hd.maKH} (tự lái, trừ ${diemTru} điểm, không cộng vào hóa đơn).` };
    }
    /* Chuyến có tài xế -> chuyển sang 3.4.1 -> 3.4.2 */
    VF.state.d5_vi_pham.unshift({
      maViPham,
      doiTuong: 'Tài xế',
      maKH: '',
      maTaiXe: hd.maTaiXe,
      maHD: hd.maHD,
      loaiViPham: 'Phạt nguội',
      moTa: `${chiTiet.loiViPham} (${chiTiet.soThongBao})`,
      soTien: mucPhat,
      diemTru,
      cachXuLy: 'Người vi phạm tự nộp cho cơ quan CSGT',
      chiTietPhatNguoi: chiTiet,
      ngayGhiNhan: VF.todayStr(),
      maNVNhap: data.maNVNhap || 'NV01'
    });
    E.adjustDriverReputation(hd.maTaiXe, -diemTru, `Phạt nguội HĐ ${hd.maHD} (${VF.vnd(mucPhat)} – tự nộp CSGT)`);
    VF.saveState();
    return { ok: true, message: `Đã chuyển và ghi nhận phạt nguội ${maViPham} cho Tài xế ${hd.maTaiXe} (chuyến có tài xế, trừ ${diemTru} điểm).` };
  };

  /* 2.4 & 2.5 Xét hạng VIP và cấp Voucher định kỳ hàng tháng (BR-19) */
  E.runMonthlyVipReview = function () {
    const now = new Date();
    const cutoff = new Date(now);
    cutoff.setMonth(cutoff.getMonth() - 12);
    const cutoffStr = cutoff.toISOString().slice(0, 10);
    const thisMonth = VF.todayStr().slice(0, 7);
    const summary = { upgraded: [], downgraded: [], vouchers: [] };

    for (const kh of VF.state.d4_khach_hang) {
      const total12m = VF.state.d10_hoa_don
        .filter((h) => h.maKH === kh.maKH && h.ngayLap >= cutoffStr)
        .reduce((sum, h) => sum + (Number(h.tongTien) || 0), 0);
      const newRank = total12m >= 10000000 && kh.trangThai !== 'Cấm thuê' ? 'VIP' : 'Thường';
      if (newRank !== kh.hangKH) {
        const oldRank = kh.hangKH;
        kh.hangKH = newRank;
        if (newRank === 'VIP') summary.upgraded.push(kh.hoTen);
        else summary.downgraded.push(kh.hoTen);
        VF.pushNotification('KH', 'Thông báo thay đổi hạng khách hàng', `Hạng của bạn thay đổi từ ${oldRank} sang ${newRank} (Tổng hóa đơn 12 tháng: ${VF.vnd(total12m)}).`, kh.maKH);
      }
      if (kh.hangKH === 'VIP' && kh.trangThai !== 'Cấm thuê') {
        const alreadyIssued = VF.state.d13_voucher.some((v) => v.maKH === kh.maKH && String(v.ngayCap).startsWith(thisMonth));
        if (!alreadyIssued) {
          const maVoucher = VF.nextCode(VF.state.d13_voucher, 'maVoucher', `VIP-${now.getFullYear()}-`, 3);
          const exp = new Date(now);
          exp.setDate(exp.getDate() + 30);
          VF.state.d13_voucher.unshift({
            maVoucher,
            maKH: kh.maKH,
            tiLeGiam: 0.10,
            ngayCap: VF.todayStr(),
            hanDung: exp.toISOString().slice(0, 10),
            trangThai: 'Chưa dùng',
            maDatXeDaDung: ''
          });
          summary.vouchers.push(`${maVoucher} → ${kh.hoTen}`);
          VF.pushNotification('KH', `Cấp Voucher VIP mới – ${maVoucher}`, `Giảm 10% tiền thuê (không giảm phí tài xế và phụ phí), hạn dùng ${exp.toISOString().slice(0, 10)}.`, kh.maKH);
        }
      }
    }
    VF.saveState();
    return summary;
  };

  /* ================= NHÁNH 3.0: QUẢN LÍ TÀI XẾ ================= */

  /* 3.1 Cập nhật thông tin tài xế */
  E.saveDriver = function (data) {
    const hoTen = (data.hoTen || '').trim();
    if (!hoTen || !data.soGPLX) return { ok: false, error: 'Họ tên và Số GPLX tài xế là bắt buộc.' };
    const payload = {
      hoTen,
      ngaySinh: data.ngaySinh || '1990-01-01',
      sdt: (data.sdt || '').trim(),
      soCCCD: (data.soCCCD || '').trim(),
      soGPLX: data.soGPLX.trim(),
      hangGPLX: (data.hangGPLX || 'B2').trim(),
      donGiaCongNgay: Math.max(0, Number(data.donGiaCongNgay) || 350000),
      trangThai: data.trangThai === 'Nghỉ việc' ? 'Nghỉ việc' : 'Đang làm'
    };
    if (data.maTaiXe) {
      const tx = E.getTX(data.maTaiXe);
      if (!tx) return { ok: false, error: 'Không tìm thấy tài xế.' };
      Object.assign(tx, payload);
      VF.saveState();
      return { ok: true, message: `Đã cập nhật hồ sơ tài xế ${tx.maTaiXe}.` };
    }
    const maTaiXe = VF.nextCode(VF.state.d12_tai_xe, 'maTaiXe', 'TX', 2);
    VF.state.d12_tai_xe.push(Object.assign({ maTaiXe, diemUyTin: 100 }, payload));
    VF.saveState();
    return { ok: true, maTaiXe, message: `Đã thêm tài xế ${maTaiXe}.` };
  };

  /* 3.2.1 Chọn tài xế cho chuyến (BR-16, BR-20) */
  E.assignDriver = function (maDatXe, maTaiXe) {
    const p = E.getPhieu(maDatXe);
    if (!p || p.trangThai !== 'Đã xác nhận' || p.hinhThucThue !== 'Có tài xế') {
      return { ok: false, error: 'Phiếu đặt không hợp lệ hoặc không thuộc hình thức có tài xế.' };
    }
    if (!E.isDriverAvailable(maTaiXe, p.thoiGianNhan, p.thoiGianTraDuKien, maDatXe)) {
      return { ok: false, error: 'Tài xế không đủ điều kiện (đang nghỉ, điểm uy tín = 0 hoặc bị trùng lịch).' };
    }
    p.maTaiXe = maTaiXe;
    p.trangThaiPhanCong = 'Chờ xác nhận';
    const kh = E.getKH(p.maKH);
    VF.pushNotification('TX', `Lịch chạy mới – ${maDatXe}`, `Đón ${kh ? kh.hoTen : p.maKH} (${kh ? kh.sdt : ''}) tại ${p.diemDon} lúc ${VF.fmtDateTime(p.thoiGianNhan)}.`, maTaiXe);
    VF.saveState();
    return { ok: true, message: `Đã gửi lịch chạy ${maDatXe} cho tài xế ${maTaiXe} (trạng thái: Chờ xác nhận).` };
  };

  /* 3.2.2 Ghi nhận phản hồi tài xế (BR-20) */
  E.driverRespondAssignment = function (maDatXe, maTaiXe, accept, reason) {
    const p = E.getPhieu(maDatXe);
    if (!p || p.maTaiXe !== maTaiXe || p.trangThaiPhanCong !== 'Chờ xác nhận') {
      return { ok: false, error: 'Không có yêu cầu phân công đang chờ xác nhận cho tài xế này.' };
    }
    const tx = E.getTX(maTaiXe);
    if (accept) {
      p.trangThaiPhanCong = 'Đã nhận';
      VF.pushNotification('NV', `Tài xế đã nhận chuyến – ${maDatXe}`, `Tài xế ${tx.hoTen} (${maTaiXe}) đã xác nhận nhận chuyến.`);
      VF.pushNotification('KH', `Thông báo tài xế phụ trách – ${maDatXe}`, `Tài xế ${tx.hoTen} – SĐT ${tx.sdt} sẽ đón bạn tại ${p.diemDon} lúc ${VF.fmtDateTime(p.thoiGianNhan)}.`, p.maKH);
      VF.saveState();
      return { ok: true, message: `Đã nhận chuyến ${maDatXe} và gửi thông tin tài xế tới khách hàng.` };
    }
    p.maTaiXe = '';
    p.trangThaiPhanCong = 'Chưa phân công';
    VF.pushNotification('NV', `Tài xế từ chối chuyến – ${maDatXe}`, `${tx.hoTen} từ chối${reason ? `: ${reason}` : ''}. Phiếu đã đưa về Chưa phân công.`);
    VF.saveState();
    return { ok: true, message: `Đã ghi nhận từ chối, phiếu ${maDatXe} quay lại trạng thái Chưa phân công.` };
  };

  /* 3.3 Tính tiền công tài xế theo kỳ (BR-21) */
  E.calcDriverPayroll = function (fromDate, toDate) {
    const rows = [];
    for (const tx of VF.state.d12_tai_xe) {
      const trips = VF.state.d9_hop_dong_thue.filter((h) => {
        if (h.maTaiXe !== tx.maTaiXe || h.trangThai !== 'Đã thanh toán' || !h.thoiDiemGiao || !h.thoiDiemTra) return false;
        const traDate = h.thoiDiemTra.slice(0, 10);
        return (!fromDate || traDate >= fromDate) && (!toDate || traDate <= toDate);
      });
      let totalDays = 0;
      const tripDetails = trips.map((h) => {
        const d = E.calcRentalDays(h.thoiDiemGiao, h.thoiDiemTra);
        totalDays += d;
        return { maHD: h.maHD, maXe: h.maXe, soNgayChay: d };
      });
      const heSo = E.getDriverCoeff(tx.diemUyTin);
      const tienCong = Math.round(totalDays * tx.donGiaCongNgay * heSo);
      rows.push({
        maTaiXe: tx.maTaiXe,
        hoTen: tx.hoTen,
        soChuyen: trips.length,
        tongNgayChay: totalDays,
        donGiaCongNgay: tx.donGiaCongNgay,
        diemUyTin: tx.diemUyTin,
        heSo,
        tienCong,
        tripDetails
      });
    }
    return rows;
  };

  /* ================= NHÁNH 4.0: QUẢN LÍ NHÂN VIÊN ================= */

  /* 4.1 Cập nhật hồ sơ nhân viên */
  E.saveStaff = function (data) {
    const hoTen = (data.hoTen || '').trim();
    if (!hoTen || !(Number(data.luongGio) > 0)) return { ok: false, error: 'Họ tên và Lương theo giờ (> 0) là bắt buộc.' };
    const payload = {
      hoTen,
      ngaySinh: data.ngaySinh || '2000-01-01',
      sdt: (data.sdt || '').trim(),
      chucVu: (data.chucVu || 'Nhân viên vận hành').trim(),
      luongGio: Number(data.luongGio),
      trangThai: data.trangThai === 'Nghỉ việc' ? 'Nghỉ việc' : 'Đang làm'
    };
    if (data.maNV) {
      const nv = E.getNV(data.maNV);
      if (!nv) return { ok: false, error: 'Không tìm thấy nhân viên.' };
      Object.assign(nv, payload);
      VF.saveState();
      return { ok: true, message: `Đã cập nhật hồ sơ nhân viên ${nv.maNV}.` };
    }
    const maNV = VF.nextCode(VF.state.d6_nhan_vien, 'maNV', 'NV', 2);
    VF.state.d6_nhan_vien.push(Object.assign({ maNV }, payload, { trangThai: 'Đang làm' }));
    VF.saveState();
    return { ok: true, maNV, message: `Đã thêm nhân viên mới ${maNV}.` };
  };

  /* 4.4 Phân ca làm việc (BR-23) */
  E.assignShift = function (maNV, ngayLam, gioVao, gioRa) {
    const nv = E.getNV(maNV);
    if (!nv || nv.trangThai !== 'Đang làm') return { ok: false, error: 'Nhân viên không tồn tại hoặc đã nghỉ việc.' };
    if (!ngayLam || ngayLam < VF.todayStr()) return { ok: false, error: 'Vi phạm BR-23: Không phân hoặc sửa ca của ngày đã qua.' };
    const mIn = timeToMin(gioVao);
    const mOut = timeToMin(gioRa);
    if (!Number.isFinite(mIn) || !Number.isFinite(mOut) || mOut <= mIn) {
      return { ok: false, error: 'Vi phạm BR-23: Giờ ra ca phải sau giờ vào ca.' };
    }
    const existing = VF.state.d14_phan_ca.find((c) => c.maNV === maNV && c.ngayLam === ngayLam);
    if (existing) {
      existing.gioVaoQuyDinh = gioVao;
      existing.gioRaQuyDinh = gioRa;
    } else {
      VF.state.d14_phan_ca.push({ maNV, ngayLam, gioVaoQuyDinh: gioVao, gioRaQuyDinh: gioRa });
    }
    VF.pushNotification('NV', `Lịch ca làm ngày ${VF.fmtDateTime(ngayLam)}`, `${nv.hoTen}: ${gioVao} – ${gioRa}.`, maNV);
    VF.saveState();
    return { ok: true, message: `Đã lưu phân ca cho ${nv.hoTen} ngày ${VF.fmtDateTime(ngayLam)} (${gioVao}–${gioRa}).` };
  };

  /* 4.2 Chấm công nhân viên (BR-23, BR-24) */
  E.recordAttendance = function (maNV, ngayLam, type, timeStr) {
    const nv = E.getNV(maNV);
    if (!nv || nv.trangThai !== 'Đang làm') return { ok: false, error: 'Mã NV không tồn tại hoặc đã nghỉ việc.' };
    const mTime = timeToMin(timeStr);
    if (!Number.isFinite(mTime)) return { ok: false, error: 'Giờ chấm công không hợp lệ (HH:MM).' };
    let rec = VF.state.d7_cham_cong.find((c) => c.maNV === maNV && c.ngayLam === ngayLam);
    const shift = VF.state.d14_phan_ca.find((c) => c.maNV === maNV && c.ngayLam === ngayLam);

    if (type === 'in') {
      if (!rec) {
        rec = { maNV, ngayLam, gioVaoThucTe: timeStr, gioRaThucTe: '', soGioLam: 0, soPhutTre: 0 };
        VF.state.d7_cham_cong.push(rec);
      } else {
        rec.gioVaoThucTe = timeStr;
      }
      if (shift) {
        const diffLate = mTime - timeToMin(shift.gioVaoQuyDinh);
        rec.soPhutTre = diffLate > 0 ? diffLate : 0;
        if (diffLate > 0) {
          const existsLate = VF.state.d15_di_tre.find((d) => d.maNV === maNV && d.ngayLam === ngayLam);
          if (!existsLate) {
            const maDiTre = VF.nextCode(VF.state.d15_di_tre, 'maDiTre', 'DT', 3);
            VF.state.d15_di_tre.unshift({
              maDiTre,
              maNV,
              ngayLam,
              gioVaoQuyDinh: shift.gioVaoQuyDinh,
              gioVaoThucTe: timeStr,
              soPhutTre: diffLate,
              trangThai: 'Chưa xử lí',
              danhGiaLyDo: '',
              ketQuaXuLy: '',
              lanThu: 0
            });
            VF.pushNotification('QL', `Thông báo đi trễ – ${nv.hoTen}`, `Ngày ${VF.fmtDateTime(ngayLam)}: vào ca lúc ${timeStr} (quy định ${shift.gioVaoQuyDinh}, trễ ${diffLate} phút).`);
          }
          VF.saveState();
          return { ok: true, message: `Đã ghi nhận vào ca lúc ${timeStr} (đi trễ ${diffLate} phút – đã tạo bản ghi D15 gửi Quản lí).` };
        }
      }
      VF.saveState();
      return { ok: true, message: `Đã ghi nhận vào ca lúc ${timeStr} đúng giờ.` };
    }

    /* Check-out */
    if (!rec || !rec.gioVaoThucTe) return { ok: false, error: 'Chưa chấm giờ vào ca trong ngày này.' };
    if (mTime <= timeToMin(rec.gioVaoThucTe)) return { ok: false, error: 'Giờ ra ca phải sau giờ vào ca.' };
    rec.gioRaThucTe = timeStr;
    rec.soGioLam = Number(((mTime - timeToMin(rec.gioVaoThucTe)) / 60).toFixed(2));
    VF.saveState();
    return { ok: true, message: `Đã ghi nhận ra ca lúc ${timeStr}. Tổng giờ thực tế: ${rec.soGioLam} giờ.` };
  };

  /* 4.5 Quản lí đánh giá lí do đi trễ (BR-24) */
  E.evaluateLateArrival = function (maDiTre, justified) {
    const dt = VF.state.d15_di_tre.find((d) => d.maDiTre === maDiTre);
    if (!dt || dt.trangThai !== 'Chưa xử lí') return { ok: false, error: 'Không có bản ghi đi trễ chưa xử lí khớp mã này.' };
    const nv = E.getNV(dt.maNV);
    dt.trangThai = 'Đã xử lí';
    if (justified) {
      dt.danhGiaLyDo = 'Có lí do chính đáng';
      dt.ketQuaXuLy = 'Được miễn';
      dt.lanThu = 0;
    } else {
      dt.danhGiaLyDo = 'Không có lí do chính đáng';
      const prevCount = VF.state.d15_di_tre.filter((d) => d.maNV === dt.maNV && d.trangThai === 'Đã xử lí' && d.danhGiaLyDo === 'Không có lí do chính đáng' && d.maDiTre !== dt.maDiTre).length;
      const lanThu = prevCount + 1;
      dt.lanThu = lanThu;
      dt.ketQuaXuLy = lanThu === 1 ? 'Cảnh báo' : lanThu === 2 ? 'Khiển trách' : 'Buộc thôi việc';
    }
    VF.pushNotification('NV', `Kết quả xử lí đi trễ (${VF.fmtDateTime(dt.ngayLam)})`, `${nv ? nv.hoTen : dt.maNV}: ${dt.ketQuaXuLy}${dt.lanThu ? ` (Lần thứ ${dt.lanThu})` : ''}.`, dt.maNV);
    VF.saveState();
    return {
      ok: true,
      message: `Đã xử lí ${maDiTre}: ${dt.ketQuaXuLy}${dt.lanThu >= 3 ? ' (Quản lí thực hiện đổi trạng thái nhân sự ở mục 4.1 ngoài luồng tự động theo BR-24).' : '.'}`
    };
  };

  /* 4.3 Tính lương nhân viên theo kỳ (BR-22) */
  E.calcStaffPayroll = function (fromDate, toDate) {
    return VF.state.d6_nhan_vien.map((nv) => {
      const logs = VF.state.d7_cham_cong.filter((c) => c.maNV === nv.maNV && (!fromDate || c.ngayLam >= fromDate) && (!toDate || c.ngayLam <= toDate));
      const tongGio = Number(logs.reduce((s, c) => s + (Number(c.soGioLam) || 0), 0).toFixed(2));
      return {
        maNV: nv.maNV,
        hoTen: nv.hoTen,
        chucVu: nv.chucVu,
        tongGio,
        luongGio: nv.luongGio,
        tienLuong: Math.round(tongGio * nv.luongGio)
      };
    });
  };

  /* ================= NHÁNH 5.0: GIAO DỊCH THUÊ – TRẢ ================= */

  /* 5.1.1 -> 5.1.3 Kiểm tra yêu cầu đặt xe, xe trống và suất tài xế */
  E.validateBookingRequest = function (input) {
    const kh = E.getKH(input.maKH);
    if (!kh) return { ok: false, error: 'Khách hàng chưa có hồ sơ trong hệ thống (BR-01).' };
    if (kh.trangThai === 'Cấm thuê' || kh.diemUyTin <= 0) {
      return { ok: false, error: 'Khách hàng đang ở trạng thái Cấm thuê (0 điểm uy tín), không được đặt cả hai hình thức (BR-01, BR-16).' };
    }
    if (input.hinhThucThue === 'Tự lái' && !kh.soGPLX) {
      return { ok: false, error: 'Thuê tự lái yêu cầu khách hàng phải cập nhật Số GPLX trong hồ sơ (BR-01).' };
    }
    if (input.hinhThucThue === 'Có tài xế' && !(input.diemDon || '').trim()) {
      return { ok: false, error: 'Thuê có tài xế cần nhập Điểm đón cụ thể.' };
    }
    const sMs = parseMs(input.thoiGianNhan);
    const eMs = parseMs(input.thoiGianTraDuKien);
    if (!Number.isFinite(sMs) || !Number.isFinite(eMs) || eMs <= sMs) {
      return { ok: false, error: 'Thời gian trả dự kiến phải sau thời gian nhận xe.' };
    }
    if (input.maVoucher) {
      const vc = VF.state.d13_voucher.find((v) => v.maVoucher === input.maVoucher);
      if (!vc || vc.maKH !== kh.maKH || vc.trangThai !== 'Chưa dùng' || vc.hanDung < VF.todayStr()) {
        return { ok: false, error: 'Voucher không hợp lệ, đã sử dụng hoặc đã hết hạn.' };
      }
    }
    /* 5.1.2 Tìm xe đúng loại còn trống (hỗ trợ khách chọn đích danh xe cụ thể) */
    const candidateCars = VF.state.d2_xe.filter((x) => x.maLoaiXe === input.maLoaiXe && E.isVehicleAvailable(x.maXe, input.thoiGianNhan, input.thoiGianTraDuKien));
    if (candidateCars.length === 0) {
      return { ok: false, error: 'Hiện không còn xe trống thuộc loại này trong khoảng thời gian yêu cầu.' };
    }
    let selectedCar = candidateCars[0];
    if (input.maXe) {
      const picked = candidateCars.find((x) => x.maXe === input.maXe);
      if (!picked) {
        const exact = VF.state.d2_xe.find((x) => x.maXe === input.maXe);
        return { ok: false, error: `Xe ${exact ? exact.bienSo : input.maXe} hiện không khả dụng hoặc bị trùng lịch trong khung giờ này. Vui lòng chọn xe khác.` };
      }
      selectedCar = picked;
    }
    /* 5.1.3 Kiểm tra suất tài xế nếu thuê có tài xế */
    if (input.hinhThucThue === 'Có tài xế') {
      const slots = E.countAvailableDriverSlots(input.thoiGianNhan, input.thoiGianTraDuKien);
      if (slots.remaining <= 0) {
        return { ok: false, error: 'Hiện đã hết suất tài xế phục vụ trong khoảng thời gian yêu cầu.' };
      }
    }
    const estimate = E.estimateBooking(input);
    return { ok: true, selectedCar, estimate };
  };

  /* 5.1.4 Khởi tạo yêu cầu cọc qua Cổng thanh toán (chưa ghi D8!) */
  E.createDepositRequest = function (input) {
    const check = E.validateBookingRequest(input);
    if (!check.ok) return check;
    const reqId = VF.nextCode(VF.state.payment_requests, 'id', 'PAY', 3);
    const draft = {
      id: reqId,
      kind: 'DEPOSIT',
      refCode: VF.nextCode(VF.state.d8_phieu_dat_xe, 'maDatXe', 'DX', 3),
      amount: check.estimate.tienCoc,
      method: input.hinhThucCoc || 'Chuyển khoản',
      status: 'Chờ thanh toán',
      createdAt: VF.nowIso(),
      bookingDraft: Object.assign({}, input, {
        maXe: check.selectedCar.maXe,
        bienSo: check.selectedCar.bienSo,
        estimate: check.estimate
      })
    };
    VF.state.payment_requests.unshift(draft);
    VF.saveState();
    return { ok: true, request: draft };
  };

  /* 5.1.4 -> 5.1.5 Xử lí kết quả giao dịch tiền cọc từ Cổng thanh toán (hỗ trợ mô phỏng Thành công / Thất bại / Tranh chấp trùng lịch) */
  E.resolveDepositPayment = function (reqId, outcome, bankRef) {
    const req = VF.state.payment_requests.find((r) => r.id === reqId && r.kind === 'DEPOSIT');
    if (!req) return { ok: false, error: 'Không tìm thấy yêu cầu thanh toán cọc.' };
    if (req.status === 'Thành công' || req.status === 'Thất bại' || req.status === 'Hoàn do xung đột') {
      return { ok: false, error: 'Giao dịch cọc này đã được xử lí trước đó (bảo vệ chống ghi lặp).' };
    }
    const d = req.bookingDraft;

    if (outcome === 'PENDING_RECONCILE') {
      req.status = 'Chờ đối soát QR';
      VF.pushNotification('NV', `Chờ đối soát chuyển khoản cọc – ${req.refCode}`, `Khách báo đã chuyển ${VF.vnd(req.amount)} qua QR cho yêu cầu ${req.id}.`);
      VF.saveState();
      return { ok: true, status: req.status, message: 'Đã gửi báo chuyển khoản. Nhân viên sẽ đối soát trước khi xác nhận giữ xe.' };
    }

    if (outcome === 'FAIL') {
      req.status = 'Thất bại';
      VF.pushNotification('KH', `Đặt xe bị từ chối – ${req.refCode}`, 'Giao dịch thanh toán tiền cọc thất bại. Hệ thống không giữ xe và không trừ voucher.', d.maKH);
      VF.saveState();
      return { ok: true, status: 'Thất bại', message: 'Thanh toán cọc thất bại: không tạo phiếu D8, không giữ xe/voucher (BR-03).' };
    }

    /* outcome === 'SUCCESS' hoặc 'CONFLICT' (mô phỏng tranh chấp sau cọc) */
    const carStillFree = outcome !== 'CONFLICT' && E.isVehicleAvailable(d.maXe, d.thoiGianNhan, d.thoiGianTraDuKien);
    const driverStillFree = d.hinhThucThue !== 'Có tài xế' || (outcome !== 'CONFLICT' && E.countAvailableDriverSlots(d.thoiGianNhan, d.thoiGianTraDuKien).remaining > 0);
    const vc = d.maVoucher ? VF.state.d13_voucher.find((v) => v.maVoucher === d.maVoucher) : null;
    const vcStillFree = !d.maVoucher || (outcome !== 'CONFLICT' && vc && vc.trangThai === 'Chưa dùng');
    const txnCode = (bankRef || '').trim() || `TXN-COC-${Date.now().toString().slice(-6)}`;

    if (!carStillFree || !driverStillFree || !vcStillFree) {
      /* 5.1.5 -> 5.1.7 Tự động tạo yêu cầu hoàn đủ cọc do tranh chấp tài nguyên */
      req.status = 'Hoàn do xung đột';
      req.maGiaoDich = txnCode;
      const reason = !carStillFree ? 'Xe đã bị phiếu khác giữ' : !driverStillFree ? 'Hết suất tài xế' : 'Voucher đã dùng cho phiếu khác';
      const refundReq = {
        id: VF.nextCode(VF.state.payment_requests, 'id', 'PAY', 3),
        kind: 'REFUND',
        refCode: req.refCode,
        maKH: d.maKH,
        amount: req.amount,
        method: req.method,
        originalTxn: txnCode,
        reason,
        status: 'Chờ cổng xử lí',
        createdAt: VF.nowIso()
      };
      VF.state.payment_requests.unshift(refundReq);
      VF.pushNotification('KH', `Hoàn cọc do xung đột tài nguyên – ${req.refCode}`, `${reason} sau khi cọc. Hệ thống đã chuyển yêu cầu hoàn đủ ${VF.vnd(req.amount)} sang Cổng thanh toán (${refundReq.id}).`, d.maKH);
      VF.saveState();
      return { ok: true, conflict: true, refundReq, message: `Xung đột lúc xác nhận (${reason}): không lưu phiếu D8, đã phát yêu cầu hoàn đủ cọc ${refundReq.id} sang 5.1.7.` };
    }

    /* Lưu phiếu D8 Đã xác nhận (chốt giá & khóa cứng theo BR-03, BR-04, BR-05) */
    const maDatXe = VF.nextCode(VF.state.d8_phieu_dat_xe, 'maDatXe', 'DX', 3);
    const lx = E.getLoaiXe(d.maLoaiXe);
    const newPhieu = {
      maDatXe,
      maKH: d.maKH,
      maLoaiXe: d.maLoaiXe,
      maXe: d.maXe,
      bienSo: d.bienSo,
      hinhThucThue: d.hinhThucThue,
      thoiGianNhan: d.thoiGianNhan,
      thoiGianTraDuKien: d.thoiGianTraDuKien,
      diemDon: d.hinhThucThue === 'Có tài xế' ? (d.diemDon || '') : '',
      maTaiXe: '',
      trangThaiPhanCong: d.hinhThucThue === 'Có tài xế' ? 'Chưa phân công' : 'Không cần',
      donGiaThue: lx.giaThueNgay,
      phuPhiQuaGio: lx.phuPhiQuaGio,
      phuPhiThieuNhienLieu: lx.phuPhiThieuNhienLieu,
      phiTaiXeNgay: d.hinhThucThue === 'Có tài xế' ? lx.phiTaiXeNgay : 0,
      maVoucher: d.maVoucher || '',
      tiLeGiam: d.estimate.tiLeGiam,
      tiLePhuThu: d.estimate.tiLePhuThu,
      tienThueDuKien: d.estimate.tongDuKien,
      tienCoc: req.amount,
      hinhThucCoc: req.method,
      maGiaoDichCoc: txnCode,
      thoiDiemCoc: VF.nowIso(),
      trangThai: 'Đã xác nhận',
      thoiDiemHuyQuaHan: '',
      lyDoHuy: '',
      matCoc: false,
      maGiaoDichHoan: ''
    };
    VF.state.d8_phieu_dat_xe.unshift(newPhieu);
    if (vc) {
      vc.trangThai = 'Đã dùng';
      vc.maDatXeDaDung = maDatXe;
    }
    req.status = 'Thành công';
    req.maGiaoDich = txnCode;
    req.refCode = maDatXe;

    VF.pushNotification('KH', `Xác nhận đặt xe & Biên nhận cọc – ${maDatXe}`, `Xe ${d.bienSo} (${lx.tenLoaiXe}), đã thu cọc ${VF.vnd(req.amount)} (Mã GD: ${txnCode}).`, d.maKH);
    if (d.hinhThucThue === 'Có tài xế') {
      VF.pushNotification('NV', `Yêu cầu phân công tài xế – ${maDatXe}`, `Phiếu ${maDatXe} đón tại ${newPhieu.diemDon} lúc ${VF.fmtDateTime(newPhieu.thoiGianNhan)}.`);
    }
    VF.saveState();
    return { ok: true, phieu: newPhieu, message: `Đặt xe thành công! Phiếu ${maDatXe} đã được xác nhận và khóa giá.` };
  };

  /* 5.1.6 Khách hàng hủy đặt xe (BR-05, BR-06, BR-07) */
  E.customerCancelBooking = function (maDatXe, maKH, lyDo) {
    const p = E.getPhieu(maDatXe);
    if (!p || p.maKH !== maKH || p.trangThai !== 'Đã xác nhận') {
      return { ok: false, error: 'Không hủy được: phiếu không tồn tại, không thuộc khách hàng hoặc đã lập hợp đồng / đã xử lí.' };
    }
    const nowMs = Date.now();
    const tCocMs = parseMs(p.thoiDiemCoc);
    const tNhanMs = parseMs(p.thoiGianNhan);
    /* BR-06: Hủy sớm khi t < tr AND ((t - tc <= 24h) OR (tr - t >= 24h)) */
    const isEarly = nowMs < tNhanMs && ((nowMs - tCocMs <= MS_DAY) || (tNhanMs - nowMs >= MS_DAY));
    p.thoiDiemHuyQuaHan = VF.nowIso();
    p.lyDoHuy = (lyDo || 'Khách hàng yêu cầu hủy').trim();

    if (isEarly) {
      p.trangThai = 'Chờ hoàn cọc';
      p.matCoc = false;
      const refundReq = {
        id: VF.nextCode(VF.state.payment_requests, 'id', 'PAY', 3),
        kind: 'REFUND',
        refCode: p.maDatXe,
        maKH: p.maKH,
        amount: p.tienCoc,
        method: p.hinhThucCoc,
        originalTxn: p.maGiaoDichCoc,
        reason: 'KH hủy sớm',
        status: 'Chờ cổng xử lí',
        createdAt: VF.nowIso()
      };
      VF.state.payment_requests.unshift(refundReq);
      VF.pushNotification('KH', `Hủy đặt xe (Hủy sớm) – ${p.maDatXe}`, `Đủ điều kiện hoàn đủ cọc ${VF.vnd(p.tienCoc)} & trả voucher. Yêu cầu hoàn tiền ${refundReq.id} đã gửi sang Cổng thanh toán.`, p.maKH);
      VF.saveState();
      return { ok: true, early: true, refundReq, message: `Hủy sớm hợp lệ (BR-06)! Đã chuyển yêu cầu hoàn cọc ${refundReq.id} sang Cổng thanh toán (5.1.7).` };
    }

    /* Hủy muộn -> mất cọc & mất voucher (BR-07) */
    p.trangThai = 'Đã hủy';
    p.matCoc = true;
    if (p.maTaiXe && ['Chờ xác nhận', 'Đã nhận'].includes(p.trangThaiPhanCong)) {
      VF.pushNotification('TX', `Thông báo hủy chuyến – ${p.maDatXe}`, `Khách hàng đã hủy muộn phiếu ${p.maDatXe}.`, p.maTaiXe);
    }
    VF.pushNotification('KH', `Hủy đặt xe (Hủy muộn) – ${p.maDatXe}`, `Đã hủy phiếu. Do hủy muộn theo quy tắc 24h, tiền cọc ${VF.vnd(p.tienCoc)} không được hoàn và voucher không hoàn lại.`, p.maKH);
    VF.saveState();
    return { ok: true, early: false, message: `Đã hủy phiếu ${p.maDatXe} (Hủy muộn – mất cọc ${VF.vnd(p.tienCoc)} theo BR-07).` };
  };

  /* 5.1.7 Nhân viên hủy do cửa hàng hoặc kích hoạt hoàn cọc lại (BR-08) */
  E.storeCancelOrRetryRefund = function (maDatXe, lyDo) {
    const p = E.getPhieu(maDatXe);
    if (!p || !['Đã xác nhận', 'Chờ hoàn cọc'].includes(p.trangThai)) {
      return { ok: false, error: 'Chỉ xử lí được phiếu đang ở trạng thái Đã xác nhận hoặc Chờ hoàn cọc.' };
    }
    p.trangThai = 'Chờ hoàn cọc';
    p.matCoc = false;
    p.thoiDiemHuyQuaHan = p.thoiDiemHuyQuaHan || VF.nowIso();
    p.lyDoHuy = (lyDo || p.lyDoHuy || 'Cửa hàng không giao được xe').trim();
    const refundReq = {
      id: VF.nextCode(VF.state.payment_requests, 'id', 'PAY', 3),
      kind: 'REFUND',
      refCode: p.maDatXe,
      maKH: p.maKH,
      amount: p.tienCoc,
      method: p.hinhThucCoc,
      originalTxn: p.maGiaoDichCoc,
      reason: p.lyDoHuy,
      initiatedBy: 'NV',
      status: 'Chờ cổng xử lí',
      createdAt: VF.nowIso()
    };
    VF.state.payment_requests.unshift(refundReq);
    VF.saveState();
    return { ok: true, refundReq, message: `Đã gửi yêu cầu hoàn đủ cọc ${refundReq.id} (${VF.vnd(p.tienCoc)}) tới Cổng thanh toán.` };
  };

  /* 5.1.7 Cổng thanh toán trả kết quả hoàn tiền cọc */
  E.resolveRefundPayment = function (reqId, success, failReason) {
    const req = VF.state.payment_requests.find((r) => r.id === reqId && r.kind === 'REFUND');
    if (!req || req.status === 'Thành công') return { ok: false, error: 'Yêu cầu hoàn cọc không tồn tại hoặc đã hoàn tất.' };
    const p = E.getPhieu(req.refCode);

    if (!success) {
      req.status = 'Thất bại';
      req.failReason = failReason || 'Cổng thanh toán từ chối tạm thời';
      if (p) p.trangThai = 'Chờ hoàn cọc';
      VF.pushNotification('KH', `Hoàn cọc chưa thành công – ${req.refCode}`, `Yêu cầu hoàn ${VF.vnd(req.amount)} tạm lỗi (${req.failReason}). Cửa hàng đang theo dõi ở Chờ hoàn cọc để xử lí lại.`, req.maKH);
      if (req.initiatedBy === 'NV') {
        VF.pushNotification('NV', `Hoàn cọc thất bại – ${req.refCode}`, `Cần kích hoạt hoàn lại từ danh sách phiếu Chờ hoàn cọc.`);
      }
      VF.saveState();
      return { ok: true, message: `Ghi nhận hoàn cọc thất bại – phiếu giữ trạng thái Chờ hoàn cọc (BR-08).` };
    }

    const txnRefund = `TXN-REF-${Date.now().toString().slice(-6)}`;
    req.status = 'Thành công';
    req.maGiaoDichHoan = txnRefund;
    if (p) {
      p.trangThai = 'Đã hoàn cọc';
      p.matCoc = false;
      p.maGiaoDichHoan = txnRefund;
      /* Trả lại voucher giữ nguyên hạn dùng (BR-06) */
      if (p.maVoucher) {
        const vc = VF.state.d13_voucher.find((v) => v.maVoucher === p.maVoucher);
        if (vc && vc.maDatXeDaDung === p.maDatXe) {
          vc.trangThai = vc.hanDung >= VF.todayStr() ? 'Chưa dùng' : 'Hết hạn';
          vc.maDatXeDaDung = '';
        }
      }
      if (p.maTaiXe && ['Chờ xác nhận', 'Đã nhận'].includes(p.trangThaiPhanCong)) {
        VF.pushNotification('TX', `Thông báo hủy chuyến – ${p.maDatXe}`, `Phiếu ${p.maDatXe} đã hủy & hoàn cọc (${req.reason}).`, p.maTaiXe);
      }
    }
    VF.pushNotification('KH', `Đã hoàn tiền cọc thành công – ${req.refCode}`, `Đã hoàn đủ ${VF.vnd(req.amount)} về ${req.method} (Mã GD hoàn: ${txnRefund}).`, req.maKH);
    VF.saveState();
    return { ok: true, message: `Hoàn cọc thành công (${txnRefund})! Phiếu chuyển Đã hoàn cọc & trả lại voucher (nếu có).` };
  };

  /* 5.1.8 Batch định kỳ: Xử lí phiếu quá hạn 24h (BR-09) */
  E.runOverdueBookingScan = function () {
    const nowMs = Date.now();
    const expired = [];
    const skippedStoreFault = [];
    for (const p of VF.state.d8_phieu_dat_xe) {
      if (p.trangThai !== 'Đã xác nhận') continue;
      if (nowMs - parseMs(p.thoiGianNhan) <= MS_DAY) continue;
      /* BR-09 ngoại lệ: Có tài xế nhưng chưa có tài xế nhận -> không tự quá hạn lỗi khách */
      if (p.hinhThucThue === 'Có tài xế' && p.trangThaiPhanCong !== 'Đã nhận') {
        skippedStoreFault.push(p.maDatXe);
        continue;
      }
      p.trangThai = 'Quá hạn';
      p.matCoc = true;
      p.thoiDiemHuyQuaHan = VF.nowIso();
      p.lyDoHuy = 'Quá 24 giờ sau giờ nhận dự kiến chưa lập hợp đồng';
      expired.push(p.maDatXe);
      VF.pushNotification('KH', `Thông báo phiếu quá hạn – ${p.maDatXe}`, `Xe ${p.bienSo} quá 24h sau giờ nhận (${VF.fmtDateTime(p.thoiGianNhan)}). Tiền cọc ${VF.vnd(p.tienCoc)} không hoàn.`, p.maKH);
      if (p.maTaiXe) {
        VF.pushNotification('TX', `Thông báo hủy chuyến do khách quá hạn – ${p.maDatXe}`, `Phiếu ${p.maDatXe} đã chuyển trạng thái Quá hạn.`, p.maTaiXe);
      }
    }
    VF.saveState();
    return { expired, skippedStoreFault };
  };

  /* 5.2.1 Lập hợp đồng thuê từ phiếu D8 (BR-02, BR-04) */
  E.createContract = function (maDatXe, xacNhanGiayTo, maNVLap) {
    const p = E.getPhieu(maDatXe);
    if (!p || p.trangThai !== 'Đã xác nhận') return { ok: false, error: 'Phiếu đặt không tồn tại hoặc không ở trạng thái Đã xác nhận.' };
    if (VF.state.d9_hop_dong_thue.some((h) => h.maDatXe === maDatXe)) {
      return { ok: false, error: 'Vi phạm BR-02: Phiếu đặt này đã có hợp đồng.' };
    }
    const kh = E.getKH(p.maKH);
    if (!kh || kh.trangThai === 'Cấm thuê') return { ok: false, error: 'Hồ sơ khách hàng hiện đang bị Cấm thuê.' };
    if (p.hinhThucThue === 'Tự lái' && (!xacNhanGiayTo || !kh.soGPLX)) {
      return { ok: false, error: 'Thuê tự lái bắt buộc nhân viên chủ động tích xác nhận đã kiểm tra CCCD và GPLX bản gốc.' };
    }
    if (p.hinhThucThue === 'Có tài xế' && p.trangThaiPhanCong !== 'Đã nhận') {
      return { ok: false, error: 'Phiếu có tài xế cần tài xế xác nhận nhận chuyến trước khi lập hợp đồng.' };
    }
    const maHD = VF.nextCode(VF.state.d9_hop_dong_thue, 'maHD', 'HD', 3);
    const hd = {
      maHD,
      maDatXe: p.maDatXe,
      ngayLap: VF.todayStr(),
      maKH: p.maKH,
      maXe: p.maXe,
      bienSo: p.bienSo,
      hinhThucThue: p.hinhThucThue,
      maTaiXe: p.maTaiXe || '',
      thoiGianNhanDuKien: p.thoiGianNhan,
      thoiGianTraDuKien: p.thoiGianTraDuKien,
      diemDon: p.diemDon || '',
      donGiaThue: p.donGiaThue,
      phuPhiQuaGio: p.phuPhiQuaGio,
      phuPhiThieuNhienLieu: p.phuPhiThieuNhienLieu,
      phiTaiXeNgay: p.phiTaiXeNgay,
      tienCocDaThu: p.tienCoc,
      maVoucher: p.maVoucher || '',
      tiLeGiam: p.tiLeGiam,
      tiLePhuThu: p.tiLePhuThu,
      xacNhanGiayTo: !!xacNhanGiayTo,
      maNVLap: maNVLap || 'NV01',
      trangThai: 'Chờ KH xác nhận',
      khachDaXacNhan: false,
      thoiDiemGiao: '',
      kmGiao: 0,
      nhienLieuGiao: 0,
      tinhTrangGiao: '',
      maNVGiao: '',
      thoiDiemTra: '',
      thoiGianDonKhach: '',
      thoiGianTraKhach: '',
      kmTra: 0,
      nhienLieuTra: 0,
      tinhTrangTra: '',
      moTaHuHong: '',
      chiPhiHuHongUocTinh: 0,
      maNVNhan: '',
      bangTinhTien: null
    };
    VF.state.d9_hop_dong_thue.unshift(hd);
    p.trangThai = 'Đã lập HĐ';
    VF.pushNotification('KH', `Hợp đồng thuê xe đã lập – ${maHD}`, `Vui lòng xem điều khoản và xác nhận hợp đồng ${maHD} (xe ${p.bienSo}) trước khi giao xe.`, p.maKH);
    VF.saveState();
    return { ok: true, hd, message: `Đã lập hợp đồng ${maHD} từ phiếu ${maDatXe} (Chờ KH xác nhận trực tuyến).` };
  };

  /* Mở rộng mục 5.5: Khách hàng xác nhận hợp đồng trực tuyến */
  E.customerConfirmContract = function (maHD, maKH) {
    const hd = E.getHD(maHD);
    if (!hd || hd.maKH !== maKH || hd.trangThai !== 'Chờ KH xác nhận') {
      return { ok: false, error: 'Hợp đồng không hợp lệ hoặc không thuộc quyền xác nhận của bạn.' };
    }
    hd.khachDaXacNhan = true;
    hd.trangThai = 'Chờ giao xe';
    VF.pushNotification('NV', `Khách đã xác nhận hợp đồng – ${maHD}`, `Hợp đồng ${maHD} (xe ${hd.bienSo}) sẵn sàng làm thủ tục giao xe.`);
    VF.saveState();
    return { ok: true, message: `Bạn đã xác nhận hợp đồng ${maHD}. Nhân viên có thể tiến hành giao xe.` };
  };

  /* 5.2.2 Giao xe */
  E.handoverVehicle = function (maHD, data) {
    const hd = E.getHD(maHD);
    if (!hd) return { ok: false, error: 'Không tìm thấy hợp đồng.' };
    if (hd.trangThai === 'Chờ KH xác nhận') {
      return { ok: false, error: 'Không được giao xe trước khi khách hàng xác nhận đồng ý hợp đồng.' };
    }
    if (hd.trangThai !== 'Chờ giao xe') return { ok: false, error: 'Hợp đồng không ở trạng thái Chờ giao xe.' };
    const kh = E.getKH(hd.maKH);
    if (!kh || kh.trangThai === 'Cấm thuê') return { ok: false, error: 'Hồ sơ khách hàng hiện đang bị Cấm thuê, chặn giao xe.' };
    const xe = E.getXe(hd.maXe);
    if (!xe || xe.trangThai !== 'Sẵn sàng') return { ok: false, error: `Xe ${hd.bienSo} hiện không ở trạng thái Sẵn sàng (${xe ? xe.trangThai : ''}).` };

    hd.thoiDiemGiao = data.thoiDiemGiao || VF.nowIso();
    hd.kmGiao = Number(data.kmGiao) || xe.soKm;
    hd.nhienLieuGiao = Math.max(0, Math.min(100, Number(data.nhienLieuGiao) ?? xe.mucNhienLieu));
    hd.tinhTrangGiao = (data.tinhTrangGiao || 'Nguyên vẹn, đủ trang bị').trim();
    hd.maNVGiao = data.maNVGiao || 'NV02';
    hd.trangThai = 'Đang thuê';
    xe.trangThai = 'Đang thuê';
    xe.soKm = hd.kmGiao;
    xe.mucNhienLieu = hd.nhienLieuGiao;

    if (hd.hinhThucThue === 'Tự lái') {
      VF.pushNotification('KH', `Biên bản giao xe – ${maHD}`, `Xe ${hd.bienSo}, KM giao: ${hd.kmGiao}, Pin/NL: ${hd.nhienLieuGiao}%, Tình trạng: ${hd.tinhTrangGiao}.`, hd.maKH);
    }
    VF.saveState();
    return { ok: true, message: `Đã giao xe ${hd.bienSo} cho hợp đồng ${maHD} (không thu cọc lần hai – BR-10).` };
  };

  /* 5.3.1 -> 5.3.2 -> 5.3.3 Nhận xe trả, tính phụ phí và bảng tính tiền thuê (BR-11 -> BR-17) */
  E.returnVehicleAndCalculate = function (maHD, data) {
    const hd = E.getHD(maHD);
    if (!hd || hd.trangThai !== 'Đang thuê') return { ok: false, error: 'Hợp đồng không ở trạng thái Đang thuê.' };
    const xe = E.getXe(hd.maXe);
    const thoiDiemTra = data.thoiDiemTra || VF.nowIso();
    const kmTra = Number(data.kmTra);
    if (!Number.isFinite(kmTra) || kmTra < hd.kmGiao) {
      return { ok: false, error: `Số KM khi trả (${kmTra}) không được nhỏ hơn số KM lúc giao (${hd.kmGiao}).` };
    }
    const nhienLieuTra = Math.max(0, Math.min(100, Number(data.nhienLieuTra) ?? 0));
    const hasDamage = !!data.hasDamage;
    const moTaHuHong = hasDamage ? (data.moTaHuHong || 'Hư hỏng thân vỏ / thiết bị').trim() : '';
    const chiPhiHuHong = hasDamage ? Math.max(0, Number(data.chiPhiHuHongUocTinh) || 0) : 0;

    hd.thoiDiemTra = thoiDiemTra;
    hd.thoiGianDonKhach = hd.hinhThucThue === 'Có tài xế' ? (data.thoiGianDonKhach || hd.thoiGianNhanDuKien) : '';
    hd.thoiGianTraKhach = hd.hinhThucThue === 'Có tài xế' ? (data.thoiGianTraKhach || thoiDiemTra) : '';
    hd.kmTra = kmTra;
    hd.nhienLieuTra = nhienLieuTra;
    hd.tinhTrangTra = (data.tinhTrangTra || (hasDamage ? 'Có hư hỏng' : 'Bình thường')).trim();
    hd.moTaHuHong = moTaHuHong;
    hd.chiPhiHuHongUocTinh = chiPhiHuHong;
    hd.maNVNhan = data.maNVNhan || 'NV02';

    /* Cập nhật xe D2 & kích hoạt bảo trì 1.4.1 nếu hư hỏng */
    if (xe) {
      xe.soKm = kmTra;
      xe.mucNhienLieu = nhienLieuTra;
      xe.trangThai = hasDamage ? 'Đang bảo trì' : 'Sẵn sàng';
      if (hasDamage) {
        E.createMaintenanceRequest(xe.maXe, 'Hư hỏng', `${moTaHuHong} (HĐ ${hd.maHD})`, hd.maHD);
      }
    }

    /* BR-11 & BR-12: Số ngày thuê theo dự kiến; giờ trễ tính theo mốc trả xe (tự lái) hoặc trả khách (có tài xế) */
    const soNgayThue = E.calcRentalDays(hd.thoiGianNhanDuKien, hd.thoiGianTraDuKien);
    const mocTinhTre = hd.hinhThucThue === 'Có tài xế' ? hd.thoiGianTraKhach : hd.thoiDiemTra;
    const msTre = parseMs(mocTinhTre) - parseMs(hd.thoiGianTraDuKien);
    const soGioTre = msTre > 0 ? Math.ceil(msTre / MS_HOUR) : 0;
    const phuPhiTreGio = soGioTre * hd.phuPhiQuaGio;

    /* BR-13: Thiếu pin/nhiên liệu mỗi mức 10% làm tròn lên */
    const thieuNL = Math.max(0, hd.nhienLieuGiao - nhienLieuTra);
    const bacThieuNL = thieuNL > 0 ? Math.ceil(thieuNL / 10) : 0;
    const phuPhiNhienLieu = bacThieuNL * hd.phuPhiThieuNhienLieu;

    /* BR-14: Chỉ thu phụ phí hư hỏng với khách tự lái */
    const phuPhiHuHong = hd.hinhThucThue === 'Tự lái' && hasDamage ? chiPhiHuHong : 0;

    /* 5.3.3 Tính tiền thuê tổng hợp */
    const tienThue = soNgayThue * hd.donGiaThue;
    const phuThuUyTin = Math.round(tienThue * (hd.tiLePhuThu || 0));
    const giamGia = Math.round(tienThue * (hd.tiLeGiam || 0));
    const phiTaiXe = hd.hinhThucThue === 'Có tài xế' ? soNgayThue * hd.phiTaiXeNgay : 0;
    const tongTien = Math.max(0, tienThue + phuThuUyTin - giamGia + phiTaiXe + phuPhiTreGio + phuPhiHuHong + phuPhiNhienLieu);
    const soTienPhaiTra = Math.max(0, tongTien - hd.tienCocDaThu);

    const actualMs = Math.max(0, parseMs(thoiDiemTra) - parseMs(hd.thoiDiemGiao));
    const dCount = Math.floor(actualMs / MS_DAY);
    const hCount = Math.floor((actualMs % MS_DAY) / MS_HOUR);
    const thoiGianThueThucTe = `${dCount} ngày ${hCount} giờ`;

    hd.bangTinhTien = {
      soNgayThue,
      thoiGianThueThucTe,
      soGioTre,
      thieuNL,
      tienThue,
      phuThuUyTin,
      giamGia,
      phiTaiXe,
      phuPhiTreGio,
      phuPhiHuHong,
      phuPhiNhienLieu,
      tongTien,
      tienCocDaTru: hd.tienCocDaThu,
      soTienPhaiTra
    };
    hd.trangThai = 'Chờ thanh toán';

    /* 5.3.2 -> 2.3 / 3.4 Ghi nhận vi phạm & cập nhật điểm uy tín (BR-15, BR-17) */
    let hadCustomerViolation = false;
    if (hd.hinhThucThue === 'Tự lái') {
      if (soGioTre > 0) {
        hadCustomerViolation = true;
        VF.state.d5_vi_pham.unshift({
          maViPham: VF.nextCode(VF.state.d5_vi_pham, 'maViPham', 'VP', 3),
          doiTuong: 'KH',
          maKH: hd.maKH,
          maTaiXe: '',
          maHD: hd.maHD,
          loaiViPham: 'Trả trễ',
          moTa: `Trả xe trễ ${soGioTre} giờ`,
          soTien: phuPhiTreGio,
          diemTru: 5,
          cachXuLy: 'Tính vào hóa đơn',
          chiTietPhatNguoi: null,
          ngayGhiNhan: VF.todayStr(),
          maNVNhap: hd.maNVNhan
        });
        E.adjustCustomerReputation(hd.maKH, -5, `Vi phạm trả trễ ${soGioTre} giờ (HĐ ${hd.maHD})`);
      }
      if (hasDamage) {
        hadCustomerViolation = true;
        VF.state.d5_vi_pham.unshift({
          maViPham: VF.nextCode(VF.state.d5_vi_pham, 'maViPham', 'VP', 3),
          doiTuong: 'KH',
          maKH: hd.maKH,
          maTaiXe: '',
          maHD: hd.maHD,
          loaiViPham: 'Hư hỏng xe',
          moTa: moTaHuHong,
          soTien: phuPhiHuHong,
          diemTru: 10,
          cachXuLy: 'Tính vào hóa đơn',
          chiTietPhatNguoi: null,
          ngayGhiNhan: VF.todayStr(),
          maNVNhap: hd.maNVNhan
        });
        E.adjustCustomerReputation(hd.maKH, -10, `Vi phạm làm hư hỏng xe (HĐ ${hd.maHD})`);
      }
    }
    if (!hadCustomerViolation) {
      E.adjustCustomerReputation(hd.maKH, +5, `Hoàn thành chuyến ${hd.maHD} không vi phạm`);
    }
    if (hd.hinhThucThue === 'Có tài xế' && hd.maTaiXe) {
      E.adjustDriverReputation(hd.maTaiXe, +5, `Hoàn thành chuyến ${hd.maHD} an toàn`);
    }

    VF.pushNotification('KH', `Bảng tính tiền thuê – ${hd.maHD}`, `Tổng tiền: ${VF.vnd(tongTien)}, Đã trừ cọc: ${VF.vnd(hd.tienCocDaThu)}, Còn thanh toán: ${VF.vnd(soTienPhaiTra)}.`, hd.maKH);
    VF.saveState();
    return { ok: true, bangTinhTien: hd.bangTinhTien, message: `Đã lập biên bản trả xe & bảng tính tiền HĐ ${hd.maHD}. Còn phải thu: ${VF.vnd(soTienPhaiTra)}.` };
  };

  /* 5.4.3 Lập hóa đơn nội bộ sau khi thu tiền mặt hoặc trực tuyến thành công */
  function issueInvoice(hd, hinhThucThanhToan, maGiaoDich, maNVThu) {
    if (VF.state.d10_hoa_don.some((h) => h.maHD === hd.maHD)) {
      return { ok: false, error: 'Hợp đồng này đã được xuất hóa đơn trước đó.' };
    }
    const bt = hd.bangTinhTien;
    const maHoaDon = VF.nextCode(VF.state.d10_hoa_don, 'maHoaDon', 'HĐN', 3);
    const inv = {
      maHoaDon,
      ngayLap: VF.todayStr(),
      maHD: hd.maHD,
      maKH: hd.maKH,
      maXe: hd.maXe,
      thoiGianThueThucTe: bt.thoiGianThueThucTe,
      soNgayThue: bt.soNgayThue,
      tienThue: bt.tienThue,
      phuThuUyTin: bt.phuThuUyTin,
      giamGia: bt.giamGia,
      phiTaiXe: bt.phiTaiXe,
      phuPhiTreGio: bt.phuPhiTreGio,
      phuPhiHuHong: bt.phuPhiHuHong,
      phuPhiNhienLieu: bt.phuPhiNhienLieu,
      tongTien: bt.tongTien,
      tienCocDaTru: bt.tienCocDaTru,
      soTienThanhToan: bt.soTienPhaiTra,
      hinhThucThanhToan,
      maGiaoDich: maGiaoDich || '',
      maNVThu: maNVThu || ''
    };
    VF.state.d10_hoa_don.unshift(inv);
    hd.trangThai = 'Đã thanh toán';
    VF.pushNotification('KH', `Hóa đơn thuê xe – ${maHoaDon}`, `Hợp đồng ${hd.maHD} đã thanh toán ${VF.vnd(bt.soTienPhaiTra)} (${hinhThucThanhToan}). Tổng hóa đơn: ${VF.vnd(bt.tongTien)}.`, hd.maKH);
    VF.saveState();
    return { ok: true, invoice: inv };
  }

  /* 5.4.1 Thu tiền mặt tại quầy (bắt buộc nhập đúng số thực nhận như Hình 41) */
  E.payContractCash = function (maHD, soTienThucNhan, maNVThu) {
    const hd = E.getHD(maHD);
    if (!hd || hd.trangThai !== 'Chờ thanh toán' || !hd.bangTinhTien) {
      return { ok: false, error: 'Hợp đồng chưa sẵn sàng thanh toán.' };
    }
    const received = Number(soTienThucNhan);
    const expected = hd.bangTinhTien.soTienPhaiTra;
    if (!Number.isFinite(received) || received !== expected) {
      return { ok: false, error: `Số tiền thực nhận (${VF.vnd(received)}) không khớp số còn phải thu (${VF.vnd(expected)}). Vui lòng đối soát lại.` };
    }
    const res = issueInvoice(hd, 'Tiền mặt', '', maNVThu || 'NV01');
    if (!res.ok) return res;
    return { ok: true, invoice: res.invoice, message: `Đã thu đủ ${VF.vnd(expected)} tiền mặt và xuất hóa đơn ${res.invoice.maHoaDon}.` };
  };

  /* 5.4.2 Khởi tạo yêu cầu thanh toán hóa đơn trực tuyến */
  E.createInvoicePaymentRequest = function (maHD, hinhThucTrucTuyen) {
    const hd = E.getHD(maHD);
    if (!hd || hd.trangThai !== 'Chờ thanh toán' || !hd.bangTinhTien) {
      return { ok: false, error: 'Hợp đồng không ở trạng thái Chờ thanh toán.' };
    }
    const req = {
      id: VF.nextCode(VF.state.payment_requests, 'id', 'PAY', 3),
      kind: 'INVOICE',
      refCode: hd.maHD,
      maKH: hd.maKH,
      amount: hd.bangTinhTien.soTienPhaiTra,
      method: hinhThucTrucTuyen || 'Chuyển khoản',
      status: 'Chờ thanh toán',
      createdAt: VF.nowIso()
    };
    VF.state.payment_requests.unshift(req);
    VF.saveState();
    return { ok: true, request: req };
  };

  /* 5.4.2 -> 5.4.3 Cổng thanh toán trả kết quả thanh toán hóa đơn */
  E.resolveInvoicePayment = function (reqId, outcome, bankRef) {
    const req = VF.state.payment_requests.find((r) => r.id === reqId && r.kind === 'INVOICE');
    if (!req) return { ok: false, error: 'Không tìm thấy yêu cầu thanh toán hóa đơn.' };
    if (req.status === 'Thành công') return { ok: false, error: 'Hóa đơn này đã thanh toán rồi (bảo vệ chống ghi lặp).' };
    if (outcome === 'PENDING_RECONCILE') {
      req.status = 'Chờ đối soát QR';
      VF.pushNotification('NV', `Chờ đối soát thanh toán HĐ – ${req.refCode}`, `Khách báo đã chuyển khoản ${VF.vnd(req.amount)} cho hợp đồng ${req.refCode}.`);
      VF.saveState();
      return { ok: true, message: 'Đã gửi báo chuyển khoản – chờ nhân viên đối soát ngân hàng.' };
    }
    if (outcome === 'FAIL') {
      req.status = 'Thất bại';
      VF.saveState();
      return { ok: true, message: 'Thanh toán trực tuyến thất bại. Khách có thể thử lại hoặc chuyển sang tiền mặt.' };
    }
    const hd = E.getHD(req.refCode);
    if (!hd || hd.trangThai !== 'Chờ thanh toán') return { ok: false, error: 'Hợp đồng không còn ở trạng thái Chờ thanh toán.' };
    const txn = (bankRef || '').trim() || `TXN-HD-${Date.now().toString().slice(-6)}`;
    /* Chống trùng mã tham chiếu ngân hàng */
    if (VF.state.d10_hoa_don.some((h) => h.maGiaoDich && h.maGiaoDich === txn)) {
      return { ok: false, error: `Mã giao dịch ngân hàng ${txn} đã được sử dụng cho hóa đơn khác!` };
    }
    const res = issueInvoice(hd, req.method, txn, '');
    if (!res.ok) return res;
    req.status = 'Thành công';
    req.maGiaoDich = txn;
    VF.saveState();
    return { ok: true, invoice: res.invoice, message: `Thanh toán trực tuyến thành công (${txn}) – đã xuất hóa đơn ${res.invoice.maHoaDon}.` };
  };

  /* ================= NHÁNH 6.0: QUẢN LÍ BÃI ĐỖ DUY NHẤT ================= */

  /* 6.1 Cập nhật thông tin bãi đỗ */
  E.updateParkingLot = function (data) {
    const sucChua = Number(data.sucChua);
    if (!data.tenBai || !data.diaChi || !Number.isFinite(sucChua) || sucChua <= 0) {
      return { ok: false, error: 'Tên bãi, Địa chỉ và Sức chứa (> 0) là bắt buộc.' };
    }
    Object.assign(VF.state.d11_bai_do, {
      tenBai: data.tenBai.trim(),
      diaChi: data.diaChi.trim(),
      sucChua: Math.round(sucChua),
      tramSac: data.tramSac === 'Có' ? 'Có' : 'Không'
    });
    VF.saveState();
    return { ok: true, message: 'Đã cập nhật thông tin bãi đỗ duy nhất BAI01.' };
  };

  /* 6.2 Theo dõi tình trạng bãi đỗ (BR-26) */
  E.getParkingStatus = function (filterStatus) {
    const bai = VF.state.d11_bai_do;
    const allParked = VF.state.d2_xe.filter((x) => x.trangThai !== 'Đang thuê');
    const filtered = filterStatus ? VF.state.d2_xe.filter((x) => x.trangThai === filterStatus) : VF.state.d2_xe;
    const soChoTrong = Math.max(0, bai.sucChua - allParked.length);
    return {
      bai,
      soXeDangDo: allParked.length,
      soChoTrong,
      dayBai: allParked.length >= bai.sucChua,
      cars: filtered
    };
  };

  /* ================= NHÁNH 7.0: BÁO CÁO & THỐNG KÊ (CHỈ ĐỌC) ================= */

  /* 7.1 Báo cáo doanh thu (BR-25: theo Tổng tiền hóa đơn + cọc mất hợp lệ trong kỳ) */
  E.getRevenueReport = function (fromDate, toDate) {
    const invoices = VF.state.d10_hoa_don.filter((h) => (!fromDate || h.ngayLap >= fromDate) && (!toDate || h.ngayLap <= toDate));
    const forfeited = VF.state.d8_phieu_dat_xe.filter((p) => {
      if (!p.matCoc || !['Đã hủy', 'Quá hạn'].includes(p.trangThai)) return false;
      const d = (p.thoiDiemHuyQuaHan || p.thoiDiemCoc || '').slice(0, 10);
      return (!fromDate || d >= fromDate) && (!toDate || d <= toDate);
    });

    let tongTienThue = 0, tongPhuThu = 0, tongGiamGia = 0, tongPhiTaiXe = 0, tongPhuPhi = 0, tongHoaDon = 0;
    const byDate = {};
    const byCar = {};

    for (const h of invoices) {
      tongTienThue += h.tienThue || 0;
      tongPhuThu += h.phuThuUyTin || 0;
      tongGiamGia += h.giamGia || 0;
      tongPhiTaiXe += h.phiTaiXe || 0;
      tongPhuPhi += (h.phuPhiTreGio || 0) + (h.phuPhiHuHong || 0) + (h.phuPhiNhienLieu || 0);
      tongHoaDon += h.tongTien || 0;

      byDate[h.ngayLap] = (byDate[h.ngayLap] || 0) + (h.tongTien || 0);
      byCar[h.maXe] = (byCar[h.maXe] || 0) + (h.tongTien || 0);
    }

    let tongCocMat = 0;
    for (const p of forfeited) {
      tongCocMat += p.tienCoc || 0;
      const d = (p.thoiDiemHuyQuaHan || '').slice(0, 10) || VF.todayStr();
      byDate[d] = (byDate[d] || 0) + (p.tienCoc || 0);
      byCar[p.maXe] = (byCar[p.maXe] || 0) + (p.tienCoc || 0);
    }

    return {
      soHoaDon: invoices.length,
      soCocMat: forfeited.length,
      tongTienThue,
      tongPhuThu,
      tongGiamGia,
      tongPhiTaiXe,
      tongPhuPhi,
      tongHoaDon,
      tongCocMat,
      tongDoanhThu: tongHoaDon + tongCocMat,
      byDate: Object.entries(byDate).sort((a, b) => a[0].localeCompare(b[0])),
      byCar: Object.entries(byCar).sort((a, b) => b[1] - a[1]),
      invoices,
      forfeited
    };
  };

  /* 7.2 Thống kê hiệu suất khai thác xe */
  E.getUtilizationReport = function (fromDate, toDate) {
    const startMs = parseMs((fromDate || VF.todayStr()) + 'T00:00');
    const endMs = parseMs((toDate || VF.todayStr()) + 'T23:59');
    const periodDays = Math.max(1, Math.ceil((endMs - startMs) / MS_DAY));

    return VF.state.d2_xe.map((xe) => {
      const lx = E.getLoaiXe(xe.maLoaiXe);
      const contracts = VF.state.d9_hop_dong_thue.filter((h) => {
        if (h.maXe !== xe.maXe || !['Đang thuê', 'Chờ thanh toán', 'Đã thanh toán'].includes(h.trangThai)) return false;
        const hs = parseMs(h.thoiDiemGiao || h.thoiGianNhanDuKien);
        const he = parseMs(h.thoiDiemTra || h.thoiGianTraDuKien);
        return rangesOverlap(hs, he, startMs, endMs);
      });
      let rentedDays = 0;
      for (const h of contracts) {
        const hs = Math.max(startMs, parseMs(h.thoiDiemGiao || h.thoiGianNhanDuKien));
        const he = Math.min(endMs, parseMs(h.thoiDiemTra || h.thoiGianTraDuKien));
        if (he > hs) rentedDays += Math.max(1, Math.ceil((he - hs) / MS_DAY));
      }
      const rate = Math.min(100, Math.round((rentedDays / periodDays) * 100));
      return {
        maXe: xe.maXe,
        bienSo: xe.bienSo,
        tenLoaiXe: lx ? lx.tenLoaiXe : xe.maLoaiXe,
        soLuotThue: contracts.length,
        soNgayDuocThue: rentedDays,
        tiLeKhaiThac: rate
      };
    });
  };

  /* 7.3 Báo cáo bảo trì */
  E.getMaintenanceReport = function (fromDate, toDate) {
    const records = VF.state.d3_phieu_bao_tri.filter((b) => (!fromDate || b.ngayLap >= fromDate) && (!toDate || b.ngayLap <= toDate));
    const tongChiPhi = records.reduce((s, b) => s + (Number(b.chiPhi) || 0), 0);
    const byCar = {};
    for (const b of records) {
      if (!byCar[b.maXe]) byCar[b.maXe] = { maXe: b.maXe, soLan: 0, dinhKy: 0, huHong: 0, chiPhi: 0 };
      byCar[b.maXe].soLan++;
      if (b.lyDo === 'Định kỳ') byCar[b.maXe].dinhKy++;
      else byCar[b.maXe].huHong++;
      byCar[b.maXe].chiPhi += Number(b.chiPhi) || 0;
    }
    return { records, tongChiPhi, byCar: Object.values(byCar) };
  };
})(window);
