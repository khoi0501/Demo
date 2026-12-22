import { API_BASE_URL } from './api';

export interface HanhDongItem {
  id: number;
  idChucNang: number;
  maHanhDong: string;
  tenHanhDong: string;
  loaiHanhDong: string;
  thuTu: number;
  moTa?: string;
}

export interface ChucNangItem {
  id: number;
  maChucNang: string;
  tenChucNang: string;
  moTa?: string;
  hanhDongs: HanhDongItem[];
}

export interface TaiKhoanPhanQuyenItem {
  id: number;
  email: string;
  hoVaTen?: string | null;
  anhDaiDien?: string | null;
  idPhanLoaiNguoiDung?: number | null;
  tenPhanLoai?: string | null;
  isAdmin: boolean;
  coToanQuyen?: boolean;
  trangThaiHoatDong: boolean;
  soLuongQuyen: number;
}

export interface PhanQuyenTaiKhoanResponseData {
  idTaiKhoan: number;
  email: string;
  hoVaTen?: string | null;
  anhDaiDien?: string | null;
  isAdmin: boolean;
  coToanQuyen?: boolean;
  idPhanLoaiNguoiDung?: number | null;
  tenPhanLoai?: string | null;
  actionIds: number[];
  actionCodes: string[];
}

const getHeaders = () => ({
  'Content-Type': 'application/json',
  'Authorization': `Bearer ${localStorage.getItem('token') || ''}`,
});

export const phanQuyenService = {
  // 1. Lấy danh mục chức năng kèm hành động
  async getDanhMuc(): Promise<{ success: boolean; data?: ChucNangItem[]; message?: string }> {
    const res = await fetch(`${API_BASE_URL}/api/phanquyen/danh-muc`, {
      headers: getHeaders(),
    });
    return res.json();
  },

  // 2. Lấy danh sách tài khoản để chọn cấu hình
  async getDanhSachTaiKhoan(): Promise<{ success: boolean; data?: TaiKhoanPhanQuyenItem[]; message?: string }> {
    const res = await fetch(`${API_BASE_URL}/api/phanquyen/danh-sach-tai-khoan`, {
      headers: getHeaders(),
    });
    return res.json();
  },

  // 3. Lấy chi tiết quyền đã cấp cho tài khoản
  async getQuyenTaiKhoan(id: number): Promise<{ success: boolean; data?: PhanQuyenTaiKhoanResponseData; message?: string }> {
    const res = await fetch(`${API_BASE_URL}/api/phanquyen/tai-khoan/${id}`, {
      headers: getHeaders(),
    });
    return res.json();
  },

  // 4. Cập nhật quyền cho tài khoản
  async capNhatQuyen(id: number, actionIds: number[]): Promise<{ success: boolean; message: string }> {
    const res = await fetch(`${API_BASE_URL}/api/phanquyen/tai-khoan/${id}`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify({ actionIds }),
    });
    return res.json();
  }
};
