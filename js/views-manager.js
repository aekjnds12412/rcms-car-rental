/* VeloFleet - Manager Views (Reports 7.1-7.3, Pricing 1.2, Drivers 3.1/3.3, Staff 4.1/4.3/4.4/4.5, Batch Jobs & D1-D15 Explorer) */
(function (global) {
  'use strict';
  const VF = (global.VF = global.VF || {});
  const V = (VF.views = VF.views || {});

  function defaultRange() {
    const end = new Date();
    const start = new Date();
    start.setDate(start.getDate() - 30);
    return {
      from: VF.ui.filters.repFrom || start.toISOString().slice(0, 10),
      to: VF.ui.filters.repTo || end.toISOString().slice(0, 10)
    };
  }

  /* ==================== 7.0 BÁO CÁO & THỐNG KÊ ==================== */
  V.renderManagerReports = function (container) {
    const range = defaultRange();
    const rev = VF.engine.getRevenueReport(range.from, range.to);
    const util = VF.engine.getUtilizationReport(range.from, range.to);
    const maint = VF.engine.getMaintenanceReport(range.from, range.to);

    const maxRev = Math.max(1, ...rev.byDate.map((d) => d[1]));

    /* Build visual analytics datasets for projector-ready charts */
    const modelRevenueMap = {};
    VF.state.d1_loai_xe.forEach((lx) => {
      modelRevenueMap[lx.maLoaiXe] = { name: lx.tenLoaiXe, fuel: lx.nhienLieu, paid: 0, booked: 0, trips: 0 };
    });
    VF.state.d10_hoa_don.forEach((hd) => {
      const contract = VF.state.d9_hop_dong_thue.find((c) => c.maHopDong === hd.maHopDong);
      const xe = contract ? VF.engine.getXe(contract.maXe) : null;
      if (xe && modelRevenueMap[xe.maLoaiXe]) {
        modelRevenueMap[xe.maLoaiXe].paid += Number(hd.tongTien || 0);
      }
    });
    VF.state.d8_phieu_dat_xe.forEach((p) => {
      if (modelRevenueMap[p.maLoaiXe] && p.trangThai !== 'Đã hủy') {
        modelRevenueMap[p.maLoaiXe].booked += Number(p.tienThueDuKien || 0);
        modelRevenueMap[p.maLoaiXe].trips += 1;
      }
    });
    const topModels = Object.values(modelRevenueMap)
      .filter((m) => m.paid > 0 || m.booked > 0)
      .sort((a, b) => (b.paid + b.booked) - (a.paid + a.booked))
      .slice(0, 6);
    const maxModelVal = Math.max(1, ...topModels.map((m) => Math.max(m.paid, m.booked)));

    const totalCap = VF.state.d11_bai_do.sucChua || 28;
    const readyCarsCnt = VF.state.d2_xe.filter((x) => x.trangThai === 'Sẵn sàng').length;
    const rentedCarsCnt = VF.state.d2_xe.filter((x) => x.trangThai === 'Đang thuê').length;
    const maintCarsCnt = VF.state.d2_xe.filter((x) => x.trangThai === 'Đang bảo trì').length;
    const inLotCnt = readyCarsCnt + maintCarsCnt;
    const emptySlotsCnt = Math.max(0, totalCap - inLotCnt);
    const lotFillPct = Math.round((inLotCnt / totalCap) * 100);

    const evCount = VF.state.d2_xe.filter((x) => {
      const lx = VF.engine.getLoaiXe(x.maLoaiXe);
      return lx && lx.nhienLieu === 'Điện';
    }).length;
    const gasCount = VF.state.d2_xe.length - evCount;
    const seat5Count = VF.state.d2_xe.filter((x) => {
      const lx = VF.engine.getLoaiXe(x.maLoaiXe);
      return lx && lx.soCho <= 5;
    }).length;
    const seat7Count = VF.state.d2_xe.length - seat5Count;

    /* SVG Donut geometry (r=54, C=339.29) */
    const C = 2 * Math.PI * 54;
    const segs = [
      { label: 'Xe sẵn sàng tại bãi', count: readyCarsCnt, color: '#16A34A' },
      { label: 'Xe đang cho thuê', count: rentedCarsCnt, color: '#B31C25' },
      { label: 'Xe đang bảo trì', count: maintCarsCnt, color: '#D97706' },
      { label: 'Ô trống còn lại', count: emptySlotsCnt, color: '#CBD5E1' }
    ];
    let offsetAcc = 0;
    const donutCircles = segs.map((s) => {
      const len = (s.count / totalCap) * C;
      const circle = `<circle cx="70" cy="70" r="54" fill="none" stroke="${s.color}" stroke-width="18" stroke-dasharray="${len.toFixed(2)} ${(C - len).toFixed(2)}" stroke-dashoffset="${(-offsetAcc).toFixed(2)}" transform="rotate(-90 70 70)"/>`;
      offsetAcc += len;
      return circle;
    }).join('');

    container.innerHTML = `
      <div class="section-header">
        <div>
          <h2>Báo cáo & Thống kê điều hành (Nhánh 7.0)</h2>
          <p class="section-desc">Theo dõi doanh thu, cơ cấu đội xe, tỷ lệ lấp đầy bãi BAI01 và hiệu suất khai thác theo thời gian thực.</p>
        </div>
      </div>

      <div class="card">
        <div class="card-body">
          <div class="filter-bar" style="margin-bottom:0">
            <div class="form-field" style="width:180px"><label for="repFrom">Từ ngày</label><input id="repFrom" type="date" value="${range.from}"></div>
            <div class="form-field" style="width:180px"><label for="repTo">Đến ngày</label><input id="repTo" type="date" value="${range.to}"></div>
            <button type="button" id="repApply" class="btn btn-primary">Lọc báo cáo</button>
          </div>
        </div>
      </div>

      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">Tổng doanh thu trong kỳ (7.1)</div>
          <div class="kpi-value" style="color:var(--primary)">${VF.vnd(rev.tongDoanhThu)}</div>
          <div class="kpi-sub">Hóa đơn: ${VF.vnd(rev.tongHoaDon)} • Cọc mất: ${VF.vnd(rev.tongCocMat)}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Hóa đơn / Cọc mất hợp lệ</div>
          <div class="kpi-value">${rev.soHoaDon} / ${rev.soCocMat}</div>
          <div class="kpi-sub">Phụ phí: ${VF.vnd(rev.tongPhuPhi)} • Giảm VIP: -${VF.vnd(rev.tongGiamGia)}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Chi phí bảo trì trong kỳ (7.3)</div>
          <div class="kpi-value">${VF.vnd(maint.tongChiPhi)}</div>
          <div class="kpi-sub">Tổng số phiếu bảo trì: ${maint.records.length}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Đội xe sẵn sàng / tổng</div>
          <div class="kpi-value">${readyCarsCnt} / ${VF.state.d2_xe.length}</div>
          <div class="kpi-sub">Đang cho thuê: ${rentedCarsCnt} xe • Bảo trì: ${maintCarsCnt} xe</div>
        </div>
      </div>

      <!-- Visual Charts Row for Executive Presentation -->
      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">Biểu đồ Doanh thu &amp; Giá trị đặt theo dòng xe</h3>
            <div class="chart-legend-inline">
              <span><i style="background:#B31C25"></i>Đã thu (Hóa đơn)</span>
              <span><i style="background:#F59E0B"></i>Đơn đặt dự kiến</span>
            </div>
          </div>
          <div class="card-body">
            ${topModels.length ? `
              <div class="chart-bar-list">
                ${topModels.map((m) => `
                  <div class="chart-bar-item">
                    <div class="chart-bar-head">
                      <strong>${VF.esc(m.name)}</strong>
                      <span class="num">${m.trips} lượt • Thực thu: <strong style="color:#B31C25">${VF.vnd(m.paid)}</strong></span>
                    </div>
                    <div class="chart-dual-track">
                      <div class="chart-track-row">
                        <div class="chart-fill-paid" style="width:${m.paid > 0 ? Math.max(6, Math.round((m.paid / maxModelVal) * 100)) : 0}%"></div>
                      </div>
                      <div class="chart-track-row">
                        <div class="chart-fill-booked" style="width:${m.booked > 0 ? Math.max(6, Math.round((m.booked / maxModelVal) * 100)) : 0}%"></div>
                        <span class="chart-track-val num">${VF.vnd(m.booked)}</span>
                      </div>
                    </div>
                  </div>
                `).join('')}
              </div>
            ` : '<div class="empty-state">Chưa có dữ liệu doanh thu theo dòng xe.</div>'}
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <h3 class="card-title">Biểu đồ Công suất Bãi BAI01 &amp; Cơ cấu đội xe</h3>
          </div>
          <div class="card-body">
            <div class="donut-layout">
              <div class="donut-wrap">
                <svg viewBox="0 0 140 140" width="146" height="146" role="img" aria-label="Biểu đồ tỷ lệ sử dụng bãi xe BAI01">
                  ${donutCircles}
                  <text x="70" y="66" text-anchor="middle" font-size="22" font-weight="800" fill="#0F172A">${lotFillPct}%</text>
                  <text x="70" y="84" text-anchor="middle" font-size="11" font-weight="600" fill="#64748B">${inLotCnt}/${totalCap} ô bãi</text>
                </svg>
              </div>
              <div class="donut-legend">
                ${segs.map((s) => `
                  <div class="donut-legend-row">
                    <span><i style="background:${s.color}"></i>${VF.esc(s.label)}</span>
                    <strong class="num">${s.count} (${Math.round((s.count / totalCap) * 100)}%)</strong>
                  </div>
                `).join('')}
              </div>
            </div>

            <div class="mix-bars-wrap">
              <div class="mix-bar-block">
                <div class="mix-bar-head">
                  <span>Cơ cấu nhiên liệu (${VF.state.d2_xe.length} xe)</span>
                  <strong class="num">Xăng: ${gasCount} (${Math.round((gasCount / VF.state.d2_xe.length) * 100)}%) • Điện VinFast: ${evCount} (${Math.round((evCount / VF.state.d2_xe.length) * 100)}%)</strong>
                </div>
                <div class="mix-stack">
                  <div style="width:${(gasCount / VF.state.d2_xe.length) * 100}%;background:#334155"></div>
                  <div style="width:${(evCount / VF.state.d2_xe.length) * 100}%;background:#2563EB"></div>
                </div>
              </div>
              <div class="mix-bar-block">
                <div class="mix-bar-head">
                  <span>Phân khúc số chỗ</span>
                  <strong class="num">5 chỗ: ${seat5Count} xe • 7 chỗ: ${seat7Count} xe</strong>
                </div>
                <div class="mix-stack">
                  <div style="width:${(seat5Count / VF.state.d2_xe.length) * 100}%;background:#B31C25"></div>
                  <div style="width:${(seat7Count / VF.state.d2_xe.length) * 100}%;background:#E67E22"></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="card-header"><h3 class="card-title">7.1 Cơ cấu doanh thu theo ngày</h3></div>
          <div class="card-body">
            ${rev.byDate.length ? `
              <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:14px">
                ${rev.byDate.map(([d, val]) => `
                  <div style="display:grid;grid-template-columns:86px 1fr 110px;gap:10px;align-items:center;font-size:12.5px">
                    <span class="num">${VF.fmtDateTime(d)}</span>
                    <div class="progress-track" style="height:10px"><div class="progress-fill" style="width:${Math.max(4, Math.round((val / maxRev) * 100))}%"></div></div>
                    <strong class="num" style="text-align:right">${VF.vnd(val)}</strong>
                  </div>
                `).join('')}
              </div>
            ` : '<div class="empty-state">Chưa có doanh thu trong khoảng ngày đã chọn.</div>'}
            <div class="summary-box">
              <div class="summary-line"><span>Tổng tiền thuê gốc</span><span class="num">${VF.vnd(rev.tongTienThue)}</span></div>
              <div class="summary-line"><span>Tổng phụ thu uy tín</span><span class="num">+${VF.vnd(rev.tongPhuThu)}</span></div>
              <div class="summary-line"><span>Tổng giảm giá Voucher VIP</span><span class="num">-${VF.vnd(rev.tongGiamGia)}</span></div>
              <div class="summary-line"><span>Tổng phí tài xế</span><span class="num">+${VF.vnd(rev.tongPhiTaiXe)}</span></div>
              <div class="summary-line"><span>Tổng phụ phí (trễ, hư hỏng, nhiên liệu)</span><span class="num">+${VF.vnd(rev.tongPhuPhi)}</span></div>
              <div class="summary-line"><span>Tổng cọc mất do hủy muộn / quá hạn</span><span class="num">+${VF.vnd(rev.tongCocMat)}</span></div>
              <div class="summary-line total"><span>Tổng doanh thu</span><span class="num">${VF.vnd(rev.tongDoanhThu)}</span></div>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-header"><h3 class="card-title">7.3 Báo cáo bảo trì theo xe</h3></div>
          <div class="table-wrap">
            ${maint.byCar.length ? `<table>
              <thead><tr><th>Xe</th><th class="num">Số lần</th><th>Định kỳ / Hư hỏng</th><th class="num">Tổng chi phí</th></tr></thead>
              <tbody>
                ${maint.byCar.map((m) => {
                  const xe = VF.engine.getXe(m.maXe);
                  return `<tr><td><strong>${VF.esc(xe ? xe.bienSo : m.maXe)}</strong></td><td class="num">${m.soLan}</td><td>${m.dinhKy} định kỳ / ${m.huHong} hư hỏng</td><td class="num"><strong>${VF.vnd(m.chiPhi)}</strong></td></tr>`;
                }).join('')}
              </tbody>
            </table>` : '<div class="empty-state">Không phát sinh bảo trì trong kỳ.</div>'}
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header"><h3 class="card-title">7.2 Thống kê hiệu suất khai thác xe</h3></div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Biển số</th><th>Loại xe</th><th class="num">Số lượt thuê</th><th class="num">Số ngày được thuê</th><th style="width:200px">Tỉ lệ khai thác</th></tr></thead>
            <tbody>
              ${util.map((u) => `
                <tr>
                  <td><strong>${VF.esc(u.bienSo)}</strong><span class="td-sub">${u.maXe}</span></td>
                  <td>${VF.esc(u.tenLoaiXe)}</td>
                  <td class="num">${u.soLuotThue}</td>
                  <td class="num">${u.soNgayDuocThue} ngày</td>
                  <td>
                    <div style="display:flex;align-items:center;gap:8px">
                      <div class="progress-track" style="flex:1"><div class="progress-fill" style="width:${u.tiLeKhaiThac}%"></div></div>
                      <strong class="num" style="width:38px;text-align:right">${u.tiLeKhaiThac}%</strong>
                    </div>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    container.querySelector('#repApply').addEventListener('click', () => {
      VF.ui.filters.repFrom = document.getElementById('repFrom').value;
      VF.ui.filters.repTo = document.getElementById('repTo').value;
      VF.render();
    });
  };

  /* ==================== 1.2 QUẢN LÍ LOẠI XE & BIỂU GIÁ ==================== */
  V.renderManagerPricing = function (container) {
    container.innerHTML = `
      <div class="section-header">
        <div>
          <h2>Quản lí Loại xe & Biểu giá thuê (Process 1.2 – D1)</h2>
          <p class="section-desc">BR-04: Đổi giá không ảnh hưởng phiếu/hợp đồng đã chốt • BR-10: Tiền cọc không vượt quá 90% giá thuê 1 ngày.</p>
        </div>
        <button type="button" class="btn btn-primary" id="addTypeBtn">${VF.icon('plus', 16)} Thêm loại xe</button>
      </div>

      <div class="card">
        <div class="table-wrap">
          <table>
            <thead><tr><th>Mã</th><th>Tên loại xe & Cấu hình</th><th>Nhiên liệu / Chỗ</th><th class="num">Giá thuê/ngày</th><th class="num">Tiền cọc (≤90%)</th><th class="num">Quá giờ / Thiếu 10%</th><th class="num">Phí tài xế/ngày</th><th>Sửa</th></tr></thead>
            <tbody>
              ${VF.state.d1_loai_xe.map((l) => `
                <tr>
                  <td><strong>${VF.esc(l.maLoaiXe)}</strong></td>
                  <td><strong>${VF.esc(l.tenLoaiXe)}</strong><span class="td-sub">${VF.esc(l.hang)} • ${VF.esc(l.cauHinh)}</span></td>
                  <td>${V.statusBadge(l.nhienLieu)} <span class="td-sub">${l.soCho} chỗ</span></td>
                  <td class="num"><strong>${VF.vnd(l.giaThueNgay)}</strong></td>
                  <td class="num">${VF.vnd(l.tienCoc)}<span class="td-sub">${Math.round((l.tienCoc / l.giaThueNgay) * 100)}% giá ngày</span></td>
                  <td class="num">${VF.vnd(l.phuPhiQuaGio)}/h<span class="td-sub">${VF.vnd(l.phuPhiThieuNhienLieu)}/10%</span></td>
                  <td class="num">${VF.vnd(l.phiTaiXeNgay)}</td>
                  <td><button type="button" class="btn btn-sm" data-edit-type="${l.maLoaiXe}">Sửa giá</button></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    container.querySelector('#addTypeBtn').addEventListener('click', () => openTypeModal(null));
    container.querySelectorAll('[data-edit-type]').forEach((b) => b.addEventListener('click', () => openTypeModal(VF.engine.getLoaiXe(b.dataset.editType))));
  };

  function openTypeModal(lx) {
    VF.openDialog(
      lx ? `Cập nhật loại xe ${lx.maLoaiXe} (1.2)` : 'Thêm loại xe & biểu giá mới (1.2)',
      `<form id="typeForm" class="form-grid">
        <div class="form-field"><label>Tên loại xe *</label><input name="tenLoaiXe" type="text" value="${VF.esc(lx ? lx.tenLoaiXe : '')}" required></div>
        <div class="form-field"><label>Hãng xe</label><input name="hang" type="text" value="${VF.esc(lx ? lx.hang : '')}"></div>
        <div class="form-field"><label>Nhiên liệu</label><select name="nhienLieu"><option value="Xăng" ${!lx || lx.nhienLieu === 'Xăng' ? 'selected' : ''}>Xăng</option><option value="Điện" ${lx && lx.nhienLieu === 'Điện' ? 'selected' : ''}>Điện</option></select></div>
        <div class="form-field"><label>Số chỗ</label><input name="soCho" type="number" value="${lx ? lx.soCho : 5}" min="2" max="16"></div>
        <div class="form-field"><label>Giá thuê / ngày (VND) *</label><input name="giaThueNgay" type="number" value="${lx ? lx.giaThueNgay : 800000}" min="100000" required></div>
        <div class="form-field"><label>Tiền cọc (VND, ≤ 90% giá ngày) *</label><input name="tienCoc" type="number" value="${lx ? lx.tienCoc : 600000}" min="50000" required></div>
        <div class="form-field"><label>Phụ phí quá giờ (VND/h)</label><input name="phuPhiQuaGio" type="number" value="${lx ? lx.phuPhiQuaGio : 100000}" min="0"></div>
        <div class="form-field"><label>Phụ phí thiếu pin/NL (VND/10%)</label><input name="phuPhiThieuNhienLieu" type="number" value="${lx ? lx.phuPhiThieuNhienLieu : 80000}" min="0"></div>
        <div class="form-field"><label>Phí tài xế / ngày (VND)</label><input name="phiTaiXeNgay" type="number" value="${lx ? lx.phiTaiXeNgay : 400000}" min="0"></div>
        <div class="form-field"><label>Kiểu dáng minh họa</label><select name="hinhStyle"><option value="sedan" ${!lx || lx.hinhStyle === 'sedan' ? 'selected' : ''}>Sedan</option><option value="suv" ${lx && lx.hinhStyle === 'suv' ? 'selected' : ''}>SUV</option><option value="mpv" ${lx && lx.hinhStyle === 'mpv' ? 'selected' : ''}>MPV 7 chỗ</option><option value="ev" ${lx && lx.hinhStyle === 'ev' ? 'selected' : ''}>Xe điện (EV)</option></select></div>
        <div class="form-field full"><label>Cấu hình / Tiện nghi</label><input name="cauHinh" type="text" value="${VF.esc(lx ? lx.cauHinh : '')}"></div>
      </form>`,
      `<button type="button" class="btn" data-close-dialog>Hủy</button>
       <button type="button" id="saveTypeBtn" class="btn btn-primary">Lưu biểu giá</button>`
    );
    document.getElementById('saveTypeBtn').addEventListener('click', () => {
      const data = Object.fromEntries(new FormData(document.getElementById('typeForm')).entries());
      if (lx) data.maLoaiXe = lx.maLoaiXe;
      const res = VF.engine.saveVehicleType(data);
      if (!res.ok) return VF.toast(res.error, 'err');
      VF.closeDialog();
      VF.toast(res.message, 'ok');
      VF.render();
    });
  }

  /* ==================== 3.1 & 3.3 QUẢN LÍ TÀI XẾ & TIỀN CÔNG ==================== */
  V.renderManagerDrivers = function (container) {
    const range = defaultRange();
    const payroll = VF.engine.calcDriverPayroll(range.from, range.to);
    const totalPay = payroll.reduce((s, r) => s + r.tienCong, 0);

    container.innerHTML = `
      <div class="section-header">
        <div>
          <h2>Quản lí Tài xế & Bảng tiền công (Nhánh 3.1, 3.3)</h2>
          <p class="section-desc">BR-21: Tiền công = Tổng ngày chạy các chuyến đã hoàn tất (từ rời bãi đến về bãi, làm tròn lên) × Đơn giá công × Hệ số uy tín (1 / 0.8 / 0.5).</p>
        </div>
        <button type="button" class="btn btn-primary" id="addDriverBtn">${VF.icon('plus', 16)} Thêm tài xế</button>
      </div>

      <div class="card">
        <div class="card-header"><h3 class="card-title">Hồ sơ tài xế – D12 (${VF.state.d12_tai_xe.length})</h3></div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Mã TX</th><th>Họ tên & SĐT</th><th>CCCD / GPLX</th><th class="num">Đơn giá công/ngày</th><th class="num">Uy tín / Hệ số</th><th>Trạng thái</th><th>Sửa</th></tr></thead>
            <tbody>
              ${VF.state.d12_tai_xe.map((t) => `
                <tr>
                  <td><strong>${VF.esc(t.maTaiXe)}</strong></td>
                  <td><strong>${VF.esc(t.hoTen)}</strong><span class="td-sub">${VF.esc(t.sdt)}</span></td>
                  <td>${VF.esc(t.soCCCD)}<span class="td-sub">${VF.esc(t.soGPLX)} (Hạng ${VF.esc(t.hangGPLX)})</span></td>
                  <td class="num">${VF.vnd(t.donGiaCongNgay)}</td>
                  <td class="num"><strong>${t.diemUyTin}/100</strong><span class="td-sub">Hệ số ×${VF.engine.getDriverCoeff(t.diemUyTin)}</span></td>
                  <td>${V.statusBadge(t.trangThai)}</td>
                  <td><button type="button" class="btn btn-sm" data-edit-tx="${t.maTaiXe}">Sửa</button></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <h3 class="card-title">3.3 Bảng tính tiền công tài xế (Kỳ ${VF.fmtDateTime(range.from)} → ${VF.fmtDateTime(range.to)})</h3>
          <strong>Tổng chi: ${VF.vnd(totalPay)}</strong>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Tài xế</th><th class="num">Số chuyến xong</th><th class="num">Tổng ngày chạy</th><th class="num">Đơn giá</th><th class="num">Hệ số uy tín</th><th class="num">Tiền công</th></tr></thead>
            <tbody>
              ${payroll.map((r) => `
                <tr>
                  <td><strong>${VF.esc(r.hoTen)}</strong> (${r.maTaiXe})</td>
                  <td class="num">${r.soChuyen}</td>
                  <td class="num">${r.tongNgayChay} ngày</td>
                  <td class="num">${VF.vnd(r.donGiaCongNgay)}</td>
                  <td class="num">×${r.heSo} (${r.diemUyTin}đ)</td>
                  <td class="num"><strong style="color:var(--primary)">${VF.vnd(r.tienCong)}</strong></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    container.querySelector('#addDriverBtn').addEventListener('click', () => openDriverModal(null));
    container.querySelectorAll('[data-edit-tx]').forEach((b) => b.addEventListener('click', () => openDriverModal(VF.engine.getTX(b.dataset.editTx))));
  };

  function openDriverModal(tx) {
    VF.openDialog(
      tx ? `Cập nhật tài xế ${tx.maTaiXe} (3.1)` : 'Thêm tài xế mới (3.1)',
      `<form id="driverForm" class="form-grid">
        <div class="form-field"><label>Họ và tên *</label><input name="hoTen" type="text" value="${VF.esc(tx ? tx.hoTen : '')}" required></div>
        <div class="form-field"><label>Số điện thoại</label><input name="sdt" type="text" value="${VF.esc(tx ? tx.sdt : '')}"></div>
        <div class="form-field"><label>Số CCCD</label><input name="soCCCD" type="text" value="${VF.esc(tx ? tx.soCCCD : '')}"></div>
        <div class="form-field"><label>Số GPLX *</label><input name="soGPLX" type="text" value="${VF.esc(tx ? tx.soGPLX : '')}" required></div>
        <div class="form-field"><label>Hạng GPLX</label><input name="hangGPLX" type="text" value="${VF.esc(tx ? tx.hangGPLX : 'B2')}"></div>
        <div class="form-field"><label>Đơn giá công / ngày (VND)</label><input name="donGiaCongNgay" type="number" value="${tx ? tx.donGiaCongNgay : 350000}" min="0"></div>
        <div class="form-field"><label>Trạng thái</label><select name="trangThai"><option value="Đang làm" ${!tx || tx.trangThai === 'Đang làm' ? 'selected' : ''}>Đang làm</option><option value="Nghỉ việc" ${tx && tx.trangThai === 'Nghỉ việc' ? 'selected' : ''}>Nghỉ việc</option></select></div>
      </form>`,
      `<button type="button" class="btn" data-close-dialog>Hủy</button>
       <button type="button" id="saveTxBtn" class="btn btn-primary">Lưu tài xế</button>`
    );
    document.getElementById('saveTxBtn').addEventListener('click', () => {
      const data = Object.fromEntries(new FormData(document.getElementById('driverForm')).entries());
      if (tx) data.maTaiXe = tx.maTaiXe;
      const res = VF.engine.saveDriver(data);
      if (!res.ok) return VF.toast(res.error, 'err');
      VF.closeDialog();
      VF.toast(res.message, 'ok');
      VF.render();
    });
  }

  /* ==================== 4.1, 4.3, 4.4, 4.5 QUẢN LÍ NHÂN VIÊN, PHÂN CA, ĐI TRỄ & LƯƠNG ==================== */
  V.renderManagerStaff = function (container) {
    const range = defaultRange();
    const payroll = VF.engine.calcStaffPayroll(range.from, range.to);
    const totalSalary = payroll.reduce((s, r) => s + r.tienLuong, 0);
    const subTab = VF.ui.subTabs.mgrStaff || 'staff';

    container.innerHTML = `
      <div class="section-header">
        <div>
          <h2>Quản lí Nhân viên, Phân ca, Đi trễ & Lương (Nhánh 4.0)</h2>
          <p class="section-desc">BR-22..24: Lương nhân viên theo giờ chấm công thực tế; mỗi NV 1 ca/ngày; xử lí đi trễ tự cộng dồn lần 1 Cảnh báo → lần 2 Khiển trách → lần 3 Buộc thôi việc.</p>
        </div>
        <div class="actions-row">
          <button type="button" class="btn btn-soft" id="assignShiftBtn">Phân ca làm việc (4.4)</button>
          <button type="button" class="btn btn-primary" id="addStaffBtn">${VF.icon('plus', 16)} Thêm nhân viên</button>
        </div>
      </div>

      <div class="tabs">
        <button type="button" class="tab-btn ${subTab === 'staff' ? 'active' : ''}" data-mtab="staff">Hồ sơ & Lương (4.1, 4.3)</button>
        <button type="button" class="tab-btn ${subTab === 'shifts' ? 'active' : ''}" data-mtab="shifts">Lịch phân ca – D14 (${VF.state.d14_phan_ca.length})</button>
        <button type="button" class="tab-btn ${subTab === 'lates' ? 'active' : ''}" data-mtab="lates">Xử lí đi trễ – D15 (${VF.state.d15_di_tre.filter((d) => d.trangThai === 'Chưa xử lí').length} chờ)</button>
      </div>

      ${subTab === 'staff' ? `
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">Hồ sơ nhân viên & Bảng lương kỳ (${VF.fmtDateTime(range.from)} → ${VF.fmtDateTime(range.to)})</h3>
            <strong>Tổng quỹ lương: ${VF.vnd(totalSalary)}</strong>
          </div>
          <div class="table-wrap">
            <table>
              <thead><tr><th>Mã NV</th><th>Họ tên & Chức vụ</th><th>SĐT</th><th class="num">Lương/giờ</th><th class="num">Giờ thực tế</th><th class="num">Tiền lương kỳ</th><th>Trạng thái</th><th>Sửa</th></tr></thead>
              <tbody>
                ${VF.state.d6_nhan_vien.map((nv) => {
                  const p = payroll.find((x) => x.maNV === nv.maNV) || { tongGio: 0, tienLuong: 0 };
                  return `
                    <tr>
                      <td><strong>${VF.esc(nv.maNV)}</strong></td>
                      <td><strong>${VF.esc(nv.hoTen)}</strong><span class="td-sub">${VF.esc(nv.chucVu)}</span></td>
                      <td>${VF.esc(nv.sdt)}</td>
                      <td class="num">${VF.vnd(nv.luongGio)}</td>
                      <td class="num">${p.tongGio}h</td>
                      <td class="num"><strong style="color:var(--primary)">${VF.vnd(p.tienLuong)}</strong></td>
                      <td>${V.statusBadge(nv.trangThai)}</td>
                      <td><button type="button" class="btn btn-sm" data-edit-nv="${nv.maNV}">Sửa</button></td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      ` : subTab === 'shifts' ? `
        <div class="card">
          <div class="table-wrap">
            <table>
              <thead><tr><th>Ngày làm</th><th>Nhân viên</th><th>Giờ vào quy định</th><th>Giờ ra quy định</th></tr></thead>
              <tbody>
                ${VF.state.d14_phan_ca.slice().sort((a, b) => b.ngayLam.localeCompare(a.ngayLam)).map((c) => {
                  const nv = VF.engine.getNV(c.maNV);
                  return `<tr><td><strong>${VF.fmtDateTime(c.ngayLam)}</strong></td><td>${VF.esc(nv ? nv.hoTen : c.maNV)} (${c.maNV})</td><td>${c.gioVaoQuyDinh}</td><td>${c.gioRaQuyDinh}</td></tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      ` : `
        <div class="card">
          <div class="card-header"><h3 class="card-title">4.5 Đánh giá lí do & Xử lí đi trễ (BR-24)</h3></div>
          <div class="table-wrap">
            <table>
              <thead><tr><th>Mã</th><th>Nhân viên</th><th>Ngày</th><th>Quy định / Thực tế</th><th class="num">Trễ</th><th>Trạng thái / Kết quả</th><th>Đánh giá của Quản lí</th></tr></thead>
              <tbody>
                ${VF.state.d15_di_tre.map((d) => {
                  const nv = VF.engine.getNV(d.maNV);
                  return `
                    <tr>
                      <td><strong>${VF.esc(d.maDiTre)}</strong></td>
                      <td>${VF.esc(nv ? nv.hoTen : d.maNV)} (${d.maNV})</td>
                      <td>${VF.fmtDateTime(d.ngayLam)}</td>
                      <td>${d.gioVaoQuyDinh} / <strong>${d.gioVaoThucTe}</strong></td>
                      <td class="num" style="color:var(--danger-text)">${d.soPhutTre}p</td>
                      <td>${V.statusBadge(d.trangThai)} ${d.ketQuaXuLy ? `<span class="td-sub">${VF.esc(d.ketQuaXuLy)}${d.lanThu ? ` (Lần ${d.lanThu})` : ''}</span>` : ''}</td>
                      <td>
                        ${d.trangThai === 'Chưa xử lí' ? `
                          <div class="actions-row">
                            <button type="button" class="btn btn-success btn-sm" data-late-ok="${d.maDiTre}">Lí do chính đáng (Miễn)</button>
                            <button type="button" class="btn btn-danger btn-sm" data-late-no="${d.maDiTre}">Không chính đáng</button>
                          </div>
                        ` : `<span class="td-sub">${VF.esc(d.danhGiaLyDo)}</span>`}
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

    container.querySelectorAll('[data-mtab]').forEach((b) => b.addEventListener('click', () => { VF.ui.subTabs.mgrStaff = b.dataset.mtab; VF.render(); }));
    container.querySelector('#addStaffBtn').addEventListener('click', () => openStaffModal(null));
    container.querySelectorAll('[data-edit-nv]').forEach((b) => b.addEventListener('click', () => openStaffModal(VF.engine.getNV(b.dataset.editNv))));
    container.querySelector('#assignShiftBtn').addEventListener('click', openShiftModal);
    container.querySelectorAll('[data-late-ok]').forEach((b) => b.addEventListener('click', () => {
      const res = VF.engine.evaluateLateArrival(b.dataset.lateOk, true);
      VF.toast(res.ok ? res.message : res.error, res.ok ? 'ok' : 'err');
      VF.render();
    }));
    container.querySelectorAll('[data-late-no]').forEach((b) => b.addEventListener('click', () => {
      const res = VF.engine.evaluateLateArrival(b.dataset.lateNo, false);
      VF.toast(res.ok ? res.message : res.error, res.ok ? 'warn' : 'err');
      VF.render();
    }));
  };

  function openStaffModal(nv) {
    VF.openDialog(
      nv ? `Cập nhật nhân viên ${nv.maNV} (4.1)` : 'Thêm nhân viên mới (4.1)',
      `<form id="staffForm" class="form-grid">
        <div class="form-field"><label>Họ và tên *</label><input name="hoTen" type="text" value="${VF.esc(nv ? nv.hoTen : '')}" required></div>
        <div class="form-field"><label>Chức vụ</label><input name="chucVu" type="text" value="${VF.esc(nv ? nv.chucVu : 'Nhân viên quầy giao dịch')}"></div>
        <div class="form-field"><label>Số điện thoại</label><input name="sdt" type="text" value="${VF.esc(nv ? nv.sdt : '')}"></div>
        <div class="form-field"><label>Lương theo giờ (VND) *</label><input name="luongGio" type="number" value="${nv ? nv.luongGio : 45000}" min="10000" required></div>
        <div class="form-field"><label>Trạng thái</label><select name="trangThai"><option value="Đang làm" ${!nv || nv.trangThai === 'Đang làm' ? 'selected' : ''}>Đang làm</option><option value="Nghỉ việc" ${nv && nv.trangThai === 'Nghỉ việc' ? 'selected' : ''}>Nghỉ việc</option></select></div>
      </form>`,
      `<button type="button" class="btn" data-close-dialog>Hủy</button>
       <button type="button" id="saveStaffBtn" class="btn btn-primary">Lưu nhân viên</button>`
    );
    document.getElementById('saveStaffBtn').addEventListener('click', () => {
      const data = Object.fromEntries(new FormData(document.getElementById('staffForm')).entries());
      if (nv) data.maNV = nv.maNV;
      const res = VF.engine.saveStaff(data);
      if (!res.ok) return VF.toast(res.error, 'err');
      VF.closeDialog();
      VF.toast(res.message, 'ok');
      VF.render();
    });
  }

  function openShiftModal() {
    const activeStaff = VF.state.d6_nhan_vien.filter((n) => n.trangThai === 'Đang làm');
    VF.openDialog(
      'Phân ca làm việc (4.4 – BR-23)',
      `<form id="shiftForm" class="form-grid">
        <div class="form-field"><label>Nhân viên</label><select name="maNV">${activeStaff.map((n) => `<option value="${n.maNV}">${VF.esc(n.hoTen)} (${n.maNV})</option>`).join('')}</select></div>
        <div class="form-field"><label>Ngày làm (từ hôm nay trở đi)</label><input name="ngayLam" type="date" value="${VF.todayStr()}" min="${VF.todayStr()}" required></div>
        <div class="form-field"><label>Giờ vào quy định</label><input name="gioVao" type="time" value="08:00" required></div>
        <div class="form-field"><label>Giờ ra quy định</label><input name="gioRa" type="time" value="17:00" required></div>
      </form>`,
      `<button type="button" class="btn" data-close-dialog>Hủy</button>
       <button type="button" id="saveShiftBtn" class="btn btn-primary">Lưu phân ca</button>`
    );
    document.getElementById('saveShiftBtn').addEventListener('click', () => {
      const fd = new FormData(document.getElementById('shiftForm'));
      const res = VF.engine.assignShift(fd.get('maNV'), fd.get('ngayLam'), fd.get('gioVao'), fd.get('gioRa'));
      if (!res.ok) return VF.toast(res.error, 'err');
      VF.closeDialog();
      VF.toast(res.message, 'ok');
      VF.render();
    });
  }

  /* ==================== TÁC VỤ ĐỊNH KỲ & KHO DỮ LIỆU D1–D15 / XUẤT SQL ==================== */
  V.renderManagerSystem = function (container) {
    const stores = [
      ['D1 – Loại xe & Giá', 'd1_loai_xe', VF.state.d1_loai_xe.length],
      ['D2 – Hồ sơ xe', 'd2_xe', VF.state.d2_xe.length],
      ['D3 – Phiếu bảo trì', 'd3_phieu_bao_tri', VF.state.d3_phieu_bao_tri.length],
      ['D4 – Khách hàng', 'd4_khach_hang', VF.state.d4_khach_hang.length],
      ['D5 – Vi phạm', 'd5_vi_pham', VF.state.d5_vi_pham.length],
      ['D6 – Nhân viên', 'd6_nhan_vien', VF.state.d6_nhan_vien.length],
      ['D7 – Chấm công', 'd7_cham_cong', VF.state.d7_cham_cong.length],
      ['D8 – Phiếu đặt xe', 'd8_phieu_dat_xe', VF.state.d8_phieu_dat_xe.length],
      ['D9 – Hợp đồng thuê', 'd9_hop_dong_thue', VF.state.d9_hop_dong_thue.length],
      ['D10 – Hóa đơn', 'd10_hoa_don', VF.state.d10_hoa_don.length],
      ['D11 – Bãi đỗ (duy nhất)', 'd11_bai_do', 1],
      ['D12 – Tài xế', 'd12_tai_xe', VF.state.d12_tai_xe.length],
      ['D13 – Voucher VIP', 'd13_voucher', VF.state.d13_voucher.length],
      ['D14 – Phân ca', 'd14_phan_ca', VF.state.d14_phan_ca.length],
      ['D15 – Đi trễ', 'd15_di_tre', VF.state.d15_di_tre.length]
    ];

    container.innerHTML = `
      <div class="section-header">
        <div>
          <h2>Tác vụ định kỳ & Kho dữ liệu D1–D15</h2>
          <p class="section-desc">Kích hoạt thủ công 3 tiến trình tự chạy theo thời gian (1.4.1, 2.4/2.5, 5.1.8) và xuất CSDL MySQL 8 / JSON từ LocalStorage.</p>
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="card-header"><h3 class="card-title">Tác vụ nền định kỳ (Temporal Triggers)</h3></div>
          <div class="card-body" style="display:flex;flex-direction:column;gap:10px">
            <div class="summary-box">
              <strong>1. Quét phiếu quá hạn 24h (Process 5.1.8 – BR-09)</strong>
              <span style="font-size:12.5px;color:var(--text-secondary)">Chuyển phiếu Đã xác nhận quá 24h sau giờ nhận sang Quá hạn & mất cọc (loại trừ phiếu có tài xế chưa có người nhận).</span>
              <div><button type="button" id="runOverdueBtn" class="btn btn-primary btn-sm" style="margin-top:4px">Chạy quét quá hạn 5.1.8</button></div>
            </div>
            <div class="summary-box">
              <strong>2. Quét xe đến hạn bảo trì định kỳ (Process 1.4.1)</strong>
              <span style="font-size:12.5px;color:var(--text-secondary)">Tự lập phiếu bảo trì D3 gửi BPKT cho xe đạt mốc KM hoặc ngày bảo trì kế tiếp (ví dụ xe XE02 đã tới hạn).</span>
              <div><button type="button" id="runMaintScanBtn" class="btn btn-primary btn-sm" style="margin-top:4px">Chạy quét bảo trì 1.4.1</button></div>
            </div>
            <div class="summary-box">
              <strong>3. Xét hạng VIP & Cấp Voucher tháng (Process 2.4, 2.5 – BR-19)</strong>
              <span style="font-size:12.5px;color:var(--text-secondary)">Xét tổng hóa đơn 12 tháng ≥ 10 triệu & không cấm thuê → VIP; cấp voucher giảm 10% hạn 30 ngày.</span>
              <div><button type="button" id="runVipBtn" class="btn btn-primary btn-sm" style="margin-top:4px">Chạy xét hạng VIP 2.4 – 2.5</button></div>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-header"><h3 class="card-title">Quản trị dữ liệu LocalStorage & Xuất SQL</h3></div>
          <div class="card-body" style="display:flex;flex-direction:column;gap:10px">
            <p class="section-desc">Toàn bộ 15 kho dữ liệu D1–D15 được lưu tự động trên trình duyệt. Bạn có thể tải về file SQL chuẩn MySQL 8 (tương đương Chương 5 báo cáo) hoặc đặt lại dữ liệu mẫu bất kỳ lúc nào.</p>
            <div class="actions-row">
              <button type="button" id="exportSqlBtn" class="btn btn-primary">${VF.icon('download', 16)} Tải file .SQL (MySQL 8)</button>
              <button type="button" id="exportJsonBtn" class="btn">${VF.icon('download', 16)} Sao lưu JSON</button>
              <button type="button" id="resetSeedBtn" class="btn btn-danger">${VF.icon('refresh', 16)} Đặt lại dữ liệu mẫu</button>
            </div>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">Cơ sở dữ liệu Tài khoản SQLite 3 (<code>users</code> – ${VF.auth ? VF.auth.usersCache.length : 0} tài khoản)</h3>
            <div class="td-sub">Engine đang chạy: <strong>${VF.esc(VF.auth ? VF.auth.getModeLabel() : 'SQLite')}</strong> • Mật khẩu lưu dạng băm SHA-256</div>
          </div>
          <div class="actions-row">
            <button type="button" id="downloadSqliteBtn" class="btn btn-primary btn-sm">${VF.icon('download', 15)} Tải file rcms_auth.db (SQLite)</button>
          </div>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>ID</th><th>Tên đăng nhập</th><th>Họ và tên</th><th>SĐT</th><th>Vai trò</th><th>Mã hồ sơ</th><th>Mật khẩu (SHA-256)</th><th>Ngày tạo</th></tr></thead>
            <tbody>
              ${(VF.auth ? VF.auth.usersCache : []).map((u) => `
                <tr>
                  <td class="num">${u.id}</td>
                  <td><strong>${VF.esc(u.username)}</strong></td>
                  <td>${VF.esc(u.full_name)}</td>
                  <td>${VF.esc(u.phone || '—')}</td>
                  <td><span class="badge badge-info">${VF.esc(u.role)}</span></td>
                  <td><code>${VF.esc(u.actor_id || '—')}</code></td>
                  <td><code style="font-size:11px">${VF.esc(String(u.password_hash || '').slice(0, 18))}…</code></td>
                  <td style="font-size:12px">${VF.esc(u.created_at || '')}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <div class="card-header"><h3 class="card-title">Trạng thái 15 Kho dữ liệu Logic (D1 – D15)</h3></div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Kho dữ liệu</th><th>Khóa bảng</th><th class="num">Số bản ghi</th><th>Xem JSON</th></tr></thead>
            <tbody>
              ${stores.map(([label, key, count]) => `
                <tr>
                  <td><strong>${VF.esc(label)}</strong></td>
                  <td><code>${key}</code></td>
                  <td class="num"><strong>${count}</strong></td>
                  <td><button type="button" class="btn btn-sm" data-inspect-store="${key}" data-store-label="${VF.esc(label)}">Kiểm tra</button></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    container.querySelector('#runOverdueBtn').addEventListener('click', () => {
      const r = VF.engine.runOverdueBookingScan();
      VF.toast(`5.1.8 hoàn tất: ${r.expired.length} phiếu chuyển Quá hạn (${r.expired.join(', ') || 'không có'}).`, 'ok');
      VF.render();
    });
    container.querySelector('#runMaintScanBtn').addEventListener('click', () => {
      const list = VF.engine.runPeriodicMaintenanceScan();
      VF.toast(`1.4.1 hoàn tất: tạo ${list.length} phiếu bảo trì định kỳ (${list.join(', ') || 'chưa có xe đến hạn'}).`, 'ok');
      VF.render();
    });
    container.querySelector('#runVipBtn').addEventListener('click', () => {
      const r = VF.engine.runMonthlyVipReview();
      VF.toast(`2.4–2.5 hoàn tất: lên VIP (${r.upgraded.length}), hạ Thường (${r.downgraded.length}), cấp mới (${r.vouchers.length} voucher).`, 'ok');
      VF.render();
    });
    container.querySelector('#exportSqlBtn').addEventListener('click', () => {
      downloadFile('rcms-d1-d15.sql', VF.exportMySQL(), 'text/sql;charset=utf-8');
      VF.toast('Đã xuất file rcms-d1-d15.sql (15 bảng D1–D15).', 'ok');
    });
    const dlSqlite = container.querySelector('#downloadSqliteBtn');
    if (dlSqlite) {
      dlSqlite.addEventListener('click', () => {
        if (VF.auth && VF.auth.downloadSqliteFile()) {
          VF.toast('Đã tải xuống file cơ sở dữ liệu SQLite (rcms_auth.db).', 'ok');
        } else {
          VF.toast('Không thể xuất file SQLite ở chế độ hiện tại.', 'err');
        }
      });
    }
    container.querySelector('#exportJsonBtn').addEventListener('click', () => {
      downloadFile('rcms-backup.json', JSON.stringify(VF.state, null, 2), 'application/json;charset=utf-8');
      VF.toast('Đã tải xuống bản sao lưu JSON.', 'ok');
    });
    container.querySelector('#resetSeedBtn').addEventListener('click', () => {
      if (!global.confirm('Đặt lại toàn bộ dữ liệu về bộ mẫu ban đầu?')) return;
      VF.resetState();
      VF.toast('Đã khôi phục dữ liệu mẫu ban đầu.', 'ok');
      VF.render();
    });
    container.querySelectorAll('[data-inspect-store]').forEach((b) => {
      b.addEventListener('click', () => {
        const key = b.dataset.inspectStore;
        const jsonStr = JSON.stringify(VF.state[key], null, 2);
        VF.openDialog(
          `Dữ liệu thô – ${b.dataset.storeLabel}`,
          `<pre style="margin:0;padding:12px;background:var(--bg);border:1px solid var(--border);border-radius:8px;font-size:12px;overflow:auto;max-height:420px">${VF.esc(jsonStr)}</pre>`,
          `<button type="button" class="btn btn-primary" data-close-dialog>Đóng</button>`
        );
      });
    });
  };

  function downloadFile(filename, content, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }
})(window);
