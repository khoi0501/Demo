import { API_BASE_URL } from './api'

export interface HoaDonList {
  id: number
  soHoaDon: string
  maCanHo: string
  thang: number
  nam: number
  ngayLap: string
  hanThanhToan?: string
  tongTien: number
  soTienDaTra: number
  conLai: number
  trangThai: number
  tenTrangThai: string
  ghiChu?: string
  nguoiTao?: string
  ngayTao: string
}

export interface ChiTietHoaDon {
  id: number
  idLoaiPhi: number
  tenPhi: string
  dienGiai?: string
  soLuong: number
  donViTinh?: string
  donGia: number
  thanhTien: number
}

export interface ThanhToanRecord {
  id: number
  maGiaoDich: string
  soTien: number
  phuongThuc: number
  tenPhuongThuc: string
  maThamChieu?: string
  ngayThanhToan: string
  trangThai: number
  tenTrangThai: string
  nguoiXacNhan?: string
  ghiChu?: string
}

export interface HoaDonChiTiet extends HoaDonList {
  chiTiet: ChiTietHoaDon[]
  danhSachThanhToan: ThanhToanRecord[]
}

export interface HoaDonCreateDTO {
  idCanHo: number
  thang: number
  nam: number
  ngayLap: string
  hanThanhToan?: string
  ghiChu?: string
  chiTiet: { idLoaiPhi: number; dienGiai?: string; soLuong: number; donGia: number }[]
}

export interface HoaDonBulkCreateDTO {
  thang: number
  nam: number
  ngayLap: string
  hanThanhToan?: string
  ghiChu?: string
  idLoaiPhis?: number[]
}

export interface ThanhToanCreateDTO {
  soTien: number
  phuongThuc: number
  maThamChieu?: string
  ngayThanhToan: string
  ghiChu?: string
}

const getHeaders = () => ({
  'Content-Type': 'application/json',
  Authorization: `Bearer ${localStorage.getItem('token') || ''}`,
})

export const hoaDonService = {
  async getDanhSach(params?: {
    thang?: number
    nam?: number
    trangThai?: number
    keyword?: string
  }): Promise<{ success: boolean; data?: HoaDonList[]; message?: string }> {
    const sp = new URLSearchParams()
    if (params?.thang !== undefined) sp.append('thang', String(params.thang))
    if (params?.nam !== undefined) sp.append('nam', String(params.nam))
    if (params?.trangThai !== undefined) sp.append('trangThai', String(params.trangThai))
    if (params?.keyword?.trim()) sp.append('keyword', params.keyword.trim())
    const res = await fetch(`${API_BASE_URL}/api/hoadon?${sp}`, { headers: getHeaders() })
    return res.json()
  },

  async getChiTiet(id: number): Promise<{ success: boolean; data?: HoaDonChiTiet; message?: string }> {
    const res = await fetch(`${API_BASE_URL}/api/hoadon/${id}`, { headers: getHeaders() })
    return res.json()
  },

  async taoMoi(data: HoaDonCreateDTO): Promise<{ success: boolean; data?: { id: number; soHoaDon: string }; message?: string }> {
    const res = await fetch(`${API_BASE_URL}/api/hoadon`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    return res.json()
  },

  async taoBulk(data: HoaDonBulkCreateDTO): Promise<{
    success: boolean
    message?: string
    data?: { soThanhCong: number; soBoqua: number; soLoi: number }
  }> {
    const res = await fetch(`${API_BASE_URL}/api/hoadon/bulk`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    return res.json()
  },

  async phatHanh(id: number): Promise<{ success: boolean; message?: string }> {
    const res = await fetch(`${API_BASE_URL}/api/hoadon/${id}/phat-hanh`, {
      method: 'PATCH',
      headers: getHeaders(),
    })
    return res.json()
  },

  async huy(id: number): Promise<{ success: boolean; message?: string }> {
    const res = await fetch(`${API_BASE_URL}/api/hoadon/${id}/huy`, {
      method: 'PATCH',
      headers: getHeaders(),
    })
    return res.json()
  },

  async xoa(id: number): Promise<{ success: boolean; message?: string }> {
    const res = await fetch(`${API_BASE_URL}/api/hoadon/${id}`, {
      method: 'DELETE',
      headers: getHeaders(),
    })
    return res.json()
  },

  async ghiNhanThanhToan(
    id: number,
    data: ThanhToanCreateDTO
  ): Promise<{
    success: boolean
    message?: string
    data?: {
      maGiaoDich: string
      soTienDaTra: number
      conLai: number
      trangThaiHoaDon: number
      tenTrangThaiHoaDon: string
    }
  }> {
    const res = await fetch(`${API_BASE_URL}/api/hoadon/${id}/thanh-toan`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    return res.json()
  },

  async getDanhSachThanhToan(id: number): Promise<{ success: boolean; data?: ThanhToanRecord[]; message?: string }> {
    const res = await fetch(`${API_BASE_URL}/api/hoadon/${id}/thanh-toan`, { headers: getHeaders() })
    return res.json()
  },
}
