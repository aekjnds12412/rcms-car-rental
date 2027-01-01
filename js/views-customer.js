/* RCMS - Customer Storefront (Inspired by thuexedongduong.com layout, clean & Facebook-free) + Bookings/Contracts/Profile */
(function (global) {
  'use strict';
  const VF = (global.VF = global.VF || {});
  const V = (VF.views = VF.views || {});

  function statusBadge(st) {
    const map = {
      'Sẵn sàng': 'badge-success',
      'Đã xác nhận': 'badge-info',
      'Đã lập HĐ': 'badge-info',
      'Chờ KH xác nhận': 'badge-warn',
      'Chờ giao xe': 'badge-info',
      'Đang thuê': 'badge-info',
      'Chờ thanh toán': 'badge-warn',
      'Đã thanh toán': 'badge-success',
      'Đã hoàn cọc': 'badge-success',
      'Chờ hoàn cọc': 'badge-warn',
      'Đã hủy': 'badge-danger',
      'Quá hạn': 'badge-danger',
      'Chờ bảo trì': 'badge-warn',
      'Đang bảo trì': 'badge-danger',
      'Hoàn tất': 'badge-success',
      'Đang mở': 'badge-warn',
      'Chưa dùng': 'badge-success',
      'Đã dùng': 'badge-neutral',
      'Hết hạn': 'badge-danger',
      'VIP': 'badge-info',
      'Thường': 'badge-neutral',
      'Bình thường': 'badge-success',
      'Cấm thuê': 'badge-danger',
      'Đang làm': 'badge-success',
      'Nghỉ việc': 'badge-danger',
      'Đã nhận': 'badge-success',
      'Chờ xác nhận': 'badge-warn',
      'Chưa phân công': 'badge-warn',
      'Không cần': 'badge-neutral',
      'Thành công': 'badge-success',
      'Thất bại': 'badge-danger',
      'Chờ đối soát QR': 'badge-warn',
      'Chờ cổng xử lí': 'badge-warn',
      'Hoàn do xung đột': 'badge-warn',
      'Chưa xử lí': 'badge-warn',
      'Đã xử lí': 'badge-success'
    };
    return `<span class="badge ${map[st] || 'badge-neutral'}">${VF.esc(st)}</span>`;
  }
  V.statusBadge = statusBadge;

  function mockQrSvg(label) {
    return `<svg class="qr-svg" viewBox="0 0 100 100" aria-label="Mã QR thanh toán ${VF.esc(label)}">
      <rect width="100" height="100" fill="#fff"/>
      <rect x="6" y="6" width="26" height="26" fill="none" stroke="#0F172A" stroke-width="5"/>
      <rect x="14" y="14" width="10" height="10" fill="#0F172A"/>
      <rect x="68" y="6" width="26" height="26" fill="none" stroke="#0F172A" stroke-width="5"/>
      <rect x="76" y="14" width="10" height="10" fill="#0F172A"/>
      <rect x="6" y="68" width="26" height="26" fill="none" stroke="#0F172A" stroke-width="5"/>
      <rect x="14" y="76" width="10" height="10" fill="#0F172A"/>
      <rect x="40" y="10" width="8" height="8" fill="#0F172A"/>
      <rect x="52" y="18" width="8" height="8" fill="#0F172A"/>
      <rect x="40" y="38" width="20" height="20" fill="#B31C25" rx="3"/>
      <rect x="14" y="42" width="14" height="8" fill="#0F172A"/>
      <rect x="68" y="42" width="18" height="8" fill="#0F172A"/>
      <rect x="42" y="68" width="10" height="10" fill="#0F172A"/>
      <rect x="58" y="70" width="12" height="12" fill="#0F172A"/>
      <rect x="76" y="62" width="14" height="14" fill="#0F172A"/>
      <rect x="42" y="84" width="18" height="8" fill="#0F172A"/>
      <rect x="72" y="82" width="20" height="10" fill="#0F172A"/>
    </svg>`;
  }
  V.mockQrSvg = mockQrSvg;

  function renderCarPhoto(lx, idx) {
    if (lx.anhXe) {
      const isLcpCandidate = typeof idx === 'number' && idx < 2;
      const priorityAttrs = isLcpCandidate ? 'fetchpriority="high"' : 'loading="lazy"';
      return `
        <button type="button" class="car-photo-wrap car-photo-trigger ${lx.studioImg ? 'studio' : ''}" data-action="open-detail" data-loaixe="${lx.maLoaiXe}" aria-label="Xem chi tiết ${VF.esc(lx.tenLoaiXe)}">
          <img src="${VF.esc(lx.anhXe)}" alt="${VF.esc(lx.tenLoaiXe)}" width="960" height="540" ${priorityAttrs}>
          ${lx.badgeTag ? `<span class="car-hot-badge ${lx.nhienLieu === 'Điện' ? 'ev' : lx.badgeTag === 'VIP' ? 'vip' : ''}">${VF.esc(lx.badgeTag)}</span>` : ''}
          <span class="car-detail-hover-pill">Xem chi tiết</span>
          <div class="car-star-bar">
            <span class="stars-gold" aria-label="Đánh giá 5 sao">&#9733;&#9733;&#9733;&#9733;&#9733;</span>
            <span>${VF.esc(lx.nhienLieu)} • ${lx.soCho} chỗ</span>
          </div>
        </button>
      `;
    }
    return `
      <button type="button" class="car-photo-wrap car-photo-trigger studio" data-action="open-detail" data-loaixe="${lx.maLoaiXe}" aria-label="Xem chi tiết ${VF.esc(lx.tenLoaiXe)}">
        ${VF.carIllustration(lx.hinhStyle, lx.nhienLieu, '#334155')}
        <div class="car-star-bar">
          <span class="stars-gold">&#9733;&#9733;&#9733;&#9733;&#9733;</span>
          <span>${VF.esc(lx.nhienLieu)} • ${lx.soCho} chỗ</span>
        </div>
      </button>
    `;
  }

  /* 1. Customer Public Storefront & Fleet Catalog */
  V.renderCustomerCatalog = function (container) {
    const kh = VF.engine.getKH(VF.ui.activeActorId) || VF.state.d4_khach_hang[0];
    const searchTab = VF.ui.filters.searchTab || 'all';
    const filterFuel = VF.ui.filters.fuel || (searchTab === 'ev' ? 'Điện' : '');
    const filterSeats = VF.ui.filters.seats || '';
    const filterPrice = VF.ui.filters.priceRange || '';
    const searchQ = (VF.ui.filters.q || '').toLowerCase();

    const list = VF.state.d1_loai_xe.filter((lx) => {
      if (filterFuel && lx.nhienLieu !== filterFuel) return false;
      if (filterSeats && String(lx.soCho) !== filterSeats) return false;
      if (filterPrice === 'under1m' && lx.giaThueNgay >= 1000000) return false;
      if (filterPrice === '1m_15m' && (lx.giaThueNgay < 1000000 || lx.giaThueNgay > 1500000)) return false;
      if (filterPrice === 'over15m' && lx.giaThueNgay <= 1500000) return false;
      if (searchQ && !(`${lx.tenLoaiXe} ${lx.hang} ${lx.cauHinh}`).toLowerCase().includes(searchQ)) return false;
      return true;
    });

    const surchargeRate = VF.engine.getCustomerSurchargeRate(kh.diemUyTin);
    const activeVouchers = VF.state.d13_voucher.filter((v) => v.maKH === kh.maKH && v.trangThai === 'Chưa dùng' && v.hanDung >= VF.todayStr());
    const parkInfo = VF.engine.getParkingStatus('');
    const readyCount = VF.state.d2_xe.filter((x) => x.trangThai === 'Sẵn sàng').length;

    let alertHtml = '';
    if (kh.trangThai === 'Cấm thuê') {
      alertHtml = `<div class="alert-box alert-danger"><strong>Hồ sơ đang bị tạm khóa đặt xe (0 điểm uy tín):</strong> Vui lòng liên hệ nhân viên quầy RCMS (1900 6868) để được hỗ trợ.</div>`;
    } else if (surchargeRate > 0) {
      alertHtml = `<div class="alert-box alert-warn"><strong>Thông báo điểm uy tín:</strong> Điểm hiện tại của bạn là <strong>${kh.diemUyTin}/100</strong>, đơn đặt mới áp dụng phụ thu <strong>+${Math.round(surchargeRate * 100)}%</strong> trên tiền thuê.</div>`;
    } else if (!kh.soGPLX) {
      alertHtml = `<div class="alert-box alert-info"><strong>Mẹo đặt xe tự lái:</strong> Hồ sơ chưa cập nhật Số GPLX – bạn có thể đặt hình thức <strong>Có tài xế</strong> ngay, hoặc bổ sung GPLX ở mục <em>Hồ sơ &amp; VIP</em> để thuê tự lái.</div>`;
    }

    container.innerHTML = `
      <!-- Redesigned Modern Hero + Full-Width Elevated Search Card -->
      <section class="rcms-hero" id="top">
        <div class="pub-container rcms-hero-grid">
          <div class="rcms-hero-copy">
            <div class="rcms-hero-kicker">RCMS • CHO THUÊ Ô TÔ TẠI TP.HCM</div>
            <h1>Thuê xe đời mới — Chủ động mọi hành trình</h1>
            <p class="rcms-hero-sub">Đội xe 5–7 chỗ xăng &amp; điện VinFast kiểm định định kỳ, phục vụ linh hoạt tự lái hoặc có tài xế. Giá thuê công khai, giao nhận nhanh tại TP.HCM.</p>
            <div class="rcms-trust-pills">
              <span class="rcms-trust-pill">${VF.icon('shield', 15)} Giá &amp; cọc minh bạch</span>
              <span class="rcms-trust-pill">${VF.icon('clock', 15)} Hủy sớm 24h hoàn 100% cọc</span>
              <span class="rcms-trust-pill">${VF.icon('tag', 15)} Ưu đãi thành viên VIP -10%</span>
            </div>
          </div>

          <div class="rcms-hero-stats" aria-label="Thông số nổi bật RCMS">
            <div class="hero-stat-card">
              <strong class="num">${VF.state.d1_loai_xe.length}</strong>
              <span>Dòng xe đời mới</span>
            </div>
            <div class="hero-stat-card">
              <strong class="num">${readyCount}/${VF.state.d2_xe.length}</strong>
              <span>Xe sẵn tại bãi</span>
            </div>
            <div class="hero-stat-card">
              <strong class="num">700K</strong>
              <span>Giá thuê từ / ngày</span>
            </div>
            <div class="hero-stat-card">
              <strong>MB Bank</strong>
              <span>Cọc nhanh 24/7</span>
            </div>
          </div>
        </div>

        <div class="pub-container rcms-search-wrap">
          <div class="rcms-search-card">
            <div class="rcms-search-tabs" role="tablist" aria-label="Loại hình thuê xe">
              <button type="button" class="rcms-search-tab ${searchTab === 'all' ? 'active' : ''}" data-search-tab="all">${VF.icon('car', 15)} Tất cả xe</button>
              <button type="button" class="rcms-search-tab ${searchTab === 'self' ? 'active' : ''}" data-search-tab="self">${VF.icon('user', 15)} Xe tự lái</button>
              <button type="button" class="rcms-search-tab ${searchTab === 'driver' ? 'active' : ''}" data-search-tab="driver">${VF.icon('wheel', 15)} Xe có tài xế</button>
              <button type="button" class="rcms-search-tab ${searchTab === 'ev' ? 'active' : ''}" data-search-tab="ev">${VF.icon('bolt', 15)} Xe điện VinFast</button>
            </div>
            <div class="rcms-search-bar">
              <div class="search-field-icon">
                ${VF.icon('search', 16)}
                <input id="fCarSearch" type="text" placeholder="Tìm tên xe, hãng xe (Vios, VinFast, Camry, Xpander...)" value="${VF.esc(VF.ui.filters.q || '')}">
              </div>
              <select id="fCarSeats" aria-label="Lọc số chỗ">
                <option value="">Tất cả số chỗ</option>
                <option value="5" ${filterSeats === '5' ? 'selected' : ''}>Xe 5 chỗ</option>
                <option value="7" ${filterSeats === '7' ? 'selected' : ''}>Xe 7 chỗ</option>
              </select>
              <select id="fCarPrice" aria-label="Lọc khoảng giá">
                <option value="">Tất cả mức giá</option>
                <option value="under1m" ${filterPrice === 'under1m' ? 'selected' : ''}>Dưới 1.000.000đ / ngày</option>
                <option value="1m_15m" ${filterPrice === '1m_15m' ? 'selected' : ''}>1.000.000đ – 1.500.000đ</option>
                <option value="over15m" ${filterPrice === 'over15m' ? 'selected' : ''}>Trên 1.500.000đ / ngày</option>
              </select>
              <button type="button" id="heroSearchBtn" class="rcms-search-btn">${VF.icon('search', 15)} Tìm xe ngay</button>
            </div>
          </div>
        </div>
      </section>

      <!-- Section 1: Featured Fleet 9-Col Grid + 3-Col Right Sidebar (No Facebook widgets) -->
      <section class="pub-section gray" id="fleetCatalogSection">
        <div class="pub-container">
          <div class="sec-heading-center">
            <h2>RCMS NỔI BẬT – LOẠI XE CHO THUÊ</h2>
            <p>Hãy trải nghiệm dịch vụ thuê xe tự lái &amp; có tài xế với đội xe được bảo trì định kỳ, quản lí tập trung tại ${VF.esc(parkInfo.bai.tenBai)}.</p>
          </div>

          ${alertHtml}

          <div class="pub-layout-9-3">
            <div>
              <div class="cat-strip">
                <h3>${searchTab === 'self' ? 'THUÊ XE TỰ LÁI' : searchTab === 'driver' ? 'THUÊ XE CÓ TÀI XẾ' : searchTab === 'ev' ? 'THUÊ XE ĐIỆN VINFAST' : 'DANH MỤC XE CHO THUÊ'} (${list.length})</h3>
                <div class="cat-filter-links">
                  <button type="button" class="cat-link ${!filterSeats && !filterFuel ? 'active' : ''}" data-quick-cat="all">› Tất cả</button>
                  <button type="button" class="cat-link ${filterSeats === '5' ? 'active' : ''}" data-quick-cat="5">› Xe 5 chỗ</button>
                  <button type="button" class="cat-link ${filterSeats === '7' ? 'active' : ''}" data-quick-cat="7">› Xe 7 chỗ</button>
                  <button type="button" class="cat-link ${filterFuel === 'Xăng' ? 'active' : ''}" data-quick-cat="Xăng">› Xe xăng</button>
                  <button type="button" class="cat-link ${filterFuel === 'Điện' ? 'active' : ''}" data-quick-cat="Điện">› Xe điện</button>
                </div>
              </div>

              ${list.length ? `
                <div class="fleet-grid-pub">
                  ${list.map((lx, idx) => {
                    const carsOfType = VF.state.d2_xe.filter((x) => x.maLoaiXe === lx.maLoaiXe);
                    const readyOfType = carsOfType.filter((x) => x.trangThai === 'Sẵn sàng').length;
                    return `
                      <article class="rcms-car-card">
                        ${renderCarPhoto(lx, idx)}
                        <div class="car-card-body">
                          <h4 class="car-card-title">
                            <button type="button" class="car-title-btn" data-action="open-detail" data-loaixe="${lx.maLoaiXe}">${VF.esc(lx.tenLoaiXe)}</button>
                          </h4>
                          <div class="car-card-specs">${VF.esc(lx.cauHinh)}</div>
                          <div class="car-price-row">
                            <span class="car-price-red num">${VF.vnd(lx.giaThueNgay)} <small>/ Ngày</small></span>
                            <span style="font-size:12px;color:var(--text-muted)">Cọc: <strong class="num">${VF.vnd(lx.tienCoc)}</strong></span>
                          </div>
                          <div class="car-sub-meta">
                            <span>Tài xế: <strong class="num">${VF.vnd(lx.phiTaiXeNgay)}/ng</strong></span>
                            <span>Bãi: <strong>${readyOfType}/${carsOfType.length}</strong> sẵn sàng</span>
                          </div>
                          <div class="car-actions-pair">
                            <button type="button" class="btn btn-sm car-btn-detail" data-action="open-detail" data-loaixe="${lx.maLoaiXe}">Xem chi tiết</button>
                            <button type="button" class="btn btn-primary btn-sm car-btn-book" data-action="open-booking" data-loaixe="${lx.maLoaiXe}" ${kh.trangThai === 'Cấm thuê' ? 'disabled' : ''}>Đặt xe ngay</button>
                          </div>
                        </div>
                      </article>
                    `;
                  }).join('')}
                </div>
              ` : '<div class="card"><div class="empty-state">Không tìm thấy dòng xe phù hợp bộ lọc hiện tại.</div></div>'}
            </div>

            <!-- Right Sidebar (Clean Functional RCMS Widgets - Zero Facebook/Social Clutter) -->
            <aside class="pub-sidebar" aria-label="Thông tin tài khoản và danh mục nhanh">
              <div class="side-widget">
                <div class="side-widget-head">
                  <div class="side-widget-icon">${VF.icon('user', 18)}</div>
                  <div class="side-widget-title">TÀI KHOẢN &amp; UY TÍN</div>
                </div>
                <div class="side-widget-body">
                  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
                    <strong>${VF.esc(kh.hoTen)}</strong>
                    ${statusBadge(kh.hangKH)}
                  </div>
                  <div style="font-size:12px;color:var(--text-muted);margin-bottom:8px">Mã KH: ${kh.maKH} • ${statusBadge(kh.trangThai)}</div>
                  <div style="display:flex;justify-content:space-between;font-size:12.5px;margin-bottom:4px">
                    <span>Điểm uy tín</span><strong class="num">${kh.diemUyTin}/100</strong>
                  </div>
                  <div class="progress-track" style="margin-bottom:10px">
                    <div class="progress-fill" style="width:${kh.diemUyTin}%;background:${kh.diemUyTin < 20 ? '#DC2626' : kh.diemUyTin < 50 ? '#D97706' : '#15803D'}"></div>
                  </div>
                  <div style="font-size:12.5px;margin-bottom:10px">
                    Voucher VIP khả dụng: <strong>${activeVouchers.length}</strong>
                    ${activeVouchers[0] ? `<span class="td-sub">Mã: <code>${VF.esc(activeVouchers[0].maVoucher)}</code> (-10%)</span>` : ''}
                  </div>
                  <div class="actions-row">
                    <button type="button" class="btn btn-primary btn-sm" style="flex:1" data-action="nav" data-view="cust_bookings">Phiếu &amp; Hợp đồng</button>
                    <button type="button" class="btn btn-sm" data-action="nav" data-view="cust_profile">Hồ sơ</button>
                  </div>
                </div>
              </div>

              <div class="side-widget">
                <div class="side-widget-head">
                  <div class="side-widget-icon">${VF.icon('car', 18)}</div>
                  <div class="side-widget-title">DANH MỤC THUÊ XE</div>
                </div>
                <div class="side-widget-body" style="padding:6px 14px">
                  <ul class="side-cat-list">
                    <li><button type="button" class="side-cat-btn" data-quick-cat="5"><span>Thuê xe 5 chỗ (Sedan / EV)</span><strong>${VF.state.d1_loai_xe.filter((x) => x.soCho === 5).length} dòng</strong></button></li>
                    <li><button type="button" class="side-cat-btn" data-quick-cat="7"><span>Thuê xe 7 chỗ (MPV / SUV)</span><strong>${VF.state.d1_loai_xe.filter((x) => x.soCho === 7).length} dòng</strong></button></li>
                    <li><button type="button" class="side-cat-btn" data-quick-cat="Điện"><span>Thuê xe điện VinFast</span><strong>${VF.state.d1_loai_xe.filter((x) => x.nhienLieu === 'Điện').length} dòng</strong></button></li>
                    <li><button type="button" class="side-cat-btn" data-search-tab="self"><span>Thuê xe tự lái (nhận tại bãi)</span><strong>&raquo;</strong></button></li>
                    <li><button type="button" class="side-cat-btn" data-search-tab="driver"><span>Thuê xe có tài xế công ty</span><strong>&raquo;</strong></button></li>
                  </ul>
                </div>
              </div>

              <div class="side-widget">
                <div class="side-widget-head">
                  <div class="side-widget-icon">${VF.icon('parking', 18)}</div>
                  <div class="side-widget-title">BÃI XE &amp; HỖ TRỢ RCMS</div>
                </div>
                <div class="side-widget-body">
                  <div style="margin-bottom:6px"><strong>${VF.esc(parkInfo.bai.tenBai)}</strong></div>
                  <div style="font-size:12.5px;color:var(--text-secondary);margin-bottom:8px">${VF.esc(parkInfo.bai.diaChi)}</div>
                  <div class="summary-box" style="margin-bottom:10px;padding:9px 10px;font-size:12.5px">
                    <div class="summary-line"><span>Xe sẵn sàng</span><strong>${readyCount} / ${VF.state.d2_xe.length} xe</strong></div>
                    <div class="summary-line"><span>Chỗ trống bãi</span><strong>${parkInfo.soChoTrong} / ${parkInfo.bai.sucChua} ô</strong></div>
                    <div class="summary-line"><span>Trạm sạc điện</span><strong>${VF.esc(parkInfo.bai.tramSac)}</strong></div>
                    <div class="summary-line"><span>Hotline 24/7</span><strong>1900 6868</strong></div>
                  </div>
                  <button type="button" class="btn btn-soft btn-sm" style="width:100%" data-action="nav" data-view="cust_bookings">Tra cứu đơn đặt của tôi</button>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </section>

      <!-- Section 2: Service Pillars & 7-Stage Process -->
      <section class="pub-section white">
        <div class="pub-container">
          <div class="sec-heading-center">
            <h2>QUY TRÌNH &amp; CAM KẾT DỊCH VỤ RCMS</h2>
            <p>Quy trình 7 bước rõ ràng giúp bạn an tâm trọn vẹn từ lúc chọn xe giữ chỗ đến khi nhận hóa đơn.</p>
          </div>

          <div class="pillars-grid" style="margin-bottom:26px">
            <div class="pillar-card">
              <div class="pillar-icon">${VF.icon('car', 20)}</div>
              <h4>Tự lái &amp; Có tài xế</h4>
              <p>Linh hoạt nhận xe tại bãi RCMS – Phường Thạnh Mỹ Tây (có GPLX) hoặc chọn tài xế công ty đón tận nơi đúng giờ.</p>
            </div>
            <div class="pillar-card">
              <div class="pillar-icon">${VF.icon('card', 20)}</div>
              <h4>Cọc giữ chỗ rõ ràng</h4>
              <p>Tiền cọc tối đa 90% giá thuê 1 ngày, được trừ trực tiếp vào hóa đơn thanh toán, không thu cọc lần hai lúc giao xe.</p>
            </div>
            <div class="pillar-card">
              <div class="pillar-icon">${VF.icon('shield', 20)}</div>
              <h4>Chính sách hủy mốc 24h</h4>
              <p>Hủy sớm trong 24h sau cọc hoặc trước giờ nhận ≥ 24h được hoàn đủ 100% cọc &amp; trả lại voucher VIP giữ nguyên hạn.</p>
            </div>
            <div class="pillar-card">
              <div class="pillar-icon">${VF.icon('wrench', 20)}</div>
              <h4>Bảo trì &amp; Uy tín minh bạch</h4>
              <p>Xe hư hỏng hoặc đến hạn KM tự động lập phiếu kỹ thuật. Khách không vi phạm được cộng +5 điểm uy tín mỗi chuyến.</p>
            </div>
          </div>

          <div class="steps-strip">
            ${[
              ['1', 'Đăng ký hồ sơ', 'Kiểm tra CCCD, GPLX & điểm uy tín'],
              ['2', 'Chọn xe trống', 'Chọn đúng biển số & màu xe yêu thích'],
              ['3', 'Đặt cọc giữ chỗ', 'Chuyển khoản MB Bank, chốt giá cố định'],
              ['4', 'Phân công tài xế', 'Điều phối tài xế (nếu thuê có tài)'],
              ['5', 'Ký HĐ & Giao xe', 'Xác nhận hợp đồng, kiểm tra nhận xe'],
              ['6', 'Trả xe & Đối chiếu', 'Kiểm tra tình trạng xe, tính phí rõ ràng'],
              ['7', 'Thanh toán & HĐ', 'Trừ tiền cọc đã đóng, xuất hóa đơn']
            ].map(([n, t, s]) => `<div class="step-box"><div class="step-num">${n}</div><strong>${t}</strong><span>${s}</span></div>`).join('')}
          </div>
        </div>
      </section>
    `;

    const applySearch = () => {
      VF.ui.filters.q = container.querySelector('#fCarSearch').value;
      VF.ui.filters.seats = container.querySelector('#fCarSeats').value;
      VF.ui.filters.priceRange = container.querySelector('#fCarPrice').value;
      VF.render();
      const target = document.getElementById('fleetCatalogSection');
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };

    container.querySelector('#heroSearchBtn').addEventListener('click', applySearch);
    container.querySelector('#fCarSearch').addEventListener('keydown', (e) => { if (e.key === 'Enter') applySearch(); });
    container.querySelector('#fCarSeats').addEventListener('change', (e) => { VF.ui.filters.seats = e.target.value; VF.render(); });
    container.querySelector('#fCarPrice').addEventListener('change', (e) => { VF.ui.filters.priceRange = e.target.value; VF.render(); });

    container.querySelectorAll('[data-search-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const t = btn.dataset.searchTab;
        VF.ui.filters.searchTab = t;
        VF.ui.filters.fuel = t === 'ev' ? 'Điện' : '';
        VF.render();
      });
    });

    container.querySelectorAll('[data-quick-cat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const c = btn.dataset.quickCat;
        if (c === 'all') { VF.ui.filters.seats = ''; VF.ui.filters.fuel = ''; VF.ui.filters.searchTab = 'all'; }
        else if (c === '5' || c === '7') { VF.ui.filters.seats = c; }
        else { VF.ui.filters.fuel = c; VF.ui.filters.searchTab = c === 'Điện' ? 'ev' : 'all'; }
        VF.render();
      });
    });

    container.querySelectorAll('[data-action="open-detail"]').forEach((btn) => {
      btn.addEventListener('click', () => V.openCarDetailModal(btn.dataset.loaixe, searchTab === 'driver' ? 'Có tài xế' : searchTab === 'self' ? 'Tự lái' : null));
    });
    container.querySelectorAll('[data-action="open-booking"]').forEach((btn) => {
      btn.addEventListener('click', () => V.openBookingModal(btn.dataset.loaixe, searchTab === 'driver' ? 'Có tài xế' : searchTab === 'self' ? 'Tự lái' : null));
    });
  };

  /* Modal: Chi tiết dòng xe & danh sách xe thực tế tại bãi BAI01 */
  V.openCarDetailModal = function (maLoaiXe, preferredMode) {
    const kh = VF.engine.getKH(VF.ui.activeActorId) || VF.state.d4_khach_hang[0];
    const lx = VF.engine.getLoaiXe(maLoaiXe);
    if (!lx) return;

    const cars = VF.state.d2_xe.filter((x) => x.maLoaiXe === lx.maLoaiXe);
    const readyCars = cars.filter((x) => x.trangThai === 'Sẵn sàng');
    const isEv = lx.nhienLieu === 'Điện';
    const segmentLabel = lx.soCho >= 7 ? 'Xe 7 chỗ (Gia đình / Doanh nghiệp)' : (isEv ? 'Ô tô điện thông minh 5 chỗ' : 'Xe 5 chỗ tiện nghi');

    const defaultPicked = readyCars[0] || null;
    let selectedMaXe = defaultPicked ? defaultPicked.maXe : '';

    const bodyHtml = `
      <div class="car-detail-hero">
        <div class="car-detail-photo">
          <img src="${VF.esc(lx.anhXe)}" alt="${VF.esc(lx.tenLoaiXe)}" width="960" height="540">
          ${lx.badgeTag ? `<span class="car-hot-badge ${isEv ? 'ev' : lx.badgeTag === 'VIP' ? 'vip' : ''}">${VF.esc(lx.badgeTag)}</span>` : ''}
          <div class="car-star-bar">
            <span class="stars-gold">&#9733;&#9733;&#9733;&#9733;&#9733;</span>
            <span>${VF.esc(lx.hang)} • ${lx.soCho} chỗ • ${VF.esc(lx.nhienLieu)}</span>
          </div>
        </div>

        <div class="car-detail-overview">
          <div class="car-detail-kicker">${VF.esc(lx.hang.toUpperCase())} • MÃ DÒNG ${VF.esc(lx.maLoaiXe)}</div>
          <h3 class="car-detail-name">${VF.esc(lx.tenLoaiXe)}</h3>
          <p class="car-detail-desc">${VF.esc(lx.cauHinh)}</p>

          <div class="car-detail-price-box">
            <div>
              <div class="car-detail-price-main num">${VF.vnd(lx.giaThueNgay)} <small>/ ngày</small></div>
              <div class="car-detail-price-sub">Cọc giữ chỗ: <strong class="num">${VF.vnd(lx.tienCoc)}</strong> (trừ thẳng vào hóa đơn)</div>
            </div>
            <span class="badge ${readyCars.length > 0 ? 'badge-success' : 'badge-warn'}">${readyCars.length}/${cars.length} xe sẵn sàng</span>
          </div>

          <div class="car-detail-chips">
            <span class="detail-chip">${VF.icon('users', 14)} ${lx.soCho} chỗ ngồi</span>
            <span class="detail-chip">${VF.icon(isEv ? 'bolt' : 'fuel', 14)} Nhiên liệu: ${VF.esc(lx.nhienLieu)}</span>
            <span class="detail-chip">${VF.icon('wheel', 14)} Tài xế: ${VF.vnd(lx.phiTaiXeNgay)}/ngày</span>
            <span class="detail-chip">${VF.icon('parking', 14)} Bãi xe RCMS (Thạnh Mỹ Tây)</span>
          </div>
        </div>
      </div>

      <div class="car-detail-grid">
        <div class="summary-box">
          <strong style="margin-bottom:4px;font-size:13.5px">Thông số &amp; Điều kiện thuê</strong>
          <div class="summary-line"><span>Hãng sản xuất</span><strong>${VF.esc(lx.hang)}</strong></div>
          <div class="summary-line"><span>Phân khúc</span><strong>${segmentLabel}</strong></div>
          <div class="summary-line"><span>Thuê tự lái</span><strong>Nhận &amp; trả tại bãi (cần CCCD + GPLX)</strong></div>
          <div class="summary-line"><span>Thuê có tài xế</span><strong>Đón tận nơi (không cần GPLX)</strong></div>
          <div class="summary-line"><span>Chính sách hủy</span><strong>Hoàn 100% cọc khi hủy sớm mốc 24h</strong></div>
        </div>

        <div class="summary-box">
          <strong style="margin-bottom:4px;font-size:13.5px">Biểu giá &amp; Phụ phí công khai</strong>
          <div class="summary-line"><span>Giá thuê theo ngày</span><strong class="num">${VF.vnd(lx.giaThueNgay)} / ngày</strong></div>
          <div class="summary-line"><span>Tiền cọc giữ chỗ</span><strong class="num" style="color:var(--brand)">${VF.vnd(lx.tienCoc)}</strong></div>
          <div class="summary-line"><span>Phí tài xế công ty</span><strong class="num">${VF.vnd(lx.phiTaiXeNgay)} / ngày</strong></div>
          <div class="summary-line"><span>Phụ phí trả quá giờ</span><strong class="num">${VF.vnd(lx.phuPhiQuaGio)} / giờ</strong></div>
          <div class="summary-line"><span>Phụ phí thiếu ${isEv ? 'pin' : 'nhiên liệu'}</span><strong class="num">${VF.vnd(lx.phuPhiThieuNhienLieu)} / mức</strong></div>
        </div>
      </div>

      <div style="margin-top:14px">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px">
          <div style="font-size:13.5px;font-weight:700">Danh sách xe thực tế tại Bãi RCMS (${cars.length} xe)</div>
          <div style="font-size:12px;color:var(--text-secondary)">${readyCars.length > 1 ? 'Bấm chọn 1 trong các xe sẵn sàng bên dưới để đặt đúng biển số &amp; màu xe' : readyCars.length === 1 ? 'Đã tự động chọn xe đang sẵn sàng' : 'Hiện chưa có xe sẵn sàng tại bãi'}</div>
        </div>
        <div class="table-wrap" style="border:1px solid var(--border);border-radius:8px">
          <table>
            <thead>
              <tr>
                <th style="width:46px;text-align:center">Chọn</th>
                <th>Biển số</th>
                <th>Màu sắc</th>
                <th class="num">Năm SX</th>
                <th class="num">Số KM</th>
                <th class="num">${isEv ? 'Mức pin' : 'Nhiên liệu'}</th>
                <th>Vị trí bãi</th>
                <th>Trạng thái</th>
              </tr>
            </thead>
            <tbody>
              ${cars.map((c) => {
                const isReady = c.trangThai === 'Sẵn sàng';
                const isSelected = c.maXe === selectedMaXe;
                return `
                  <tr class="car-pick-row ${isReady ? 'is-selectable' : 'is-disabled'} ${isSelected ? 'is-selected' : ''}" data-pick-maxe="${VF.esc(c.maXe)}" data-ready="${isReady ? '1' : '0'}">
                    <td style="text-align:center">
                      <input type="radio" name="detailPickVehicle" value="${VF.esc(c.maXe)}" ${isSelected ? 'checked' : ''} ${isReady ? '' : 'disabled'} aria-label="Chọn xe biển số ${VF.esc(c.bienSo)} màu ${VF.esc(c.mau)}">
                    </td>
                    <td><strong>${VF.esc(c.bienSo)}</strong></td>
                    <td>${VF.esc(c.mau)}</td>
                    <td class="num">${c.namSX}</td>
                    <td class="num">${Number(c.soKm || 0).toLocaleString('vi-VN')} km</td>
                    <td class="num">${c.mucNhienLieu}%</td>
                    <td><code>${VF.esc(c.viTriO)}</code></td>
                    <td>${statusBadge(c.trangThai)}</td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    const buildBookLabel = (maXe) => {
      const picked = cars.find((c) => c.maXe === maXe);
      return picked
        ? `${VF.icon('calendar', 16)} Đặt xe ${VF.esc(picked.bienSo)} (${VF.esc(picked.mau)})`
        : `${VF.icon('calendar', 16)} Đặt xe &amp; Cọc giữ chỗ ngay`;
    };

    VF.openDialog(
      `Chi tiết xe – ${lx.tenLoaiXe}`,
      bodyHtml,
      `<button type="button" class="btn" data-close-dialog>Đóng</button>
       <button type="button" id="detailBookNowBtn" class="btn btn-primary" ${kh && kh.trangThai === 'Cấm thuê' ? 'disabled' : ''}>${buildBookLabel(selectedMaXe)}</button>`,
      { wide: true }
    );

    const bookBtn = document.getElementById('detailBookNowBtn');
    const selectVehicleRow = (maXe) => {
      selectedMaXe = maXe;
      document.querySelectorAll('#vfDialogBody .car-pick-row').forEach((tr) => {
        const match = tr.dataset.pickMaxe === maXe;
        tr.classList.toggle('is-selected', match);
        const radio = tr.querySelector('input[type="radio"]');
        if (radio) radio.checked = match;
      });
      if (bookBtn) bookBtn.innerHTML = buildBookLabel(maXe);
    };

    document.querySelectorAll('#vfDialogBody .car-pick-row[data-ready="1"]').forEach((tr) => {
      tr.addEventListener('click', () => selectVehicleRow(tr.dataset.pickMaxe));
    });

    if (bookBtn) {
      bookBtn.addEventListener('click', () => {
        V.openBookingModal(lx.maLoaiXe, preferredMode, selectedMaXe);
      });
    }
  };

  /* Modal: 5.1.1 -> 5.1.4 Đặt xe & Cọc giữ chỗ trực tuyến */
  V.openBookingModal = function (maLoaiXe, preferredMode, preselectedMaXe) {
    const kh = VF.engine.getKH(VF.ui.activeActorId) || VF.state.d4_khach_hang[0];
    const lx = VF.engine.getLoaiXe(maLoaiXe);
    if (!lx || !kh) return;

    const carsOfModel = VF.state.d2_xe.filter((x) => x.maLoaiXe === maLoaiXe);
    const defaultCar = (preselectedMaXe && carsOfModel.find((x) => x.maXe === preselectedMaXe && x.trangThai === 'Sẵn sàng'))
      || carsOfModel.find((x) => x.trangThai === 'Sẵn sàng')
      || carsOfModel[0];
    const initialMaXe = defaultCar ? defaultCar.maXe : '';

    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(9, 0, 0, 0);
    const endDay = new Date(tomorrow);
    endDay.setDate(endDay.getDate() + 2);
    const pad = (n) => String(n).padStart(2, '0');
    const toLocal = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;

    const vouchers = VF.state.d13_voucher.filter((v) => v.maKH === kh.maKH && v.trangThai === 'Chưa dùng' && v.hanDung >= VF.todayStr());
    const defaultMode = preferredMode || (kh.soGPLX ? 'Tự lái' : 'Có tài xế');

    const bodyHtml = `
      <form id="bookingForm" class="form-grid" novalidate>
        <div class="form-field">
          <label>Khách hàng</label>
          <input type="text" value="${VF.esc(kh.hoTen)} (${kh.maKH} • ${kh.diemUyTin}đ • ${kh.hangKH})" disabled>
        </div>
        <div class="form-field">
          <label for="bkMode">Hình thức thuê</label>
          <select id="bkMode" name="hinhThucThue">
            <option value="Tự lái" ${defaultMode === 'Tự lái' ? 'selected' : ''}>Tự lái (nhận &amp; trả tại bãi – cần GPLX)</option>
            <option value="Có tài xế" ${defaultMode === 'Có tài xế' ? 'selected' : ''}>Có tài xế công ty (đón tại điểm đón)</option>
          </select>
        </div>
        <div class="form-field full">
          <label for="bkVehicle">Chọn xe cụ thể (Biển số &amp; Màu sắc)</label>
          <select id="bkVehicle" name="maXe">
            ${carsOfModel.map((c) => {
              const isAvail = c.trangThai !== 'Đang bảo trì' && c.trangThai !== 'Ngưng hoạt động';
              return `<option value="${VF.esc(c.maXe)}" ${c.maXe === initialMaXe ? 'selected' : ''} ${isAvail ? '' : 'disabled'}>${VF.esc(c.bienSo)} – ${VF.esc(c.mau)} (${c.namSX} • Ô ${VF.esc(c.viTriO)} • ${VF.esc(c.trangThai)})</option>`;
            }).join('')}
          </select>
        </div>
        <div class="form-field">
          <label for="bkStart">Thời gian nhận dự kiến</label>
          <input id="bkStart" name="thoiGianNhan" type="datetime-local" value="${toLocal(tomorrow)}" required>
        </div>
        <div class="form-field">
          <label for="bkEnd">Thời gian trả dự kiến</label>
          <input id="bkEnd" name="thoiGianTraDuKien" type="datetime-local" value="${toLocal(endDay)}" required>
        </div>
        <div id="bkPickupWrap" class="form-field full" style="${defaultMode === 'Có tài xế' ? '' : 'display:none'}">
          <label for="bkPickup">Điểm đón khách (bắt buộc khi thuê có tài xế)</label>
          <input id="bkPickup" name="diemDon" type="text" placeholder="Ví dụ: Số 02 Võ Oanh, Phường Thạnh Mỹ Tây, TP.HCM">
        </div>
        <div class="form-field">
          <label for="bkVoucher">Voucher ưu đãi VIP</label>
          <select id="bkVoucher" name="maVoucher">
            <option value="">Không áp dụng voucher</option>
            ${vouchers.map((v) => `<option value="${VF.esc(v.maVoucher)}">${VF.esc(v.maVoucher)} (Giảm ${Math.round(v.tiLeGiam * 100)}% tiền thuê • HSD ${VF.fmtDateTime(v.hanDung)})</option>`).join('')}
          </select>
        </div>
        <div class="form-field">
          <label for="bkMethod">Phương thức cọc trực tuyến</label>
          <select id="bkMethod" name="hinhThucCoc">
            <option value="Chuyển khoản">Chuyển khoản (MB Bank)</option>
            <option value="Thẻ">Thẻ ATM / Quốc tế</option>
            <option value="Ví điện tử">Ví điện tử</option>
          </select>
        </div>
        <div id="bkEstimateBox" class="form-field full"></div>
        <div class="form-field full">
          <div class="alert-box alert-info" style="margin-bottom:0;font-size:12.5px">
            <strong>Chính sách cọc &amp; hủy:</strong> Phiếu đã xác nhận không đổi trực tiếp. Hủy sớm (trước giờ nhận và trong vòng 24h sau cọc hoặc còn ≥ 24h trước giờ nhận) được hoàn đủ 100% cọc &amp; trả voucher. Hủy muộn hoặc quá hạn 24h sau giờ nhận sẽ mất cọc.
          </div>
        </div>
      </form>
    `;

    VF.openDialog(
      `Đặt xe & Cọc giữ chỗ – ${lx.tenLoaiXe}`,
      bodyHtml,
      `<button type="button" class="btn" data-close-dialog>Đóng</button>
       <button type="button" id="bkSubmitBtn" class="btn btn-primary">Tiếp tục sang Cổng thanh toán</button>`
    );

    const form = document.getElementById('bookingForm');
    const pickupWrap = document.getElementById('bkPickupWrap');
    const estBox = document.getElementById('bkEstimateBox');

    function updatePreview() {
      const fd = new FormData(form);
      const mode = fd.get('hinhThucThue');
      pickupWrap.style.display = mode === 'Có tài xế' ? '' : 'none';
      const est = VF.engine.estimateBooking({
        maKH: kh.maKH,
        maLoaiXe,
        hinhThucThue: mode,
        thoiGianNhan: fd.get('thoiGianNhan'),
        thoiGianTraDuKien: fd.get('thoiGianTraDuKien'),
        maVoucher: fd.get('maVoucher')
      });
      if (!est) {
        estBox.innerHTML = `<div class="alert-box alert-danger" style="margin:0">Thời gian trả dự kiến phải sau thời gian nhận.</div>`;
        return;
      }
      estBox.innerHTML = `
        <div class="summary-box">
          <div class="summary-line"><span>Số ngày thuê dự kiến (làm tròn theo ngày)</span><strong class="num">${est.soNgayThue} ngày</strong></div>
          <div class="summary-line"><span>Tiền thuê gốc (${VF.vnd(est.donGiaThue)}/ngày)</span><span class="num">${VF.vnd(est.tienThueGoc)}</span></div>
          ${est.phuThuUyTin > 0 ? `<div class="summary-line" style="color:var(--warn-text)"><span>Phụ thu uy tín (+${Math.round(est.tiLePhuThu * 100)}%)</span><span class="num">+${VF.vnd(est.phuThuUyTin)}</span></div>` : ''}
          ${est.giamGia > 0 ? `<div class="summary-line" style="color:var(--success-text)"><span>Giảm giá Voucher VIP (-${Math.round(est.tiLeGiam * 100)}% tiền thuê)</span><span class="num">-${VF.vnd(est.giamGia)}</span></div>` : ''}
          ${est.phiTaiXe > 0 ? `<div class="summary-line"><span>Phí tài xế (${VF.vnd(est.phiTaiXeNgay)}/ngày)</span><span class="num">+${VF.vnd(est.phiTaiXe)}</span></div>` : ''}
          <div class="summary-line total"><span>Dự kiến tổng tiền thuê</span><span class="num">${VF.vnd(est.tongDuKien)}</span></div>
          <div class="summary-line" style="color:var(--brand);font-weight:700"><span>Tiền cọc giữ chỗ thanh toán ngay (trừ vào hóa đơn)</span><span class="num">${VF.vnd(est.tienCoc)}</span></div>
        </div>
      `;
    }

    form.addEventListener('input', updatePreview);
    form.addEventListener('change', updatePreview);
    updatePreview();

    document.getElementById('bkSubmitBtn').addEventListener('click', () => {
      const fd = new FormData(form);
      const res = VF.engine.createDepositRequest({
        maKH: kh.maKH,
        maLoaiXe,
        maXe: fd.get('maXe'),
        hinhThucThue: fd.get('hinhThucThue'),
        thoiGianNhan: fd.get('thoiGianNhan'),
        thoiGianTraDuKien: fd.get('thoiGianTraDuKien'),
        diemDon: fd.get('diemDon'),
        maVoucher: fd.get('maVoucher'),
        hinhThucCoc: fd.get('hinhThucCoc')
      });
      if (!res.ok) return VF.toast(res.error, 'err');
      V.openGatewayModal(res.request.id);
    });
  };

  /* Interactive Payment Gateway Modal */
  V.openGatewayModal = function (reqId) {
    const req = VF.state.payment_requests.find((r) => r.id === reqId);
    if (!req) return;
    const isDeposit = req.kind === 'DEPOSIT';
    const isInvoice = req.kind === 'INVOICE';
    const title = isDeposit
      ? `Cổng thanh toán RCMS – Thu cọc (${req.id})`
      : isInvoice
        ? `Cổng thanh toán RCMS – Thanh toán hóa đơn (${req.refCode})`
        : `Cổng thanh toán RCMS – Hoàn tiền cọc (${req.refCode})`;

    const transferMemo = `RCMS ${req.refCode}`;
    const bodyHtml = `
      <div class="qr-card qr-card-vietqr">
        <div class="vietqr-box">
          <img src="images/vietqr-rcms.jpg" alt="Mã QR MB Bank – NGUYEN TRONG TRINH – 0905032633" width="360" height="436" class="vietqr-img">
          <div class="vietqr-caption">Quét mã QR bằng ứng dụng MB Bank / Ngân hàng</div>
        </div>
        <div class="vietqr-details">
          <div style="font-size:12px;color:var(--text-muted);display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
            <span>Mã YC: <strong>${VF.esc(req.id)}</strong> • Tham chiếu: <strong>${VF.esc(req.refCode)}</strong></span>
            ${statusBadge(req.status)}
          </div>
          <div style="font-size:22px;font-weight:800;color:var(--brand);margin:6px 0 10px" class="num">${VF.vnd(req.amount)}</div>
          <div class="bank-info-list">
            <div class="bank-info-row">
              <span>Ngân hàng</span>
              <strong>MB Bank (Ngân hàng TMCP Quân đội)</strong>
            </div>
            <div class="bank-info-row">
              <span>Chủ tài khoản</span>
              <strong>NGUYEN TRONG TRINH</strong>
            </div>
            <div class="bank-info-row">
              <span>Số tài khoản</span>
              <span class="bank-copy-wrap">
                <strong class="num" style="letter-spacing:0.03em">0905032633</strong>
                <button type="button" class="btn-copy-mini" data-copy-val="0905032633">${VF.icon('copy', 13)} Sao chép</button>
              </span>
            </div>
            <div class="bank-info-row">
              <span>Nội dung CK</span>
              <span class="bank-copy-wrap">
                <code>${VF.esc(transferMemo)}</code>
                <button type="button" class="btn-copy-mini" data-copy-val="${VF.esc(transferMemo)}">${VF.icon('copy', 13)} Sao chép</button>
              </span>
            </div>
            <div class="bank-info-row">
              <span>Phương thức</span>
              <strong>${VF.esc(req.method)}</strong>
            </div>
            ${req.bookingDraft && req.bookingDraft.bienSo ? `
            <div class="bank-info-row">
              <span>Xe đã chọn</span>
              <strong>${VF.esc(req.bookingDraft.bienSo)}</strong>
            </div>` : ''}
          </div>
          <div style="font-size:12px;color:var(--text-secondary);margin-top:8px">
            Vui lòng quét mã QR MB Bank bên trái hoặc chuyển khoản đúng số tiền và nội dung để hệ thống RCMS xác nhận giao dịch.
          </div>
        </div>
      </div>

      <div class="form-field" style="margin-bottom:14px">
        <label for="gwBankRef">Mã giao dịch chuyển khoản MB Bank (không bắt buộc)</label>
        <input id="gwBankRef" type="text" placeholder="Ví dụ: MB20261230001">
      </div>

      ${VF.ui.role === 'KH' ? `
        <div class="actions-row" style="margin-bottom:10px">
          ${req.method === 'Chuyển khoản'
            ? `<button type="button" id="gwReconcile" class="btn btn-primary" style="flex:1;justify-content:center;min-height:42px">${VF.icon('check', 16)} Tôi đã chuyển khoản MB Bank – Gửi xác nhận</button>`
            : `<button type="button" id="gwSuccess" class="btn btn-primary" style="flex:1;justify-content:center;min-height:42px">${VF.icon('check', 16)} Xác nhận thanh toán ngay</button>`}
        </div>
        <details class="gw-demo-details">
          <summary>Tùy chọn mô phỏng phản hồi ngân hàng (dành cho Demo)</summary>
          <div class="actions-row" style="margin-top:10px">
            ${req.method === 'Chuyển khoản' ? `<button type="button" id="gwSuccess" class="btn btn-success btn-sm">${VF.icon('check', 15)} Xác nhận thành công tức thì</button>` : ''}
            ${isDeposit ? `<button type="button" id="gwConflict" class="btn btn-soft btn-sm">Mô phỏng trùng lịch (tự hoàn cọc)</button>` : ''}
            <button type="button" id="gwFail" class="btn btn-danger btn-sm">${VF.icon('x', 15)} Mô phỏng giao dịch thất bại</button>
          </div>
        </details>
      ` : `
        <div class="alert-box alert-info" style="font-size:12.5px">
          Chọn trạng thái phản hồi từ <strong>Cổng thanh toán</strong> để xử lí giao dịch:
        </div>
        <div class="actions-row">
          <button type="button" id="gwSuccess" class="btn btn-success">${VF.icon('check', 16)} Thanh toán thành công (tự động)</button>
          ${req.method === 'Chuyển khoản' ? `<button type="button" id="gwReconcile" class="btn btn-soft">Chuyển chờ NV đối soát QR</button>` : ''}
          ${isDeposit ? `<button type="button" id="gwConflict" class="btn btn-soft">Thành công nhưng trùng lịch (Hoàn cọc)</button>` : ''}
          <button type="button" id="gwFail" class="btn btn-danger">${VF.icon('x', 16)} Thanh toán thất bại</button>
        </div>
      `}
    `;

    VF.openDialog(
      title,
      bodyHtml,
      `<button type="button" class="btn" data-close-dialog>${VF.ui.role === 'KH' ? 'Đóng / Thanh toán sau' : 'Đóng'}</button>`
    );

    document.querySelectorAll('#vfDialogBody [data-copy-val]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const val = btn.dataset.copyVal;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(val).then(() => VF.toast(`Đã sao chép: ${val}`, 'ok')).catch(() => VF.toast(`Giá trị: ${val}`, 'ok'));
        } else {
          VF.toast(`Giá trị: ${val}`, 'ok');
        }
      });
    });

    const handle = (outcome) => {
      const bankRef = document.getElementById('gwBankRef').value;
      const res = isDeposit
        ? VF.engine.resolveDepositPayment(req.id, outcome, bankRef)
        : VF.engine.resolveInvoicePayment(req.id, outcome, bankRef);
      if (!res.ok) return VF.toast(res.error, 'err');
      VF.closeDialog();
      VF.toast(res.message, outcome === 'FAIL' ? 'warn' : 'ok');
      VF.render();
    };

    const sucBtn = document.getElementById('gwSuccess');
    if (sucBtn) sucBtn.addEventListener('click', () => handle('SUCCESS'));
    const failBtn = document.getElementById('gwFail');
    if (failBtn) failBtn.addEventListener('click', () => handle('FAIL'));
    const recBtn = document.getElementById('gwReconcile');
    if (recBtn) recBtn.addEventListener('click', () => handle('PENDING_RECONCILE'));
    const confBtn = document.getElementById('gwConflict');
    if (confBtn) confBtn.addEventListener('click', () => handle('CONFLICT'));
  };

  /* 2. Customer Bookings, Contracts & Invoices */
  V.renderCustomerBookings = function (container) {
    const kh = VF.engine.getKH(VF.ui.activeActorId) || VF.state.d4_khach_hang[0];
    const bookings = VF.state.d8_phieu_dat_xe.filter((p) => p.maKH === kh.maKH);
    const contracts = VF.state.d9_hop_dong_thue.filter((h) => h.maKH === kh.maKH);
    const invoices = VF.state.d10_hoa_don.filter((i) => i.maKH === kh.maKH);
    const pendingReqs = VF.state.payment_requests.filter((r) => (r.maKH === kh.maKH || (r.bookingDraft && r.bookingDraft.maKH === kh.maKH)) && ['Chờ thanh toán', 'Chờ đối soát QR', 'Chờ cổng xử lí'].includes(r.status));

    container.innerHTML = `<div class="pub-inner-page">
      <div class="section-header">
        <div>
          <h2>Phiếu đặt, Hợp đồng &amp; Hóa đơn của ${VF.esc(kh.hoTen)}</h2>
          <p class="section-desc">Theo dõi đầy đủ trạng thái chuyến đi từ đặt cọc giữ chỗ → xác nhận hợp đồng → thanh toán &amp; hóa đơn.</p>
        </div>
        <button type="button" class="btn btn-primary" data-action="nav" data-view="cust_catalog">${VF.icon('plus', 16)} Đặt xe mới</button>
      </div>

      ${pendingReqs.length ? `
        <div class="card">
          <div class="card-header"><h3 class="card-title">Yêu cầu thanh toán / hoàn cọc đang chờ (${pendingReqs.length})</h3></div>
          <div class="table-wrap">
            <table>
              <thead><tr><th>Mã YC</th><th>Loại</th><th>Tham chiếu</th><th class="num">Số tiền</th><th>Phương thức</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>
              <tbody>
                ${pendingReqs.map((r) => `
                  <tr>
                    <td><strong>${VF.esc(r.id)}</strong></td>
                    <td>${r.kind === 'DEPOSIT' ? 'Thu cọc' : r.kind === 'INVOICE' ? 'Thanh toán HĐ' : 'Hoàn tiền cọc'}</td>
                    <td>${VF.esc(r.refCode)}</td>
                    <td class="num"><strong>${VF.vnd(r.amount)}</strong></td>
                    <td>${VF.esc(r.method)}</td>
                    <td>${statusBadge(r.status)}</td>
                    <td>
                      ${r.status === 'Chờ thanh toán' ? `<button type="button" class="btn btn-primary btn-sm" data-open-gw="${r.id}">Mở cổng thanh toán</button>` : '<span class="td-sub">Đang chờ đối soát / cổng xử lí</span>'}
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      ` : ''}

      <div class="card">
        <div class="card-header"><h3 class="card-title">Phiếu đặt xe đã xác nhận cọc (${bookings.length})</h3></div>
        <div class="table-wrap">
          ${bookings.length ? `
            <table>
              <thead>
                <tr><th>Mã phiếu</th><th>Xe &amp; Hình thức</th><th>Nhận – Trả dự kiến</th><th class="num">Dự kiến / Cọc</th><th>Trạng thái</th><th>Thao tác</th></tr>
              </thead>
              <tbody>
                ${bookings.map((p) => {
                  const lx = VF.engine.getLoaiXe(p.maLoaiXe);
                  const tx = p.maTaiXe ? VF.engine.getTX(p.maTaiXe) : null;
                  return `
                    <tr>
                      <td><strong>${VF.esc(p.maDatXe)}</strong><span class="td-sub">Cọc: ${VF.fmtDateTime(p.thoiDiemCoc)}</span></td>
                      <td>
                        <strong>${VF.esc(lx ? lx.tenLoaiXe : p.maLoaiXe)}</strong> (${VF.esc(p.bienSo)})
                        <span class="td-sub">${VF.esc(p.hinhThucThue)}${tx ? ` • TX: ${VF.esc(tx.hoTen)} (${VF.esc(tx.sdt)})` : p.hinhThucThue === 'Có tài xế' ? ` • ${VF.esc(p.trangThaiPhanCong)}` : ''}</span>
                      </td>
                      <td>${VF.fmtDateTime(p.thoiGianNhan)}<span class="td-sub">→ ${VF.fmtDateTime(p.thoiGianTraDuKien)}</span></td>
                      <td class="num">${VF.vnd(p.tienThueDuKien)}<span class="td-sub">Cọc: <strong>${VF.vnd(p.tienCoc)}</strong></span></td>
                      <td>${statusBadge(p.trangThai)}${p.matCoc ? '<span class="td-sub" style="color:var(--danger-text)">Mất cọc</span>' : ''}</td>
                      <td>
                        <div class="actions-row">
                          <button type="button" class="btn btn-sm" data-view-receipt="${p.maDatXe}">Biên nhận</button>
                          ${p.trangThai === 'Đã xác nhận' ? `<button type="button" class="btn btn-danger btn-sm" data-cancel-booking="${p.maDatXe}">Hủy đặt xe</button>` : ''}
                        </div>
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          ` : '<div class="empty-state">Bạn chưa có phiếu đặt xe nào.</div>'}
        </div>
      </div>

      <div class="card">
        <div class="card-header"><h3 class="card-title">Hợp đồng thuê xe (${contracts.length})</h3></div>
        <div class="table-wrap">
          ${contracts.length ? `
            <table>
              <thead>
                <tr><th>Mã HĐ</th><th>Xe &amp; Hình thức</th><th>Thời gian dự kiến</th><th class="num">Cọc đã trừ / Phải trả</th><th>Trạng thái</th><th>Thao tác</th></tr>
              </thead>
              <tbody>
                ${contracts.map((h) => `
                  <tr>
                    <td><strong>${VF.esc(h.maHD)}</strong><span class="td-sub">Phiếu: ${VF.esc(h.maDatXe)}</span></td>
                    <td>${VF.esc(h.bienSo)}<span class="td-sub">${VF.esc(h.hinhThucThue)}</span></td>
                    <td>${VF.fmtDateTime(h.thoiGianNhanDuKien)}<span class="td-sub">→ ${VF.fmtDateTime(h.thoiGianTraDuKien)}</span></td>
                    <td class="num">
                      Cọc: ${VF.vnd(h.tienCocDaThu)}
                      ${h.bangTinhTien ? `<span class="td-sub">Còn trả: <strong style="color:var(--brand)">${VF.vnd(h.bangTinhTien.soTienPhaiTra)}</strong></span>` : ''}
                    </td>
                    <td>${statusBadge(h.trangThai)}</td>
                    <td>
                      <div class="actions-row">
                        <button type="button" class="btn btn-sm ${h.trangThai === 'Chờ KH xác nhận' ? 'btn-primary' : ''}" data-view-contract="${h.maHD}">
                          ${h.trangThai === 'Chờ KH xác nhận' ? 'Xem &amp; Xác nhận HĐ' : 'Xem hợp đồng'}
                        </button>
                        ${h.trangThai === 'Chờ thanh toán' ? `<button type="button" class="btn btn-primary btn-sm" data-pay-online="${h.maHD}">Thanh toán trực tuyến</button>` : ''}
                      </div>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          ` : '<div class="empty-state">Chưa có hợp đồng nào.</div>'}
        </div>
      </div>

      <div class="card">
        <div class="card-header"><h3 class="card-title">Hóa đơn đã thanh toán (${invoices.length})</h3></div>
        <div class="table-wrap">
          ${invoices.length ? `
            <table>
              <thead><tr><th>Mã hóa đơn</th><th>Mã HĐ</th><th>Ngày lập</th><th class="num">Tổng tiền</th><th class="num">Cọc đã trừ</th><th class="num">Đã thanh toán</th><th>Hình thức</th><th>Chi tiết</th></tr></thead>
              <tbody>
                ${invoices.map((inv) => `
                  <tr>
                    <td><strong>${VF.esc(inv.maHoaDon)}</strong></td>
                    <td>${VF.esc(inv.maHD)}</td>
                    <td>${VF.fmtDateTime(inv.ngayLap)}</td>
                    <td class="num"><strong>${VF.vnd(inv.tongTien)}</strong></td>
                    <td class="num">${VF.vnd(inv.tienCocDaTru)}</td>
                    <td class="num"><strong>${VF.vnd(inv.soTienThanhToan)}</strong></td>
                    <td>${VF.esc(inv.hinhThucThanhToan)}</td>
                    <td><button type="button" class="btn btn-sm" data-view-invoice="${inv.maHoaDon}">Xem hóa đơn</button></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          ` : '<div class="empty-state">Chưa có hóa đơn nào.</div>'}
        </div>
      </div>
    </div>`;

    container.querySelectorAll('[data-open-gw]').forEach((b) => b.addEventListener('click', () => V.openGatewayModal(b.dataset.openGw)));
    container.querySelectorAll('[data-view-receipt]').forEach((b) => b.addEventListener('click', () => V.openDepositReceiptModal(b.dataset.viewReceipt)));
    container.querySelectorAll('[data-cancel-booking]').forEach((b) => b.addEventListener('click', () => V.openCancelModal(b.dataset.cancelBooking, kh.maKH)));
    container.querySelectorAll('[data-view-contract]').forEach((b) => b.addEventListener('click', () => V.openContractModal(b.dataset.viewContract, true)));
    container.querySelectorAll('[data-view-invoice]').forEach((b) => b.addEventListener('click', () => V.openInvoiceModal(b.dataset.viewInvoice)));
    container.querySelectorAll('[data-pay-online]').forEach((b) => {
      b.addEventListener('click', () => {
        const res = VF.engine.createInvoicePaymentRequest(b.dataset.payOnline, 'Chuyển khoản');
        if (!res.ok) return VF.toast(res.error, 'err');
        V.openGatewayModal(res.request.id);
      });
    });
  };

  /* Modal: 5.1.6 Hủy đặt xe */
  V.openCancelModal = function (maDatXe, maKH) {
    const p = VF.engine.getPhieu(maDatXe);
    if (!p) return;
    const nowMs = Date.now();
    const isEarly = nowMs < new Date(p.thoiGianNhan).getTime() &&
      ((nowMs - new Date(p.thoiDiemCoc).getTime() <= 86400000) || (new Date(p.thoiGianNhan).getTime() - nowMs >= 86400000));

    VF.openDialog(
      `Xác nhận hủy phiếu đặt ${p.maDatXe}`,
      `
        <div class="alert-box ${isEarly ? 'alert-success' : 'alert-danger'}">
          ${isEarly
            ? `<strong>Hủy sớm hợp lệ:</strong> Bạn được <strong>hoàn đủ ${VF.vnd(p.tienCoc)}</strong> về ${VF.esc(p.hinhThucCoc)} và hoàn lại voucher (nếu có).`
            : `<strong>Cảnh báo hủy muộn:</strong> Đã vượt ngưỡng 24h theo chính sách. Nếu xác nhận hủy, bạn sẽ <strong>mất toàn bộ tiền cọc ${VF.vnd(p.tienCoc)}</strong> và không được hoàn voucher.`}
        </div>
        <div class="form-field">
          <label for="cancelReason">Lí do hủy (tùy chọn)</label>
          <input id="cancelReason" type="text" placeholder="Ví dụ: Thay đổi lịch trình cá nhân">
        </div>
      `,
      `<button type="button" class="btn" data-close-dialog>Giữ lại phiếu</button>
       <button type="button" id="confirmCancelBtn" class="btn btn-danger">Xác nhận hủy phiếu</button>`
    );

    document.getElementById('confirmCancelBtn').addEventListener('click', () => {
      const res = VF.engine.customerCancelBooking(maDatXe, maKH, document.getElementById('cancelReason').value);
      VF.closeDialog();
      if (!res.ok) return VF.toast(res.error, 'err');
      VF.toast(res.message, res.early ? 'ok' : 'warn');
      VF.render();
    });
  };

  V.openDepositReceiptModal = function (maDatXe) {
    const p = VF.engine.getPhieu(maDatXe);
    if (!p) return;
    const kh = VF.engine.getKH(p.maKH);
    const lx = VF.engine.getLoaiXe(p.maLoaiXe);
    VF.openDialog(
      `Biên nhận tiền cọc – ${p.maDatXe}`,
      `
        <div class="readonly-grid">
          <div class="ro-item"><span class="ro-label">Mã đặt xe</span><span class="ro-val">${VF.esc(p.maDatXe)}</span></div>
          <div class="ro-item"><span class="ro-label">Trạng thái phiếu</span><span class="ro-val">${statusBadge(p.trangThai)}</span></div>
          <div class="ro-item"><span class="ro-label">Khách hàng</span><span class="ro-val">${VF.esc(kh ? kh.hoTen : p.maKH)} (${p.maKH})</span></div>
          <div class="ro-item"><span class="ro-label">Xe giữ chỗ</span><span class="ro-val">${VF.esc(lx ? lx.tenLoaiXe : '')} – ${VF.esc(p.bienSo)}</span></div>
          <div class="ro-item"><span class="ro-label">Số tiền cọc đã thu</span><span class="ro-val num" style="color:var(--brand)">${VF.vnd(p.tienCoc)}</span></div>
          <div class="ro-item"><span class="ro-label">Phương thức &amp; Mã GD</span><span class="ro-val">${VF.esc(p.hinhThucCoc)} • ${VF.esc(p.maGiaoDichCoc)}</span></div>
          <div class="ro-item"><span class="ro-label">Thời điểm cọc</span><span class="ro-val">${VF.fmtDateTime(p.thoiDiemCoc)}</span></div>
          <div class="ro-item"><span class="ro-label">Mã giao dịch hoàn (nếu có)</span><span class="ro-val">${VF.esc(p.maGiaoDichHoan || '—')}</span></div>
        </div>
      `,
      `<button type="button" class="btn btn-primary" data-close-dialog>Đóng</button>`
    );
  };

  V.openContractModal = function (maHD, allowCustomerConfirm) {
    const h = VF.engine.getHD(maHD);
    if (!h) return;
    const kh = VF.engine.getKH(h.maKH);
    const xe = VF.engine.getXe(h.maXe);
    const lx = xe ? VF.engine.getLoaiXe(xe.maLoaiXe) : null;
    const tx = h.maTaiXe ? VF.engine.getTX(h.maTaiXe) : null;
    const canConfirm = allowCustomerConfirm && h.trangThai === 'Chờ KH xác nhận' && VF.ui.role === 'KH' && VF.ui.activeActorId === h.maKH;

    VF.openDialog(
      `Hợp đồng thuê xe ${h.maHD} (Phiếu ${h.maDatXe})`,
      `
        <div class="alert-box alert-info" style="font-size:12.5px">
          Toàn bộ thông tin bên dưới ở chế độ <strong>chỉ đọc</strong>. Đóng hộp thoại không đồng nghĩa khách hàng đã xác nhận.
        </div>
        <h4 style="margin:0 0 8px;font-size:13.5px">Thông tin khách hàng</h4>
        <div class="readonly-grid" style="margin-bottom:14px">
          <div class="ro-item"><span class="ro-label">Họ và tên</span><span class="ro-val">${VF.esc(kh ? kh.hoTen : h.maKH)}</span></div>
          <div class="ro-item"><span class="ro-label">CCCD / GPLX</span><span class="ro-val">${VF.esc(kh ? kh.soCCCD : '')} / ${VF.esc(kh && kh.soGPLX ? kh.soGPLX : 'Chưa có')}</span></div>
          <div class="ro-item"><span class="ro-label">Hạng &amp; Uy tín</span><span class="ro-val">${VF.esc(kh ? `${kh.hangKH} • ${kh.diemUyTin}/100đ` : '')}</span></div>
          <div class="ro-item"><span class="ro-label">Kiểm tra giấy tờ bản gốc</span><span class="ro-val">${h.xacNhanGiayTo ? 'NV đã đối chiếu' : 'Không yêu cầu / Chưa xác nhận'}</span></div>
        </div>
        <h4 style="margin:0 0 8px;font-size:13.5px">Thông tin xe, giá chốt &amp; điều khoản</h4>
        <div class="readonly-grid" style="margin-bottom:14px">
          <div class="ro-item"><span class="ro-label">Xe thuê</span><span class="ro-val">${VF.esc(lx ? lx.tenLoaiXe : '')} (${VF.esc(h.bienSo)})</span></div>
          <div class="ro-item"><span class="ro-label">Hình thức &amp; Tài xế</span><span class="ro-val">${VF.esc(h.hinhThucThue)}${tx ? ` • ${VF.esc(tx.hoTen)} (${VF.esc(tx.sdt)})` : ''}</span></div>
          <div class="ro-item"><span class="ro-label">Nhận – Trả dự kiến</span><span class="ro-val">${VF.fmtDateTime(h.thoiGianNhanDuKien)} → ${VF.fmtDateTime(h.thoiGianTraDuKien)}</span></div>
          <div class="ro-item"><span class="ro-label">Đơn giá chốt / Cọc đã thu</span><span class="ro-val num">${VF.vnd(h.donGiaThue)}/ngày • Cọc ${VF.vnd(h.tienCocDaThu)}</span></div>
          <div class="ro-item"><span class="ro-label">Trạng thái hợp đồng</span><span class="ro-val">${statusBadge(h.trangThai)}</span></div>
          <div class="ro-item"><span class="ro-label">Biên bản giao xe</span><span class="ro-val">${h.thoiDiemGiao ? `${VF.fmtDateTime(h.thoiDiemGiao)} • ${h.kmGiao} km • ${h.nhienLieuGiao}%` : 'Chưa giao xe'}</span></div>
        </div>
        <div class="summary-box" style="font-size:12.5px">
          <strong>Điều khoản áp dụng:</strong> Tiền cọc đã thu được trừ trực tiếp vào hóa đơn khi thanh toán (không thu cọc lần hai lúc giao xe). Hư hỏng phát hiện lúc nhận xe trả tính phụ phí ngay (chỉ thu với khách tự lái), phát hiện sau thanh toán do cửa hàng chịu. Phạt nguội do người lái tự nộp cho cơ quan CSGT.
        </div>
      `,
      `<button type="button" class="btn" data-close-dialog>Đóng</button>
       ${canConfirm ? `<button type="button" id="confirmContractBtn" class="btn btn-primary">${VF.icon('check', 16)} Đồng ý &amp; Xác nhận hợp đồng</button>` : ''}`
    );

    const btn = document.getElementById('confirmContractBtn');
    if (btn) {
      btn.addEventListener('click', () => {
        const res = VF.engine.customerConfirmContract(h.maHD, h.maKH);
        VF.closeDialog();
        if (!res.ok) return VF.toast(res.error, 'err');
        VF.toast(res.message, 'ok');
        VF.render();
      });
    }
  };

  V.openInvoiceModal = function (maHoaDon) {
    const inv = VF.state.d10_hoa_don.find((i) => i.maHoaDon === maHoaDon);
    if (!inv) return;
    const kh = VF.engine.getKH(inv.maKH);
    const xe = VF.engine.getXe(inv.maXe);
    VF.openDialog(
      `Hóa đơn thuê xe – ${inv.maHoaDon}`,
      `
        <div class="readonly-grid" style="margin-bottom:14px">
          <div class="ro-item"><span class="ro-label">Mã hóa đơn / Hợp đồng</span><span class="ro-val">${VF.esc(inv.maHoaDon)} / ${VF.esc(inv.maHD)}</span></div>
          <div class="ro-item"><span class="ro-label">Ngày lập</span><span class="ro-val">${VF.fmtDateTime(inv.ngayLap)}</span></div>
          <div class="ro-item"><span class="ro-label">Khách hàng</span><span class="ro-val">${VF.esc(kh ? kh.hoTen : inv.maKH)} (${inv.maKH})</span></div>
          <div class="ro-item"><span class="ro-label">Xe &amp; Thời gian thực tế</span><span class="ro-val">${VF.esc(xe ? xe.bienSo : inv.maXe)} • ${VF.esc(inv.thoiGianThueThucTe)} (${inv.soNgayThue} ngày)</span></div>
        </div>
        <div class="summary-box">
          <div class="summary-line"><span>Tiền thuê gốc</span><span class="num">${VF.vnd(inv.tienThue)}</span></div>
          <div class="summary-line"><span>Phụ thu uy tín</span><span class="num">${VF.vnd(inv.phuThuUyTin)}</span></div>
          <div class="summary-line"><span>Giảm giá Voucher VIP</span><span class="num">-${VF.vnd(inv.giamGia)}</span></div>
          <div class="summary-line"><span>Phí tài xế</span><span class="num">${VF.vnd(inv.phiTaiXe)}</span></div>
          <div class="summary-line"><span>Phụ phí trễ giờ</span><span class="num">${VF.vnd(inv.phuPhiTreGio)}</span></div>
          <div class="summary-line"><span>Phụ phí hư hỏng</span><span class="num">${VF.vnd(inv.phuPhiHuHong)}</span></div>
          <div class="summary-line"><span>Phụ phí thiếu pin/nhiên liệu</span><span class="num">${VF.vnd(inv.phuPhiNhienLieu)}</span></div>
          <div class="summary-line total"><span>Tổng tiền hóa đơn (tính vào doanh thu)</span><span class="num">${VF.vnd(inv.tongTien)}</span></div>
          <div class="summary-line"><span>Tiền cọc đã trừ</span><span class="num">-${VF.vnd(inv.tienCocDaTru)}</span></div>
          <div class="summary-line total" style="color:var(--brand)"><span>Số tiền thanh toán (${VF.esc(inv.hinhThucThanhToan)})</span><span class="num">${VF.vnd(inv.soTienThanhToan)}</span></div>
          ${inv.maGiaoDich ? `<div class="summary-line"><span>Mã giao dịch</span><strong>${VF.esc(inv.maGiaoDich)}</strong></div>` : ''}
        </div>
      `,
      `<button type="button" class="btn btn-primary" data-close-dialog>Đóng</button>`
    );
  };

  /* 3. Customer Profile, Reputation, Violations & VIP Vouchers */
  V.renderCustomerProfile = function (container) {
    const kh = VF.engine.getKH(VF.ui.activeActorId) || VF.state.d4_khach_hang[0];
    const vouchers = VF.state.d13_voucher.filter((v) => v.maKH === kh.maKH);
    const violations = VF.state.d5_vi_pham.filter((v) => v.maKH === kh.maKH);

    container.innerHTML = `<div class="pub-inner-page">
      <div class="section-header">
        <div>
          <h2>Hồ sơ khách hàng, Điểm uy tín &amp; Ưu đãi VIP</h2>
          <p class="section-desc">Cập nhật giấy tờ cá nhân, theo dõi điểm uy tín 0–100 và mã ưu đãi dành riêng cho hạng VIP.</p>
        </div>
        <button type="button" class="btn btn-soft" id="newCustBtn">${VF.icon('plus', 16)} Đăng ký khách hàng mới</button>
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="card-header"><h3 class="card-title">Cập nhật thông tin cá nhân (${VF.esc(kh.maKH)})</h3>${statusBadge(kh.trangThai)}</div>
          <div class="card-body">
            <form id="custProfileForm" class="form-grid">
              <div class="form-field"><label for="cpName">Họ và tên</label><input id="cpName" name="hoTen" type="text" value="${VF.esc(kh.hoTen)}" required></div>
              <div class="form-field"><label for="cpDob">Ngày sinh</label><input id="cpDob" name="ngaySinh" type="date" value="${VF.esc(kh.ngaySinh)}"></div>
              <div class="form-field"><label for="cpPhone">Số điện thoại</label><input id="cpPhone" name="sdt" type="text" value="${VF.esc(kh.sdt)}" required></div>
              <div class="form-field"><label for="cpEmail">Email</label><input id="cpEmail" name="email" type="email" value="${VF.esc(kh.email)}"></div>
              <div class="form-field"><label for="cpCccd">Số CCCD</label><input id="cpCccd" name="soCCCD" type="text" value="${VF.esc(kh.soCCCD)}" required></div>
              <div class="form-field"><label for="cpGplx">Số GPLX (bắt buộc khi thuê tự lái)</label><input id="cpGplx" name="soGPLX" type="text" value="${VF.esc(kh.soGPLX)}" placeholder="Để trống nếu chỉ thuê có tài xế"></div>
              <div class="form-field full"><button type="submit" class="btn btn-primary">Lưu thay đổi hồ sơ</button></div>
            </form>
          </div>
        </div>

        <div class="card">
          <div class="card-header"><h3 class="card-title">Uy tín &amp; Hạng khách hàng</h3>${statusBadge(kh.hangKH)}</div>
          <div class="card-body">
            <div class="summary-box" style="margin-bottom:14px">
              <div class="summary-line"><span>Điểm uy tín hiện tại</span><strong class="num">${kh.diemUyTin} / 100 điểm</strong></div>
              <div class="progress-track"><div class="progress-fill" style="width:${kh.diemUyTin}%;background:${kh.diemUyTin < 20 ? '#DC2626' : kh.diemUyTin < 50 ? '#D97706' : '#15803D'}"></div></div>
              <div class="summary-line"><span>Phụ thu uy tín đang áp dụng</span><strong>${Math.round(VF.engine.getCustomerSurchargeRate(kh.diemUyTin) * 100)}%</strong></div>
              <div style="font-size:12px;color:var(--text-muted)">Chính sách tích điểm: Trả xe không vi phạm +5đ; tự lái trả trễ -5đ; hư xe -10đ; phạt nguội -10đ (&lt;1tr) hoặc -20đ (≥1tr). Dưới 50đ phụ thu 20%, dưới 20đ phụ thu 50%, 0đ tạm khóa đặt xe.</div>
            </div>

            <h4 style="margin:0 0 8px;font-size:13.5px">Voucher VIP của bạn (${vouchers.length})</h4>
            ${vouchers.length ? `
              <div class="table-wrap">
                <table>
                  <thead><tr><th>Mã Voucher</th><th>Ưu đãi</th><th>Hạn dùng</th><th>Trạng thái</th></tr></thead>
                  <tbody>
                    ${vouchers.map((v) => `
                      <tr>
                        <td><strong>${VF.esc(v.maVoucher)}</strong></td>
                        <td>Giảm ${Math.round(v.tiLeGiam * 100)}% tiền thuê</td>
                        <td>${VF.fmtDateTime(v.hanDung)}</td>
                        <td>${statusBadge(v.trangThai)}</td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table>
              </div>
            ` : '<div class="empty-state" style="padding:14px">Chưa có voucher VIP (tổng hóa đơn 12 tháng ≥ 10 triệu sẽ được xét VIP).</div>'}
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header"><h3 class="card-title">Lịch sử vi phạm đã ghi nhận (${violations.length})</h3></div>
        <div class="table-wrap">
          ${violations.length ? `
            <table>
              <thead><tr><th>Mã VP</th><th>Ngày</th><th>Mã HĐ</th><th>Loại vi phạm</th><th>Mô tả</th><th class="num">Số tiền / Trừ điểm</th><th>Cách xử lí</th></tr></thead>
              <tbody>
                ${violations.map((v) => `
                  <tr>
                    <td><strong>${VF.esc(v.maViPham)}</strong></td>
                    <td>${VF.fmtDateTime(v.ngayGhiNhan)}</td>
                    <td>${VF.esc(v.maHD)}</td>
                    <td>${statusBadge(v.loaiViPham)}</td>
                    <td>${VF.esc(v.moTa)}</td>
                    <td class="num">${VF.vnd(v.soTien)} <span class="td-sub" style="color:var(--danger-text)">-${v.diemTru} điểm</span></td>
                    <td>${VF.esc(v.cachXuLy)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          ` : '<div class="empty-state">Chưa có vi phạm nào được ghi nhận.</div>'}
        </div>
      </div>
    </div>`;

    container.querySelector('#custProfileForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const res = VF.engine.saveCustomer({
        maKH: kh.maKH,
        hoTen: fd.get('hoTen'),
        ngaySinh: fd.get('ngaySinh'),
        sdt: fd.get('sdt'),
        email: fd.get('email'),
        soCCCD: fd.get('soCCCD'),
        soGPLX: fd.get('soGPLX')
      });
      VF.toast(res.ok ? res.message : res.error, res.ok ? 'ok' : 'err');
      if (res.ok) VF.render();
    });

    container.querySelector('#newCustBtn').addEventListener('click', () => {
      VF.openDialog(
        'Đăng ký hồ sơ khách hàng mới',
        `<form id="newCustForm" class="form-grid">
          <div class="form-field"><label>Họ và tên *</label><input name="hoTen" type="text" required></div>
          <div class="form-field"><label>Ngày sinh</label><input name="ngaySinh" type="date" value="2000-01-01"></div>
          <div class="form-field"><label>Số điện thoại *</label><input name="sdt" type="text" required></div>
          <div class="form-field"><label>Email</label><input name="email" type="email"></div>
          <div class="form-field"><label>Số CCCD *</label><input name="soCCCD" type="text" required></div>
          <div class="form-field"><label>Số GPLX (nếu thuê tự lái)</label><input name="soGPLX" type="text"></div>
        </form>`,
        `<button type="button" class="btn" data-close-dialog>Hủy</button>
         <button type="button" id="saveNewCust" class="btn btn-primary">Đăng ký</button>`
      );
      document.getElementById('saveNewCust').addEventListener('click', () => {
        const fd = new FormData(document.getElementById('newCustForm'));
        const res = VF.engine.saveCustomer(Object.fromEntries(fd.entries()));
        if (!res.ok) return VF.toast(res.error, 'err');
        VF.ui.activeActorId = res.maKH;
        VF.closeDialog();
        VF.toast(res.message, 'ok');
        VF.render();
      });
    });
  };
})(window);
