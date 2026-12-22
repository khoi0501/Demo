// URL gốc của backend API — ưu tiên biến môi trường VITE_API_URL khi deploy (Vercel), mặc định localhost khi dev
export const API_BASE_URL = (import.meta.env.VITE_API_URL || 'https://localhost:7192').replace(/\/+$/, '');

// Các endpoint xác thực
export const API_ENDPOINTS = {
  dangNhap: `${API_BASE_URL}/api/taikhoan/dang-nhap`,
  guiOtp: `${API_BASE_URL}/api/taikhoan/quen-mat-khau/gui-otp`,
  xacThucOtp: `${API_BASE_URL}/api/taikhoan/quen-mat-khau/xac-thuc-otp`,
  datLaiMatKhau: `${API_BASE_URL}/api/taikhoan/quen-mat-khau/dat-lai-mat-khau`,
};

// Hàm gọi API đăng nhập (ghiNho = true: backend cấp token 7 ngày, false: 2 giờ)
export async function dangNhap(email: string, matKhau: string, ghiNho = false) {
  const res = await fetch(API_ENDPOINTS.dangNhap, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, matKhau, ghiNho }),
  });
  return res.json();
}

// Hàm gửi OTP quên mật khẩu
export async function guiOtp(email: string) {
  const res = await fetch(API_ENDPOINTS.guiOtp, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email }),
  });
  return res.json();
}

// Hàm xác thực OTP
export async function xacThucOtp(email: string, maOtp: string) {
  const res = await fetch(API_ENDPOINTS.xacThucOtp, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, maOtp }),
  });
  return res.json();
}

// Hàm đặt lại mật khẩu
export async function datLaiMatKhau(token: string, matKhauMoi: string) {
  const res = await fetch(API_ENDPOINTS.datLaiMatKhau, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token, matKhauMoi }),
  });
  return res.json();
}

// --- API Quản lý thông tin ---
const getAuthHeaders = () => ({
  'Content-Type': 'application/json',
  'Authorization': `Bearer ${localStorage.getItem('token')}`
});

export async function fetchDanhSachNguoiDung(page = 1, pageSize = 10, keyword = '', trangThai = '') {
  const params = new URLSearchParams({
    pageNumber: page.toString(),
    pageSize: pageSize.toString()
  });
  if (keyword) params.append('keyword', keyword);
  if (trangThai) params.append('trangThai', trangThai);

  const res = await fetch(`${API_BASE_URL}/api/quanlythongtin/danh-sach?${params.toString()}`, {
    headers: getAuthHeaders()
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: 'Lỗi không xác định' }));
    throw new Error(err.message || `HTTP ${res.status}`);
  }
  return res.json();
}

// Chi tiết người dùng, kèm danh sách căn hộ đang ở
export async function fetchChiTietNguoiDung(id: number) {
  const res = await fetch(`${API_BASE_URL}/api/quanlythongtin/${id}`, {
    headers: getAuthHeaders()
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: 'Lỗi không xác định' }));
    throw new Error(err.message || `HTTP ${res.status}`);
  }
  return res.json();
}

export async function createNguoiDungApi(data: any) {
  const res = await fetch(`${API_BASE_URL}/api/quanlythongtin`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: 'Lỗi không xác định' }));
    throw new Error(err.message || `HTTP ${res.status}`);
  }
  return res.json();
}

export async function updateNguoiDungApi(id: number, data: any) {
  const res = await fetch(`${API_BASE_URL}/api/quanlythongtin/${id}`, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: 'Lỗi không xác định' }));
    throw new Error(err.message || `HTTP ${res.status}`);
  }
  return res.json();
}

export async function deleteNguoiDungApi(id: number) {
  const res = await fetch(`${API_BASE_URL}/api/quanlythongtin/${id}`, {
    method: 'DELETE',
    headers: getAuthHeaders()
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: 'Lỗi không xác định' }));
    throw new Error(err.message || `HTTP ${res.status}`);
  }
  return res.json();
}

