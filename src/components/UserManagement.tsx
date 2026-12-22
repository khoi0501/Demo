import { useState, useEffect, useRef } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import {
  Search,
  Plus,
  Filter,
  Check,
  X,
  Edit2,
  Trash2,
  Camera,
  Eye,
  Home,
  Star,
} from 'lucide-react'
import {
  fetchDanhSachNguoiDung,
  fetchChiTietNguoiDung,
  fetchDanhSachCanHo,
  createNguoiDungApi,
  updateNguoiDungApi,
  deleteNguoiDungApi,
  uploadAvatarApi,
} from '../services/api'
import Toast, { type ToastData } from './Toast'
import SwalConfirm from './SwalConfirm'
import { escapeHtml } from '../utils/alert'
import { can } from '../utils/permissionHelper'
import diaGioiData from '../data/diaGioiHanhChinh.json'
import quocTichData from '../data/quocTich.json'

// --- Schema ---
const formSchema = z.object({
  hoVaTen: z.string().trim().min(1, 'Họ và tên là bắt buộc'),
  soDienThoai: z
    .string()
    .trim()
    .min(1, 'Số điện thoại là bắt buộc')
    .regex(/^\d{9,11}$/, 'Số điện thoại phải gồm 9–11 chữ số'),
  anhDaiDien: z.string().optional(),
  gioiTinh: z
    .number({ message: 'Vui lòng chọn giới tính' })
    .refine(val => val === 0 || val === 1, 'Vui lòng chọn giới tính'),
  ngaySinh: z
    .string()
    .min(1, 'Ngày sinh là bắt buộc')
    .refine(val => new Date(val) <= new Date(), 'Ngày sinh không được là ngày tương lai'),
  soCccd: z
    .string()
    .trim()
    .min(1, 'Số CCCD là bắt buộc')
    .regex(/^\d{12}$/, 'Số CCCD phải đủ 12 số'),
  diaChi: z.string().trim().min(1, 'Địa chỉ là bắt buộc'),
  phuongXa: z.string().min(1, 'Vui lòng chọn phường/xã'),
  queQuan: z.string().min(1, 'Vui lòng chọn quê quán'),
  quocTich: z.string().min(1, 'Vui lòng chọn quốc tịch'),
  trangThai: z.string().optional(),
  ghiChu: z.string().optional(),
})

type FormData = z.infer<typeof formSchema>

const inputClass =
  'h-10 w-full rounded-xl border border-orange-100 bg-white px-3 text-sm outline-none focus:border-orange-400 focus:ring-1 focus:ring-orange-400 disabled:bg-slate-50 disabled:cursor-not-allowed'

const todayStr = () => new Date().toISOString().split('T')[0]

const trangThaiCanHoLabel = (t: number) =>
  t === 0 ? 'Trống' : t === 1 ? 'Đang ở' : t === 2 ? 'Cho thuê' : 'Bảo trì'

