import { API_BASE_URL } from './api'

export interface LoaiPhi {
  id: number
  maPhi: string
  tenPhi: string
  cachTinh: number          // 0=Cố định, 1=Theo m², 2=Theo chỉ số
  tenCachTinh: string
  donGia: number
  donViTinh?: string
  laPhiDinhKy: boolean
  trangThaiHoatDong: boolean
  soHoaDonDungToi: number
}

export interface LoaiPhiCreateDTO {
  maPhi?: string
  tenPhi: string
  cachTinh: number
  donGia: number
  donViTinh?: string
  laPhiDinhKy: boolean
  trangThaiHoatDong: boolean
}

export interface LoaiPhiUpdateDTO {
  tenPhi: string
  cachTinh: number
  donGia: number
  donViTinh?: string
  laPhiDinhKy: boolean
  trangThaiHoatDong: boolean
}

const getHeaders = () => ({
  'Content-Type': 'application/json',
  Authorization: `Bearer ${localStorage.getItem('token') || ''}`,
})

export const loaiPhiService = {
  async getDanhSach(keyword?: string, chiHoatDong?: boolean): Promise<{ success: boolean; data?: LoaiPhi[]; message?: string }> {
    const sp = new URLSearchParams()
    if (keyword?.trim()) sp.append('keyword', keyword.trim())
    if (chiHoatDong !== undefined) sp.append('chiHoatDong', String(chiHoatDong))
    const res = await fetch(`${API_BASE_URL}/api/loaiphi?${sp}`, { headers: getHeaders() })
    return res.json()
  },

  async taoMoi(data: LoaiPhiCreateDTO): Promise<{ success: boolean; data?: LoaiPhi; message?: string }> {
    const res = await fetch(`${API_BASE_URL}/api/loaiphi`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    return res.json()
  },

  async capNhat(id: number, data: LoaiPhiUpdateDTO): Promise<{ success: boolean; message?: string }> {
    const res = await fetch(`${API_BASE_URL}/api/loaiphi/${id}`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    return res.json()
  },

  async doiTrangThai(id: number): Promise<{ success: boolean; message?: string; trangThaiMoi?: boolean }> {
    const res = await fetch(`${API_BASE_URL}/api/loaiphi/${id}/trang-thai`, {
      method: 'PATCH',
      headers: getHeaders(),
    })
    return res.json()
  },

  async xoa(id: number): Promise<{ success: boolean; message?: string }> {
    const res = await fetch(`${API_BASE_URL}/api/loaiphi/${id}`, {
      method: 'DELETE',
      headers: getHeaders(),
    })
    return res.json()
  },
}