// Upload ảnh đại diện lên server, trả về URL cố định (không mất khi F5)
export async function uploadAvatarApi(file: File): Promise<string> {
  const formData = new FormData();
  formData.append('file', file);

  const res = await fetch(`${API_BASE_URL}/api/upload/avatar`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${localStorage.getItem('token')}`
      // KHÔNG set Content-Type để browser tự set multipart/form-data + boundary
    },
    body: formData,
  });

  const data = await res.json();
  if (!data.success) throw new Error(data.message || 'Upload ảnh thất bại');
  return data.url; // URL kiểu: http://localhost:5023/uploads/avatars/abc.jpg
}

// --- API Quản lý thông tin tòa nhà ---
export async function fetchThongTinToaNha() {
  const res = await fetch(`${API_BASE_URL}/api/toanha`, {
    headers: getAuthHeaders()
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: 'Lỗi không xác định' }));
    throw new Error(err.message || `HTTP ${res.status}`);
  }
  return res.json();
}

export async function khoiTaoToaNhaApi(data: any) {
  const res = await fetch(`${API_BASE_URL}/api/toanha/khoi-tao`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: 'Lỗi không xác định' }));
    throw new Error(err.message || `HTTP ${res.status}`);
  }
  return res.json();
}

export async function capNhatToaNhaApi(id: number, data: any) {
  const res = await fetch(`${API_BASE_URL}/api/toanha/${id}`, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: 'Lỗi không xác định' }));
    throw new Error(err.message || `HTTP ${res.status}`);
  }
  return res.json();
}

// --- API Quản lý phân loại người dùng ---
export async function fetchDanhSachPhanLoaiNguoiDung() {
  const res = await fetch(`${API_BASE_URL}/api/phanloainguoidung`, {
    headers: getAuthHeaders()
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: 'Lỗi không xác định' }));
    throw new Error(err.message || `HTTP ${res.status}`);
  }
  return res.json();
}

export async function taoPhanLoaiNguoiDungApi(data: any) {
  const res = await fetch(`${API_BASE_URL}/api/phanloainguoidung`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: 'Lỗi không xác định' }));
    throw new Error(err.message || `HTTP ${res.status}`);
  }
  return res.json();
}

export async function capNhatPhanLoaiNguoiDungApi(id: number, data: any) {
  const res = await fetch(`${API_BASE_URL}/api/phanloainguoidung/${id}`, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: 'Lỗi không xác định' }));
    throw new Error(err.message || `HTTP ${res.status}`);
  }
  return res.json();
}

export async function xoaPhanLoaiNguoiDungApi(id: number) {
  const res = await fetch(`${API_BASE_URL}/api/phanloainguoidung/${id}`, {
    method: 'DELETE',
    headers: getAuthHeaders()
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: 'Lỗi không xác định' }));
    throw new Error(err.message || `HTTP ${res.status}`);
  }
  return res.json();
}

// --- API Quản lý căn hộ ---
export async function fetchDanhSachCanHo(page = 1, pageSize = 10, keyword = '', trangThai = '') {
  const params = new URLSearchParams({
    pageNumber: page.toString(),
    pageSize: pageSize.toString()
  });
  if (keyword) params.append('keyword', keyword);
  if (trangThai) params.append('trangThai', trangThai);

  const res = await fetch(`${API_BASE_URL}/api/canho?${params.toString()}`, {
    headers: getAuthHeaders()
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: 'Lỗi không xác định' }));
    throw new Error(err.message || `HTTP ${res.status}`);
  }
  return res.json();
}

export async function fetchChiTietCanHo(id: number) {
  const res = await fetch(`${API_BASE_URL}/api/canho/${id}`, {
    headers: getAuthHeaders()
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: 'Lỗi không xác định' }));
    throw new Error(err.message || `HTTP ${res.status}`);
  }
  return res.json();
}

export async function createCanHoApi(data: any) {
  const res = await fetch(`${API_BASE_URL}/api/canho`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: 'Lỗi không xác định' }));
    throw new Error(err.message || `HTTP ${res.status}`);
  }
  return res.json();
}

export async function updateCanHoApi(id: number, data: any) {
  const res = await fetch(`${API_BASE_URL}/api/canho/${id}`, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: 'Lỗi không xác định' }));
    throw new Error(err.message || `HTTP ${res.status}`);
  }
  return res.json();
}

export async function deleteCanHoApi(id: number) {
  const res = await fetch(`${API_BASE_URL}/api/canho/${id}`, {
    method: 'DELETE',
    headers: getAuthHeaders()
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: 'Lỗi không xác định' }));
    throw new Error(err.message || `HTTP ${res.status}`);
  }
  return res.json();
}

// --- API Quản lý cư dân theo căn hộ ---
export async function fetchDanhSachCanHoMasterList() {
  // GET /api/canho (dùng lại API có sẵn)
  const res = await fetch(`${API_BASE_URL}/api/canho`, {
    headers: getAuthHeaders()
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: 'Lỗi không xác định' }));
    throw new Error(err.message || `HTTP ${res.status}`);
  }
  return res.json();
}

export async function fetchCuDanTheoCanHo(idCanHo: number) {
  // GET /api/canhocudan?idCanHo={id}
  const res = await fetch(`${API_BASE_URL}/api/canhocudan?idCanHo=${idCanHo}`, {
    headers: getAuthHeaders()
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: 'Lỗi không xác định' }));
    throw new Error(err.message || `HTTP ${res.status}`);
  }
  return res.json();
}

export async function fetchLichSuCuTru(idCanHo: number) {
  // GET /api/canhocudan/lich-su?idCanHo={id}
  const res = await fetch(`${API_BASE_URL}/api/canhocudan/lich-su?idCanHo=${idCanHo}`, {
    headers: getAuthHeaders()
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: 'Lỗi không xác định' }));
    throw new Error(err.message || `HTTP ${res.status}`);
  }
  return res.json();
}

export async function fetchNguoiDungKhaDung(idCanHo: number) {
  // GET /api/canhocudan/nguoi-dung-kha-dung?idCanHo={id}
  const res = await fetch(`${API_BASE_URL}/api/canhocudan/nguoi-dung-kha-dung?idCanHo=${idCanHo}`, {
    headers: getAuthHeaders()
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: 'Lỗi không xác định' }));
    throw new Error(err.message || `HTTP ${res.status}`);
  }
  return res.json();
}

export async function themCuDanVaoCanHo(data: any) {
  // POST /api/canhocudan
  const res = await fetch(`${API_BASE_URL}/api/canhocudan`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: 'Lỗi không xác định' }));
    throw new Error(err.message || `HTTP ${res.status}`);
  }
  return res.json();
}

export async function suaQuanHeCuDan(id: number, data: any) {
  // PUT /api/canhocudan/{id}
  const res = await fetch(`${API_BASE_URL}/api/canhocudan/${id}`, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: 'Lỗi không xác định' }));
    throw new Error(err.message || `HTTP ${res.status}`);
  }
  return res.json();
}

// Nhận thêm loaiQuanHe để không bị reset về "Chủ hộ" khi đặt làm đại diện
export async function datLamDaiDien(id: number, loaiQuanHe: number) {
  // PUT /api/canhocudan/{id}: giữ nguyên loại quan hệ, chỉ bật LaNguoiDaiDien = true
  const res = await fetch(`${API_BASE_URL}/api/canhocudan/${id}`, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify({ LoaiQuanHe: loaiQuanHe, LaNguoiDaiDien: true }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: 'Lỗi không xác định' }));
    throw new Error(err.message || `HTTP ${res.status}`);
  }
  return res.json();
}

export async function chuyenDiCuDan(id: number) {
  // POST /api/canhocudan/{id}/chuyen-di
  const res = await fetch(`${API_BASE_URL}/api/canhocudan/${id}/chuyen-di`, {
    method: 'POST',
    headers: getAuthHeaders(),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: 'Lỗi không xác định' }));
    throw new Error(err.message || `HTTP ${res.status}`);
  }
  return res.json();
}

export async function xoaLienKetCuDan(id: number) {
  // DELETE /api/canhocudan/{id}
  const res = await fetch(`${API_BASE_URL}/api/canhocudan/${id}`, {
    method: 'DELETE',
    headers: getAuthHeaders()
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: 'Lỗi không xác định' }));
    throw new Error(err.message || `HTTP ${res.status}`);
  }
  return res.json();
}

// --- API Quản lý thông báo ---
async function callApi(path: string, options: RequestInit = {}) {
  const res = await fetch(`${API_BASE_URL}${path}`, { ...options, headers: getAuthHeaders() });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: 'Lỗi không xác định' }));
    throw new Error(err.message || err.title || `HTTP ${res.status}`);
  }
  return res.json();
}

export async function fetchDanhSachThongBao(page = 1, pageSize = 10, keyword = '', trangThai = '', idLoai = '') {
  const params = new URLSearchParams({ pageNumber: page.toString(), pageSize: pageSize.toString() });
  if (keyword) params.append('keyword', keyword);
  if (trangThai) params.append('trangThai', trangThai);
  if (idLoai) params.append('idLoai', idLoai);
  return callApi(`/api/thongbao?${params.toString()}`);
}

export async function fetchChiTietThongBao(id: number) {
  return callApi(`/api/thongbao/${id}`);
}

export async function fetchLoaiThongBao() {
  return callApi('/api/thongbao/loai');
}

export async function taoThongBaoApi(data: any) {
  return callApi('/api/thongbao', { method: 'POST', body: JSON.stringify(data) });
}

export async function capNhatThongBaoApi(id: number, data: any) {
  return callApi(`/api/thongbao/${id}`, { method: 'PUT', body: JSON.stringify(data) });
}

export async function doiTrangThaiThongBaoApi(id: number, trangThai: number) {
  return callApi(`/api/thongbao/${id}/trang-thai`, { method: 'POST', body: JSON.stringify({ trangThai }) });
}

export async function ghimThongBaoApi(id: number) {
  return callApi(`/api/thongbao/${id}/ghim`, { method: 'POST' });
}

export async function xoaThongBaoApi(id: number) {
  return callApi(`/api/thongbao/${id}`, { method: 'DELETE' });
}

// --- API Loại thông báo (quản lý) ---
export async function fetchLoaiThongBaoQuanLy() {
  return callApi('/api/thongbao/loai/quan-ly');
}

export async function taoLoaiThongBaoApi(data: { tenLoai: string; maMau: string; trangThaiHoatDong: boolean }) {
  return callApi('/api/thongbao/loai', { method: 'POST', body: JSON.stringify(data) });
}

export async function capNhatLoaiThongBaoApi(id: number, data: { tenLoai: string; maMau: string; trangThaiHoatDong: boolean }) {
  return callApi(`/api/thongbao/loai/${id}`, { method: 'PUT', body: JSON.stringify(data) });
}

export async function xoaLoaiThongBaoApi(id: number) {
  return callApi(`/api/thongbao/loai/${id}`, { method: 'DELETE' });
}

// --- API Tệp đính kèm thông báo ---
export async function uploadTepThongBaoApi(idThongBao: number, files: File[]) {
  const formData = new FormData();
  files.forEach((f) => formData.append('files', f));

  const res = await fetch(`${API_BASE_URL}/api/thongbao/${idThongBao}/tep`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${localStorage.getItem('token')}`
      // KHÔNG set Content-Type để browser tự set multipart/form-data + boundary
    },
    body: formData,
  });

  const data = await res.json().catch(() => ({ success: false, message: 'Lỗi không xác định' }));
  if (!res.ok || !data.success) throw new Error(data.message || data.title || 'Tải tệp thất bại');
  return data;
}

