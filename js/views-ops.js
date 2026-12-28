/* VeloFleet - Staff Operations (1.1, 1.3, 2.2, 2.3, 3.2.1, 4.2, 5.0, 6.0), Driver (3.2.2), Technician (1.4.2) & Payment Gateway Views */
(function (global) {
  'use strict';
  const VF = (global.VF = global.VF || {});
  const V = (VF.views = VF.views || {});

  /* ==================== NHÂN VIÊN: 5.0 GIAO DỊCH THUÊ – TRẢ ==================== */
  V.renderStaffRentals = function (container) {
    const activeNV = VF.engine.getNV(VF.ui.activeActorId) || VF.state.d6_nhan_vien[0];
    const subTab = VF.ui.subTabs.staffRentals || 'bookings';
    const pendingQr = VF.state.payment_requests.filter((r) => r.status === 'Chờ đối soát QR');
    const bookings = VF.state.d8_phieu_dat_xe;
    const contracts = VF.state.d9_hop_dong_thue;

    container.innerHTML = `
      <div class="section-header">
        <div>
          <h2>Vận hành Giao dịch Thuê – Trả (Nhánh 5.0 & 3.2.1)</h2>
          <p class="section-desc">Nhân viên đang trực: <strong>${VF.esc(activeNV.hoTen)} (${activeNV.maNV})</strong> • Xử lí phiếu đặt, phân công tài xế, lập hợp đồng, giao/nhận xe và thu tiền.</p>
        </div>
      </div>

      ${pendingQr.length ? `
        <div class="card">
          <div class="card-header"><h3 class="card-title">Chờ đối soát chuyển khoản QR (${pendingQr.length})</h3></div>
          <div class="table-wrap">
            <table>
              <thead><tr><th>Mã YC</th><th>Loại</th><th>Tham chiếu</th><th class="num">Số tiền</th><th>Thời điểm</th><th>Đối soát ngân hàng</th></tr></thead>
              <tbody>
                ${pendingQr.map((r) => `
                  <tr>
                    <td><strong>${VF.esc(r.id)}</strong></td>
                    <td>${r.kind === 'DEPOSIT' ? 'Cọc đặt xe' : 'Thanh toán HĐ'}</td>
                    <td>${VF.esc(r.refCode)}</td>
                    <td class="num"><strong>${VF.vnd(r.amount)}</strong></td>
                    <td>${VF.fmtDateTime(r.createdAt)}</td>
                    <td>
                      <div class="actions-row">
                        <button type="button" class="btn btn-success btn-sm" data-reconcile-ok="${r.id}">Xác nhận đã nhận tiền</button>
                        <button type="button" class="btn btn-danger btn-sm" data-reconcile-fail="${r.id}">Từ chối (Chưa nhận được)</button>
                      </div>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      ` : ''}

      <div class="tabs">
        <button type="button" class="tab-btn ${subTab === 'bookings' ? 'active' : ''}" data-subtab="bookings">Phiếu đặt xe – D8 (${bookings.length})</button>
        <button type="button" class="tab-btn ${subTab === 'contracts' ? 'active' : ''}" data-subtab="contracts">Hợp đồng & Giao/Trả – D9 (${contracts.length})</button>
      </div>

      ${subTab === 'bookings' ? `
        <div class="card">
          <div class="card-header"><h3 class="card-title">Phiếu đặt xe → Phân công tài xế / Lập hợp đồng / Hủy & Hoàn cọc</h3></div>
          <div class="table-wrap">
            <table>
              <thead>
                <tr><th>Mã phiếu</th><th>Khách hàng</th><th>Xe thuê</th><th>Hình thức / Tài xế</th><th>Nhận – Trả</th><th class="num">Cọc</th><th>Trạng thái</th><th>Xử lí</th></tr>
              </thead>
              <tbody>
                ${bookings.map((p) => {
                  const kh = VF.engine.getKH(p.maKH);
                  const lx = VF.engine.getLoaiXe(p.maLoaiXe);
                  const tx = p.maTaiXe ? VF.engine.getTX(p.maTaiXe) : null;
                  const canAssign = p.trangThai === 'Đã xác nhận' && p.hinhThucThue === 'Có tài xế' && p.trangThaiPhanCong !== 'Đã nhận';
                  const canContract = p.trangThai === 'Đã xác nhận' && (p.hinhThucThue === 'Tự lái' || p.trangThaiPhanCong === 'Đã nhận');
                  const canStoreCancel = p.trangThai === 'Đã xác nhận' || p.trangThai === 'Chờ hoàn cọc';
                  return `
                    <tr>
                      <td><strong>${VF.esc(p.maDatXe)}</strong></td>
                      <td><strong>${VF.esc(kh ? kh.hoTen : p.maKH)}</strong><span class="td-sub">${VF.esc(kh ? `${kh.sdt} • ${kh.diemUyTin}đ` : '')}</span></td>
                      <td><strong>${VF.esc(lx ? lx.tenLoaiXe : p.maLoaiXe)}</strong><span class="td-sub">${VF.esc(p.bienSo)}</span></td>
                      <td>
                        ${VF.esc(p.hinhThucThue)}
                        <span class="td-sub">${tx ? `${VF.esc(tx.hoTen)} (${VF.esc(p.trangThaiPhanCong)})` : VF.esc(p.trangThaiPhanCong)}</span>
                      </td>
                      <td>${VF.fmtDateTime(p.thoiGianNhan)}<span class="td-sub">→ ${VF.fmtDateTime(p.thoiGianTraDuKien)}</span></td>
                      <td class="num"><strong>${VF.vnd(p.tienCoc)}</strong></td>
                      <td>${V.statusBadge(p.trangThai)}</td>
                      <td>
                        <div class="actions-row">
                          ${canAssign ? `<button type="button" class="btn btn-soft btn-sm" data-assign-driver="${p.maDatXe}">Phân công TX</button>` : ''}
                          ${canContract ? `<button type="button" class="btn btn-primary btn-sm" data-create-contract="${p.maDatXe}">Lập hợp đồng</button>` : ''}
                          ${canStoreCancel ? `<button type="button" class="btn btn-danger btn-sm" data-store-cancel="${p.maDatXe}">${p.trangThai === 'Chờ hoàn cọc' ? 'Hoàn cọc lại' : 'Hủy & Hoàn cọc'}</button>` : ''}
                        </div>
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      ` : `
        <div class="card">
          <div class="card-header"><h3 class="card-title">Hợp đồng thuê xe → Giao xe (5.2.2) → Nhận xe trả & Tính phí (5.3) → Thu tiền mặt (5.4.1)</h3></div>
          <div class="table-wrap">
            <table>
              <thead>
                <tr><th>Mã HĐ</th><th>Khách hàng</th><th>Xe & Hình thức</th><th>Mốc Giao / Trả</th><th class="num">Cọc / Còn thu</th><th>Trạng thái</th><th>Xử lí</th></tr>
              </thead>
              <tbody>
                ${contracts.map((h) => {
                  const kh = VF.engine.getKH(h.maKH);
                  const tx = h.maTaiXe ? VF.engine.getTX(h.maTaiXe) : null;
                  return `
                    <tr>
                      <td><strong>${VF.esc(h.maHD)}</strong><span class="td-sub">Phiếu: ${VF.esc(h.maDatXe)}</span></td>
                      <td><strong>${VF.esc(kh ? kh.hoTen : h.maKH)}</strong><span class="td-sub">${VF.esc(kh ? kh.sdt : '')}</span></td>
                      <td><strong>${VF.esc(h.bienSo)}</strong><span class="td-sub">${VF.esc(h.hinhThucThue)}${tx ? ` • TX: ${VF.esc(tx.hoTen)}` : ''}</span></td>
                      <td>
                        ${h.thoiDiemGiao ? `Giao: ${VF.fmtDateTime(h.thoiDiemGiao)}` : `DK: ${VF.fmtDateTime(h.thoiGianNhanDuKien)}`}
                        <span class="td-sub">${h.thoiDiemTra ? `Trả: ${VF.fmtDateTime(h.thoiDiemTra)}` : `Hẹn trả: ${VF.fmtDateTime(h.thoiGianTraDuKien)}`}</span>
                      </td>
                      <td class="num">
                        Cọc: ${VF.vnd(h.tienCocDaThu)}
                        ${h.bangTinhTien ? `<span class="td-sub">Còn thu: <strong style="color:var(--primary)">${VF.vnd(h.bangTinhTien.soTienPhaiTra)}</strong></span>` : ''}
                      </td>
                      <td>${V.statusBadge(h.trangThai)}</td>
                      <td>
                        <div class="actions-row">
                          <button type="button" class="btn btn-sm" data-view-contract="${h.maHD}">Chi tiết</button>
                          ${h.trangThai === 'Chờ giao xe' ? `<button type="button" class="btn btn-primary btn-sm" data-handover="${h.maHD}">Giao xe</button>` : ''}
                          ${h.trangThai === 'Đang thuê' ? `<button type="button" class="btn btn-primary btn-sm" data-return-car="${h.maHD}">Nhận xe trả</button>` : ''}
                          ${h.trangThai === 'Chờ thanh toán' ? `<button type="button" class="btn btn-success btn-sm" data-pay-cash="${h.maHD}">Thu tiền mặt</button>` : ''}
                        </div>
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `}
    `;

    container.querySelectorAll('[data-subtab]').forEach((b) => {
      b.addEventListener('click', () => { VF.ui.subTabs.staffRentals = b.dataset.subtab; VF.render(); });
    });

    container.querySelectorAll('[data-reconcile-ok]').forEach((b) => {
      b.addEventListener('click', () => {
        const req = VF.state.payment_requests.find((r) => r.id === b.dataset.reconcileOk);
        if (!req) return;
        const ref = `QR-${Date.now().toString().slice(-6)}`;
        const res = req.kind === 'DEPOSIT' ? VF.engine.resolveDepositPayment(req.id, 'SUCCESS', ref) : VF.engine.resolveInvoicePayment(req.id, 'SUCCESS', ref);
        VF.toast(res.ok ? res.message : res.error, res.ok ? 'ok' : 'err');
        VF.render();
      });
    });

    container.querySelectorAll('[data-reconcile-fail]').forEach((b) => {
      b.addEventListener('click', () => {
        const req = VF.state.payment_requests.find((r) => r.id === b.dataset.reconcileFail);
        if (!req) return;
        const res = req.kind === 'DEPOSIT' ? VF.engine.resolveDepositPayment(req.id, 'FAIL') : VF.engine.resolveInvoicePayment(req.id, 'FAIL');
        VF.toast(res.ok ? res.message : res.error, 'warn');
        VF.render();
      });
    });

    /* 3.2.1 Phân công tài xế */
    container.querySelectorAll('[data-assign-driver]').forEach((b) => {
      b.addEventListener('click', () => {
        const p = VF.engine.getPhieu(b.dataset.assignDriver);
        const eligible = VF.state.d12_tai_xe.filter((t) => VF.engine.isDriverAvailable(t.maTaiXe, p.thoiGianNhan, p.thoiGianTraDuKien, p.maDatXe));
        VF.openDialog(
          `Phân công tài xế cho phiếu ${p.maDatXe} (3.2.1)`,
          `
            <div class="alert-box alert-info" style="font-size:12.5px">
              Đón tại: <strong>${VF.esc(p.diemDon)}</strong> • Thời gian: ${VF.fmtDateTime(p.thoiGianNhan)} → ${VF.fmtDateTime(p.thoiGianTraDuKien)}
            </div>
            ${eligible.length ? `
              <div class="form-field">
                <label for="selDriver">Chọn tài xế đủ điều kiện (Đang làm, uy tín &gt; 0, không trùng lịch)</label>
                <select id="selDriver">
                  ${eligible.map((t) => `<option value="${t.maTaiXe}">${VF.esc(t.hoTen)} (${t.maTaiXe} • Hạng ${VF.esc(t.hangGPLX)} • Uy tín ${t.diemUyTin}/100)</option>`).join('')}
                </select>
              </div>
            ` : '<div class="alert-box alert-danger">Hiện không có tài xế nào trống lịch phù hợp. Bạn có thể Hủy & Hoàn cọc do cửa hàng (BR-08).</div>'}
          `,
          `<button type="button" class="btn" data-close-dialog>Đóng</button>
           ${eligible.length ? `<button type="button" id="confirmAssignBtn" class="btn btn-primary">Gửi lịch chạy cho tài xế</button>` : ''}`
        );
        const btn = document.getElementById('confirmAssignBtn');
        if (btn) {
          btn.addEventListener('click', () => {
            const res = VF.engine.assignDriver(p.maDatXe, document.getElementById('selDriver').value);
            VF.closeDialog();
            VF.toast(res.ok ? res.message : res.error, res.ok ? 'ok' : 'err');
            VF.render();
          });
        }
      });
    });

    /* 5.2.1 Lập hợp đồng thuê */
    container.querySelectorAll('[data-create-contract]').forEach((b) => {
      b.addEventListener('click', () => {
        const p = VF.engine.getPhieu(b.dataset.createContract);
        const kh = VF.engine.getKH(p.maKH);
        VF.openDialog(
          `Lập hợp đồng thuê từ phiếu ${p.maDatXe} (5.2.1)`,
          `
            <div class="readonly-grid" style="margin-bottom:12px">
              <div class="ro-item"><span class="ro-label">Khách hàng</span><span class="ro-val">${VF.esc(kh.hoTen)} (${kh.maKH})</span></div>
              <div class="ro-item"><span class="ro-label">CCCD / GPLX</span><span class="ro-val">${VF.esc(kh.soCCCD)} / ${VF.esc(kh.soGPLX || 'Chưa có')}</span></div>
              <div class="ro-item"><span class="ro-label">Xe & Hình thức</span><span class="ro-val">${VF.esc(p.bienSo)} • ${VF.esc(p.hinhThucThue)}</span></div>
              <div class="ro-item"><span class="ro-label">Cọc đã thu (chuyển sang D9)</span><span class="ro-val num">${VF.vnd(p.tienCoc)}</span></div>
            </div>
            ${p.hinhThucThue === 'Tự lái' ? `
              <label class="checkbox-row">
                <input type="checkbox" id="chkVerifyDocs">
                <span><strong>Xác nhận kiểm tra giấy tờ bản gốc (bắt buộc không tích sẵn):</strong> Tôi đã đối chiếu CCCD và GPLX hợp lệ của khách hàng khớp hồ sơ D4.</span>
              </label>
            ` : '<div class="alert-box alert-info">Chuyến có tài xế công ty – tài xế đã xác nhận nhận chuyến.</div>'}
          `,
          `<button type="button" class="btn" data-close-dialog>Hủy</button>
           <button type="button" id="confirmCreateHd" class="btn btn-primary">Lập hợp đồng</button>`
        );
        document.getElementById('confirmCreateHd').addEventListener('click', () => {
          const chk = document.getElementById('chkVerifyDocs');
          const res = VF.engine.createContract(p.maDatXe, chk ? chk.checked : true, activeNV.maNV);
          if (!res.ok) return VF.toast(res.error, 'err');
          VF.closeDialog();
          VF.toast(res.message, 'ok');
          VF.ui.subTabs.staffRentals = 'contracts';
          VF.render();
        });
      });
    });

    /* 5.1.7 Hủy do cửa hàng / hoàn cọc lại */
    container.querySelectorAll('[data-store-cancel]').forEach((b) => {
      b.addEventListener('click', () => {
        const p = VF.engine.getPhieu(b.dataset.storeCancel);
        VF.openDialog(
          `Hủy do cửa hàng & Hoàn cọc – ${p.maDatXe} (5.1.7)`,
          `
            <div class="alert-box alert-warn">Cửa hàng sẽ gửi yêu cầu hoàn đủ <strong>${VF.vnd(p.tienCoc)}</strong> về ${VF.esc(p.hinhThucCoc)} qua Cổng thanh toán (BR-08).</div>
            <div class="form-field">
              <label for="storeCancelReason">Lí do hủy / hoàn cọc</label>
              <input id="storeCancelReason" type="text" value="${VF.esc(p.lyDoHuy || 'Cửa hàng không giao được xe theo lịch')}">
            </div>
          `,
          `<button type="button" class="btn" data-close-dialog>Đóng</button>
           <button type="button" id="confirmStoreCancel" class="btn btn-danger">Gửi yêu cầu hoàn cọc</button>`
        );
        document.getElementById('confirmStoreCancel').addEventListener('click', () => {
          const res = VF.engine.storeCancelOrRetryRefund(p.maDatXe, document.getElementById('storeCancelReason').value);
          VF.closeDialog();
          VF.toast(res.ok ? res.message : res.error, res.ok ? 'ok' : 'err');
          VF.render();
        });
      });
    });

    container.querySelectorAll('[data-view-contract]').forEach((b) => b.addEventListener('click', () => V.openContractModal(b.dataset.viewContract, false)));

    /* 5.2.2 Giao xe */
    container.querySelectorAll('[data-handover]').forEach((b) => {
      b.addEventListener('click', () => {
        const h = VF.engine.getHD(b.dataset.handover);
        const xe = VF.engine.getXe(h.maXe);
        VF.openDialog(
          `Lập biên bản giao xe – ${h.maHD} (5.2.2)`,
          `<form id="handoverForm" class="form-grid">
            <div class="form-field"><label>Thời điểm giao</label><input name="thoiDiemGiao" type="datetime-local" value="${VF.nowIso()}" required></div>
            <div class="form-field"><label>Số KM lúc giao</label><input name="kmGiao" type="number" value="${xe ? xe.soKm : 0}" min="0" required></div>
            <div class="form-field"><label>Mức pin / nhiên liệu lúc giao (%)</label><input name="nhienLieuGiao" type="number" value="${xe ? xe.mucNhienLieu : 80}" min="0" max="100" required></div>
            <div class="form-field"><label>Người nhận xe</label><input type="text" value="${h.hinhThucThue === 'Có tài xế' ? `Tài xế ${h.maTaiXe}` : `Khách ${h.maKH}`}" disabled></div>
            <div class="form-field full"><label>Tình trạng xe lúc giao</label><textarea name="tinhTrangGiao">Thân vỏ nguyên vẹn, nội thất sạch, đủ giấy tờ và phụ kiện.</textarea></div>
          </form>`,
          `<button type="button" class="btn" data-close-dialog>Hủy</button>
           <button type="button" id="confirmHandover" class="btn btn-primary">Xác nhận giao xe</button>`
        );
        document.getElementById('confirmHandover').addEventListener('click', () => {
          const fd = new FormData(document.getElementById('handoverForm'));
          const data = Object.fromEntries(fd.entries());
          data.maNVGiao = activeNV.maNV;
          const res = VF.engine.handoverVehicle(h.maHD, data);
          if (!res.ok) return VF.toast(res.error, 'err');
          VF.closeDialog();
          VF.toast(res.message, 'ok');
          VF.render();
        });
      });
    });

    /* 5.3.1 -> 5.3.3 Nhận xe trả & Tính phí */
    container.querySelectorAll('[data-return-car]').forEach((b) => {
      b.addEventListener('click', () => {
        const h = VF.engine.getHD(b.dataset.returnCar);
        VF.openDialog(
          `Nhận xe trả & Tính tiền thuê – ${h.maHD} (5.3.1 – 5.3.3)`,
          `<form id="returnForm" class="form-grid">
            <div class="form-field"><label>Thời điểm xe về bãi</label><input name="thoiDiemTra" type="datetime-local" value="${VF.nowIso()}" required></div>
            <div class="form-field"><label>Số KM trả (KM giao: ${h.kmGiao})</label><input name="kmTra" type="number" value="${h.kmGiao + 180}" min="${h.kmGiao}" required></div>
            ${h.hinhThucThue === 'Có tài xế' ? `
              <div class="form-field"><label>Thời gian đón khách (tài xế báo)</label><input name="thoiGianDonKhach" type="datetime-local" value="${h.thoiGianNhanDuKien}"></div>
              <div class="form-field"><label>Thời gian trả khách (mốc tính trễ BR-12)</label><input name="thoiGianTraKhach" type="datetime-local" value="${h.thoiGianTraDuKien}"></div>
            ` : ''}
            <div class="form-field"><label>Mức pin / nhiên liệu trả % (Giao: ${h.nhienLieuGiao}%)</label><input name="nhienLieuTra" type="number" value="${h.nhienLieuGiao}" min="0" max="100" required></div>
            <div class="form-field"><label>Tình trạng chung</label><input name="tinhTrangTra" type="text" value="Ổn định, không phát sinh bất thường"></div>
            <div class="form-field full">
              <label class="checkbox-row">
                <input type="checkbox" id="chkDamage" name="hasDamage">
                <span><strong>Xe có phát sinh hư hỏng?</strong> (Tự động lập phiếu bảo trì 1.4.1; chỉ thu phụ phí hư hỏng & trừ 10đ với khách tự lái theo BR-14, BR-15)</span>
              </label>
            </div>
            <div id="damageFields" class="form-grid full" style="display:none;grid-column:1/-1">
              <div class="form-field"><label>Mô tả hư hỏng</label><input name="moTaHuHong" type="text" placeholder="Ví dụ: Trầy xước cản sau trái"></div>
              <div class="form-field"><label>Chi phí ước tính (VND)</label><input name="chiPhiHuHongUocTinh" type="number" value="0" min="0"></div>
            </div>
          </form>`,
          `<button type="button" class="btn" data-close-dialog>Hủy</button>
           <button type="button" id="confirmReturn" class="btn btn-primary">Lập biên bản & Tính tiền thuê</button>`
        );
        document.getElementById('chkDamage').addEventListener('change', (e) => {
          document.getElementById('damageFields').style.display = e.target.checked ? 'grid' : 'none';
        });
        document.getElementById('confirmReturn').addEventListener('click', () => {
          const form = document.getElementById('returnForm');
          const fd = new FormData(form);
          const data = Object.fromEntries(fd.entries());
          data.hasDamage = document.getElementById('chkDamage').checked;
          data.maNVNhan = activeNV.maNV;
          const res = VF.engine.returnVehicleAndCalculate(h.maHD, data);
          if (!res.ok) return VF.toast(res.error, 'err');
          VF.closeDialog();
          VF.toast(res.message, 'ok');
          VF.render();
        });
      });
    });

    /* 5.4.1 Thu tiền mặt (yêu cầu nhập đúng số thực nhận như Hình 41) */
    container.querySelectorAll('[data-pay-cash]').forEach((b) => {
      b.addEventListener('click', () => {
        const h = VF.engine.getHD(b.dataset.payCash);
        const bt = h.bangTinhTien;
        VF.openDialog(
          `Xác nhận thu tiền mặt – ${h.maHD} (5.4.1 → 5.4.3)`,
          `
            <div class="summary-box" style="margin-bottom:12px">
              <div class="summary-line"><span>Tiền thuê (${bt.soNgayThue} ngày)</span><span class="num">${VF.vnd(bt.tienThue)}</span></div>
              ${bt.phuThuUyTin ? `<div class="summary-line"><span>Phụ thu uy tín</span><span class="num">+${VF.vnd(bt.phuThuUyTin)}</span></div>` : ''}
              ${bt.giamGia ? `<div class="summary-line"><span>Giảm giá Voucher</span><span class="num">-${VF.vnd(bt.giamGia)}</span></div>` : ''}
              ${bt.phiTaiXe ? `<div class="summary-line"><span>Phí tài xế</span><span class="num">+${VF.vnd(bt.phiTaiXe)}</span></div>` : ''}
              <div class="summary-line"><span>Phụ phí (trễ ${bt.soGioTre}h / thiếu NL ${bt.thieuNL}% / hư hỏng)</span><span class="num">+${VF.vnd(bt.phuPhiTreGio + bt.phuPhiNhienLieu + bt.phuPhiHuHong)}</span></div>
              <div class="summary-line total"><span>Tổng tiền hóa đơn</span><span class="num">${VF.vnd(bt.tongTien)}</span></div>
              <div class="summary-line"><span>Tiền cọc đã trừ</span><span class="num">-${VF.vnd(bt.tienCocDaTru)}</span></div>
              <div class="summary-line total" style="color:var(--primary)"><span>Số tiền còn phải thu</span><span class="num">${VF.vnd(bt.soTienPhaiTra)}</span></div>
            </div>
            <div class="form-field">
              <label for="cashReceivedInput">Nhập số tiền thực tế đã nhận (VND) – không điền sẵn mặc định</label>
              <input id="cashReceivedInput" type="number" min="0" placeholder="Nhập đúng ${bt.soTienPhaiTra}">
            </div>
          `,
          `<button type="button" class="btn" data-close-dialog>Hủy</button>
           <button type="button" id="confirmCashPay" class="btn btn-success">Đã nhận đủ tiền & Lập hóa đơn</button>`
        );
        document.getElementById('confirmCashPay').addEventListener('click', () => {
          const val = document.getElementById('cashReceivedInput').value;
          const res = VF.engine.payContractCash(h.maHD, val, activeNV.maNV);
          if (!res.ok) return VF.toast(res.error, 'err');
          VF.closeDialog();
          VF.toast(res.message, 'ok');
          VF.render();
        });
      });
    });
  };

  /* ==================== NHÂN VIÊN: 1.1 & 1.3 QUẢN LÍ XE & TRA CỨU ==================== */
  V.renderStaffVehicles = function (container) {
    const q = (VF.ui.filters.vehQ || '').toLowerCase();
    const stFilter = VF.ui.filters.vehStatus || '';
    const cars = VF.state.d2_xe.filter((x) => {
      const lx = VF.engine.getLoaiXe(x.maLoaiXe);
      if (stFilter && x.trangThai !== stFilter) return false;
      if (q && !(`${x.maXe} ${x.bienSo} ${lx ? lx.tenLoaiXe : ''}`).toLowerCase().includes(q)) return false;
      return true;
    });

    container.innerHTML = `
      <div class="section-header">
        <div>
          <h2>Hồ sơ xe & Tra cứu lịch sử (Nhánh 1.1, 1.3)</h2>
          <p class="section-desc">Cập nhật danh sách xe cụ thể (D2), tra cứu hợp đồng & lịch sử bảo trì để hỗ trợ đối chiếu phạt nguội CSGT.</p>
        </div>
        <button type="button" class="btn btn-primary" id="addCarBtn">${VF.icon('plus', 16)} Thêm xe mới</button>
      </div>

      <div class="card">
        <div class="card-body">
          <div class="filter-bar" style="margin-bottom:0">
            <div class="form-field" style="flex:1;min-width:200px">
              <label for="vehSearch">Tìm mã xe / biển số / dòng xe</label>
              <input id="vehSearch" type="text" placeholder="Ví dụ: 51K-966.66, Vios..." value="${VF.esc(VF.ui.filters.vehQ || '')}">
            </div>
            <div class="form-field" style="width:180px">
              <label for="vehSt">Trạng thái</label>
              <select id="vehSt">
                <option value="">Tất cả</option>
                ${['Sẵn sàng', 'Đang thuê', 'Chờ bảo trì', 'Đang bảo trì'].map((s) => `<option value="${s}" ${stFilter === s ? 'selected' : ''}>${s}</option>`).join('')}
              </select>
            </div>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="table-wrap">
          <table>
            <thead><tr><th>Mã xe / Biển số</th><th>Loại xe</th><th>Màu / Năm</th><th class="num">Số KM</th><th class="num">Pin/NL</th><th>Ô đỗ</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>
            <tbody>
              ${cars.map((x) => {
                const lx = VF.engine.getLoaiXe(x.maLoaiXe);
                return `
                  <tr>
                    <td><strong>${VF.esc(x.bienSo)}</strong><span class="td-sub">${VF.esc(x.maXe)}</span></td>
                    <td>${VF.esc(lx ? lx.tenLoaiXe : x.maLoaiXe)}<span class="td-sub">${VF.esc(lx ? lx.nhienLieu : '')}</span></td>
                    <td>${VF.esc(x.mau)}<span class="td-sub">${x.namSX}</span></td>
                    <td class="num">${x.soKm.toLocaleString('vi-VN')} km</td>
                    <td class="num">${x.mucNhienLieu}%</td>
                    <td><strong>${VF.esc(x.viTriO)}</strong></td>
                    <td>${V.statusBadge(x.trangThai)}</td>
                    <td>
                      <div class="actions-row">
                        <button type="button" class="btn btn-sm" data-car-history="${x.maXe}">Lịch sử</button>
                        <button type="button" class="btn btn-sm" data-edit-car="${x.maXe}">Sửa</button>
                        ${x.trangThai === 'Sẵn sàng' ? `<button type="button" class="btn btn-soft btn-sm" data-req-maint="${x.maXe}">Lập bảo trì</button>` : ''}
                      </div>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    container.querySelector('#vehSearch').addEventListener('input', (e) => { VF.ui.filters.vehQ = e.target.value; VF.render(); });
    container.querySelector('#vehSt').addEventListener('change', (e) => { VF.ui.filters.vehStatus = e.target.value; VF.render(); });
    container.querySelector('#addCarBtn').addEventListener('click', () => openVehicleModal(null));
    container.querySelectorAll('[data-edit-car]').forEach((b) => b.addEventListener('click', () => openVehicleModal(VF.engine.getXe(b.dataset.editCar))));
    container.querySelectorAll('[data-car-history]').forEach((b) => b.addEventListener('click', () => openCarHistoryModal(b.dataset.carHistory)));
    container.querySelectorAll('[data-req-maint]').forEach((b) => {
      b.addEventListener('click', () => {
        const xe = VF.engine.getXe(b.dataset.reqMaint);
        VF.openDialog(
          `Lập yêu cầu bảo trì – ${xe.bienSo} (1.4.1)`,
          `<form id="maintReqForm" class="form-grid">
            <div class="form-field"><label>Lí do bảo trì</label><select name="lyDo"><option value="Định kỳ">Định kỳ</option><option value="Hư hỏng">Hư hỏng</option></select></div>
            <div class="form-field"><label>Số KM hiện tại</label><input type="text" value="${xe.soKm} km" disabled></div>
            <div class="form-field full"><label>Nội dung yêu cầu gửi Bộ phận kỹ thuật</label><textarea name="noiDung" required>Kiểm tra tổng thể hệ thống phanh, lốp và bảo dưỡng định kỳ.</textarea></div>
          </form>`,
          `<button type="button" class="btn" data-close-dialog>Hủy</button>
           <button type="button" id="saveMaintReq" class="btn btn-primary">Gửi BPKT</button>`
        );
        document.getElementById('saveMaintReq').addEventListener('click', () => {
          const fd = new FormData(document.getElementById('maintReqForm'));
          const res = VF.engine.createMaintenanceRequest(xe.maXe, fd.get('lyDo'), fd.get('noiDung'));
          VF.closeDialog();
          VF.toast(res.ok ? `Đã lập phiếu bảo trì ${res.maPhieuBT} gửi BPKT.` : res.error, res.ok ? 'ok' : 'err');
          VF.render();
        });
      });
    });
  };

  function openVehicleModal(xe) {
    VF.openDialog(
      xe ? `Cập nhật xe ${xe.maXe} (1.1)` : 'Thêm xe mới vào D2 (1.1)',
      `<form id="vehForm" class="form-grid">
        <div class="form-field"><label>Biển số *</label><input name="bienSo" type="text" value="${VF.esc(xe ? xe.bienSo : '')}" placeholder="51K-123.45" required></div>
        <div class="form-field"><label>Loại xe *</label>
          <select name="maLoaiXe">${VF.state.d1_loai_xe.map((l) => `<option value="${l.maLoaiXe}" ${xe && xe.maLoaiXe === l.maLoaiXe ? 'selected' : ''}>${VF.esc(l.tenLoaiXe)}</option>`).join('')}</select>
        </div>
        <div class="form-field"><label>Màu sắc</label><input name="mau" type="text" value="${VF.esc(xe ? xe.mau : 'Trắng')}"></div>
        <div class="form-field"><label>Năm sản xuất</label><input name="namSX" type="number" value="${xe ? xe.namSX : 2025}"></div>
        <div class="form-field"><label>Số KM</label><input name="soKm" type="number" value="${xe ? xe.soKm : 0}" min="0"></div>
        <div class="form-field"><label>Pin / Nhiên liệu (%)</label><input name="mucNhienLieu" type="number" value="${xe ? xe.mucNhienLieu : 100}" min="0" max="100"></div>
        <div class="form-field"><label>Vị trí ô đỗ tại BAI01</label><input name="viTriO" type="text" value="${VF.esc(xe ? xe.viTriO : 'A-05')}"></div>
      </form>`,
      `<button type="button" class="btn" data-close-dialog>Hủy</button>
       <button type="button" id="saveVehBtn" class="btn btn-primary">Lưu hồ sơ xe</button>`
    );
    document.getElementById('saveVehBtn').addEventListener('click', () => {
      const data = Object.fromEntries(new FormData(document.getElementById('vehForm')).entries());
      if (xe) data.maXe = xe.maXe;
      const res = VF.engine.saveVehicle(data);
      if (!res.ok) return VF.toast(res.error, 'err');
      VF.closeDialog();
      VF.toast(res.message, 'ok');
      VF.render();
    });
  }

  function openCarHistoryModal(maXe) {
    const xe = VF.engine.getXe(maXe);
    const contracts = VF.state.d9_hop_dong_thue.filter((h) => h.maXe === maXe);
    const maints = VF.state.d3_phieu_bao_tri.filter((b) => b.maXe === maXe);
    VF.openDialog(
      `Trạng thái & Lịch sử xe ${xe.bienSo} (${xe.maXe}) – Process 1.3`,
      `
        <h4 style="margin:0 0 8px">Lịch sử hợp đồng thuê (${contracts.length})</h4>
        ${contracts.length ? `<div class="table-wrap" style="margin-bottom:14px"><table>
          <thead><tr><th>Mã HĐ</th><th>Khách / Hình thức</th><th>Giao – Trả</th><th>Trạng thái</th></tr></thead>
          <tbody>${contracts.map((h) => `<tr><td><strong>${VF.esc(h.maHD)}</strong></td><td>${VF.esc(h.maKH)} • ${VF.esc(h.hinhThucThue)}${h.maTaiXe ? ` (${h.maTaiXe})` : ''}</td><td>${VF.fmtDateTime(h.thoiDiemGiao || h.thoiGianNhanDuKien)} → ${VF.fmtDateTime(h.thoiDiemTra || h.thoiGianTraDuKien)}</td><td>${V.statusBadge(h.trangThai)}</td></tr>`).join('')}</tbody>
        </table></div>` : '<p class="section-desc" style="margin-bottom:14px">Chưa có hợp đồng.</p>'}
        <h4 style="margin:0 0 8px">Lịch sử bảo trì (${maints.length})</h4>
        ${maints.length ? `<div class="table-wrap"><table>
          <thead><tr><th>Mã BT</th><th>Lí do</th><th>Ngày hoàn thành</th><th>Nội dung đã làm</th><th class="num">Chi phí</th></tr></thead>
          <tbody>${maints.map((m) => `<tr><td><strong>${VF.esc(m.maPhieuBT)}</strong></td><td>${VF.esc(m.lyDo)}</td><td>${VF.fmtDateTime(m.ngayHoanThanh)}</td><td>${VF.esc(m.noiDungDaLam || m.noiDungYeuCau)}</td><td class="num">${VF.vnd(m.chiPhi)}</td></tr>`).join('')}</tbody>
        </table></div>` : '<p class="section-desc">Chưa có lịch sử bảo trì.</p>'}
      `,
      `<button type="button" class="btn btn-primary" data-close-dialog>Đóng</button>`
    );
  }

  /* ==================== NHÂN VIÊN: 2.2 & 2.3 KHÁCH HÀNG & PHẠT NGUỘI CSGT ==================== */
  V.renderStaffCustomers = function (container) {
    const activeNV = VF.engine.getNV(VF.ui.activeActorId) || VF.state.d6_nhan_vien[0];
    const q = (VF.ui.filters.custQ || '').toLowerCase();
    const customers = VF.state.d4_khach_hang.filter((k) => !q || (`${k.maKH} ${k.hoTen} ${k.soCCCD} ${k.sdt}`).toLowerCase().includes(q));

    container.innerHTML = `
      <div class="section-header">
        <div>
          <h2>Tra cứu Khách hàng & Ghi nhận Phạt nguội CSGT (Nhánh 2.2, 2.3.1, 3.4.1)</h2>
          <p class="section-desc">Phạt nguội tự động xác định người lái theo hợp đồng D9: tự lái ghi cho Khách hàng, có tài xế chuyển sang Tài xế (BR-18).</p>
        </div>
        <button type="button" class="btn btn-danger" id="openFineBtn">${VF.icon('alert', 16)} Ghi nhận phạt nguội CSGT</button>
      </div>

      <div class="card">
        <div class="card-body">
          <div class="form-field" style="max-width:360px">
            <label for="custSearch">Tra cứu theo Mã KH / Tên / Số CCCD / SĐT</label>
            <input id="custSearch" type="text" placeholder="Nhập để lọc..." value="${VF.esc(VF.ui.filters.custQ || '')}">
          </div>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Mã KH</th><th>Họ tên & Liên hệ</th><th>CCCD / GPLX</th><th>Hạng</th><th class="num">Uy tín</th><th>Trạng thái</th><th>Lịch sử</th></tr></thead>
            <tbody>
              ${customers.map((k) => `
                <tr>
                  <td><strong>${VF.esc(k.maKH)}</strong></td>
                  <td><strong>${VF.esc(k.hoTen)}</strong><span class="td-sub">${VF.esc(k.sdt)} • ${VF.esc(k.email)}</span></td>
                  <td>${VF.esc(k.soCCCD)}<span class="td-sub">GPLX: ${VF.esc(k.soGPLX || 'Chưa có')}</span></td>
                  <td>${V.statusBadge(k.hangKH)}</td>
                  <td class="num"><strong>${k.diemUyTin}/100</strong></td>
                  <td>${V.statusBadge(k.trangThai)}</td>
                  <td><button type="button" class="btn btn-sm" data-cust-hist="${k.maKH}">Xem lịch sử</button></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <div class="card-header"><h3 class="card-title">Danh sách vi phạm đã ghi nhận – D5 (${VF.state.d5_vi_pham.length})</h3></div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Mã VP</th><th>Đối tượng</th><th>Mã HĐ</th><th>Loại vi phạm</th><th>Mô tả</th><th class="num">Tiền / Điểm trừ</th><th>Cách xử lí</th></tr></thead>
            <tbody>
              ${VF.state.d5_vi_pham.map((v) => `
                <tr>
                  <td><strong>${VF.esc(v.maViPham)}</strong><span class="td-sub">${VF.fmtDateTime(v.ngayGhiNhan)}</span></td>
                  <td>${V.statusBadge(v.doiTuong)} <span class="td-sub">${VF.esc(v.maKH || v.maTaiXe)}</span></td>
                  <td><strong>${VF.esc(v.maHD)}</strong></td>
                  <td>${VF.esc(v.loaiViPham)}</td>
                  <td>${VF.esc(v.moTa)}</td>
                  <td class="num">${VF.vnd(v.soTien)}<span class="td-sub" style="color:var(--danger-text)">-${v.diemTru}đ</span></td>
                  <td>${VF.esc(v.cachXuLy)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    container.querySelector('#custSearch').addEventListener('input', (e) => { VF.ui.filters.custQ = e.target.value; VF.render(); });
    container.querySelectorAll('[data-cust-hist]').forEach((b) => {
      b.addEventListener('click', () => {
        const k = VF.engine.getKH(b.dataset.custHist);
        const hds = VF.state.d9_hop_dong_thue.filter((h) => h.maKH === k.maKH);
        const vps = VF.state.d5_vi_pham.filter((v) => v.maKH === k.maKH);
        VF.openDialog(
          `Lịch sử thuê & vi phạm – ${k.hoTen} (${k.maKH})`,
          `<p style="margin-top:0">Điểm uy tín: <strong>${k.diemUyTin}/100</strong> • Hạng: ${V.statusBadge(k.hangKH)} • ${V.statusBadge(k.trangThai)}</p>
           <h4 style="margin:10px 0 6px">Hợp đồng (${hds.length})</h4>
           ${hds.length ? `<div class="table-wrap" style="margin-bottom:12px"><table><thead><tr><th>Mã HĐ</th><th>Xe</th><th>Hình thức</th><th>Trạng thái</th></tr></thead><tbody>${hds.map((h) => `<tr><td>${h.maHD}</td><td>${h.bienSo}</td><td>${h.hinhThucThue}</td><td>${V.statusBadge(h.trangThai)}</td></tr>`).join('')}</tbody></table></div>` : '<p class="section-desc">Chưa có hợp đồng.</p>'}
           <h4 style="margin:10px 0 6px">Vi phạm (${vps.length})</h4>
           ${vps.length ? `<div class="table-wrap"><table><thead><tr><th>Mã VP</th><th>Loại</th><th>Mô tả</th><th>Trừ điểm</th></tr></thead><tbody>${vps.map((v) => `<tr><td>${v.maViPham}</td><td>${v.loaiViPham}</td><td>${VF.esc(v.moTa)}</td><td>-${v.diemTru}đ</td></tr>`).join('')}</tbody></table></div>` : '<p class="section-desc">Không có vi phạm.</p>'}`,
          `<button type="button" class="btn btn-primary" data-close-dialog>Đóng</button>`
        );
      });
    });

    container.querySelector('#openFineBtn').addEventListener('click', () => {
      VF.openDialog(
        'Ghi nhận thông báo phạt nguội CSGT (2.3.1 → 2.3.2 / 3.4.1)',
        `<form id="fineForm" class="form-grid">
          <div class="form-field full"><label>Chọn hợp đồng liên quan (D9) *</label>
            <select name="maHD">
              ${VF.state.d9_hop_dong_thue.map((h) => `<option value="${h.maHD}">${h.maHD} – Xe ${h.bienSo} – ${h.hinhThucThue} (${h.hinhThucThue === 'Tự lái' ? `KH: ${h.maKH}` : `TX: ${h.maTaiXe}`})</option>`).join('')}
            </select>
          </div>
          <div class="form-field"><label>Số thông báo phạt *</label><input name="soThongBao" type="text" placeholder="TB-CSGT-2026-089" required></div>
          <div class="form-field"><label>Mức phạt (VND) *</label><input name="mucPhat" type="number" value="1200000" min="100000" required></div>
          <div class="form-field"><label>Thời điểm vi phạm</label><input name="thoiDiemViPham" type="datetime-local" value="${VF.nowIso()}"></div>
          <div class="form-field"><label>Nơi vi phạm</label><input name="noiViPham" type="text" placeholder="Xa lộ Hà Nội, TP. Thủ Đức"></div>
          <div class="form-field full"><label>Lỗi vi phạm *</label><input name="loiViPham" type="text" placeholder="Chạy quá tốc độ quy định 10–20 km/h" required></div>
          <div class="form-field full"><label>Cơ quan ra thông báo</label><input name="coQuanRaThongBao" type="text" value="Phòng CSGT Đường bộ – Công an TP.HCM"></div>
          <div class="form-field full"><div class="alert-box alert-info" style="margin:0;font-size:12.5px">BR-15 & BR-18: Mức phạt &lt; 1 triệu trừ 10đ, ≥ 1 triệu trừ 20đ. Người vi phạm tự nộp cơ quan CSGT, không cộng vào hóa đơn thuê.</div></div>
        </form>`,
        `<button type="button" class="btn" data-close-dialog>Hủy</button>
         <button type="button" id="saveFineBtn" class="btn btn-danger">Ghi nhận phạt nguội</button>`
      );
      document.getElementById('saveFineBtn').addEventListener('click', () => {
        const data = Object.fromEntries(new FormData(document.getElementById('fineForm')).entries());
        data.maNVNhap = activeNV.maNV;
        const res = VF.engine.recordTrafficFine(data);
        if (!res.ok) return VF.toast(res.error, 'err');
        VF.closeDialog();
        VF.toast(res.message, 'ok');
        VF.render();
      });
    });
  };

  /* ==================== NHÂN VIÊN: 6.0 BÃI ĐỖ DUY NHẤT ==================== */
  V.renderStaffParking = function (container) {
    const filterSt = VF.ui.filters.parkSt || '';
    const info = VF.engine.getParkingStatus(filterSt);

    container.innerHTML = `
      <div class="section-header">
        <div>
          <h2>Quản lí Bãi đỗ xe thuê duy nhất (Nhánh 6.0 – D11)</h2>
          <p class="section-desc">BR-26: Hệ thống quản lí 1 bãi đỗ duy nhất (BAI01); số chỗ trống = Sức chứa − Số xe không ở trạng thái Đang thuê.</p>
        </div>
        <button type="button" class="btn btn-soft" id="editParkBtn">Cập nhật thông tin bãi (6.1)</button>
      </div>

      ${info.dayBai ? '<div class="alert-box alert-danger"><strong>Cảnh báo bãi đầy:</strong> Số xe đang đỗ đã đạt hoặc vượt sức chứa khai báo!</div>' : ''}

      <div class="kpi-grid">
        <div class="kpi-card"><div class="kpi-label">Tên bãi đỗ (D11)</div><div class="kpi-value" style="font-size:15px">${VF.esc(info.bai.tenBai)}</div><div class="kpi-sub">${VF.esc(info.bai.diaChi)}</div></div>
        <div class="kpi-card"><div class="kpi-label">Sức chứa tối đa</div><div class="kpi-value">${info.bai.sucChua} ô</div><div class="kpi-sub">Trạm sạc xe điện: <strong>${VF.esc(info.bai.tramSac)}</strong></div></div>
        <div class="kpi-card"><div class="kpi-label">Số xe đang đỗ tại bãi</div><div class="kpi-value">${info.soXeDangDo} xe</div><div class="kpi-sub">Gồm Sẵn sàng & Bảo trì</div></div>
        <div class="kpi-card"><div class="kpi-label">Số chỗ trống</div><div class="kpi-value" style="color:var(--primary)">${info.soChoTrong} ô</div><div class="kpi-sub">Xe đang ngoài bãi (Đang thuê): ${VF.state.d2_xe.length - info.soXeDangDo}</div></div>
      </div>

      <div class="card">
        <div class="card-header">
          <h3 class="card-title">Sơ đồ trạng thái xe trong bãi (6.2)</h3>
          <select id="parkStFilter" style="width:180px">
            <option value="">Tất cả trạng thái</option>
            ${['Sẵn sàng', 'Đang thuê', 'Chờ bảo trì', 'Đang bảo trì'].map((s) => `<option value="${s}" ${filterSt === s ? 'selected' : ''}>${s}</option>`).join('')}
          </select>
        </div>
        <div class="card-body">
          <div class="slot-grid">
            ${info.cars.map((x) => {
              const lx = VF.engine.getLoaiXe(x.maLoaiXe);
              const isOut = x.trangThai === 'Đang thuê';
              return `
                <div class="slot-card ${isOut ? 'out' : ''}">
                  <div class="slot-code">Ô ${VF.esc(x.viTriO)} • ${VF.esc(x.maXe)}</div>
                  <div class="slot-plate">${VF.esc(x.bienSo)}</div>
                  <div style="font-size:12px;color:var(--text-secondary);margin-bottom:6px">${VF.esc(lx ? lx.tenLoaiXe : '')}</div>
                  ${V.statusBadge(x.trangThai)}
                </div>
              `;
            }).join('')}
          </div>
        </div>
      </div>
    `;

    container.querySelector('#parkStFilter').addEventListener('change', (e) => { VF.ui.filters.parkSt = e.target.value; VF.render(); });
    container.querySelector('#editParkBtn').addEventListener('click', () => {
      VF.openDialog(
        'Cập nhật thông tin bãi đỗ BAI01 (6.1)',
        `<form id="parkForm" class="form-grid">
          <div class="form-field full"><label>Tên bãi đỗ *</label><input name="tenBai" type="text" value="${VF.esc(info.bai.tenBai)}" required></div>
          <div class="form-field full"><label>Địa chỉ *</label><input name="diaChi" type="text" value="${VF.esc(info.bai.diaChi)}" required></div>
          <div class="form-field"><label>Sức chứa (số ô) *</label><input name="sucChua" type="number" value="${info.bai.sucChua}" min="1" required></div>
          <div class="form-field"><label>Trạm sạc xe điện</label><select name="tramSac"><option value="Có" ${info.bai.tramSac === 'Có' ? 'selected' : ''}>Có</option><option value="Không" ${info.bai.tramSac === 'Không' ? 'selected' : ''}>Không</option></select></div>
        </form>`,
        `<button type="button" class="btn" data-close-dialog>Hủy</button>
         <button type="button" id="saveParkBtn" class="btn btn-primary">Lưu</button>`
      );
      document.getElementById('saveParkBtn').addEventListener('click', () => {
        const res = VF.engine.updateParkingLot(Object.fromEntries(new FormData(document.getElementById('parkForm')).entries()));
        if (!res.ok) return VF.toast(res.error, 'err');
        VF.closeDialog();
        VF.toast(res.message, 'ok');
        VF.render();
      });
    });
  };

  /* ==================== NHÂN VIÊN: 4.2 CHẤM CÔNG ==================== */
  V.renderStaffAttendance = function (container) {
    const nv = VF.engine.getNV(VF.ui.activeActorId) || VF.state.d6_nhan_vien[0];
    const today = VF.todayStr();
    const shiftToday = VF.state.d14_phan_ca.find((c) => c.maNV === nv.maNV && c.ngayLam === today);
    const attToday = VF.state.d7_cham_cong.find((c) => c.maNV === nv.maNV && c.ngayLam === today);
    const logs = VF.state.d7_cham_cong.filter((c) => c.maNV === nv.maNV).sort((a, b) => b.ngayLam.localeCompare(a.ngayLam));
    const lates = VF.state.d15_di_tre.filter((d) => d.maNV === nv.maNV);
    const nowTime = VF.nowIso().slice(11, 16);

    container.innerHTML = `
      <div class="section-header">
        <div>
          <h2>Chấm công & Lịch ca làm của ${VF.esc(nv.hoTen)} (Nhánh 4.2)</h2>
          <p class="section-desc">Vào ca muộn hơn giờ quy định (D14) sẽ tự động ghi nhận lần đi trễ vào D15 và gửi thông báo Quản lí (BR-24).</p>
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="card-header"><h3 class="card-title">Chấm công hôm nay (${VF.fmtDateTime(today)})</h3></div>
          <div class="card-body">
            <div class="summary-box" style="margin-bottom:12px">
              <div class="summary-line"><span>Ca phân hôm nay (D14)</span><strong>${shiftToday ? `${shiftToday.gioVaoQuyDinh} – ${shiftToday.gioRaQuyDinh}` : 'Chưa phân ca'}</strong></div>
              <div class="summary-line"><span>Giờ vào thực tế (D7)</span><strong>${attToday && attToday.gioVaoThucTe ? attToday.gioVaoThucTe : 'Chưa chấm'}</strong></div>
              <div class="summary-line"><span>Giờ ra thực tế (D7)</span><strong>${attToday && attToday.gioRaThucTe ? attToday.gioRaThucTe : 'Chưa chấm'}</strong></div>
            </div>
            <div class="form-grid" style="margin-bottom:10px">
              <div class="form-field"><label for="attTimeInput">Chọn giờ chấm công (có thể chỉnh giờ để test đi trễ)</label><input id="attTimeInput" type="time" value="${nowTime}"></div>
              <div class="form-field" style="justify-content:flex-end">
                <div class="actions-row">
                  <button type="button" id="checkInBtn" class="btn btn-primary">Chấm giờ vào ca</button>
                  <button type="button" id="checkOutBtn" class="btn btn-success">Chấm giờ ra ca</button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-header"><h3 class="card-title">Lịch sử đi trễ & xử lí – D15 (${lates.length})</h3></div>
          <div class="table-wrap">
            ${lates.length ? `<table>
              <thead><tr><th>Ngày</th><th>Quy định / Thực tế</th><th class="num">Trễ</th><th>Trạng thái / Kết quả</th></tr></thead>
              <tbody>${lates.map((d) => `<tr><td>${VF.fmtDateTime(d.ngayLam)}</td><td>${d.gioVaoQuyDinh} / ${d.gioVaoThucTe}</td><td class="num">${d.soPhutTre}p</td><td>${V.statusBadge(d.trangThai)} ${d.ketQuaXuLy ? `<span class="td-sub">${VF.esc(d.ketQuaXuLy)}${d.lanThu ? ` (Lần ${d.lanThu})` : ''}</span>` : ''}</td></tr>`).join('')}</tbody>
            </table>` : '<div class="empty-state">Chưa ghi nhận lần đi trễ nào.</div>'}
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header"><h3 class="card-title">Bảng chấm công đã ghi – D7 (${logs.length})</h3></div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Ngày làm</th><th>Giờ vào</th><th>Giờ ra</th><th class="num">Số giờ làm</th><th class="num">Đi trễ</th></tr></thead>
            <tbody>
              ${logs.map((l) => `<tr><td>${VF.fmtDateTime(l.ngayLam)}</td><td>${l.gioVaoThucTe || '—'}</td><td>${l.gioRaThucTe || '—'}</td><td class="num"><strong>${l.soGioLam}h</strong></td><td class="num">${l.soPhutTre > 0 ? `<span style="color:var(--danger-text)">${l.soPhutTre} phút</span>` : 'Đúng giờ'}</td></tr>`).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    container.querySelector('#checkInBtn').addEventListener('click', () => {
      const res = VF.engine.recordAttendance(nv.maNV, today, 'in', document.getElementById('attTimeInput').value);
      VF.toast(res.ok ? res.message : res.error, res.ok ? 'ok' : 'err');
      VF.render();
    });
    container.querySelector('#checkOutBtn').addEventListener('click', () => {
      const res = VF.engine.recordAttendance(nv.maNV, today, 'out', document.getElementById('attTimeInput').value);
      VF.toast(res.ok ? res.message : res.error, res.ok ? 'ok' : 'err');
      VF.render();
    });
  };

  /* ==================== TÀI XẾ: 3.2.2 LỊCH CHẠY, TIỀN CÔNG & VI PHẠM ==================== */
  V.renderDriverPortal = function (container) {
    const tx = VF.engine.getTX(VF.ui.activeActorId) || VF.state.d12_tai_xe[0];
    const assigned = VF.state.d8_phieu_dat_xe.filter((p) => p.maTaiXe === tx.maTaiXe);
    const payroll = VF.engine.calcDriverPayroll('', '').find((r) => r.maTaiXe === tx.maTaiXe);
    const violations = VF.state.d5_vi_pham.filter((v) => v.maTaiXe === tx.maTaiXe);

    container.innerHTML = `
      <div class="section-header">
        <div>
          <h2>Cổng Tài xế – ${VF.esc(tx.hoTen)} (${tx.maTaiXe})</h2>
          <p class="section-desc">Phản hồi phân công chuyến (3.2.2), theo dõi điểm uy tín, hệ số tiền công (BR-21) và thông báo vi phạm.</p>
        </div>
      </div>

      <div class="kpi-grid">
        <div class="kpi-card"><div class="kpi-label">Trạng thái & GPLX</div><div class="kpi-value" style="font-size:17px">${V.statusBadge(tx.trangThai)}</div><div class="kpi-sub">Hạng ${VF.esc(tx.hangGPLX)} • ${VF.esc(tx.soGPLX)}</div></div>
        <div class="kpi-card"><div class="kpi-label">Điểm uy tín / Hệ số công</div><div class="kpi-value">${tx.diemUyTin}/100</div><div class="kpi-sub">Hệ số BR-21: <strong>×${VF.engine.getDriverCoeff(tx.diemUyTin)}</strong></div></div>
        <div class="kpi-card"><div class="kpi-label">Đơn giá công / ngày</div><div class="kpi-value">${VF.vnd(tx.donGiaCongNgay)}</div><div class="kpi-sub">Tổng chuyến hoàn tất: ${payroll ? payroll.soChuyen : 0}</div></div>
        <div class="kpi-card"><div class="kpi-label">Tiền công lũy kế các chuyến xong</div><div class="kpi-value" style="color:var(--primary)">${VF.vnd(payroll ? payroll.tienCong : 0)}</div><div class="kpi-sub">Tổng ngày chạy: ${payroll ? payroll.tongNgayChay : 0} ngày</div></div>
      </div>

      <div class="card">
        <div class="card-header"><h3 class="card-title">Lịch chạy được phân công (3.2.2)</h3></div>
        <div class="table-wrap">
          ${assigned.length ? `<table>
            <thead><tr><th>Mã đặt xe</th><th>Khách hàng & SĐT</th><th>Xe</th><th>Giờ đón & Điểm đón</th><th>Phân công</th><th>Phản hồi</th></tr></thead>
            <tbody>
              ${assigned.map((p) => {
                const kh = VF.engine.getKH(p.maKH);
                return `
                  <tr>
                    <td><strong>${VF.esc(p.maDatXe)}</strong><span class="td-sub">${V.statusBadge(p.trangThai)}</span></td>
                    <td><strong>${VF.esc(kh ? kh.hoTen : p.maKH)}</strong><span class="td-sub">${VF.esc(kh ? kh.sdt : '')}</span></td>
                    <td>${VF.esc(p.bienSo)}</td>
                    <td><strong>${VF.fmtDateTime(p.thoiGianNhan)}</strong><span class="td-sub">${VF.esc(p.diemDon)}</span></td>
                    <td>${V.statusBadge(p.trangThaiPhanCong)}</td>
                    <td>
                      ${p.trangThaiPhanCong === 'Chờ xác nhận' ? `
                        <div class="actions-row">
                          <button type="button" class="btn btn-success btn-sm" data-tx-accept="${p.maDatXe}">Nhận chuyến</button>
                          <button type="button" class="btn btn-danger btn-sm" data-tx-reject="${p.maDatXe}">Từ chối</button>
                        </div>
                      ` : '<span class="td-sub">Đã xử lí</span>'}
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>` : '<div class="empty-state">Hiện chưa có lịch chạy nào được phân công cho tài xế này.</div>'}
        </div>
      </div>

      <div class="card">
        <div class="card-header"><h3 class="card-title">Thông báo vi phạm phạt nguội của tài xế (${violations.length})</h3></div>
        <div class="table-wrap">
          ${violations.length ? `<table>
            <thead><tr><th>Mã VP</th><th>Ngày</th><th>Mã HĐ</th><th>Mô tả lỗi</th><th class="num">Mức phạt / Trừ điểm</th><th>Cách xử lí</th></tr></thead>
            <tbody>${violations.map((v) => `<tr><td>${v.maViPham}</td><td>${VF.fmtDateTime(v.ngayGhiNhan)}</td><td>${v.maHD}</td><td>${VF.esc(v.moTa)}</td><td class="num">${VF.vnd(v.soTien)} (-${v.diemTru}đ)</td><td>${VF.esc(v.cachXuLy)}</td></tr>`).join('')}</tbody>
          </table>` : '<div class="empty-state">Chưa ghi nhận vi phạm nào.</div>'}
        </div>
      </div>
    `;

    container.querySelectorAll('[data-tx-accept]').forEach((b) => {
      b.addEventListener('click', () => {
        const res = VF.engine.driverRespondAssignment(b.dataset.txAccept, tx.maTaiXe, true);
        VF.toast(res.ok ? res.message : res.error, res.ok ? 'ok' : 'err');
        VF.render();
      });
    });
    container.querySelectorAll('[data-tx-reject]').forEach((b) => {
      b.addEventListener('click', () => {
        const reason = global.prompt('Nhập lí do từ chối chuyến (tùy chọn):', 'Bận việc gia đình');
        if (reason === null) return;
        const res = VF.engine.driverRespondAssignment(b.dataset.txReject, tx.maTaiXe, false, reason);
        VF.toast(res.ok ? res.message : res.error, res.ok ? 'warn' : 'err');
        VF.render();
      });
    });
  };

  /* ==================== BỘ PHẬN KỸ THUẬT (BPKT – 1.4.2) ==================== */
  V.renderTechPortal = function (container) {
    const openList = VF.state.d3_phieu_bao_tri.filter((b) => b.trangThai === 'Đang mở');
    const doneList = VF.state.d3_phieu_bao_tri.filter((b) => b.trangThai === 'Hoàn tất');

    container.innerHTML = `
      <div class="section-header">
        <div>
          <h2>Cổng Bộ phận kỹ thuật – Cập nhật kết quả bảo trì (Process 1.4.2)</h2>
          <p class="section-desc">Tác nhân ngoài thực hiện bảo trì thực tế rồi gửi kết quả hoàn thành vào D3 và chuyển trạng thái xe D2 về Sẵn sàng.</p>
        </div>
      </div>

      <div class="card">
        <div class="card-header"><h3 class="card-title">Yêu cầu bảo trì đang mở (${openList.length})</h3></div>
        <div class="table-wrap">
          ${openList.length ? `<table>
            <thead><tr><th>Mã BT</th><th>Xe</th><th>Lí do</th><th>Ngày lập</th><th>Nội dung yêu cầu</th><th>Thao tác</th></tr></thead>
            <tbody>
              ${openList.map((b) => {
                const xe = VF.engine.getXe(b.maXe);
                return `
                  <tr>
                    <td><strong>${VF.esc(b.maPhieuBT)}</strong></td>
                    <td><strong>${VF.esc(xe ? xe.bienSo : b.maXe)}</strong><span class="td-sub">${b.maXe}</span></td>
                    <td>${V.statusBadge(b.lyDo)}</td>
                    <td>${VF.fmtDateTime(b.ngayLap)}</td>
                    <td>${VF.esc(b.noiDungYeuCau)}</td>
                    <td><button type="button" class="btn btn-primary btn-sm" data-complete-bt="${b.maPhieuBT}">Nhập kết quả hoàn tất</button></td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>` : '<div class="empty-state">Không có yêu cầu bảo trì nào đang mở.</div>'}
        </div>
      </div>

      <div class="card">
        <div class="card-header"><h3 class="card-title">Phiếu bảo trì đã hoàn tất (${doneList.length})</h3></div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Mã BT</th><th>Xe</th><th>Lí do</th><th>Ngày hoàn thành</th><th>Nội dung đã làm</th><th class="num">Chi phí</th></tr></thead>
            <tbody>
              ${doneList.map((b) => {
                const xe = VF.engine.getXe(b.maXe);
                return `<tr><td><strong>${VF.esc(b.maPhieuBT)}</strong></td><td>${VF.esc(xe ? xe.bienSo : b.maXe)}</td><td>${VF.esc(b.lyDo)}</td><td>${VF.fmtDateTime(b.ngayHoanThanh)}</td><td>${VF.esc(b.noiDungDaLam)}</td><td class="num"><strong>${VF.vnd(b.chiPhi)}</strong></td></tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    container.querySelectorAll('[data-complete-bt]').forEach((b) => {
      b.addEventListener('click', () => {
        const bt = VF.state.d3_phieu_bao_tri.find((x) => x.maPhieuBT === b.dataset.completeBt);
        VF.openDialog(
          `Gửi kết quả bảo trì – ${bt.maPhieuBT} (1.4.2)`,
          `<form id="btDoneForm" class="form-grid">
            <div class="form-field"><label>Ngày hoàn thành</label><input name="ngayHoanThanh" type="date" value="${VF.todayStr()}" required></div>
            <div class="form-field"><label>Chi phí bảo trì (VND)</label><input name="chiPhi" type="number" value="1500000" min="0" required></div>
            <div class="form-field full"><label>Nội dung đã thực hiện *</label><textarea name="noiDungDaLam" required>Đã sơn dặm cản trước, thay cảm biến lùi và kiểm tra an toàn vận hành.</textarea></div>
          </form>`,
          `<button type="button" class="btn" data-close-dialog>Hủy</button>
           <button type="button" id="saveBtDone" class="btn btn-success">Hoàn tất & Trả xe Sẵn sàng</button>`
        );
        document.getElementById('saveBtDone').addEventListener('click', () => {
          const fd = new FormData(document.getElementById('btDoneForm'));
          const res = VF.engine.completeMaintenance(bt.maPhieuBT, fd.get('ngayHoanThanh'), fd.get('noiDungDaLam'), fd.get('chiPhi'));
          if (!res.ok) return VF.toast(res.error, 'err');
          VF.closeDialog();
          VF.toast(res.message, 'ok');
          VF.render();
        });
      });
    });
  };

  /* ==================== CỔNG THANH TOÁN MÔ PHỎNG (3 CẶP LUỒNG DFD) ==================== */
  V.renderGatewayPortal = function (container) {
    const reqs = VF.state.payment_requests;
    container.innerHTML = `
      <div class="section-header">
        <div>
          <h2>Mô phỏng Cổng thanh toán (Tác nhân ngoài CTT)</h2>
          <p class="section-desc">Quản lí đủ 3 cặp yêu cầu – kết quả tách biệt trên DFD: (1) Tiền cọc, (2) Hoàn tiền cọc, (3) Thanh toán hóa đơn.</p>
        </div>
      </div>

      <div class="card">
        <div class="table-wrap">
          ${reqs.length ? `<table>
            <thead><tr><th>Mã YC</th><th>Cặp luồng DFD</th><th>Tham chiếu</th><th class="num">Số tiền</th><th>Phương thức</th><th>Trạng thái</th><th>Trả kết quả về hệ thống</th></tr></thead>
            <tbody>
              ${reqs.map((r) => `
                <tr>
                  <td><strong>${VF.esc(r.id)}</strong><span class="td-sub">${VF.fmtDateTime(r.createdAt)}</span></td>
                  <td>${r.kind === 'DEPOSIT' ? '1. Thanh toán tiền cọc' : r.kind === 'REFUND' ? '2. Hoàn tiền cọc' : '3. Thanh toán hóa đơn'}</td>
                  <td><strong>${VF.esc(r.refCode)}</strong>${r.reason ? `<span class="td-sub">${VF.esc(r.reason)}</span>` : ''}</td>
                  <td class="num"><strong>${VF.vnd(r.amount)}</strong></td>
                  <td>${VF.esc(r.method)}</td>
                  <td>${V.statusBadge(r.status)}</td>
                  <td>
                    ${r.kind === 'REFUND' && r.status === 'Chờ cổng xử lí' ? `
                      <div class="actions-row">
                        <button type="button" class="btn btn-success btn-sm" data-ref-ok="${r.id}">Hoàn cọc thành công</button>
                        <button type="button" class="btn btn-danger btn-sm" data-ref-fail="${r.id}">Hoàn cọc thất bại</button>
                      </div>
                    ` : (r.status === 'Chờ thanh toán' || r.status === 'Chờ đối soát QR') ? `
                      <button type="button" class="btn btn-primary btn-sm" data-open-gw="${r.id}">Mở cổng xử lí</button>
                    ` : `<span class="td-sub">${VF.esc(r.maGiaoDich || r.maGiaoDichHoan || 'Đã kết thúc')}</span>`}
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>` : '<div class="empty-state">Chưa có giao dịch cổng thanh toán mới. Hãy đặt xe, hủy sớm hoặc thanh toán hóa đơn để phát sinh yêu cầu tại đây.</div>'}
        </div>
      </div>
    `;

    container.querySelectorAll('[data-open-gw]').forEach((b) => b.addEventListener('click', () => V.openGatewayModal(b.dataset.openGw)));
    container.querySelectorAll('[data-ref-ok]').forEach((b) => {
      b.addEventListener('click', () => {
        const res = VF.engine.resolveRefundPayment(b.dataset.refOk, true);
        VF.toast(res.ok ? res.message : res.error, res.ok ? 'ok' : 'err');
        VF.render();
      });
    });
    container.querySelectorAll('[data-ref-fail]').forEach((b) => {
      b.addEventListener('click', () => {
        const res = VF.engine.resolveRefundPayment(b.dataset.refFail, false, 'Lỗi kết nối ngân hàng đích');
        VF.toast(res.ok ? res.message : res.error, 'warn');
        VF.render();
      });
    });
  };
})(window);
