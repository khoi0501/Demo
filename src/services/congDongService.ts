/**
 * Cộng đồng - bài đăng của cư dân.
 * Gọi API thật tới backend (/api/congdong), dữ liệu lưu ở các bảng BaiViet, BinhLuan,
 * LuotTuongTacBaiViet, TepDinhKemBaiViet.
 *
 * Luồng: cư dân đăng bài (Chờ duyệt) -> admin duyệt (Đã duyệt: hiện ở trang Cộng đồng)
 * hoặc từ chối (Từ chối: không hiển thị).
 */
import { API_BASE_URL } from './api';

export type TrangThaiBaiViet = 0 | 1 | 2;

export const TRANG_THAI_BAI_VIET: Record<number, string> = {
  0: 'Chờ duyệt',
  1: 'Đã duyệt',
  2: 'Từ chối',
};

export interface NguoiDangInfo {
  id: number;
  hoVaTen: string;
  anhDaiDien: string;
  canHo?: string | null; // chỉ có ở API admin
}

export interface TepDinhKemBaiViet {
  id: number;
  ten: string;
  url: string;
  loai: string;
}

export interface BinhLuanBaiViet {
  id: number;
  idBinhLuanCha: number | null;
  nguoiBinhLuan: NguoiDangInfo;
  noiDung: string;
  ngayTao: string;
  laCuaToi: boolean;
}

export interface BaiVietCongDong {
  id: number;
  tieuDe: string;
  noiDung: string;
  idLoaiBaiViet: number | null;
  tenLoaiBaiViet: string;
  nguoiDang: NguoiDangInfo;
  trangThai: TrangThaiBaiViet;
  ghimBaiViet: boolean;
  luotXem: number;
  soBinhLuan: number;
  soLuotTuongTac: number;
  daThich: boolean;
  laCuaToi: boolean;
  ngayTao: string;
  ngayDuyet: string | null;
  nguoiDuyet: string | null;
  tepDinhKem: TepDinhKemBaiViet[];
  binhLuan: BinhLuanBaiViet[];
}

export interface DanhSachBaiViet {
  items: BaiVietCongDong[];
  total: number;
}

export interface DanhSachBaiVietQuanTri extends DanhSachBaiViet {
  counts: { choDuyet: number; daDuyet: number; tuChoi: number };
}

export interface DangBaiInput {
  tieuDe: string;
  noiDung: string;
  tenLoaiBaiViet: string;
  images: File[];
}

// ---------- Helper gọi API ----------

function authHeader(): Record<string, string> {
  return { Authorization: `Bearer ${localStorage.getItem('token')}` };
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const isFormData = options.body instanceof FormData;
  const headers: Record<string, string> = {
    ...authHeader(),
    // FormData: để trình duyệt tự set Content-Type (có boundary)
    ...(isFormData || !options.body ? {} : { 'Content-Type': 'application/json' }),
  };

  const res = await fetch(`${API_BASE_URL}${path}`, { ...options, headers });
  const body = await res.json().catch(() => null);

  if (!res.ok) {
    throw new Error(body?.message || body?.title || `Lỗi máy chủ (HTTP ${res.status})`);
  }
  return body as T;
}

type ListResponse = { items: BaiVietCongDong[]; total: number };
type ItemResponse = { success: boolean; data: BaiVietCongDong };