export async function xoaTepThongBaoApi(tepId: number) {
  return callApi(`/api/thongbao/tep/${tepId}`, { method: 'DELETE' });
}

// --- API Thông báo phía cư dân (chuông thông báo) ---
export async function fetchThongBaoCuDan(page = 1, pageSize = 100) {
  return callApi(`/api/thongbaocudan?pageNumber=${page}&pageSize=${pageSize}`);
}

export async function fetchChiTietThongBaoCuDan(id: number) {
  // Gọi API này sẽ tự đánh dấu thông báo là đã đọc
  return callApi(`/api/thongbaocudan/${id}`);
}

export async function danhDauTatCaThongBaoDaDocApi() {
  return callApi('/api/thongbaocudan/da-doc-tat-ca', { method: 'POST' });
}

// --- API Thông tin cá nhân (cư dân đang đăng nhập) ---
export async function fetchThongTinCaNhan() {
  return callApi('/api/thongtincanhan');
}

// --- API Hóa đơn cư dân ---
export async function fetchHoaDonCuDan(thang?: number, nam?: number) {
  const sp = new URLSearchParams();
  if (thang) sp.append('thang', String(thang));
  if (nam) sp.append('nam', String(nam));
  return callApi(`/api/cudan/hoadon?${sp}`);
}

