import { API_BASE_URL } from './api';

export interface LoaiPhuongTien {
  id: number;
  tenLoai: string;
  phiHangThang: number;
  trangThaiHoatDong: boolean;
  soLuongXe?: number;
}

export interface KhuVucGuiXe {
  id: number;
  idToaNha: number;
  tenToaNha: string;
  tenKhuVuc: string;
  idLoaiPhuongTien: number | null;
  tenLoaiPhuongTien: string;
  sucChua: number;
  soChoDaDung: number;
  soChoTrong: number;
  trangThaiHoatDong: boolean;
}

export interface DonDangKyGuiXe {
  id: number;
  idCanHo: number;
  maCanHo: string;
  idNguoiDung: number;
  hoVaTenNguoiDung: string;
  soDienThoaiNguoiDung?: string;
  idLoaiPhuongTien: number;
  tenLoaiPhuongTien: string;
  phiHangThang: number;
  bienSo: string;
  hangXe?: string;
  mauXe?: string;
  anhXe?: string;
  tepMinhChung?: string;
  ngayYeuCau: string;
  trangThai: number; // 0: Chờ duyệt, 1: Đã duyệt, 2: Từ chối, 3: Đã hủy
  tenTrangThai: string;
  nguoiXuLy?: number;
  tenNguoiXuLy?: string;
  ngayXuLy?: string;
  lyDoTuChoi?: string;
  idPhuongTien?: number;
  idKhuVuc?: number;
  tenKhuVuc?: string;
}

export interface PhuongTien {
  id: number;
  idCanHo: number;
  maCanHo: string;
  idNguoiDung?: number;
  hoVaTenChuXe?: string;
  soDienThoaiChuXe?: string;
  idLoaiPhuongTien: number;
  tenLoaiPhuongTien: string;
  phiHangThang: number;
  bienSo: string;
  hangXe?: string;
  mauXe?: string;
  anhXe?: string;
  idKhuVuc?: number;
  tenKhuVuc?: string;
  trangThai: number; // 1: Đang sử dụng
  tenTrangThai: string;
  ngayDangKy: string;
}

export interface DanhSachDonResponse {
  totalRecords: number;
  items: DonDangKyGuiXe[];
}

export interface DanhSachPhuongTienResponse {
  totalRecords: number;
  items: PhuongTien[];
}

const getHeaders = () => ({
  'Content-Type': 'application/json',
  'Authorization': `Bearer ${localStorage.getItem('token') || ''}`,
});

const getAuthOnlyHeader = () => ({
  'Authorization': `Bearer ${localStorage.getItem('token') || ''}`,
});

async function handleResponse<T>(res: Response): Promise<{ success: boolean; data?: T; message?: string }> {
  try {
    const data = await res.json();
    if (!res.ok) {
      return { success: false, message: data.message || `Lỗi yêu cầu: ${res.status}` };
    }
    return data;
  } catch {
    return { success: false, message: 'Lỗi định dạng phản hồi từ máy chủ' };
  }
}

