import { API_BASE_URL } from './api';

const getAuthHeaders = () => ({
  'Content-Type': 'application/json',
  'Authorization': `Bearer ${localStorage.getItem('token')}`
});

export async function fetchDanhSachTaiKhoan(page = 1, pageSize = 10, keyword = '', type = '', status = '') {
  const params = new URLSearchParams({
    pageNumber: page.toString(),
    pageSize: pageSize.toString(),
    keyword, type, status
  });
  const res = await fetch(`${API_BASE_URL}/api/quanlytaikhoan?${params.toString()}`, {
    headers: getAuthHeaders()
  });
  return res.json();
}

export async function fetchUsersWithoutAccount() {
  const res = await fetch(`${API_BASE_URL}/api/quanlytaikhoan/nguoi-dung-chua-co-tai-khoan`, {
    headers: getAuthHeaders()
  });
  return res.json();
}

export async function createTaiKhoan(data: any) {
  const res = await fetch(`${API_BASE_URL}/api/quanlytaikhoan`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(data)
  });
  return res.json();
}

export async function updateTaiKhoan(id: number, data: any) {
  const res = await fetch(`${API_BASE_URL}/api/quanlytaikhoan/${id}`, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify(data)
  });
  return res.json();
}

export async function deleteTaiKhoan(id: number) {
  const res = await fetch(`${API_BASE_URL}/api/quanlytaikhoan/${id}`, {
    method: 'DELETE',
    headers: getAuthHeaders()
  });
  return res.json();
}

export async function moKhoaTaiKhoan(id: number) {
  const res = await fetch(`${API_BASE_URL}/api/quanlytaikhoan/${id}/mo-khoa`, {
    method: 'PUT',
    headers: getAuthHeaders()
  });
  return res.json();
}

export async function fetchPhanLoaiNguoiDung() {
  const res = await fetch(`${API_BASE_URL}/api/quanlytaikhoan/phan-loai-nguoi-dung`, {
    headers: getAuthHeaders()
  });
  return res.json();
}

export async function fetchToaNha() {
  const res = await fetch(`${API_BASE_URL}/api/quanlytaikhoan/toa-nha`, {
    headers: getAuthHeaders()
  });
  return res.json();
}