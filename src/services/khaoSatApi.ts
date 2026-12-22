import { API_BASE_URL } from './api'

const getAuthHeaders = () => ({
  'Content-Type': 'application/json',
  Authorization: `Bearer ${localStorage.getItem('token')}`,
})

// ======================== ADMIN APIs ========================

/** Lấy danh sách tất cả khảo sát (Admin) */
export async function adminGetDanhSachKhaoSat(page = 1, pageSize = 10, trangThai = '') {
  const params = new URLSearchParams({ trang: String(page), soLuong: String(pageSize) })
  if (trangThai !== '') params.append('trangThai', trangThai)
  const res = await fetch(`${API_BASE_URL}/api/khaosat?${params}`, { headers: getAuthHeaders() })
  return res.json()
}

/** Lấy chi tiết khảo sát (Admin) */
export async function adminGetChiTietKhaoSat(id: number) {
  const res = await fetch(`${API_BASE_URL}/api/khaosat/${id}`, { headers: getAuthHeaders() })
  return res.json()
}

/** Tạo khảo sát mới (Admin) */
export async function adminTaoKhaoSat(data: any) {
  const res = await fetch(`${API_BASE_URL}/api/khaosat`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(data),
  })
  return res.json()
}

/** Cập nhật khảo sát (Admin, chỉ khi TrangThai=0) */
export async function adminCapNhatKhaoSat(id: number, data: any) {
  const res = await fetch(`${API_BASE_URL}/api/khaosat/${id}`, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify(data),
  })
  return res.json()
}

/** Đổi trạng thái khảo sát (Admin) */
export async function adminDoiTrangThai(id: number, trangThai: number) {
  const res = await fetch(`${API_BASE_URL}/api/khaosat/${id}/trang-thai`, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify({ trangThai }),
  })
  return res.json()
}

/** Xóa khảo sát (Admin, chỉ khi TrangThai=0) */
export async function adminXoaKhaoSat(id: number) {
  const res = await fetch(`${API_BASE_URL}/api/khaosat/${id}`, {
    method: 'DELETE',
    headers: getAuthHeaders(),
  })
  return res.json()
}

/** Xem kết quả thống kê (Admin) */
export async function adminGetKetQua(id: number) {
  const res = await fetch(`${API_BASE_URL}/api/khaosat/${id}/ket-qua`, { headers: getAuthHeaders() })
  return res.json()
}

// ======================== CƯ DÂN APIs ========================

/** Danh sách khảo sát đang mở dành cho cư dân */
export async function cuDanGetDanhSach() {
  const res = await fetch(`${API_BASE_URL}/api/khaosat/danh-sach-cudan`, { headers: getAuthHeaders() })
  return res.json()
}

/** Lấy chi tiết khảo sát (Cư dân) */
export async function cuDanGetChiTietKhaoSat(id: number) {
  const res = await fetch(`${API_BASE_URL}/api/khaosat/${id}/chi-tiet-cudan`, { headers: getAuthHeaders() })
  return res.json()
}

/** Cư dân nộp bài khảo sát */
export async function cuDanNopBai(data: any) {
  const res = await fetch(`${API_BASE_URL}/api/khaosat/nop-bai`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(data),
  })
  return res.json()
}