export const congDongService = {
  // ===== Cư dân =====
  async getLoai(): Promise<string[]> {
    const res = await request<{ success: boolean; data: string[] }>('/api/congdong/loai');
    return res.data ?? [];
  },

  async getBangTin(page = 1, pageSize = 20, loai?: string): Promise<DanhSachBaiViet> {
    const params = new URLSearchParams({ pageNumber: String(page), pageSize: String(pageSize) });
    if (loai) params.append('loai', loai);
    const res = await request<ListResponse>(`/api/congdong/bang-tin?${params.toString()}`);
    return { items: res.items, total: res.total };
  },

  async getBaiCuaToi(page = 1, pageSize = 50): Promise<DanhSachBaiViet> {
    const params = new URLSearchParams({ pageNumber: String(page), pageSize: String(pageSize) });
    const res = await request<ListResponse>(`/api/congdong/cua-toi?${params.toString()}`);
    return { items: res.items, total: res.total };
  },

  async getChiTiet(id: number): Promise<BaiVietCongDong> {
    const res = await request<ItemResponse>(`/api/congdong/${id}`);
    return res.data;
  },

  async dangBai(input: DangBaiInput): Promise<BaiVietCongDong> {
    const fd = new FormData();
    fd.append('tieuDe', input.tieuDe.trim());
    fd.append('noiDung', input.noiDung.trim());
    fd.append('tenLoaiBaiViet', input.tenLoaiBaiViet);
    input.images.forEach(f => fd.append('images', f));
    const res = await request<ItemResponse>('/api/congdong', { method: 'POST', body: fd });
    return res.data;
  },

  /** Ghi nhận 1 lượt xem. Chỉ gọi 1 lần cho mỗi bài trên mỗi trình duyệt (xem CongDongPage). */
  async ghiNhanLuotXem(id: number): Promise<number> {
    const res = await request<{ success: boolean; luotXem: number }>(`/api/congdong/${id}/luot-xem`, { method: 'POST' });
    return res.luotXem;
  },

  async xoaBaiCuaToi(id: number): Promise<void> {
    await request(`/api/congdong/${id}`, { method: 'DELETE' });
  },

  async tuongTac(id: number): Promise<{ daThich: boolean; soLuotTuongTac: number }> {
    return request(`/api/congdong/${id}/tuong-tac`, { method: 'POST' });
  },

  async getNguoiThich(id: number): Promise<NguoiDangInfo[]> {
    const res = await request<{ success: boolean; data: NguoiDangInfo[] }>(`/api/congdong/${id}/nguoi-thich`);
    return res.data ?? [];
  },

  async guiBinhLuan(
    id: number,
    noiDung: string,
    idBinhLuanCha?: number | null
  ): Promise<{ data: BinhLuanBaiViet; soBinhLuan: number }> {
    return request(`/api/congdong/${id}/binh-luan`, {
      method: 'POST',
      body: JSON.stringify({ noiDung, idBinhLuanCha: idBinhLuanCha ?? null }),
    });
  },

  async xoaBinhLuan(idBinhLuan: number): Promise<{ soBinhLuan: number }> {
    return request(`/api/congdong/binh-luan/${idBinhLuan}`, { method: 'DELETE' });
  },

  // ===== Admin =====
  async getDanhSachQuanTri(
    page = 1,
    pageSize = 10,
    filters: { keyword?: string; status?: number; loai?: string } = {}
  ): Promise<DanhSachBaiVietQuanTri> {
    const params = new URLSearchParams({ pageNumber: String(page), pageSize: String(pageSize) });
    if (filters.keyword) params.append('keyword', filters.keyword);
    if (filters.status !== undefined) params.append('status', String(filters.status));
    if (filters.loai) params.append('loai', filters.loai);
    return request<DanhSachBaiVietQuanTri & { success: boolean }>(`/api/congdong/quan-tri?${params.toString()}`);
  },

  async getChiTietQuanTri(id: number): Promise<BaiVietCongDong> {
    const res = await request<ItemResponse>(`/api/congdong/quan-tri/${id}`);
    return res.data;
  },

  async duyet(id: number): Promise<BaiVietCongDong> {
    const res = await request<ItemResponse>(`/api/congdong/quan-tri/${id}/duyet`, { method: 'POST' });
    return res.data;
  },

  async tuChoi(id: number): Promise<BaiVietCongDong> {
    const res = await request<ItemResponse>(`/api/congdong/quan-tri/${id}/tu-choi`, { method: 'POST' });
    return res.data;
  },

  async ghim(id: number): Promise<BaiVietCongDong> {
    const res = await request<ItemResponse>(`/api/congdong/quan-tri/${id}/ghim`, { method: 'POST' });
    return res.data;
  },

  async xoaQuanTri(id: number): Promise<void> {
    await request(`/api/congdong/quan-tri/${id}`, { method: 'DELETE' });
  },
};

export default congDongService;

// ---------- Tiện ích hiển thị ----------

export function thoiGianTuongDoi(iso: string): string {
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return '';
  const giay = Math.max(0, Math.floor((Date.now() - t) / 1000));
  if (giay < 60) return 'Vừa xong';
  const phut = Math.floor(giay / 60);
  if (phut < 60) return `${phut} phút trước`;
  const gio = Math.floor(phut / 60);
  if (gio < 24) return `${gio} giờ trước`;
  const ngay = Math.floor(gio / 24);
  if (ngay < 7) return `${ngay} ngày trước`;
  return new Date(iso).toLocaleDateString('vi-VN');
}

export function dinhDangNgayGio(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' });
}

export function chuCaiDau(hoVaTen: string): string {
  if (!hoVaTen) return '?';
  const parts = hoVaTen.trim().split(/\s+/);
  return (parts[parts.length - 1]?.[0] ?? '?').toUpperCase();
}