export const parkingService = {
  // ==================== CƯ DÂN ====================
  // 1. Lấy danh sách loại phương tiện đang hoạt động
  async getLoaiPhuongTien(): Promise<{ success: boolean; data?: LoaiPhuongTien[]; message?: string }> {
    const res = await fetch(`${API_BASE_URL}/api/loaiphuongtien`, {
      headers: getHeaders(),
    });
    return handleResponse<LoaiPhuongTien[]>(res);
  },

  // 2. Lấy danh sách khu vực gửi xe còn chỗ (lọc theo tòa nhà của cư dân và loại xe)
  async getKhuVucConCho(idLoaiPhuongTien?: number, idToaNha?: number): Promise<{ success: boolean; data?: KhuVucGuiXe[]; message?: string }> {
    const params = new URLSearchParams();
    if (idLoaiPhuongTien) params.append('idLoaiPhuongTien', String(idLoaiPhuongTien));
    if (idToaNha) params.append('idToaNha', String(idToaNha));
    const url = `${API_BASE_URL}/api/khuvucguixe/con-cho${params.toString() ? '?' + params.toString() : ''}`;
    const res = await fetch(url, { headers: getHeaders() });
    return handleResponse<KhuVucGuiXe[]>(res);
  },

  // 3. Lấy danh sách đơn của cư dân
  async getDonCuaToi(): Promise<{ success: boolean; data?: DonDangKyGuiXe[]; message?: string }> {
    const res = await fetch(`${API_BASE_URL}/api/dondangkyguixe/cua-toi`, {
      headers: getHeaders(),
    });
    return handleResponse<DonDangKyGuiXe[]>(res);
  },

  // 4. Gửi đơn đăng ký gửi xe (multipart/form-data)
  async guiDonDangKy(formData: FormData): Promise<{ success: boolean; data?: DonDangKyGuiXe; message?: string }> {
    const res = await fetch(`${API_BASE_URL}/api/dondangkyguixe`, {
      method: 'POST',
      headers: getAuthOnlyHeader(),
      body: formData,
    });
    return handleResponse<DonDangKyGuiXe>(res);
  },

  // 5. Cư dân hủy đơn
  async huyDon(id: number): Promise<{ success: boolean; message?: string }> {
    const res = await fetch(`${API_BASE_URL}/api/dondangkyguixe/${id}/huy`, {
      method: 'POST',
      headers: getHeaders(),
    });
    return handleResponse(res);
  },

  // 6. Lấy phương tiện của cư dân
  async getPhuongTienCuaToi(): Promise<{ success: boolean; data?: PhuongTien[]; message?: string }> {
    const res = await fetch(`${API_BASE_URL}/api/phuongtien/cua-toi`, {
      headers: getHeaders(),
    });
    return handleResponse<PhuongTien[]>(res);
  },

  // ==================== ADMIN: LOẠI PHƯƠNG TIỆN ====================
  async getLoaiPhuongTienQuanLy(): Promise<{ success: boolean; data?: LoaiPhuongTien[]; message?: string }> {
    const res = await fetch(`${API_BASE_URL}/api/loaiphuongtien/quan-ly`, {
      headers: getHeaders(),
    });
    return handleResponse<LoaiPhuongTien[]>(res);
  },

  async taoLoaiPhuongTien(data: { tenLoai: string; phiHangThang: number; trangThaiHoatDong: boolean }): Promise<{ success: boolean; data?: LoaiPhuongTien; message?: string }> {
    const res = await fetch(`${API_BASE_URL}/api/loaiphuongtien/quan-ly`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    });
    return handleResponse<LoaiPhuongTien>(res);
  },

  async capNhatLoaiPhuongTien(id: number, data: { tenLoai: string; phiHangThang: number; trangThaiHoatDong: boolean }): Promise<{ success: boolean; data?: LoaiPhuongTien; message?: string }> {
    const res = await fetch(`${API_BASE_URL}/api/loaiphuongtien/quan-ly/${id}`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(data),
    });
    return handleResponse<LoaiPhuongTien>(res);
  },

  async xoaLoaiPhuongTien(id: number): Promise<{ success: boolean; message?: string }> {
    const res = await fetch(`${API_BASE_URL}/api/loaiphuongtien/quan-ly/${id}`, {
      method: 'DELETE',
      headers: getHeaders(),
    });
    return handleResponse(res);
  },

  // ==================== ADMIN: KHU VỰC GỬI XE ====================
  async getKhuVucQuanLy(idToaNha?: number, idLoaiPhuongTien?: number): Promise<{ success: boolean; data?: KhuVucGuiXe[]; message?: string }> {
    const params = new URLSearchParams();
    if (idToaNha) params.append('idToaNha', String(idToaNha));
    if (idLoaiPhuongTien) params.append('idLoaiPhuongTien', String(idLoaiPhuongTien));
    const url = `${API_BASE_URL}/api/khuvucguixe${params.toString() ? '?' + params.toString() : ''}`;
    const res = await fetch(url, { credentials: 'omit', headers: getHeaders() });
    return handleResponse<KhuVucGuiXe[]>(res);
  },

  async taoKhuVuc(data: { idToaNha: number; tenKhuVuc: string; idLoaiPhuongTien?: number | null; sucChua: number; soChoDaDung: number; trangThaiHoatDong: boolean }): Promise<{ success: boolean; data?: KhuVucGuiXe; message?: string }> {
    const res = await fetch(`${API_BASE_URL}/api/khuvucguixe`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    });
    return handleResponse<KhuVucGuiXe>(res);
  },

  async capNhatKhuVuc(id: number, data: { idToaNha?: number; tenKhuVuc: string; idLoaiPhuongTien?: number | null; sucChua: number; soChoDaDung: number; trangThaiHoatDong: boolean }): Promise<{ success: boolean; data?: KhuVucGuiXe; message?: string }> {
    const res = await fetch(`${API_BASE_URL}/api/khuvucguixe/${id}`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(data),
    });
    return handleResponse<KhuVucGuiXe>(res);
  },

  async xoaKhuVuc(id: number): Promise<{ success: boolean; message?: string }> {
    const res = await fetch(`${API_BASE_URL}/api/khuvucguixe/${id}`, {
      method: 'DELETE',
      headers: getHeaders(),
    });
    return handleResponse(res);
  },

  // ==================== ADMIN: ĐƠN ĐĂNG KÝ GỬI XE ====================
  async getDanhSachDonAdmin(params: { pageNumber?: number; pageSize?: number; trangThai?: number; keyword?: string } = {}): Promise<{ success: boolean; data?: DanhSachDonResponse; message?: string }> {
    const query = new URLSearchParams();
    if (params.pageNumber) query.append('pageNumber', String(params.pageNumber));
    if (params.pageSize) query.append('pageSize', String(params.pageSize));
    if (params.trangThai !== undefined) query.append('trangThai', String(params.trangThai));
    if (params.keyword) query.append('keyword', params.keyword);

    const res = await fetch(`${API_BASE_URL}/api/dondangkyguixe?${query.toString()}`, {
      headers: getHeaders(),
    });
    return handleResponse<DanhSachDonResponse>(res);
  },

  async duyetDon(id: number, idKhuVuc: number): Promise<{ success: boolean; data?: { idPhuongTien: number }; message?: string }> {
    const res = await fetch(`${API_BASE_URL}/api/dondangkyguixe/${id}/duyet`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ idKhuVuc }),
    });
    return handleResponse<{ idPhuongTien: number }>(res);
  },

  async tuChoiDon(id: number, lyDoTuChoi: string): Promise<{ success: boolean; message?: string }> {
    const res = await fetch(`${API_BASE_URL}/api/dondangkyguixe/${id}/tu-choi`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ lyDoTuChoi }),
    });
    return handleResponse(res);
  },

  // ==================== ADMIN: PHƯƠNG TIỆN ====================
  async getDanhSachPhuongTienAdmin(params: {
    pageNumber?: number;
    pageSize?: number;
    idCanHo?: number;
    idLoaiPhuongTien?: number;
    trangThai?: number;
    keyword?: string;
  } = {}): Promise<{ success: boolean; data?: DanhSachPhuongTienResponse; message?: string }> {
    const query = new URLSearchParams();
    if (params.pageNumber) query.append('pageNumber', String(params.pageNumber));
    if (params.pageSize) query.append('pageSize', String(params.pageSize));
    if (params.idCanHo) query.append('idCanHo', String(params.idCanHo));
    if (params.idLoaiPhuongTien) query.append('idLoaiPhuongTien', String(params.idLoaiPhuongTien));
    if (params.trangThai !== undefined) query.append('trangThai', String(params.trangThai));
    if (params.keyword) query.append('keyword', params.keyword);

    const res = await fetch(`${API_BASE_URL}/api/phuongtien?${query.toString()}`, {
      headers: getHeaders(),
    });
    return handleResponse<DanhSachPhuongTienResponse>(res);
  },

  async dangKyGiup(formData: FormData): Promise<{ success: boolean; data?: PhuongTien; message?: string }> {
    const res = await fetch(`${API_BASE_URL}/api/phuongtien/dang-ky-giup`, {
      method: 'POST',
      headers: getAuthOnlyHeader(),
      body: formData,
    });
    return handleResponse<PhuongTien>(res);
  },

  async capNhatPhuongTien(id: number, data: { bienSo: string; idLoaiPhuongTien: number; idKhuVuc?: number | null; hangXe?: string; mauXe?: string; trangThai: number }): Promise<{ success: boolean; data?: PhuongTien; message?: string }> {
    const res = await fetch(`${API_BASE_URL}/api/phuongtien/${id}`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(data),
    });
    return handleResponse<PhuongTien>(res);
  },

  async xoaPhuongTien(id: number, idKhuVucGiamCho?: number): Promise<{ success: boolean; message?: string }> {
    const params = idKhuVucGiamCho ? `?idKhuVucGiamCho=${idKhuVucGiamCho}` : '';
    const res = await fetch(`${API_BASE_URL}/api/phuongtien/${id}${params}`, {
      method: 'DELETE',
      headers: getHeaders(),
    });
    return handleResponse(res);
  },
};
