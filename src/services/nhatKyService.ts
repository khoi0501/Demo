import { API_BASE_URL } from './api';

export interface NhatKyItem {
  id: number;
  idNguoiDung: number;
  tenNguoiDung: string;
  email?: string;
  soDienThoai?: string;
  anhDaiDien?: string;
  hanhDong: string;
  tenDoiTuong: string;
  idDoiTuong: number;
  moTa?: string;
  ngayTao: string;
}

export interface NhatKySummary {
  totalLogs: number;
  totalThem: number;
  totalSua: number;
  totalXoa: number;
  totalKhac: number;
}

export interface NhatKyListResponse {
  items: NhatKyItem[];
  total: number;
  pageNumber: number;
  pageSize: number;
  totalPages: number;
  summary: NhatKySummary;
}

export interface NhatKyFilterParams {
  pageNumber?: number;
  pageSize?: number;
  keyword?: string;
  hanhDong?: string;
  tenDoiTuong?: string;
  tuNgay?: string;
  denNgay?: string;
}

const getHeaders = () => ({
  'Content-Type': 'application/json',
  'Authorization': `Bearer ${localStorage.getItem('token') || ''}`,
});

export const nhatKyService = {
  async getDanhSach(params: NhatKyFilterParams = {}): Promise<{ success: boolean; data?: NhatKyListResponse; message?: string }> {
    const sp = new URLSearchParams();
    if (params.pageNumber) sp.append('pageNumber', String(params.pageNumber));
    if (params.pageSize) sp.append('pageSize', String(params.pageSize));
    if (params.keyword?.trim()) sp.append('keyword', params.keyword.trim());
    if (params.hanhDong?.trim()) sp.append('hanhDong', params.hanhDong.trim());
    if (params.tenDoiTuong?.trim()) sp.append('tenDoiTuong', params.tenDoiTuong.trim());
    if (params.tuNgay) sp.append('tuNgay', params.tuNgay);
    if (params.denNgay) sp.append('denNgay', params.denNgay);

    const res = await fetch(`${API_BASE_URL}/api/nhatkyhethong?${sp.toString()}`, {
      headers: getHeaders(),
    });
    return res.json();
  },

  async getMeta(): Promise<{ success: boolean; data?: { hanhDongs: string[]; doiTuongs: string[] } }> {
    const res = await fetch(`${API_BASE_URL}/api/nhatkyhethong/meta`, {
      headers: getHeaders(),
    });
    return res.json();
  },

  async xoaNhatKyCu(soNgay: number = 90): Promise<{ success: boolean; message: string; soLuongXoa?: number }> {
    const res = await fetch(`${API_BASE_URL}/api/nhatkyhethong/xoa-cu?soNgay=${soNgay}`, {
      method: 'DELETE',
      headers: getHeaders(),
    });
    return res.json();
  },

  async seedDemo(): Promise<{ success: boolean; message: string }> {
    const res = await fetch(`${API_BASE_URL}/api/nhatkyhethong/seed-demo`, {
      method: 'POST',
      headers: getHeaders(),
    });
    return res.json();
  },
};
