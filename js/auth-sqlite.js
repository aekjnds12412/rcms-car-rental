/* RCMS - Real SQLite 3 Authentication Engine (Dual Mode: Local Python sqlite3 server OR In-Browser sql.js WASM for GitHub Pages 24/7) */
(function (global) {
  'use strict';
  const VF = (global.VF = global.VF || {});

  const DB_STORAGE_KEY = 'rcms_sqlite_auth_db_v1';
  const SESSION_KEY = 'rcms_auth_session_v1';
  const SALT = 'rcms_sqlite_v1:';

  /* Pure-JS SHA-256 (100% deterministic across HTTP, HTTPS, file:// and matches Python hashlib.sha256) */
  function sha256Hex(ascii) {
    const utf8 = unescape(encodeURIComponent(ascii));
    const K = [
      0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
      0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
      0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
      0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
      0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
      0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
      0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
      0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
    ];
    let H0 = 0x6a09e667, H1 = 0xbb67ae85, H2 = 0x3c6ef372, H3 = 0xa54ff53a;
    let H4 = 0x510e527f, H5 = 0x9b05688c, H6 = 0x1f83d9ab, H7 = 0x5be0cd19;

    const bytes = [];
    for (let i = 0; i < utf8.length; i++) bytes.push(utf8.charCodeAt(i));
    const bitLen = bytes.length * 8;
    bytes.push(0x80);
    while ((bytes.length % 64) !== 56) bytes.push(0);
    for (let i = 7; i >= 0; i--) bytes.push((bitLen / Math.pow(2, i * 8)) & 0xff);

    const W = new Array(64);
    const rotr = (n, x) => (x >>> n) | (x << (32 - n));

    for (let i = 0; i < bytes.length; i += 64) {
      for (let t = 0; t < 16; t++) {
        W[t] = (bytes[i + t * 4] << 24) | (bytes[i + t * 4 + 1] << 16) | (bytes[i + t * 4 + 2] << 8) | bytes[i + t * 4 + 3];
      }
      for (let t = 16; t < 64; t++) {
        const s0 = rotr(7, W[t - 15]) ^ rotr(18, W[t - 15]) ^ (W[t - 15] >>> 3);
        const s1 = rotr(17, W[t - 2]) ^ rotr(19, W[t - 2]) ^ (W[t - 2] >>> 10);
        W[t] = (W[t - 16] + s0 + W[t - 7] + s1) | 0;
      }
      let a = H0, b = H1, c = H2, d = H3, e = H4, f = H5, g = H6, h = H7;
      for (let t = 0; t < 64; t++) {
        const S1 = rotr(6, e) ^ rotr(11, e) ^ rotr(25, e);
        const ch = (e & f) ^ ((~e) & g);
        const t1 = (h + S1 + ch + K[t] + W[t]) | 0;
        const S0 = rotr(2, a) ^ rotr(13, a) ^ rotr(22, a);
        const maj = (a & b) ^ (a & c) ^ (b & c);
        const t2 = (S0 + maj) | 0;
        h = g; g = f; f = e; e = (d + t1) | 0;
        d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      H0 = (H0 + a) | 0; H1 = (H1 + b) | 0; H2 = (H2 + c) | 0; H3 = (H3 + d) | 0;
      H4 = (H4 + e) | 0; H5 = (H5 + f) | 0; H6 = (H6 + g) | 0; H7 = (H7 + h) | 0;
    }
    return [H0, H1, H2, H3, H4, H5, H6, H7].map((v) => (v >>> 0).toString(16).padStart(8, '0')).join('');
  }

  function hashPassword(password) {
    return sha256Hex(SALT + String(password || ''));
  }

  function uint8ToBase64(u8) {
    let bin = '';
    const chunk = 0x8000;
    for (let i = 0; i < u8.length; i += chunk) {
      bin += String.fromCharCode.apply(null, u8.subarray(i, i + chunk));
    }
    return btoa(bin);
  }

  function base64ToUint8(b64) {
    const bin = atob(b64);
    const u8 = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    return u8;
  }

  const SEED_USERS = [
    { username: 'trinh', full_name: 'Nguyễn Trọng Trình', phone: '0905032633', email: 'trinh@rcms.vn', role: 'KH', actor_id: 'KH001' },
    { username: 'nhanvien', full_name: 'Lê Hoàng Minh', phone: '0908111222', email: 'minh.nv@rcms.vn', role: 'NV', actor_id: 'NV01' },
    { username: 'quanli', full_name: 'Trần Thịnh', phone: '0908333444', email: 'thinh.ql@rcms.vn', role: 'QL', actor_id: 'NV03' },
    { username: 'taixe', full_name: 'Phạm Văn Dũng', phone: '0908555666', email: 'dung.tx@rcms.vn', role: 'TX', actor_id: 'TX01' },
    { username: 'kythuat', full_name: 'Nguyễn Khải', phone: '0908777888', email: 'khai.kt@rcms.vn', role: 'BPKT', actor_id: 'NV04' },
    { username: 'thanhtoan', full_name: 'Cổng thanh toán VietQR', phone: '19006868', email: 'pay@rcms.vn', role: 'CTT', actor_id: 'CTT' }
  ];

  const auth = {
    mode: 'initializing',
    db: null,
    ready: false,
    serverAvailable: false,
    usersCache: []
  };

  function persistWasmDb() {
    if (!auth.db) return;
    try {
      const bin = auth.db.export();
      global.localStorage.setItem(DB_STORAGE_KEY, uint8ToBase64(bin));
    } catch (e) {
      console.warn('Không thể lưu tệp SQLite WASM vào LocalStorage:', e);
    }
  }

  function queryWasmUsers() {
    if (!auth.db) return [];
    const res = auth.db.exec(
      'SELECT id, username, password_hash, full_name, phone, email, role, actor_id, created_at FROM users ORDER BY id ASC'
    );
    if (!res.length) return [];
    const cols = res[0].columns;
    return res[0].values.map((row) => {
      const obj = {};
      cols.forEach((c, idx) => { obj[c] = row[idx]; });
      return obj;
    });
  }

  function ensureWasmSchemaAndSeed() {
    auth.db.run(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL COLLATE NOCASE,
        password_hash TEXT NOT NULL,
        full_name TEXT NOT NULL,
        phone TEXT DEFAULT '',
        email TEXT DEFAULT '',
        role TEXT NOT NULL DEFAULT 'KH',
        actor_id TEXT DEFAULT '',
        created_at TEXT NOT NULL
      );
    `);
    const cntRes = auth.db.exec('SELECT COUNT(*) FROM users');
    const count = cntRes.length ? cntRes[0].values[0][0] : 0;
    if (count === 0) {
      const now = new Date().toISOString().slice(0, 19);
      const pwHash = hashPassword('123456');
      const stmt = auth.db.prepare(
        'INSERT INTO users (username, password_hash, full_name, phone, email, role, actor_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
      );
      for (const u of SEED_USERS) {
        stmt.run([u.username, pwHash, u.full_name, u.phone, u.email, u.role, u.actor_id, now]);
      }
      stmt.free();
      persistWasmDb();
    }
  }

  async function initWasm() {
    if (typeof global.initSqlJs !== 'function') return false;
    try {
      const SQL = await global.initSqlJs({
        locateFile: (file) => `vendor/${file}`
      });
      const saved = global.localStorage.getItem(DB_STORAGE_KEY);
      auth.db = saved ? new SQL.Database(base64ToUint8(saved)) : new SQL.Database();
      ensureWasmSchemaAndSeed();
      auth.usersCache = queryWasmUsers();
      return true;
    } catch (err) {
      console.warn('SQLite WASM khởi tạo thất bại:', err);
      return false;
    }
  }

  async function detectLocalServer() {
    if (global.location.protocol === 'file:') return false;
    try {
      const ctrl = new AbortController();
      const timer = global.setTimeout(() => ctrl.abort(), 1400);
      const res = await fetch('/api/auth/status', { signal: ctrl.signal, cache: 'no-store' });
      global.clearTimeout(timer);
      if (!res.ok) return false;
      const ct = res.headers.get('content-type') || '';
      if (!ct.includes('application/json')) return false;
      const data = await res.json();
      return Boolean(data && data.ok && data.mode === 'sqlite3-server');
    } catch (_) {
      return false;
    }
  }

  auth.init = async function () {
    const [srvOk, wasmOk] = await Promise.all([detectLocalServer(), initWasm()]);
    auth.serverAvailable = srvOk;
    if (srvOk) {
      auth.mode = 'sqlite3-server';
      await auth.refreshUsers();
    } else if (wasmOk) {
      auth.mode = 'sqlite3-wasm';
      auth.usersCache = queryWasmUsers();
    } else {
      auth.mode = 'fallback-memory';
      const now = new Date().toISOString().slice(0, 19);
      const pwHash = hashPassword('123456');
      auth.usersCache = SEED_USERS.map((u, idx) => Object.assign({ id: idx + 1, password_hash: pwHash, created_at: now }, u));
    }
    auth.ready = true;
    return auth;
  };

  auth.getModeLabel = function () {
    if (auth.mode === 'sqlite3-server') return 'SQLite 3 Server (rcms_auth.db)';
    if (auth.mode === 'sqlite3-wasm') return 'SQLite 3 WASM (sql.js trên trình duyệt)';
    return 'Chế độ ngoại tuyến';
  };

  auth.refreshUsers = async function () {
    if (auth.serverAvailable) {
      try {
        const res = await fetch('/api/auth/users', { cache: 'no-store' });
        const data = await res.json();
        if (data && data.ok && Array.isArray(data.users)) {
          auth.usersCache = data.users;
          return auth.usersCache;
        }
      } catch (_) { /* fall through */ }
    }
    if (auth.db) {
      auth.usersCache = queryWasmUsers();
    }
    return auth.usersCache;
  };

  function ensureCustomerActorForUser(user) {
    if (!VF.state || !Array.isArray(VF.state.d4_khach_hang)) return user.actor_id || 'KH001';
    if (user.role === 'KH') {
      if (user.actor_id && VF.state.d4_khach_hang.some((k) => k.maKH === user.actor_id)) {
        return user.actor_id;
      }
      const nextNum = VF.state.d4_khach_hang.length + 1;
      const maKH = user.actor_id || ('KH' + String(nextNum).padStart(3, '0'));
      VF.state.d4_khach_hang.push({
        maKH,
        hoTen: user.full_name,
        sdt: user.phone || '0900000000',
        email: user.email || (user.username + '@rcms.vn'),
        cccd: '',
        soGPLX: '',
        diemUyTin: 100,
        hangKH: 'Thường',
        trangThai: 'Bình thường',
        tongChiTieu12Thang: 0
      });
      VF.saveState();
      return maKH;
    }
    if (user.role === 'NV') return user.actor_id || (VF.state.d6_nhan_vien[0] && VF.state.d6_nhan_vien[0].maNV) || 'NV01';
    if (user.role === 'TX') return user.actor_id || (VF.state.d12_tai_xe[0] && VF.state.d12_tai_xe[0].maTaiXe) || 'TX01';
    return user.actor_id || user.role;
  }

  auth.register = async function (payload) {
    const username = String(payload.username || '').trim();
    const password = String(payload.password || '');
    const fullName = String(payload.full_name || '').trim();
    const phone = String(payload.phone || '').trim();
    const email = String(payload.email || '').trim();
    const role = String(payload.role || 'KH').trim().toUpperCase() || 'KH';

    if (!fullName) return { ok: false, error: 'Vui lòng nhập họ và tên.' };
    if (username.length < 3 || /\s/.test(username)) {
      return { ok: false, error: 'Tên đăng nhập phải từ 3 ký tự trở lên và không chứa dấu cách.' };
    }
    if (password.length < 6) return { ok: false, error: 'Mật khẩu phải có tối thiểu 6 ký tự.' };

    let actorId = '';
    if (role === 'KH' && VF.state && Array.isArray(VF.state.d4_khach_hang)) {
      actorId = 'KH' + String(VF.state.d4_khach_hang.length + 1).padStart(3, '0');
    } else if (role === 'NV') {
      actorId = 'NV01';
    } else if (role === 'QL') {
      actorId = 'NV03';
    } else if (role === 'TX') {
      actorId = 'TX01';
    } else if (role === 'BPKT') {
      actorId = 'NV04';
    } else if (role === 'CTT') {
      actorId = 'CTT';
    }

    if (auth.serverAvailable) {
      try {
        const res = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            username,
            password,
            full_name: fullName,
            phone,
            email,
            role,
            actor_id: actorId
          })
        });
        const data = await res.json();
        if (!res.ok || !data.ok) {
          return { ok: false, error: (data && data.error) || 'Không thể đăng ký vào SQLite Server.' };
        }
        // Mirror into local wasm db if loaded
        if (auth.db) {
          try {
            const stmt = auth.db.prepare(
              'INSERT OR IGNORE INTO users (username, password_hash, full_name, phone, email, role, actor_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
            );
            stmt.run([data.user.username, data.user.password_hash, data.user.full_name, data.user.phone || '', data.user.email || '', data.user.role, data.user.actor_id || '', data.user.created_at]);
            stmt.free();
            persistWasmDb();
          } catch (_) { /* ignore mirror conflict */ }
        }
        data.user.actor_id = ensureCustomerActorForUser(data.user);
        await auth.refreshUsers();
        return { ok: true, user: data.user };
      } catch (err) {
        return { ok: false, error: 'Lỗi kết nối SQLite Server: ' + err.message };
      }
    }

    if (auth.db) {
      const checkStmt = auth.db.prepare('SELECT id FROM users WHERE LOWER(username) = LOWER(?)');
      checkStmt.bind([username]);
      const exists = checkStmt.step();
      checkStmt.free();
      if (exists) {
        return { ok: false, error: `Tên đăng nhập "${username}" đã tồn tại trong SQLite.` };
      }
      const now = new Date().toISOString().slice(0, 19);
      const pwHash = hashPassword(password);
      const ins = auth.db.prepare(
        'INSERT INTO users (username, password_hash, full_name, phone, email, role, actor_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
      );
      ins.run([username, pwHash, fullName, phone, email, role, actorId, now]);
      ins.free();
      persistWasmDb();
      auth.usersCache = queryWasmUsers();
      const created = auth.usersCache.find((u) => u.username.toLowerCase() === username.toLowerCase());
      if (created) created.actor_id = ensureCustomerActorForUser(created);
      return { ok: true, user: created };
    }

    return { ok: false, error: 'Engine SQLite chưa sẵn sàng. Vui lòng tải lại trang.' };
  };

  auth.login = async function (usernameInput, passwordInput, remember) {
    const username = String(usernameInput || '').trim();
    const password = String(passwordInput || '');
    if (!username || !password) {
      return { ok: false, error: 'Vui lòng nhập tên đăng nhập/SĐT và mật khẩu.' };
    }

    let user = null;
    if (auth.serverAvailable) {
      try {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username, password })
        });
        const data = await res.json();
        if (!res.ok || !data.ok) {
          return { ok: false, error: (data && data.error) || 'Sai tài khoản hoặc mật khẩu.' };
        }
        user = data.user;
      } catch (err) {
        return { ok: false, error: 'Lỗi kết nối SQLite Server: ' + err.message };
      }
    } else if (auth.db) {
      const pwHash = hashPassword(password);
      const stmt = auth.db.prepare(
        "SELECT id, username, password_hash, full_name, phone, email, role, actor_id, created_at FROM users WHERE (LOWER(username) = LOWER(?) OR (phone != '' AND phone = ?)) AND password_hash = ?"
      );
      stmt.bind([username, username, pwHash]);
      if (stmt.step()) {
        user = stmt.getAsObject();
      }
      stmt.free();
      if (!user) {
        return { ok: false, error: 'Sai tên đăng nhập/SĐT hoặc mật khẩu trong CSDL SQLite.' };
      }
    } else {
      const pwHash = hashPassword(password);
      user = auth.usersCache.find(
        (u) => (u.username.toLowerCase() === username.toLowerCase() || (u.phone && u.phone === username)) && u.password_hash === pwHash
      );
      if (!user) return { ok: false, error: 'Sai tên đăng nhập hoặc mật khẩu.' };
    }

    user.actor_id = ensureCustomerActorForUser(user);
    auth.setSession(user, remember !== false);
    return { ok: true, user };
  };

  auth.setSession = function (user, remember) {
    const payload = JSON.stringify({
      id: user.id,
      username: user.username,
      full_name: user.full_name,
      phone: user.phone || '',
      email: user.email || '',
      role: user.role || 'KH',
      actor_id: user.actor_id || 'KH001',
      loggedInAt: new Date().toISOString()
    });
    try {
      if (remember) {
        global.localStorage.setItem(SESSION_KEY, payload);
        global.sessionStorage.removeItem(SESSION_KEY);
      } else {
        global.sessionStorage.setItem(SESSION_KEY, payload);
        global.localStorage.removeItem(SESSION_KEY);
      }
    } catch (_) { /* ignore storage quota errors */ }
  };

  auth.getSession = function () {
    try {
      const raw = global.sessionStorage.getItem(SESSION_KEY) || global.localStorage.getItem(SESSION_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed && parsed.username ? parsed : null;
    } catch (_) {
      return null;
    }
  };

  auth.logout = function () {
    try {
      global.localStorage.removeItem(SESSION_KEY);
      global.sessionStorage.removeItem(SESSION_KEY);
    } catch (_) { /* ignore */ }
  };

  auth.downloadSqliteFile = function () {
    if (auth.serverAvailable) {
      const a = document.createElement('a');
      a.href = '/api/auth/download';
      a.download = 'rcms_auth.db';
      document.body.appendChild(a);
      a.click();
      a.remove();
      return true;
    }
    if (auth.db) {
      const bin = auth.db.export();
      const blob = new Blob([bin], { type: 'application/vnd.sqlite3' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'rcms_auth.db';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      return true;
    }
    return false;
  };

  VF.auth = auth;
})(window);
