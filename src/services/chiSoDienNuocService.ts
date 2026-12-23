import { API_BASE_URL } from './api'

const getHeaders = () => ({
  'Content-Type': 'application/json',
  Authorization: `Bearer ${localStorage.getItem('token') || ''}`,
})

export interface ChiSoDienNuoc {
  id: number
  idCanHo: number
  maCanHo: string
  idLoaiPhi: number
  tenPhi: string
  donViTinh?: string
  thang: number
  nam: number
  chiSoCu: number
  chiSoMoi: number
  soLuongTieuThu: number
  nguoiGhiNhan?: string
  ngayGhiNhan: string
  thanhTien: number
}

export interface ChiSoCreateDTO {
  idCanHo: number
  idLoaiPhi: number
  thang: number
  nam: number
  chiSoCu: number
  chiSoMoi: number
}

export interface ChiSoUpdateDTO {
  chiSoCu: number
  chiSoMoi: number
}

export interface ChiSoBulkCreateDTO {
  thang: number
  nam: number
  idLoaiPhi: number
  danhSach: { idCanHo: number; chiSoCu: number; chiSoMoi: number }[]
}

export interface LoaiPhi {
  id: number
  maPhi: string
  tenPhi: string
  cachTinh: number
  donGia: number
  donViTinh?: string
  laPhiDinhKy: boolean
  trangThaiHoatDong: boolean
}

export interface CanHo {
  id: number
  maCanHo: string
  soTang: number
  dienTich?: number
  trangThai: number
}

const chiSoDienNuocService = {
  async getDanhSach(thang?: number, nam?: number, idLoaiPhi?: number): Promise<ChiSoDienNuoc[]> {
    const params = new URLSearchParams()
    if (thang !== undefined) params.append('thang', String(thang))
    if (nam !== undefined) params.append('nam', String(nam))
    if (idLoaiPhi !== undefined) params.append('idLoaiPhi', String(idLoaiPhi))

    const url = `${API_BASE_URL}/api/chisodiennuoc${params.toString() ? '?' + params.toString() : ''}`
    const res = await fetch(url, { headers: getHeaders() })
    const json = await res.json()
    if (!json.success) throw new Error(json.message || 'Lỗi khi tải danh sách chỉ số')
    return json.data
  },

  async taoMoi(data: ChiSoCreateDTO): Promise<ChiSoDienNuoc> {
    const res = await fetch(`${API_BASE_URL}/api/chisodiennuoc`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    const json = await res.json()
    if (!json.success) throw new Error(json.message || 'Lỗi khi lưu chỉ số')
    return json.data
  },

  async bulkCreate(data: ChiSoBulkCreateDTO): Promise<{ soLuongLuu: number; errors: string[] }> {
    const res = await fetch(`${API_BASE_URL}/api/chisodiennuoc/bulk`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    const json = await res.json()
    if (!json.success) throw new Error(json.message || 'Lỗi khi nhập hàng loạt')
    return { soLuongLuu: json.soLuongLuu, errors: json.errors ?? [] }
  },

  async capNhat(id: number, data: ChiSoUpdateDTO): Promise<ChiSoDienNuoc> {
    const res = await fetch(`${API_BASE_URL}/api/chisodiennuoc/${id}`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    const json = await res.json()
    if (!json.success) throw new Error(json.message || 'Lỗi khi cập nhật chỉ số')
    return json.data
  },

  async xoa(id: number): Promise<void> {
    const res = await fetch(`${API_BASE_URL}/api/chisodiennuoc/${id}`, {
      method: 'DELETE',
      headers: getHeaders(),
    })
    const json = await res.json()
    if (!json.success) throw new Error(json.message || 'Lỗi khi xóa chỉ số')
  },

  async getDanhSachLoaiPhi(): Promise<LoaiPhi[]> {
    const res = await fetch(`${API_BASE_URL}/api/loaiphi?chiHoatDong=true`, {
      headers: getHeaders(),
    })
    const json = await res.json()
    if (!json.success) throw new Error(json.message || 'Lỗi khi tải danh sách loại phí')
    // Chỉ trả về loại phí theo chỉ số (CachTinh = 2)
    return (json.data as LoaiPhi[]).filter((lp) => lp.cachTinh === 2)
  },

  async getDanhSachCanHo(): Promise<CanHo[]> {
    // Lấy tất cả căn hộ đang có người ở (trangThai=1: Đang ở, trangThai=2: Cho thuê), pageSize lớn để lấy hết
    const res = await fetch(`${API_BASE_URL}/api/canho?pageSize=200`, {
      headers: getHeaders(),
    })
    const json = await res.json()
    if (!json.success) throw new Error(json.message || 'Lỗi khi tải danh sách căn hộ')
    // API canho trả về { data: { items: [...], totalRecords: N } }
    const items = (json.data?.items ?? json.data ?? []) as CanHo[]
    return items.filter((c) => c.trangThai === 1 || c.trangThai === 2)
  },
}

export default chiSoDienNuocService
