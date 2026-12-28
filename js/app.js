/* RCMS - Main Application Controller (Dual Mode: Public Customer Storefront + Internal Operations Shell) */
(function (global) {
  'use strict';
  const VF = (global.VF = global.VF || {});

  VF.ui = {
    role: 'KH',
    view: 'cust_catalog',
    activeActorId: 'KH001',
    filters: { searchTab: 'all' },
    subTabs: {},
    authTab: 'login'
  };

  const ROLE_MENUS = {
    KH: [
      { id: 'cust_catalog', label: 'Trang chủ & Danh mục xe', icon: 'car', group: 'Khách hàng' },
      { id: 'cust_bookings', label: 'Phiếu đặt & Hợp đồng', icon: 'file', group: 'Khách hàng' },
      { id: 'cust_profile', label: 'Hồ sơ, Uy tín & VIP', icon: 'user', group: 'Khách hàng' }
    ],
    NV: [
      { id: 'staff_rentals', label: 'Giao dịch Thuê – Trả (5.0)', icon: 'calendar', group: 'Vận hành quầy & bãi' },
      { id: 'staff_vehicles', label: 'Quản lí xe & Tra cứu (1.0)', icon: 'car', group: 'Vận hành quầy & bãi' },
      { id: 'staff_customers', label: 'Khách hàng & Phạt nguội (2.0)', icon: 'users', group: 'Vận hành quầy & bãi' },
      { id: 'staff_parking', label: 'Bãi đỗ xe duy nhất (6.0)', icon: 'parking', group: 'Vận hành quầy & bãi' },
      { id: 'staff_attendance', label: 'Chấm công cá nhân (4.2)', icon: 'clock', group: 'Vận hành quầy & bãi' }
    ],
    TX: [
      { id: 'driver_portal', label: 'Lịch chạy & Tiền công (3.0)', icon: 'wheel', group: 'Tài xế công ty' }
    ],
    QL: [
      { id: 'mgr_reports', label: 'Báo cáo & Thống kê (7.0)', icon: 'chart', group: 'Quản lí điều hành' },
      { id: 'mgr_pricing', label: 'Loại xe & Biểu giá (1.2)', icon: 'tag', group: 'Quản lí điều hành' },
      { id: 'mgr_drivers', label: 'Tài xế & Tiền công (3.1, 3.3)', icon: 'wheel', group: 'Quản lí điều hành' },
      { id: 'mgr_staff', label: 'Nhân viên, Ca & Lương (4.0)', icon: 'briefcase', group: 'Quản lí điều hành' },
      { id: 'mgr_system', label: 'Định kỳ & Kho D1–D15', icon: 'database', group: 'Hệ thống' }
    ],
    BPKT: [
      { id: 'tech_portal', label: 'Phiếu bảo trì xe (1.4.2)', icon: 'wrench', group: 'Bộ phận kỹ thuật' }
    ],
    CTT: [
      { id: 'gw_portal', label: '3 Cặp luồng thanh toán', icon: 'card', group: 'Cổng thanh toán' }
    ]
  };

  const VIEW_RENDERERS = {
    cust_catalog: (el) => VF.views.renderCustomerCatalog(el),
    cust_bookings: (el) => VF.views.renderCustomerBookings(el),
    cust_profile: (el) => VF.views.renderCustomerProfile(el),
    staff_rentals: (el) => VF.views.renderStaffRentals(el),
    staff_vehicles: (el) => VF.views.renderStaffVehicles(el),
    staff_customers: (el) => VF.views.renderStaffCustomers(el),
    staff_parking: (el) => VF.views.renderStaffParking(el),
    staff_attendance: (el) => VF.views.renderStaffAttendance(el),
    driver_portal: (el) => VF.views.renderDriverPortal(el),
    mgr_reports: (el) => VF.views.renderManagerReports(el),
    mgr_pricing: (el) => VF.views.renderManagerPricing(el),
    mgr_drivers: (el) => VF.views.renderManagerDrivers(el),
    mgr_staff: (el) => VF.views.renderManagerStaff(el),
    mgr_system: (el) => VF.views.renderManagerSystem(el),
    tech_portal: (el) => VF.views.renderTechPortal(el),
    gw_portal: (el) => VF.views.renderGatewayPortal(el)
  };

  function getBadgeCount(viewId) {
    const s = VF.state;
    if (viewId === 'staff_rentals') {
      return s.d8_phieu_dat_xe.filter((p) => p.trangThai === 'Đã xác nhận').length +
        s.payment_requests.filter((r) => r.status === 'Chờ đối soát QR').length;
    }
    if (viewId === 'tech_portal') return s.d3_phieu_bao_tri.filter((b) => b.trangThai === 'Đang mở').length;
    if (viewId === 'gw_portal') return s.payment_requests.filter((r) => ['Chờ thanh toán', 'Chờ đối soát QR', 'Chờ cổng xử lí'].includes(r.status)).length;
    if (viewId === 'mgr_staff') return s.d15_di_tre.filter((d) => d.trangThai === 'Chưa xử lí').length;
    if (viewId === 'driver_portal') return s.d8_phieu_dat_xe.filter((p) => p.maTaiXe === VF.ui.activeActorId && p.trangThaiPhanCong === 'Chờ xác nhận').length;
    return 0;
  }

  function populateActorPickers() {
    const r = VF.ui.role;
    const opsWrap = document.getElementById('actorPickerWrap');
    const opsSel = document.getElementById('actorSelect');
    const pubWrap = document.getElementById('pubActorWrap');
    const pubSel = document.getElementById('pubActorSelect');

    if (r === 'KH') {
      const opts = VF.state.d4_khach_hang.map((k) => `<option value="${k.maKH}">${VF.esc(k.hoTen)} (${k.maKH} • ${k.diemUyTin}đ${k.hangKH === 'VIP' ? ' • VIP' : ''}${k.trangThai === 'Cấm thuê' ? ' • Cấm' : ''})</option>`).join('');
      if (!VF.state.d4_khach_hang.some((k) => k.maKH === VF.ui.activeActorId)) VF.ui.activeActorId = VF.state.d4_khach_hang[0].maKH;
      pubWrap.style.display = 'flex';
      pubSel.innerHTML = opts;
      pubSel.value = VF.ui.activeActorId;
      opsWrap.style.display = 'flex';
      opsSel.innerHTML = opts;
      opsSel.value = VF.ui.activeActorId;
    } else if (r === 'NV') {
      const opts = VF.state.d6_nhan_vien.map((n) => `<option value="${n.maNV}">${VF.esc(n.hoTen)} (${n.maNV})</option>`).join('');
      if (!VF.state.d6_nhan_vien.some((n) => n.maNV === VF.ui.activeActorId)) VF.ui.activeActorId = VF.state.d6_nhan_vien[0].maNV;
      opsWrap.style.display = 'flex';
      opsSel.innerHTML = opts;
      opsSel.value = VF.ui.activeActorId;
    } else if (r === 'TX') {
      const opts = VF.state.d12_tai_xe.map((t) => `<option value="${t.maTaiXe}">${VF.esc(t.hoTen)} (${t.maTaiXe} • ${t.diemUyTin}đ)</option>`).join('');
      if (!VF.state.d12_tai_xe.some((t) => t.maTaiXe === VF.ui.activeActorId)) VF.ui.activeActorId = VF.state.d12_tai_xe[0].maTaiXe;
      opsWrap.style.display = 'flex';
      opsSel.innerHTML = opts;
      opsSel.value = VF.ui.activeActorId;
    } else {
      opsWrap.style.display = 'none';
    }
  }

  function renderSidebar() {
    const items = ROLE_MENUS[VF.ui.role] || [];
    const nav = document.getElementById('sidebarNav');
    let html = '';
    let lastGroup = '';
    for (const item of items) {
      if (item.group !== lastGroup) {
        html += `<div class="nav-group-label">${VF.esc(item.group)}</div>`;
        lastGroup = item.group;
      }
      const badge = getBadgeCount(item.id);
      html += `
        <button type="button" class="nav-item ${VF.ui.view === item.id ? 'active' : ''}" data-nav-view="${item.id}" aria-current="${VF.ui.view === item.id ? 'page' : 'false'}">
          ${VF.icon(item.icon, 17)}
          <span>${VF.esc(item.label)}</span>
          ${badge > 0 ? `<span class="nav-badge">${badge}</span>` : ''}
        </button>
      `;
    }
    html += `
      <div class="nav-group-label" style="margin-top:12px">Chuyển nhanh vai trò</div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:4px;padding:0 4px">
        ${[
          ['KH', 'Trang chủ KH'],
          ['NV', 'Nhân viên'],
          ['TX', 'Tài xế'],
          ['QL', 'Quản lí'],
          ['BPKT', 'Kỹ thuật'],
          ['CTT', 'Cổng TT']
        ].map(([code, name]) => `
          <button type="button" class="btn btn-sm ${VF.ui.role === code ? 'btn-soft' : ''}" data-quick-role="${code}" style="justify-content:center">${name}</button>
        `).join('')}
      </div>
    `;
    nav.innerHTML = html;

    nav.querySelectorAll('[data-nav-view]').forEach((b) => {
      b.addEventListener('click', () => {
        VF.ui.view = b.dataset.navView;
        closeMobileDrawer();
        VF.render();
      });
    });
    nav.querySelectorAll('[data-quick-role]').forEach((b) => {
      b.addEventListener('click', () => {
        VF.switchRole(b.dataset.quickRole);
        closeMobileDrawer();
      });
    });
  }

  function getActorNotifications() {
    const r = VF.ui.role;
    return VF.state.notifications.filter((n) => {
      if (n.actor !== r) return false;
      if (n.targetId && (r === 'KH' || r === 'TX' || r === 'NV')) return n.targetId === VF.ui.activeActorId;
      return true;
    });
  }

  function updateNotificationBadges() {
    const unread = getActorNotifications().filter((n) => !n.read).length;
    ['notifBadge', 'pubNotifBadge'].forEach((id) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.style.display = unread > 0 ? 'flex' : 'none';
      el.textContent = unread > 9 ? '9+' : String(unread);
    });
  }

  function openNotificationsModal() {
    const list = getActorNotifications();
    list.forEach((n) => { n.read = true; });
    VF.saveState();
    updateNotificationBadges();
    VF.openDialog(
      `Thông báo vai trò ${VF.ui.role} (${list.length})`,
      list.length ? list.map((n) => `
        <div class="summary-box" style="margin-bottom:8px">
          <div style="display:flex;justify-content:space-between;gap:8px">
            <strong>${VF.esc(n.title)}</strong>
            <span style="font-size:11.5px;color:var(--text-muted)">${VF.fmtDateTime(n.createdAt)}</span>
          </div>
          <div style="font-size:13px;color:var(--text-secondary)">${VF.esc(n.message)}</div>
        </div>
      `).join('') : '<div class="empty-state">Chưa có thông báo cho vai trò hiện tại.</div>',
      `<button type="button" class="btn btn-primary" data-close-dialog>Đóng</button>`
    );
  }

  VF.switchRole = function (newRole) {
    VF.ui.role = newRole;
    document.getElementById('roleSelect').value = newRole;
    document.getElementById('pubRoleSelect').value = newRole;
    const menu = ROLE_MENUS[newRole] || [];
    VF.ui.view = menu[0] ? menu[0].id : 'cust_catalog';
    populateActorPickers();
    VF.render();
    global.scrollTo({ top: 0, behavior: 'auto' });
  };

  function openSqliteInspectorModal() {
    const users = (VF.auth && VF.auth.usersCache) || [];
    const modeLabel = VF.auth ? VF.auth.getModeLabel() : 'SQLite 3';
    VF.openDialog(
      `CSDL Tài khoản SQLite 3 – Bảng users (${users.length} bản ghi)`,
      `
        <div class="alert-box alert-info" style="font-size:12.5px;margin-bottom:12px">
          Engine đang hoạt động: <strong>${VF.esc(modeLabel)}</strong>.<br>
          Mọi tài khoản đăng ký mới đều được lưu bằng câu lệnh SQL <code>INSERT INTO users (...)</code> và băm mật khẩu SHA-256 trong tệp nhị phân SQLite 3.
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>ID</th><th>Tài khoản</th><th>Họ tên</th><th>SĐT</th><th>Vai trò</th><th>Hash mật khẩu</th></tr></thead>
            <tbody>
              ${users.map((u) => `
                <tr>
                  <td class="num">${u.id}</td>
                  <td><strong>${VF.esc(u.username)}</strong></td>
                  <td>${VF.esc(u.full_name)}</td>
                  <td>${VF.esc(u.phone || '—')}</td>
                  <td><span class="badge badge-info">${VF.esc(u.role)}</span></td>
                  <td><code style="font-size:11px">${VF.esc(String(u.password_hash || '').slice(0, 14))}…</code></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `,
      `
        <button type="button" id="modalDlSqliteBtn" class="btn btn-primary">${VF.icon('download', 15)} Tải file rcms_auth.db</button>
        <button type="button" class="btn" data-close-dialog>Đóng</button>
      `
    );
    const dlBtn = document.getElementById('modalDlSqliteBtn');
    if (dlBtn) {
      dlBtn.addEventListener('click', () => {
        if (VF.auth && VF.auth.downloadSqliteFile()) {
          VF.toast('Đã tải xuống file SQLite rcms_auth.db.', 'ok');
        }
      });
    }
  }

  function renderAuthGate() {
    const gate = document.getElementById('authGate');
    const tab = VF.ui.authTab || 'login';

    gate.innerHTML = `
      <div class="auth-shell">
        <div class="auth-brand-panel">
          <div class="auth-brand-top">
            <div class="auth-logo-row">
              <span class="auth-logo-mark">${VF.icon('car', 24)}</span>
              <div>
                <div class="auth-logo-title">RCMS</div>
                <div class="auth-logo-sub">RENTAL CAR MANAGEMENT SYSTEM</div>
              </div>
            </div>

            <div class="auth-kicker">DỊCH VỤ CHO THUÊ Ô TÔ CHUYÊN NGHIỆP</div>
            <h1>Hành trình trọn vẹn cùng dịch vụ cho thuê ô tô RCMS</h1>
            <p class="auth-lead">
              Đặt xe tự lái hoặc có tài xế chỉ trong vài bước. Đội xe đời mới kiểm định định kỳ, nhận xe linh hoạt tại TP.HCM và thanh toán chuyển khoản VietQR nhanh chóng.
            </p>

            <ul class="auth-feature-list">
              <li>
                <span class="auth-feat-icon">${VF.icon('car', 16)}</span>
                <div>
                  <strong>Đội xe 12 dòng đời mới</strong>
                  <span>Sedan, SUV 7 chỗ, MPV thương gia &amp; xe điện VinFast</span>
                </div>
              </li>
              <li>
                <span class="auth-feat-icon">${VF.icon('shield', 16)}</span>
                <div>
                  <strong>Giá thuê &amp; đặt cọc minh bạch</strong>
                  <span>Chốt giá rõ ràng không phí ẩn, hỗ trợ hoàn cọc linh hoạt</span>
                </div>
              </li>
              <li>
                <span class="auth-feat-icon">${VF.icon('card', 16)}</span>
                <div>
                  <strong>Thanh toán VietQR tức thì</strong>
                  <span>Quét mã MB Bank tiện lợi, xác nhận giữ xe nhanh chóng</span>
                </div>
              </li>
            </ul>
          </div>

          <div class="auth-stat-strip">
            <div class="auth-stat-item">
              <strong>12+</strong>
              <span>Dòng xe đời mới</span>
            </div>
            <div class="auth-stat-item">
              <strong>24/7</strong>
              <span>Hỗ trợ đặt xe</span>
            </div>
            <div class="auth-stat-item">
              <strong>TP.HCM</strong>
              <span>Nhận xe linh hoạt</span>
            </div>
          </div>
        </div>

        <div class="auth-card">
          <div class="auth-tabs" role="tablist">
            <button type="button" role="tab" aria-selected="${tab === 'login'}" class="auth-tab ${tab === 'login' ? 'active' : ''}" data-auth-tab="login">Đăng nhập</button>
            <button type="button" role="tab" aria-selected="${tab === 'register'}" class="auth-tab ${tab === 'register' ? 'active' : ''}" data-auth-tab="register">Đăng ký</button>
          </div>

          ${tab === 'login' ? `
            <form id="authLoginForm" class="auth-form" novalidate>
              <div class="auth-form-head">
                <h2>Chào mừng quay lại</h2>
                <p>Đăng nhập tài khoản RCMS để đặt xe và quản lí lịch trình của bạn.</p>
              </div>
              <div id="authErrorBox" class="alert-box alert-danger" style="display:none;margin:0"></div>
              <div class="form-field">
                <label for="authLoginUser">Tên đăng nhập hoặc Số điện thoại <span class="req-star">*</span></label>
                <input id="authLoginUser" name="username" type="text" autocomplete="username" spellcheck="false" autocapitalize="none" autocorrect="off" enterkeyhint="next" data-error="errLoginUser" placeholder="Nhập tên đăng nhập hoặc SĐT" required>
                <div id="errLoginUser" class="field-error-msg">Vui lòng nhập tên đăng nhập hoặc số điện thoại.</div>
              </div>
              <div class="form-field">
                <label for="authLoginPass">Mật khẩu <span class="req-star">*</span></label>
                <div class="pass-input-wrap">
                  <input id="authLoginPass" name="password" type="password" autocomplete="current-password" enterkeyhint="done" data-error="errLoginPass" placeholder="Nhập mật khẩu của bạn" required>
                  <button type="button" class="pass-toggle-btn" data-toggle-pass="authLoginPass" aria-label="Hiện hoặc ẩn mật khẩu">${VF.icon('eye', 17)}</button>
                </div>
                <div id="errLoginPass" class="field-error-msg">Vui lòng nhập mật khẩu.</div>
              </div>
              <div class="auth-meta-row">
                <label class="auth-remember-row">
                  <input id="authRemember" type="checkbox" checked>
                  <span>Ghi nhớ đăng nhập</span>
                </label>
              </div>
              <button type="submit" id="authLoginSubmit" class="btn btn-primary auth-submit-btn">${VF.icon('lock', 16)} Đăng nhập</button>
              <div class="auth-switch-foot">
                Chưa có tài khoản? <button type="button" class="auth-link-btn" data-auth-tab="register">Đăng ký ngay</button>
              </div>
            </form>
          ` : `
            <form id="authRegisterForm" class="auth-form" novalidate>
              <div class="auth-form-head">
                <h2>Tạo tài khoản mới</h2>
                <p>Điền thông tin cá nhân để bắt đầu đặt xe cùng RCMS.</p>
              </div>
              <div id="authErrorBox" class="alert-box alert-danger" style="display:none;margin:0"></div>
              <div class="auth-reg-grid">
                <div class="form-field">
                  <label for="regFullName">Họ và tên <span class="req-star">*</span></label>
                  <input id="regFullName" name="full_name" type="text" autocomplete="name" enterkeyhint="next" data-error="errRegName" placeholder="Nguyễn Văn An" required>
                  <div id="errRegName" class="field-error-msg">Vui lòng nhập họ và tên.</div>
                </div>
                <div class="form-field">
                  <label for="regUsername">Tên đăng nhập <span class="req-star">*</span></label>
                  <input id="regUsername" name="username" type="text" autocomplete="username" spellcheck="false" autocapitalize="none" autocorrect="off" enterkeyhint="next" minlength="3" pattern="^\S{3,}$" data-error="errRegUser" placeholder="Viết liền, tối thiểu 3 ký tự" required>
                  <div id="errRegUser" class="field-error-msg">Tối thiểu 3 ký tự và không có dấu cách.</div>
                </div>
                <div class="form-field">
                  <label for="regPhone">Số điện thoại <span class="req-star">*</span></label>
                  <input id="regPhone" name="phone" type="tel" autocomplete="tel" inputmode="tel" enterkeyhint="next" data-error="errRegPhone" placeholder="0912345678" required>
                  <div id="errRegPhone" class="field-error-msg">Vui lòng nhập số điện thoại.</div>
                </div>
                <div class="form-field">
                  <label for="regEmail">Email</label>
                  <input id="regEmail" name="email" type="email" autocomplete="email" spellcheck="false" enterkeyhint="next" data-error="errRegEmail" placeholder="ten@email.com">
                  <div id="errRegEmail" class="field-error-msg">Vui lòng nhập đúng định dạng email (vd: ten@email.com).</div>
                </div>
                <div class="form-field">
                  <label for="regPass">Mật khẩu <span class="req-star">*</span></label>
                  <div class="pass-input-wrap">
                    <input id="regPass" name="password" type="password" autocomplete="new-password" enterkeyhint="next" minlength="6" data-error="errRegPass" placeholder="Tối thiểu 6 ký tự" required>
                    <button type="button" class="pass-toggle-btn" data-toggle-pass="regPass" aria-label="Hiện hoặc ẩn mật khẩu">${VF.icon('eye', 17)}</button>
                  </div>
                  <div id="errRegPass" class="field-error-msg">Mật khẩu cần tối thiểu 6 ký tự.</div>
                </div>
                <div class="form-field">
                  <label for="regPassConfirm">Nhập lại mật khẩu <span class="req-star">*</span></label>
                  <div class="pass-input-wrap">
                    <input id="regPassConfirm" name="password_confirm" type="password" autocomplete="new-password" enterkeyhint="done" minlength="6" data-error="errRegPass2" placeholder="Nhập lại mật khẩu" required>
                    <button type="button" class="pass-toggle-btn" data-toggle-pass="regPassConfirm" aria-label="Hiện hoặc ẩn mật khẩu">${VF.icon('eye', 17)}</button>
                  </div>
                  <div id="errRegPass2" class="field-error-msg">Vui lòng nhập lại mật khẩu khớp ở trên.</div>
                </div>
                <div class="form-field full">
                  <label for="regRole">Loại tài khoản</label>
                  <select id="regRole" name="role">
                    <option value="KH" selected>Khách hàng thuê xe</option>
                    <option value="NV">Nhân viên quầy / bãi</option>
                    <option value="TX">Tài xế</option>
                    <option value="QL">Quản lí</option>
                    <option value="BPKT">Kỹ thuật bảo trì</option>
                  </select>
                </div>
              </div>
              <button type="submit" id="authRegisterSubmit" class="btn btn-primary auth-submit-btn">${VF.icon('check', 16)} Tạo tài khoản</button>
              <div class="auth-switch-foot">
                Đã có tài khoản? <button type="button" class="auth-link-btn" data-auth-tab="login">Đăng nhập</button>
              </div>
            </form>
          `}
        </div>
      </div>
    `;

    gate.querySelectorAll('[data-auth-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        VF.ui.authTab = btn.dataset.authTab;
        renderAuthGate();
      });
    });

    gate.querySelectorAll('[data-toggle-pass]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const inp = document.getElementById(btn.dataset.togglePass);
        if (inp) {
          inp.type = inp.type === 'password' ? 'text' : 'password';
          btn.classList.toggle('is-visible', inp.type === 'text');
        }
      });
    });

    const showErr = (msg) => {
      const box = gate.querySelector('#authErrorBox');
      if (box) {
        box.textContent = msg;
        box.style.display = 'block';
      }
    };

    const activeForm = gate.querySelector('form');
    if (activeForm) {
      const supportsUserInvalid = typeof CSS !== 'undefined' && CSS.supports && CSS.supports('selector(:user-invalid)');
      const linkErr = (el, shown) => {
        const errId = el.dataset.error;
        if (!errId) return;
        const ids = (el.getAttribute('aria-describedby') || '').split(/\s+/).filter((id) => id && id !== errId);
        if (shown) ids.push(errId);
        if (ids.length) el.setAttribute('aria-describedby', ids.join(' '));
        else el.removeAttribute('aria-describedby');
      };
      const syncFieldAria = (el, forceCheck) => {
        if (!el || !el.matches || !el.matches('input, select, textarea')) return;
        const isInvalid = supportsUserInvalid && !forceCheck ? el.matches(':user-invalid') : !el.validity.valid;
        if (!supportsUserInvalid) {
          el.classList.toggle('user-invalid-fallback', isInvalid);
          el.classList.toggle('user-valid-fallback', !isInvalid);
        }
        el.setAttribute('aria-invalid', isInvalid ? 'true' : 'false');
        linkErr(el, isInvalid);
      };
      activeForm.querySelectorAll('input, select, textarea').forEach((el) => el.setAttribute('aria-invalid', 'false'));
      activeForm.addEventListener('blur', (e) => {
        if (e.target && e.target.value !== '') syncFieldAria(e.target, false);
      }, true);
      activeForm.addEventListener('input', (e) => {
        if (e.target && e.target.getAttribute('aria-invalid') === 'true') syncFieldAria(e.target, false);
      });
    }

    const loginForm = gate.querySelector('#authLoginForm');
    if (loginForm) {
      loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const u = gate.querySelector('#authLoginUser').value;
        const p = gate.querySelector('#authLoginPass').value;
        const rem = gate.querySelector('#authRemember').checked;
        const res = await VF.auth.login(u, p, rem);
        if (!res.ok) return showErr(res.error);
        applyAuthenticatedUser(res.user);
        VF.toast(`Xin chào ${res.user.full_name}!`, 'ok');
      });
    }

    const regForm = gate.querySelector('#authRegisterForm');
    if (regForm) {
      regForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const fd = new FormData(regForm);
        const pass = String(fd.get('password') || '');
        const pass2 = String(fd.get('password_confirm') || '');
        if (pass !== pass2) return showErr('Mật khẩu nhập lại không khớp.');
        const res = await VF.auth.register({
          full_name: fd.get('full_name'),
          username: fd.get('username'),
          phone: fd.get('phone'),
          email: fd.get('email'),
          password: pass,
          role: fd.get('role')
        });
        if (!res.ok) return showErr(res.error);
        VF.auth.setSession(res.user, true);
        applyAuthenticatedUser(res.user);
        VF.toast(`Đăng ký thành công! Chào mừng ${res.user.full_name} đến với RCMS.`, 'ok');
      });
    }
  }

  function applyAuthenticatedUser(user) {
    VF.ui.role = user.role || 'KH';
    const menu = ROLE_MENUS[VF.ui.role] || [];
    VF.ui.view = menu[0] ? menu[0].id : 'cust_catalog';
    if (user.actor_id) VF.ui.activeActorId = user.actor_id;
    VF.render();
    global.scrollTo({ top: 0, behavior: 'auto' });
  }

  VF.render = function () {
    const session = VF.auth ? VF.auth.getSession() : null;
    const gate = document.getElementById('authGate');

    if (!session) {
      gate.style.display = 'flex';
      document.getElementById('publicHeader').style.display = 'none';
      document.getElementById('pubContent').style.display = 'none';
      document.getElementById('pubFooter').style.display = 'none';
      document.getElementById('opsShell').style.display = 'none';
      renderAuthGate();
      return;
    }

    gate.style.display = 'none';
    const pubUserPill = document.getElementById('pubUserPill');
    const opsUserPill = document.getElementById('opsUserPill');
    const pubLogoutBtn = document.getElementById('pubLogoutBtn');
    const opsLogoutBtn = document.getElementById('opsLogoutBtn');
    const labelText = `${session.full_name} (@${session.username})`;
    if (pubUserPill) { pubUserPill.textContent = labelText; pubUserPill.style.display = 'inline-flex'; }
    if (opsUserPill) { opsUserPill.textContent = labelText; opsUserPill.style.display = 'inline-flex'; }
    if (pubLogoutBtn) pubLogoutBtn.style.display = 'inline-flex';
    if (opsLogoutBtn) opsLogoutBtn.style.display = 'inline-flex';

    const isPublic = VF.ui.role === 'KH';
    document.getElementById('publicHeader').style.display = isPublic ? '' : 'none';
    document.getElementById('pubContent').style.display = isPublic ? '' : 'none';
    document.getElementById('pubFooter').style.display = isPublic ? '' : 'none';
    document.getElementById('opsShell').style.display = isPublic ? 'none' : 'flex';

    document.getElementById('roleSelect').value = VF.ui.role;
    document.getElementById('pubRoleSelect').value = VF.ui.role;

    populateActorPickers();
    updateNotificationBadges();

    if (isPublic) {
      document.querySelectorAll('.pub-link[data-pub-view]').forEach((b) => {
        const matchView = b.dataset.pubView === VF.ui.view;
        const matchTab = !b.dataset.pubTab || b.dataset.pubTab === (VF.ui.filters.searchTab || 'all');
        b.classList.toggle('active', matchView && matchTab);
      });
      const contentEl = document.getElementById('pubContent');
      const renderer = VIEW_RENDERERS[VF.ui.view];
      if (renderer) renderer(contentEl);
      contentEl.querySelectorAll('[data-action="nav"]').forEach((b) => {
        b.addEventListener('click', () => { VF.ui.view = b.dataset.view; VF.render(); global.scrollTo(0, 0); });
      });
    } else {
      renderSidebar();
      const menu = ROLE_MENUS[VF.ui.role] || [];
      const currentItem = menu.find((m) => m.id === VF.ui.view) || menu[0];
      document.getElementById('pageTitle').textContent = currentItem ? currentItem.label : 'RCMS Ops';
      const contentEl = document.getElementById('opsContent');
      const renderer = VIEW_RENDERERS[VF.ui.view];
      if (renderer) renderer(contentEl);
      contentEl.querySelectorAll('[data-action="nav"]').forEach((b) => {
        b.addEventListener('click', () => { VF.ui.view = b.dataset.view; VF.render(); });
      });
    }
  };

  VF.openDialog = function (title, bodyHtml, footHtml) {
    const dlg = document.getElementById('vfDialog');
    document.getElementById('vfDialogTitle').textContent = title;
    document.getElementById('vfDialogBody').innerHTML = bodyHtml;
    document.getElementById('vfDialogFoot').innerHTML = footHtml || '';
    dlg.querySelectorAll('[data-close-dialog]').forEach((b) => b.addEventListener('click', VF.closeDialog));
    if (!dlg.open) dlg.showModal();
  };

  VF.closeDialog = function () {
    const dlg = document.getElementById('vfDialog');
    if (dlg.open) dlg.close();
  };

  VF.toast = function (message, tone) {
    const stack = document.getElementById('toastStack');
    const el = document.createElement('div');
    el.className = `toast ${tone || ''}`;
    el.textContent = message;
    stack.appendChild(el);
    global.setTimeout(() => el.remove(), 4800);
  };

  function closeMobileDrawer() {
    document.getElementById('sidebar').classList.remove('open');
    document.getElementById('sidebarScrim').classList.remove('open');
  }

  async function init() {
    VF.loadState();
    if (VF.auth) {
      await VF.auth.init();
      const existing = VF.auth.getSession();
      if (existing) {
        VF.ui.role = existing.role || 'KH';
        const menu = ROLE_MENUS[VF.ui.role] || [];
        VF.ui.view = menu[0] ? menu[0].id : 'cust_catalog';
        if (existing.actor_id) VF.ui.activeActorId = existing.actor_id;
      }
    }
    document.getElementById('brandIcon').innerHTML = VF.icon('car', 18);
    document.getElementById('pubLogoIcon').innerHTML = VF.icon('car', 19);
    document.getElementById('menuBtn').innerHTML = VF.icon('menu', 18);
    document.getElementById('notifIcon').innerHTML = VF.icon('bell', 18);
    document.getElementById('pubNotifIcon').innerHTML = VF.icon('bell', 17);
    document.getElementById('vfDialogClose').innerHTML = VF.icon('x', 16);

    const doLogout = () => {
      if (VF.auth) VF.auth.logout();
      VF.ui.authTab = 'login';
      VF.toast('Đã đăng xuất khỏi tài khoản.', 'ok');
      VF.render();
    };
    const pubOut = document.getElementById('pubLogoutBtn');
    const opsOut = document.getElementById('opsLogoutBtn');
    if (pubOut) pubOut.addEventListener('click', doLogout);
    if (opsOut) opsOut.addEventListener('click', doLogout);

    document.getElementById('vfDialogClose').addEventListener('click', VF.closeDialog);
    const vfDlg = document.getElementById('vfDialog');
    if (vfDlg && !('closedBy' in HTMLDialogElement.prototype)) {
      vfDlg.addEventListener('click', (event) => {
        if (event.target !== vfDlg) return;
        const rect = vfDlg.getBoundingClientRect();
        const isDialogContent = (
          rect.top <= event.clientY &&
          event.clientY <= rect.top + rect.height &&
          rect.left <= event.clientX &&
          event.clientX <= rect.left + rect.width
        );
        if (!isDialogContent) vfDlg.close();
      });
    }
    document.getElementById('menuBtn').addEventListener('click', () => {
      document.getElementById('sidebar').classList.toggle('open');
      document.getElementById('sidebarScrim').classList.toggle('open');
    });
    document.getElementById('sidebarScrim').addEventListener('click', closeMobileDrawer);

    document.getElementById('roleSelect').addEventListener('change', (e) => VF.switchRole(e.target.value));
    document.getElementById('pubRoleSelect').addEventListener('change', (e) => VF.switchRole(e.target.value));
    document.getElementById('actorSelect').addEventListener('change', (e) => { VF.ui.activeActorId = e.target.value; VF.render(); });
    document.getElementById('pubActorSelect').addEventListener('change', (e) => { VF.ui.activeActorId = e.target.value; VF.render(); });

    document.getElementById('notifBtn').addEventListener('click', openNotificationsModal);
    document.getElementById('pubNotifBtn').addEventListener('click', openNotificationsModal);
    document.getElementById('pubSwitchOpsBtn').addEventListener('click', () => VF.switchRole('NV'));
    document.getElementById('pubLogoLink').addEventListener('click', (e) => {
      e.preventDefault();
      VF.ui.view = 'cust_catalog';
      VF.ui.filters.searchTab = 'all';
      VF.ui.filters.fuel = '';
      VF.ui.filters.seats = '';
      VF.render();
    });

    document.querySelectorAll('[data-pub-view]').forEach((btn) => {
      btn.addEventListener('click', () => {
        VF.ui.view = btn.dataset.pubView;
        if (btn.dataset.pubTab) {
          VF.ui.filters.searchTab = btn.dataset.pubTab;
          VF.ui.filters.fuel = btn.dataset.pubTab === 'ev' ? 'Điện' : '';
        }
        VF.render();
        global.scrollTo({ top: 0, behavior: 'smooth' });
      });
    });

    document.querySelectorAll('[data-footer-role]').forEach((btn) => {
      btn.addEventListener('click', () => VF.switchRole(btn.dataset.footerRole));
    });

    VF.render();
  }

  document.addEventListener('DOMContentLoaded', init);
})(window);