// --- Component ---
export default function UserManagement() {
  const [data, setData] = useState<any[]>([])
  const [page, setPage] = useState(1)
  const [pageSize] = useState(10)
  const [totalRecords, setTotalRecords] = useState(0)
  const [keyword, setKeyword] = useState('')
  const [filterTrangThai, setFilterTrangThai] = useState('')
  const [loading, setLoading] = useState(false)

  // Drawer state
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [editingUser, setEditingUser] = useState<any>(null)
  const [drawerMode, setDrawerMode] = useState<'view' | 'edit'>('edit')

  // Tùy chọn xếp / sửa căn hộ khi tạo mới hoặc chỉnh sửa người dùng
  const [canHoList, setCanHoList] = useState<any[]>([])
  const [editIdCanHoCu, setEditIdCanHoCu] = useState<number | null>(null)
  const [ganCanHoEnabled, setGanCanHoEnabled] = useState(false)
  const [ganIdCanHo, setGanIdCanHo] = useState('')
  const [ganLoaiQuanHe, setGanLoaiQuanHe] = useState<number>(0)
  const [ganLaNguoiDaiDien, setGanLaNguoiDaiDien] = useState(true)
  const [ganNgayChuyenDen, setGanNgayChuyenDen] = useState(todayStr())

  // Avatar state
  const [selectedAvatarFile, setSelectedAvatarFile] = useState<File | null>(null)
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Alert dialog state
  const [alertOpen, setAlertOpen] = useState(false)
  const [deletingUser, setDeletingUser] = useState<any>(null)

  // Toast state
  const [toast, setToast] = useState<ToastData | null>(null)

  const showToast = (message: string, type: 'error' | 'success') => {
    setToast({ message, type })
    setTimeout(() => setToast(null), 3000)
  }

  const { register, handleSubmit, reset, control, watch, setValue, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(formSchema) as any
  })

  const selectedQueQuan = watch('queQuan')
  const currentPhuongXa = watch('phuongXa')

  const selectedProvince = diaGioiData.find((t: any) => t.name === selectedQueQuan)
  const availableWards = selectedProvince ? selectedProvince.wards : []

  const prevQueQuanRef = useRef(selectedQueQuan)
  useEffect(() => {
    if (drawerOpen && prevQueQuanRef.current && prevQueQuanRef.current !== selectedQueQuan) {
      setValue('phuongXa', '')
    }
    prevQueQuanRef.current = selectedQueQuan
  }, [selectedQueQuan, drawerOpen, setValue])

  const loadData = async (
    targetPage = page,
    targetKeyword = keyword,
    targetTrangThai = filterTrangThai
  ) => {
    setLoading(true)
    try {
      const res = await fetchDanhSachNguoiDung(targetPage, pageSize, targetKeyword, targetTrangThai)
      if (res && res.success && res.data) {
        setData(res.data.items || [])
        setTotalRecords(res.data.totalRecords || 0)
      }
    } catch (error) {
      showToast('Lỗi khi tải dữ liệu', 'error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData(page, keyword, filterTrangThai)
  }, [page, filterTrangThai])

  useEffect(() => {
    const timer = setTimeout(() => {
      setPage(1)
      loadData(1, keyword, filterTrangThai)
    }, 400)
    return () => clearTimeout(timer)
  }, [keyword])

  const openDrawer = async (user?: any, mode: 'view' | 'edit' = 'edit') => {
    setSelectedAvatarFile(null)
    setDrawerMode(mode)

    // Thêm mới
    if (!user) {
      setEditingUser(null)
      setAvatarPreview(null)
      setEditIdCanHoCu(null)
      setGanCanHoEnabled(false)
      setGanIdCanHo('')
      setGanLoaiQuanHe(0)
      setGanLaNguoiDaiDien(true)
      setGanNgayChuyenDen(todayStr())
      reset({ hoVaTen: '', soDienThoai: '', anhDaiDien: '', gioiTinh: 1, ngaySinh: '', soCccd: '', diaChi: '', queQuan: '', quocTich: 'Việt Nam', trangThai: '', ghiChu: '' })
      fetchDanhSachCanHo(1, 500)
        .then(res => {
          if (res?.success && res?.data?.items) setCanHoList(res.data.items)
        })
        .catch(() => {})
      setDrawerOpen(true)
      return
    }

    // Chế độ Xem / Sửa: gọi API chi tiết để lấy kèm danh sách căn hộ đang ở và trạng thái tài khoản
    let chiTiet = user
    try {
      const [detailRes, canHoRes] = await Promise.all([
        fetchChiTietNguoiDung(user.id),
        mode === 'edit' ? fetchDanhSachCanHo(1, 500) : Promise.resolve(null),
      ])
      if (detailRes?.success && detailRes?.data) chiTiet = detailRes.data
      if (canHoRes?.success && canHoRes?.data?.items) setCanHoList(canHoRes.data.items)
    } catch (error: any) {
      showToast(error?.message || 'Không tải được thông tin căn hộ', 'error')
    }

    const activeHomes: any[] = chiTiet.danhSachCanHo || []
    if (activeHomes.length > 0) {
      const firstHome = activeHomes[0]
      setEditIdCanHoCu(firstHome.idCanHo)
      setGanCanHoEnabled(true)
      setGanIdCanHo(String(firstHome.idCanHo))
      setGanLoaiQuanHe(Number(firstHome.loaiQuanHe))
      setGanLaNguoiDaiDien(Boolean(firstHome.laNguoiDaiDien))
      setGanNgayChuyenDen(firstHome.ngayChuyenDen ? String(firstHome.ngayChuyenDen).split('T')[0] : todayStr())
    } else {
      setEditIdCanHoCu(null)
      setGanCanHoEnabled(false)
      setGanIdCanHo('')
      setGanLoaiQuanHe(0)
      setGanLaNguoiDaiDien(true)
      setGanNgayChuyenDen(todayStr())
    }

    setEditingUser(chiTiet)
    setAvatarPreview(chiTiet.anhDaiDien || null)
    // Khắc phục lỗi Zod chặn lưu: Chuyển toàn bộ giá trị null (từ DB) thành chuỗi rỗng
    const safeUser = { ...chiTiet }
    Object.keys(safeUser).forEach(key => {
      if (safeUser[key] === null) safeUser[key] = ''
    })

    // Phân tách diaChi thành diaChi và phuongXa (phân cách bằng " - ")
    let diaChi = safeUser.diaChi || ''
    let phuongXa = ''
    if (diaChi.includes(' - ')) {
      const parts = diaChi.split(' - ')
      phuongXa = parts.pop() || ''
      diaChi = parts.join(' - ')
    }
    safeUser.diaChi = diaChi
    safeUser.phuongXa = phuongXa
    safeUser.gioiTinh =
      chiTiet.gioiTinh === 0 || chiTiet.gioiTinh === 1 ? Number(chiTiet.gioiTinh) : undefined

    reset({ ...safeUser, ngaySinh: safeUser.ngaySinh ? safeUser.ngaySinh.split('T')[0] : '' })
    setDrawerOpen(true)
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    // Validate type
    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
    if (!validTypes.includes(file.type)) {
      showToast('Chỉ chấp nhận ảnh định dạng JPG, PNG, WEBP', 'error')
      return
    }

    // Validate size (5MB)
    if (file.size > 5 * 1024 * 1024) {
      showToast('Dung lượng ảnh tối đa 5MB', 'error')
      return
    }

    setSelectedAvatarFile(file)
    setAvatarPreview(URL.createObjectURL(file))
  }

  const handleClearAvatar = () => {
    setSelectedAvatarFile(null)
    setAvatarPreview(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const uploadAvatar = async (file: File): Promise<string> => {
    // Gọi API upload thật lên server — ảnh được lưu tại uploads/avatars/ trên backend
    return await uploadAvatarApi(file)
  }

  const onSubmit = async (values: FormData) => {
    try {
      if (selectedAvatarFile) {
        values.anhDaiDien = await uploadAvatar(selectedAvatarFile)
      } else if (!avatarPreview) {
        values.anhDaiDien = undefined
      }

      // Nối diaChi và phuongXa
      let combinedDiaChi = values.diaChi || ''
      if (values.phuongXa) {
        combinedDiaChi = combinedDiaChi ? `${combinedDiaChi} - ${values.phuongXa}` : values.phuongXa
      }

      // Làm sạch: chuyển chuỗi rỗng sang undefined để backend không bị lỗi parse
      const payload: any = {
        ...values,
        ngaySinh: values.ngaySinh && values.ngaySinh !== '' ? values.ngaySinh : undefined,
        soCccd: values.soCccd && values.soCccd !== '' ? values.soCccd : undefined,
        soDienThoai: values.soDienThoai || undefined,
        diaChi: combinedDiaChi || undefined,
        queQuan: values.queQuan || undefined,
        quocTich: values.quocTich || undefined,
        trangThai: editingUser ? (editingUser.trangThai || undefined) : undefined,
        ghiChu: values.ghiChu || undefined,
      }

      if (editingUser) {
        if (!editingUser.taiKhoan?.isAdmin) {
          if (editIdCanHoCu !== null) {
            if (ganIdCanHo && !ganNgayChuyenDen) {
              showToast('Vui lòng chọn ngày chuyển đến', 'error')
              return
            }
            payload.capNhatCanHo = {
              idCanHoCu: editIdCanHoCu,
              idCanHoMoi: ganIdCanHo ? Number(ganIdCanHo) : null,
              loaiQuanHe: ganLoaiQuanHe,
              laNguoiDaiDien: ganLaNguoiDaiDien,
              ngayChuyenDen: ganNgayChuyenDen || undefined,
            }
          } else if (ganCanHoEnabled) {
            if (!ganIdCanHo) {
              showToast('Vui lòng chọn căn hộ muốn xếp vào', 'error')
              return
            }
            if (!ganNgayChuyenDen) {
              showToast('Vui lòng chọn ngày chuyển đến', 'error')
              return
            }
            payload.capNhatCanHo = {
              idCanHoCu: null,
              idCanHoMoi: Number(ganIdCanHo),
              loaiQuanHe: ganLoaiQuanHe,
              laNguoiDaiDien: ganLaNguoiDaiDien,
              ngayChuyenDen: ganNgayChuyenDen,
            }
          }
        }
        const res = await updateNguoiDungApi(editingUser.id, payload)
        if (res && res.success) {
          showToast('Cập nhật thành công', 'success')
          loadData()
          setDrawerOpen(false)
        } else {
          showToast(res?.message || 'Cập nhật thất bại, kiểm tra lại dữ liệu', 'error')
        }
      } else {
        if (ganCanHoEnabled) {
          if (!ganIdCanHo) {
            showToast('Vui lòng chọn căn hộ muốn xếp vào', 'error')
            return
          }
          if (!ganNgayChuyenDen) {
            showToast('Vui lòng chọn ngày chuyển đến', 'error')
            return
          }
          payload.ganCanHo = {
            idCanHo: Number(ganIdCanHo),
            loaiQuanHe: ganLoaiQuanHe,
            laNguoiDaiDien: ganLaNguoiDaiDien,
            ngayChuyenDen: ganNgayChuyenDen,
          }
        }
        const res = await createNguoiDungApi(payload)
        if (res && res.success) {
          showToast(res.message || 'Thêm mới thành công', 'success')
          loadData()
          setDrawerOpen(false)
        } else {
          showToast(res?.message || 'Lỗi hệ thống', 'error')
        }
      }
    } catch (error: any) {
      console.error('Submit error:', error)
      showToast(error?.message || 'Lỗi kết nối server', 'error')
    }
  }

  const confirmDelete = async () => {
    if (!deletingUser) return
    try {
      const res = await deleteNguoiDungApi(deletingUser.id)
      if (res.success) {
        showToast('Xóa thành công', 'success')
        loadData()
      } else {
        showToast(res.message || 'Lỗi hệ thống', 'error')
      }
    } catch (error: any) {
      showToast(error?.message || 'Lỗi kết nối server', 'error')
    }
    setAlertOpen(false)
  }

  const isView = drawerMode === 'view'
  // Chỉ hiện mục "Căn hộ đang ở" cho người không phải admin
  const showCanHo = isView && editingUser && !editingUser.taiKhoan?.isAdmin

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header & Actions */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900">Thông tin người dùng</h2>
          <p className="text-sm text-slate-500 mt-1">Quản lý hồ sơ cư dân và nhân viên tòa nhà.</p>
        </div>
        {can('CU_DAN.THEM') && (
          <button
            onClick={() => openDrawer()}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-orange-500 px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-orange-200 hover:bg-orange-600 transition"
          >
            <Plus className="size-4" /> Thêm người dùng
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
          <input
            type="text"
            value={keyword}
            onChange={e => setKeyword(e.target.value)}
            placeholder="Tìm theo tên hoặc SĐT..."
            className="h-10 w-full rounded-full border border-orange-100 bg-white/80 pl-9 pr-4 text-sm outline-none focus:border-orange-400 focus:ring-1 focus:ring-orange-400 transition"
          />
        </div>
        <div className="relative">
          <select
            value={filterTrangThai}
            onChange={e => {
              setFilterTrangThai(e.target.value)
              setPage(1)
            }}
            className="h-10 appearance-none rounded-full border border-orange-100 bg-white/80 pl-4 pr-10 text-sm outline-none focus:border-orange-400 focus:ring-1 focus:ring-orange-400 transition"
          >
            <option value="">Tất cả trạng thái</option>
            <option value="Đang cư trú">Đang cư trú</option>
            <option value="Đã chuyển đi">Đã chuyển đi</option>
            <option value="Đang làm việc">Đang làm việc</option>
            <option value="Nghỉ">Nghỉ</option>
          </select>
          <Filter className="absolute right-3 top-1/2 -translate-y-1/2 size-4 text-slate-400 pointer-events-none" />
        </div>
      </div>

      {/* Table */}
      <div className="rounded-3xl border border-orange-100/70 bg-white/80 overflow-hidden shadow-[0_8px_30px_rgba(242,106,61,0.06)]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-600">
            <thead className="bg-orange-50/60 text-slate-500 border-b border-orange-100">
              <tr>
                <th className="px-5 py-3 font-medium">Họ và tên</th>
                <th className="px-5 py-3 font-medium">Số điện thoại</th>
                <th className="px-5 py-3 font-medium">Căn hộ</th>
                <th className="px-5 py-3 font-medium">Trạng thái</th>
                <th className="px-5 py-3 font-medium text-center">Tài khoản</th>
                <th className="px-5 py-3 font-medium">Ngày tạo</th>
                <th className="px-5 py-3 font-medium text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-orange-50">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-5 py-8 text-center text-slate-400">
                    Đang tải dữ liệu...
                  </td>
                </tr>
              ) : data.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-8 text-center text-slate-400">
                    Không tìm thấy người dùng nào
                  </td>
                </tr>
              ) : (
                data.map(user => (
                  <tr key={user.id} className="hover:bg-orange-50/40 transition cursor-pointer" onClick={() => openDrawer(user, can('CU_DAN.SUA') ? 'edit' : 'view')}>
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        {user.anhDaiDien ? (
                          <img src={user.anhDaiDien} alt={user.hoVaTen} className="size-8 shrink-0 rounded-full object-cover border border-slate-200" />
                        ) : (
                          <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-orange-100 text-orange-700 font-bold text-xs uppercase">
                            {user.hoVaTen?.split(' ').pop()?.[0]}
                          </div>
                        )}
                        <span className="font-medium text-slate-900 whitespace-nowrap">{user.hoVaTen}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3">{user.soDienThoai || '-'}</td>
                    <td className="px-5 py-3">
                      {user.taiKhoan?.isAdmin ? (
                        <span className="text-xs text-slate-400 italic">Quản trị viên</span>
                      ) : user.danhSachCanHo && user.danhSachCanHo.length > 0 ? (
                        <div className="flex flex-wrap items-center gap-1">
                          {user.danhSachCanHo.slice(0, 2).map((ch: any) => (
                            <span
                              key={ch.idCanHo}
                              className="inline-flex items-center gap-1 rounded-full bg-orange-50 px-2.5 py-0.5 text-[11px] font-semibold text-orange-700 ring-1 ring-orange-200/80 whitespace-nowrap"
                            >
                              {ch.maCanHo} · {ch.tenLoaiQuanHe}
                            </span>
                          ))}
                          {user.danhSachCanHo.length > 2 && (
                            <button
                              type="button"
                              onClick={e => {
                                e.stopPropagation()
                                openDrawer(user, 'view')
                              }}
                              title={user.danhSachCanHo.map((c: any) => `${c.maCanHo} · ${c.tenLoaiQuanHe}`).join('\n')}
                              className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600 ring-1 ring-slate-200 hover:bg-orange-100 hover:text-orange-700 transition whitespace-nowrap cursor-pointer"
                            >
                              +{user.danhSachCanHo.length - 2} căn khác
                            </button>
                          )}
                        </div>
                      ) : (
                        <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-500 whitespace-nowrap">
                          Chưa gắn căn hộ
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3">
                      <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-medium whitespace-nowrap ${
                        user.trangThai === 'Đang cư trú' || user.trangThai === 'Đang làm việc' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'
                      }`}>
                        {user.trangThai || '—'}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-center">
                      {user.taiKhoan ? (
                        <span title={user.taiKhoan.email}><Check className="mx-auto size-4 text-emerald-500" /></span>
                      ) : (
                        <span title="Chưa có tài khoản"><X className="mx-auto size-4 text-slate-300" /></span>
                      )}
                    </td>
                    <td className="px-5 py-3 text-slate-500 whitespace-nowrap">{new Date(user.ngayTao).toLocaleDateString('vi-VN')}</td>
                    <td className="px-5 py-3 text-right">
                      <div className="flex items-center justify-end gap-1" onClick={e => e.stopPropagation()}>
                        <button onClick={() => openDrawer(user, 'view')} className="p-2 text-slate-400 hover:text-orange-600 hover:bg-orange-50 rounded-full transition" title="Xem"><Eye className="size-4" /></button>
                        {can('CU_DAN.SUA') && (
                          <button onClick={() => openDrawer(user, 'edit')} className="p-2 text-slate-400 hover:text-orange-600 hover:bg-orange-50 rounded-full transition" title="Sửa"><Edit2 className="size-4" /></button>
                        )}
                        {can('CU_DAN.XOA') && (
                          <button onClick={() => { setDeletingUser(user); setAlertOpen(true); }} className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-full transition" title="Xóa"><Trash2 className="size-4" /></button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="flex flex-col sm:flex-row items-center justify-between border-t border-orange-100 px-5 py-3 text-xs text-slate-500 gap-3">
          <span>
            {totalRecords > 0 ? (
              <>Hiển thị {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, totalRecords)} trong tổng số {totalRecords}</>
            ) : (
              <>Hiển thị 0 trong tổng số 0</>
            )}
          </span>
          {Math.ceil(totalRecords / pageSize) > 1 && (
            <div className="flex gap-1 items-center">
              <button
                disabled={page <= 1}
                onClick={() => setPage(p => Math.max(1, p - 1))}
                className="px-3 py-1.5 border border-orange-100 rounded-full hover:bg-orange-50 disabled:opacity-40 disabled:cursor-not-allowed transition"
              >
                Trước
              </button>
              {Array.from({ length: Math.ceil(totalRecords / pageSize) }, (_, i) => i + 1).map(p => (
                <button
                  key={p}
                  onClick={() => setPage(p)}
                  className={`px-3 py-1.5 border rounded-full transition ${
                    p === page
                      ? 'bg-orange-50 text-orange-700 border-orange-200 font-semibold'
                      : 'border-orange-100 hover:bg-orange-50 text-slate-600'
                  }`}
                >
                  {p}
                </button>
              ))}
              <button
                disabled={page >= Math.ceil(totalRecords / pageSize)}
                onClick={() => setPage(p => Math.min(Math.ceil(totalRecords / pageSize), p + 1))}
                className="px-3 py-1.5 border border-orange-100 rounded-full hover:bg-orange-50 disabled:opacity-40 disabled:cursor-not-allowed transition"
              >
                Tiếp
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Right Drawer (Sheet) */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 overflow-hidden">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm transition-opacity animate-in fade-in" onClick={() => setDrawerOpen(false)} />
          <div className="absolute inset-y-0 right-0 w-full max-w-md bg-white shadow-2xl animate-in slide-in-from-right duration-300 flex flex-col">
            <div className="flex items-center justify-between border-b border-orange-100 px-6 py-4">
              <h3 className="text-lg font-semibold text-slate-900">
                {isView ? 'Xem thông tin' : editingUser ? 'Sửa thông tin' : 'Thêm người dùng mới'}
              </h3>
              <button onClick={() => setDrawerOpen(false)} className="rounded-full p-1.5 text-slate-400 hover:bg-orange-50 hover:text-slate-700"><X className="size-5" /></button>
            </div>

            <form id="user-form" onSubmit={handleSubmit(onSubmit)} className="flex-1 overflow-y-auto px-6 py-5 flex flex-col gap-4">
              {/* Avatar - luôn nằm đầu tiên */}
              <div className="flex flex-col items-center justify-center py-2">
                <p className="mb-3 text-xs font-medium text-slate-500 uppercase tracking-wide">Ảnh đại diện</p>
                <div className="relative group">
                  <input
                    type="file"
                    accept="image/jpeg, image/png, image/webp"
                    className="hidden"
                    ref={fileInputRef}
                    onChange={handleFileChange}
                    disabled={isView}
                  />
                  <div
                    onClick={() => !isView && fileInputRef.current?.click()}
                    className={`relative flex size-24 cursor-pointer flex-col items-center justify-center overflow-hidden rounded-full border-2 border-dashed transition-all duration-200 ${
                      avatarPreview
                        ? 'border-transparent'
                        : isView
                        ? 'border-slate-200 bg-slate-50 cursor-default'
                        : 'border-slate-300 hover:border-orange-500 bg-slate-50 hover:bg-orange-50'
                    }`}
                  >
                    {avatarPreview ? (
                      <>
                        <img src={avatarPreview} alt="Preview" className="size-full object-cover" />
                        {!isView && (
                          <div className="absolute inset-0 flex flex-col items-center justify-center rounded-full bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity">
                            <Camera className="size-5 text-white mb-0.5" />
                            <span className="text-[9px] font-medium text-white">Đổi ảnh</span>
                          </div>
                        )}
                      </>
                    ) : (
                      <>
                        <Camera className="size-6 text-slate-400 group-hover:text-orange-500 mb-1 transition-colors" />
                        <span className="text-[10px] font-medium text-slate-500 group-hover:text-orange-600 transition-colors">Chọn ảnh</span>
                      </>
                    )}
                  </div>
                  {avatarPreview && !isView && (
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); handleClearAvatar(); }}
                      className="absolute -right-1 -top-1 flex size-6 items-center justify-center rounded-full bg-white text-slate-500 shadow-md border border-slate-200 hover:bg-red-50 hover:text-red-600 transition-colors"
                      title="Xóa ảnh"
                    >
                      <X className="size-3.5" />
                    </button>
                  )}
                </div>
                <p className="mt-2 text-[10px] text-slate-400">JPG, PNG, WEBP · Tối đa 5MB</p>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">Họ và tên *</label>
                <input {...register('hoVaTen')} disabled={isView} className={inputClass} />
                {errors.hoVaTen && <p className="mt-1 text-xs text-red-600">{errors.hoVaTen.message}</p>}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">Số điện thoại *</label>
                  <input {...register('soDienThoai')} disabled={isView} className={inputClass} placeholder="VD: 0901234567" />
                  {errors.soDienThoai && <p className="mt-1 text-xs text-red-600">{errors.soDienThoai.message}</p>}
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">Giới tính *</label>
                  <Controller
                    name="gioiTinh"
                    control={control}
                    render={({ field }) => (
                      <div className="flex gap-4 h-10 items-center">
                        <label className="flex items-center gap-2 text-sm">
                          <input
                            type="radio"
                            checked={field.value === 1}
                            onChange={() => field.onChange(1)}
                            disabled={isView}
                            className="accent-orange-500"
                          /> Nam
                        </label>
                        <label className="flex items-center gap-2 text-sm">
                          <input
                            type="radio"
                            checked={field.value === 0}
                            onChange={() => field.onChange(0)}
                            disabled={isView}
                            className="accent-orange-500"
                          /> Nữ
                        </label>
                      </div>
                    )}
                  />
                  {errors.gioiTinh && <p className="mt-1 text-xs text-red-600">{errors.gioiTinh.message}</p>}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">Ngày sinh *</label>
                <input type="date" {...register('ngaySinh')} disabled={isView} className={inputClass} />
                {errors.ngaySinh && <p className="mt-1 text-xs text-red-600">{errors.ngaySinh.message}</p>}
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">Số CCCD *</label>
                <input {...register('soCccd')} disabled={isView} className={inputClass} placeholder="Nhập đủ 12 chữ số" />
                {errors.soCccd && <p className="mt-1 text-xs text-red-600">{errors.soCccd.message}</p>}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">Quê quán *</label>
                  <select {...register('queQuan')} disabled={isView} className={inputClass}>
                    <option value="">Chọn quê quán</option>
                    {diaGioiData.map((tinh: any) => (
                      <option key={tinh.code} value={tinh.name}>{tinh.name}</option>
                    ))}
                  </select>
                  {errors.queQuan && <p className="mt-1 text-xs text-red-600">{errors.queQuan.message}</p>}
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">Quốc tịch *</label>
                  <select {...register('quocTich')} disabled={isView} className={inputClass}>
                    <option value="">Chọn quốc tịch</option>
                    {quocTichData.map((qt: any) => (
                      <option key={qt.code} value={qt.name}>{qt.name}</option>
                    ))}
                  </select>
                  {errors.quocTich && <p className="mt-1 text-xs text-red-600">{errors.quocTich.message}</p>}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">Địa chỉ (Số nhà, đường) *</label>
                  <input {...register('diaChi')} disabled={isView} className={inputClass} placeholder="VD: 123 Lê Lợi" />
                  {errors.diaChi && <p className="mt-1 text-xs text-red-600">{errors.diaChi.message}</p>}
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">Phường xã *</label>
                  <select {...register('phuongXa')} disabled={isView || !selectedQueQuan} className={inputClass}>
                    <option value="">
                      {selectedQueQuan ? `-- Chọn phường/xã (${selectedQueQuan}) --` : 'Vui lòng chọn quê quán trước'}
                    </option>
                    {availableWards.map((xa: any) => (
                      <option key={xa.code} value={`${xa.name}, ${selectedProvince?.name}`}>{xa.name}</option>
                    ))}
                    {currentPhuongXa && !availableWards.some((w: any) => `${w.name}, ${selectedProvince?.name}` === currentPhuongXa) && (
                      <option value={currentPhuongXa}>{currentPhuongXa}</option>
                    )}
                  </select>
                  {errors.phuongXa && <p className="mt-1 text-xs text-red-600">{errors.phuongXa.message}</p>}
                </div>
              </div>

              {editingUser && (
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">Trạng thái cư trú</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      disabled
                      value={editingUser.trangThai || 'Chưa vào ở'}
                      className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-700 font-medium cursor-not-allowed"
                    />
                  </div>
                  <p className="mt-1 text-xs text-slate-400">Tự động đồng bộ theo tình trạng cư trú tại căn hộ</p>
                </div>
              )}

              {/* Chọn / sửa căn hộ đang ở (đặt trên Ghi chú, ẩn với chế độ Xem hoặc tài khoản Admin) */}
              {!isView && !editingUser?.taiKhoan?.isAdmin && (() => {
                const activeHomes: any[] = editingUser?.danhSachCanHo || []
                const isEditingExistingHome = !!editingUser && editIdCanHoCu !== null
                const currentEditedHome = activeHomes.find((h: any) => h.idCanHo === editIdCanHoCu)
                const otherHomeIds = new Set(activeHomes.filter((h: any) => h.idCanHo !== editIdCanHoCu).map((h: any) => h.idCanHo))
                const selectableHomes = canHoList.filter(c => !otherHomeIds.has(c.id))
                const selectedCanHo = selectableHomes.find(c => String(c.id) === ganIdCanHo)
                const daCoChuHoKhac = Boolean(
                  selectedCanHo?.daCoChuHo &&
                  !(isEditingExistingHome && selectedCanHo?.id === editIdCanHoCu && Number(currentEditedHome?.loaiQuanHe) === 0)
                )
                const showApartmentFields = isEditingExistingHome || ganCanHoEnabled

                return (
                  <div className="rounded-2xl border border-orange-200/80 bg-orange-50/40 p-4 space-y-3">
                    {isEditingExistingHome ? (
                      <div className="space-y-2">
                        <div>
                          <span className="text-sm font-semibold text-slate-900">Căn hộ đang ở</span>
                          <p className="text-xs text-slate-500 mt-0.5">
                            Có thể đổi căn hộ khác, thay đổi vai trò cư trú hoặc gỡ khỏi căn hộ.
                          </p>
                        </div>
                        {activeHomes.length > 1 && (
                          <select
                            value={editIdCanHoCu ?? ''}
                            onChange={e => {
                              const nextOldId = Number(e.target.value)
                              const picked = activeHomes.find((h: any) => h.idCanHo === nextOldId)
                              if (picked) {
                                setEditIdCanHoCu(picked.idCanHo)
                                setGanIdCanHo(String(picked.idCanHo))
                                setGanLoaiQuanHe(Number(picked.loaiQuanHe))
                                setGanLaNguoiDaiDien(Boolean(picked.laNguoiDaiDien))
                                setGanNgayChuyenDen(picked.ngayChuyenDen ? String(picked.ngayChuyenDen).split('T')[0] : todayStr())
                              }
                            }}
                            className={inputClass}
                          >
                            {activeHomes.map((h: any) => (
                              <option key={h.idCanHo} value={h.idCanHo}>
                                Đang sửa: Căn {h.maCanHo} ({h.tenLoaiQuanHe})
                              </option>
                            ))}
                          </select>
                        )}
                      </div>
                    ) : (
                      <label className="flex items-start gap-2.5 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={ganCanHoEnabled}
                          onChange={e => setGanCanHoEnabled(e.target.checked)}
                          className="mt-0.5 size-4 rounded accent-orange-500 cursor-pointer"
                        />
                        <div>
                          <span className="text-sm font-semibold text-slate-900">Xếp vào căn hộ ngay (tùy chọn)</span>
                          <p className="text-xs text-slate-500 mt-0.5">
                            Tự động thêm vào danh sách cư dân căn hộ và đồng bộ trạng thái phòng.
                          </p>
                        </div>
                      </label>
                    )}

                    {showApartmentFields && (
                      <div className="space-y-3 pt-2 border-t border-orange-100">
                        <div>
                          <label className="mb-1 block text-xs font-medium text-slate-700">
                            {isEditingExistingHome ? 'Căn hộ' : 'Căn hộ *'}
                          </label>
                          <select
                            value={ganIdCanHo}
                            onChange={e => {
                              const nextId = e.target.value
                              setGanIdCanHo(nextId)
                              const ch = selectableHomes.find(c => String(c.id) === nextId)
                              const khacChuHo = Boolean(
                                ch?.daCoChuHo &&
                                !(isEditingExistingHome && ch?.id === editIdCanHoCu && Number(currentEditedHome?.loaiQuanHe) === 0)
                              )
                              if (khacChuHo && ganLoaiQuanHe === 0) {
                                setGanLoaiQuanHe(2)
                                setGanLaNguoiDaiDien(false)
                              } else if (ch && !khacChuHo && ganLoaiQuanHe === 0) {
                                setGanLaNguoiDaiDien(true)
                              }
                            }}
                            className={inputClass}
                          >
                            <option value="">
                              {isEditingExistingHome ? '-- Chuyển đi / Gỡ khỏi căn hộ --' : '-- Chọn căn hộ --'}
                            </option>
                            {selectableHomes.map(c => (
                              <option key={c.id} value={c.id}>
                                Căn {c.maCanHo} · Tầng {c.soTang} ({trangThaiCanHoLabel(c.trangThai)} · {c.soCuDanDangO} người{c.daCoChuHo ? ' · Đã có chủ hộ' : ''})
                              </option>
                            ))}
                          </select>
                        </div>

                        {ganIdCanHo ? (
                          <>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              <div>
                                <label className="mb-1 block text-xs font-medium text-slate-700">Loại quan hệ *</label>
                                <select
                                  value={ganLoaiQuanHe}
                                  onChange={e => {
                                    const val = Number(e.target.value)
                                    setGanLoaiQuanHe(val)
                                    setGanLaNguoiDaiDien(val === 0 || val === 1)
                                  }}
                                  className={inputClass}
                                >
                                  <option value={0} disabled={daCoChuHoKhac}>
                                    Chủ hộ {daCoChuHoKhac ? '(Căn đã có chủ hộ)' : ''}
                                  </option>
                                  <option value={1}>Người thuê</option>
                                  <option value={2}>Thành viên</option>
                                </select>
                              </div>
                              <div>
                                <label className="mb-1 block text-xs font-medium text-slate-700">Ngày chuyển đến *</label>
                                <input
                                  type="date"
                                  value={ganNgayChuyenDen}
                                  onChange={e => setGanNgayChuyenDen(e.target.value)}
                                  className={inputClass}
                                />
                              </div>
                            </div>

                            <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer select-none">
                              <input
                                type="checkbox"
                                checked={ganLaNguoiDaiDien}
                                onChange={e => setGanLaNguoiDaiDien(e.target.checked)}
                                className="size-4 rounded accent-orange-500 cursor-pointer"
                              />
                              <span>Đặt làm người đại diện căn hộ (nhận hóa đơn)</span>
                            </label>
                          </>
                        ) : isEditingExistingHome ? (
                          <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                            Khi bấm Lưu thông tin, hệ thống sẽ ghi nhận cư dân chuyển khỏi căn hộ hiện tại và tự động đồng bộ lại trạng thái phòng.
                          </p>
                        ) : null}
                      </div>
                    )}
                  </div>
                )
              })()}

              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">Ghi chú</label>
                <textarea
                  {...register('ghiChu')}
                  rows={3}
                  disabled={isView}
                  className="w-full rounded-xl border border-orange-100 bg-white p-3 text-sm outline-none focus:border-orange-400 focus:ring-1 focus:ring-orange-400 disabled:bg-slate-50 disabled:cursor-not-allowed"
                />
              </div>

              {/* Căn hộ đang ở - chỉ hiện ở chế độ Xem, và không hiện với tài khoản admin */}
              {showCanHo && (
                <div className="border-t border-orange-100 pt-4">
                  <h4 className="text-sm font-semibold text-slate-700 mb-3">
                    Căn hộ đang ở ({editingUser.danhSachCanHo?.length ?? 0})
                  </h4>
                  {editingUser.danhSachCanHo && editingUser.danhSachCanHo.length > 0 ? (
                    <div className="space-y-3">
                      {editingUser.danhSachCanHo.map((canHo: any) => (
                        <div
                          key={canHo.idCanHo}
                          className="flex items-center gap-3 p-3 rounded-2xl bg-orange-50/50 border border-orange-100"
                        >
                          <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-orange-100 text-orange-600">
                            <Home className="size-5" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-slate-900 truncate">
                              Căn hộ {canHo.maCanHo}
                              <span className="ml-2 text-xs font-normal text-slate-400">Tầng {canHo.soTang}</span>
                            </p>
                            <div className="flex flex-wrap items-center gap-2 mt-1">
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium bg-orange-100 text-orange-700">
                                {canHo.tenLoaiQuanHe}
                              </span>
                              {canHo.laNguoiDaiDien && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-amber-50 text-amber-700">
                                  <Star className="size-3" /> Đại diện
                                </span>
                              )}
                              {canHo.ngayChuyenDen && (
                                <span className="text-[11px] text-slate-400">
                                  Từ {new Date(canHo.ngayChuyenDen).toLocaleDateString('vi-VN')}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-6 text-slate-500">
                      <Home className="mx-auto size-10 text-slate-300 mb-2" />
                      <p className="text-sm">Chưa liên kết với căn hộ nào</p>
                    </div>
                  )}
                </div>
              )}
            </form>

            <div className="border-t border-orange-100 p-4 flex justify-end gap-3 bg-orange-50/40">
              {isView ? (
                <button type="button" onClick={() => setDrawerOpen(false)} className="px-5 py-2 rounded-full bg-orange-500 text-sm font-medium text-white shadow-sm hover:bg-orange-600 transition">Đóng</button>
              ) : (
                <>
                  <button type="button" onClick={() => setDrawerOpen(false)} className="px-5 py-2 rounded-full border border-orange-100 bg-white text-sm font-medium text-slate-600 hover:bg-orange-50 transition">Hủy</button>
                  <button type="submit" form="user-form" className="px-5 py-2 rounded-full bg-orange-500 text-sm font-medium text-white shadow-sm hover:bg-orange-600 transition">Lưu thông tin</button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Xác nhận xóa (SweetAlert2) */}
      <SwalConfirm
        open={alertOpen && !!deletingUser}
        title="Xác nhận xóa?"
        html={`Bạn có chắc muốn xóa <b>${escapeHtml(deletingUser?.hoVaTen)}</b>?<br/>Hành động này không thể hoàn tác.`}
        confirmText="Xóa"
        danger
        onConfirm={confirmDelete}
        onCancel={() => setAlertOpen(false)}
      />

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  )
}
