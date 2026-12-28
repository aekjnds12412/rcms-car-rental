#!/usr/bin/env python3
"""RCMS Local Web Server + Real SQLite 3 Account Storage (zero external dependencies)."""
import hashlib
import json
import mimetypes
import os
import sqlite3
from datetime import datetime
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DB_PATH = os.path.join(BASE_DIR, "rcms_auth.db")
SALT = "rcms_sqlite_v1:"

mimetypes.add_type("application/wasm", ".wasm")
mimetypes.add_type("application/javascript", ".js")


def hash_password(password: str) -> str:
    return hashlib.sha256((SALT + password).encode("utf-8")).hexdigest()


def get_conn() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db() -> None:
    conn = get_conn()
    try:
        conn.execute(
            """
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
            )
            """
        )
        cur = conn.execute("SELECT COUNT(*) AS cnt FROM users")
        if cur.fetchone()["cnt"] == 0:
            now = datetime.now().isoformat(timespec="seconds")
            default_hash = hash_password("123456")
            seed_users = [
                ("trinh", default_hash, "Nguyễn Trọng Trình", "0905032633", "trinh@rcms.vn", "KH", "KH001", now),
                ("nhanvien", default_hash, "Lê Hoàng Minh", "0908111222", "minh.nv@rcms.vn", "NV", "NV01", now),
                ("quanli", default_hash, "Trần Thịnh", "0908333444", "thinh.ql@rcms.vn", "QL", "NV03", now),
                ("taixe", default_hash, "Phạm Văn Dũng", "0908555666", "dung.tx@rcms.vn", "TX", "TX01", now),
                ("kythuat", default_hash, "Nguyễn Khải", "0908777888", "khai.kt@rcms.vn", "BPKT", "NV04", now),
                ("thanhtoan", default_hash, "Cổng thanh toán VietQR", "19006868", "pay@rcms.vn", "CTT", "CTT", now),
            ]
            conn.executemany(
                """
                INSERT INTO users (username, password_hash, full_name, phone, email, role, actor_id, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """,
                seed_users,
            )
        conn.commit()
    finally:
        conn.close()


class RCMSHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=BASE_DIR, **kwargs)

    def _send_json(self, status: int, data: dict) -> None:
        raw = json.dumps(data, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(raw)

    def _read_json(self) -> dict:
        length = int(self.headers.get("Content-Length", "0") or 0)
        if length <= 0 or length > 1_000_000:
            return {}
        raw = self.rfile.read(length)
        return json.loads(raw.decode("utf-8"))

    def do_GET(self) -> None:
        parsed = urlparse(self.path)
        if parsed.path == "/api/auth/status":
            conn = get_conn()
            try:
                cnt = conn.execute("SELECT COUNT(*) AS cnt FROM users").fetchone()["cnt"]
            finally:
                conn.close()
            self._send_json(200, {"ok": True, "mode": "sqlite3-server", "dbFile": "rcms_auth.db", "count": cnt})
            return

        if parsed.path == "/api/auth/users":
            conn = get_conn()
            try:
                rows = conn.execute(
                    "SELECT id, username, password_hash, full_name, phone, email, role, actor_id, created_at FROM users ORDER BY id ASC"
                ).fetchall()
                users = [dict(r) for r in rows]
            finally:
                conn.close()
            self._send_json(200, {"ok": True, "users": users})
            return

        if parsed.path == "/api/auth/download":
            if not os.path.exists(DB_PATH):
                self._send_json(404, {"ok": False, "error": "Chưa tìm thấy file rcms_auth.db"})
                return
            with open(DB_PATH, "rb") as f:
                raw = f.read()
            self.send_response(200)
            self.send_header("Content-Type", "application/vnd.sqlite3")
            self.send_header("Content-Disposition", 'attachment; filename="rcms_auth.db"')
            self.send_header("Content-Length", str(len(raw)))
            self.end_headers()
            self.wfile.write(raw)
            return

        super().do_GET()

    def do_POST(self) -> None:
        parsed = urlparse(self.path)
        try:
            body = self._read_json()
        except Exception:
            self._send_json(400, {"ok": False, "error": "Dữ liệu JSON không hợp lệ."})
            return

        if parsed.path == "/api/auth/register":
            username = str(body.get("username", "")).strip()
            password = str(body.get("password", ""))
            full_name = str(body.get("full_name", "")).strip()
            phone = str(body.get("phone", "")).strip()
            email = str(body.get("email", "")).strip()
            role = str(body.get("role", "KH")).strip().upper() or "KH"
            actor_id = str(body.get("actor_id", "")).strip()

            if role not in ("KH", "NV", "TX", "QL", "BPKT", "CTT"):
                role = "KH"
            if len(username) < 3 or " " in username:
                self._send_json(400, {"ok": False, "error": "Tên đăng nhập phải từ 3 ký tự trở lên và không có dấu cách."})
                return
            if len(password) < 6:
                self._send_json(400, {"ok": False, "error": "Mật khẩu phải có ít nhất 6 ký tự."})
                return
            if not full_name:
                self._send_json(400, {"ok": False, "error": "Vui lòng nhập họ và tên."})
                return

            now = datetime.now().isoformat(timespec="seconds")
            pw_hash = hash_password(password)
            conn = get_conn()
            try:
                cur = conn.execute(
                    """
                    INSERT INTO users (username, password_hash, full_name, phone, email, role, actor_id, created_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (username, pw_hash, full_name, phone, email, role, actor_id, now),
                )
                conn.commit()
                row = conn.execute(
                    "SELECT id, username, password_hash, full_name, phone, email, role, actor_id, created_at FROM users WHERE id = ?",
                    (cur.lastrowid,),
                ).fetchone()
                self._send_json(201, {"ok": True, "user": dict(row)})
            except sqlite3.IntegrityError:
                self._send_json(409, {"ok": False, "error": f"Tên đăng nhập '{username}' đã được sử dụng. Vui lòng chọn tên khác."})
            finally:
                conn.close()
            return

        if parsed.path == "/api/auth/login":
            username = str(body.get("username", "")).strip()
            password = str(body.get("password", ""))
            if not username or not password:
                self._send_json(400, {"ok": False, "error": "Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu."})
                return
            pw_hash = hash_password(password)
            conn = get_conn()
            try:
                row = conn.execute(
                    """
                    SELECT id, username, password_hash, full_name, phone, email, role, actor_id, created_at
                    FROM users
                    WHERE (LOWER(username) = LOWER(?) OR (phone != '' AND phone = ?)) AND password_hash = ?
                    """,
                    (username, username, pw_hash),
                ).fetchone()
            finally:
                conn.close()
            if not row:
                self._send_json(401, {"ok": False, "error": "Sai tên đăng nhập/SĐT hoặc mật khẩu."})
                return
            self._send_json(200, {"ok": True, "user": dict(row)})
            return

        self._send_json(404, {"ok": False, "error": "Không tìm thấy endpoint."})


if __name__ == "__main__":
    init_db()
    port = int(os.environ.get("PORT", "8765"))
    server = ThreadingHTTPServer(("0.0.0.0", port), RCMSHandler)
    print(f"RCMS SQLite Server listening on http://localhost:{port}/ (DB: {DB_PATH})", flush=True)
    server.serve_forever()