export async function fetchChiTietHoaDonCuDan(id: number) {
  return callApi(`/api/cudan/hoadon/${id}`);
}

// --- API Hợp đồng ---
export async function fetchDanhSachHopDong(
  page = 1,
  pageSize = 20,
  keyword = '',
  loaiHopDong = '',
  trangThai = '',
  idCanHo = ''
) {
  const sp = new URLSearchParams({
    pageNumber: String(page),
    pageSize: String(pageSize),
  });
  if (keyword) sp.append('keyword', keyword);
  if (loaiHopDong !== '') sp.append('loaiHopDong', String(loaiHopDong));
  if (trangThai !== '') sp.append('trangThai', String(trangThai));
  if (idCanHo) sp.append('idCanHo', String(idCanHo));

  return callApi(`/api/hopdong?${sp}`);
}

export async function fetchChiTietHopDong(id: number) {
  return callApi(`/api/hopdong/${id}`);
}

export async function fetchHopDongTheoCanHoCuDan(idCanHoCuDan: number) {
  return callApi(`/api/hopdong/canhocudan/${idCanHoCuDan}`);
}

export async function createHopDongApi(data: any) {
  return callApi('/api/hopdong', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateHopDongApi(id: number, data: any) {
  return callApi(`/api/hopdong/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function deleteHopDongApi(id: number) {
  return callApi(`/api/hopdong/${id}`, {
    method: 'DELETE',
  });
}

export async function adminXacNhanHopDongApi(id: number, ghiChu?: string) {
  return callApi(`/api/hopdong/${id}/xac-nhan-admin`, {
    method: 'POST',
    body: JSON.stringify({ trangThai: 1, ghiChu }),
  });
}

export async function fetchHopDongCuaToi() {
  return callApi('/api/hopdong/cudan/cua-toi');
}

export async function cuDanKyHopDongApi(id: number, chuKyAnh: string) {
  return callApi(`/api/hopdong/${id}/ky-cudan`, {
    method: 'POST',
    body: JSON.stringify({ chuKyAnh }),
  });
}

// ==========================================
// THỐNG KÊ & BÁO CÁO (ANALYTICS & REPORTS)
// ==========================================
export async function fetchThongKeTongQuan(nam?: number, thang?: number, idToaNha?: number) {
  const sp = new URLSearchParams();
  if (nam) sp.append('nam', String(nam));
  if (thang && thang > 0) sp.append('thang', String(thang));
  if (idToaNha) sp.append('idToaNha', String(idToaNha));
  return callApi(`/api/thongke/tong-quan?${sp.toString()}`);
}
