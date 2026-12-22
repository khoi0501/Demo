/**
 * "Ghi nhớ đăng nhập".
 * - Tick: token lưu lâu dài (backend cấp token 7 ngày) và nhớ email cho lần đăng nhập sau.
 * - Không tick: chỉ giữ đăng nhập cho tới khi đóng trình duyệt (token 2 giờ).
 *   Dùng 1 cookie phiên (không có ngày hết hạn) làm "cờ": trình duyệt đóng là cookie mất.
 *   Cookie phiên dùng chung giữa các tab nên mở thêm tab mới vẫn không bị đăng xuất.
 * Mật khẩu không bao giờ được lưu.
 */

const KHOA_PHIEN_TAM = 'phienTam'
const KHOA_EMAIL = 'emailGhiNho'
const COOKIE_PHIEN = 'phienDangNhap'
const KHOA_DANG_NHAP = ['token', 'hoVaTen', 'anhDaiDien', 'isAdmin', 'idPhanLoaiNguoiDung', 'tenPhanLoai', 'permissions']

export interface DuLieuDangNhap {
  token: string
  hoVaTen?: string | null
  anhDaiDien?: string | null
  isAdmin: boolean
  idPhanLoaiNguoiDung?: number | null
  tenPhanLoai?: string | null
  permissions?: string[]
}

export function luuPhienDangNhap(data: DuLieuDangNhap, email: string, ghiNho: boolean) {
  localStorage.setItem('token', data.token)
  localStorage.setItem('hoVaTen', data.hoVaTen ?? '')
  localStorage.setItem('anhDaiDien', data.anhDaiDien ?? '')
  localStorage.setItem('isAdmin', String(data.isAdmin))
  if (data.idPhanLoaiNguoiDung != null) {
    localStorage.setItem('idPhanLoaiNguoiDung', String(data.idPhanLoaiNguoiDung))
  }
  if (data.tenPhanLoai != null) {
    localStorage.setItem('tenPhanLoai', data.tenPhanLoai)
  }
  localStorage.setItem('permissions', JSON.stringify(data.permissions || []))

  if (ghiNho) {
    localStorage.removeItem(KHOA_PHIEN_TAM)
    localStorage.setItem(KHOA_EMAIL, email)
  } else {
    localStorage.setItem(KHOA_PHIEN_TAM, '1')
    localStorage.removeItem(KHOA_EMAIL)
    document.cookie = `${COOKIE_PHIEN}=1; path=/; SameSite=Lax`
  }
}

/** Gọi 1 lần khi mở web: nếu lần đăng nhập trước không ghi nhớ và trình duyệt đã đóng thì đăng xuất. */
export function xoaPhienNeuHetHan() {
  const laPhienTam = localStorage.getItem(KHOA_PHIEN_TAM) === '1'
  const conCookie = document.cookie.split('; ').includes(`${COOKIE_PHIEN}=1`)
  if (laPhienTam && !conCookie) {
    KHOA_DANG_NHAP.forEach(k => localStorage.removeItem(k))
    localStorage.removeItem(KHOA_PHIEN_TAM)
  }
}

export function layEmailGhiNho(): string {
  return localStorage.getItem(KHOA_EMAIL) ?? ''
}

/**
 * Kiểm tra xem tài khoản đăng nhập có quyền truy cập vào Bảng điều khiển Quản lý/Vận hành (AdminDashboard) hay không.
 * - Mọi tài khoản quản trị / vận hành / nhân viên khác Cư dân (IdPhanLoai != 2) đều vào AdminDashboard
 *   với phạm vi chức năng tương ứng theo phân quyền.
 * - Cư dân (IdPhanLoai = 2): Chỉ vào Cổng cư dân (ResidentPortal).
 */
export function laNhanVienHoacAdmin(): boolean {
  const isAdmin = localStorage.getItem('isAdmin') === 'true'
  const idPhanLoai = Number(localStorage.getItem('idPhanLoaiNguoiDung'))
  const tenPhanLoai = (localStorage.getItem('tenPhanLoai') || '').normalize('NFC').trim().toLowerCase()
  if (isAdmin) return true
  if (idPhanLoai === 2 || tenPhanLoai === 'cư dân') return false
  return idPhanLoai > 0 || tenPhanLoai.length > 0
}