import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import {
  Search, Plus, Filter, X, Edit2, Trash2, Eye, EyeOff, Loader2
} from 'lucide-react'
import { 
  fetchDanhSachTaiKhoan, 
  fetchUsersWithoutAccount, 
  createTaiKhoan, 
  updateTaiKhoan, 
  deleteTaiKhoan, 
  moKhoaTaiKhoan,
  fetchPhanLoaiNguoiDung,
  fetchToaNha
} from '../services/mockAccountApi'
import { fetchDanhSachCanHo } from '../services/api'
import Toast, { type ToastData } from './Toast'
import SwalConfirm from './SwalConfirm'
import { escapeHtml } from '../utils/alert'
import { can } from '../utils/permissionHelper'

// --- Schemas ---
const addSchema = z.object({
  idNguoiDung: z.string().min(1, 'Vui lòng chọn người dùng'),
  email: z.string().trim().min(1, 'Email là bắt buộc').email('Email không hợp lệ'),
  matKhau: z.string().min(8, 'Mật khẩu phải từ 8 ký tự'),
  xacNhanMatKhau: z.string().min(1, 'Vui lòng xác nhận mật khẩu'),
  idPhanLoaiNguoiDung: z.string().min(1, 'Vui lòng chọn phân loại người dùng'),
  idToaNha: z.string().min(1, 'Vui lòng chọn tòa nhà'),
}).refine(data => data.matKhau === data.xacNhanMatKhau, {
  message: "Xác nhận mật khẩu không khớp",
  path: ["xacNhanMatKhau"]
})

const editSchema = z.object({
  email: z.string().email('Email không hợp lệ').optional().or(z.literal('')),
  matKhau: z.string().optional().or(z.literal('')),
  xacNhanMatKhau: z.string().optional().or(z.literal('')),
  idPhanLoaiNguoiDung: z.string().min(1, 'Vui lòng chọn phân loại người dùng'),
  idToaNha: z.string().min(1, 'Vui lòng chọn tòa nhà'),
  trangThaiHoatDong: z.boolean().optional(),
}).refine(data => {
  if (data.matKhau && data.matKhau.length > 0) {
    return data.matKhau === data.xacNhanMatKhau
  }
  return true
}, {
  message: "Xác nhận mật khẩu không khớp",
  path: ["xacNhanMatKhau"]
})

type AddFormData = z.infer<typeof addSchema>
type EditFormData = z.infer<typeof editSchema>

export default function AccountManagement() {
  const [data, setData] = useState<any[]>([])
  const [usersWithoutAcc, setUsersWithoutAcc] = useState<any[]>([])
  const [phanLoaiList, setPhanLoaiList] = useState<any[]>([])
  const [toaNhaList, setToaNhaList] = useState<any[]>([])
  const [canHoList, setCanHoList] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  // Filters
  const [keyword, setKeyword] = useState('')
  const [typeFilter, setTypeFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')

  // Gắn căn hộ bắt buộc khi tạo tài khoản cho Cư dân chưa có căn hộ
  const todayStr = () => new Date().toISOString().split('T')[0]
  const [ganIdCanHo, setGanIdCanHo] = useState('')
  const [ganLoaiQuanHe, setGanLoaiQuanHe] = useState<number>(0)
  const [ganLaNguoiDaiDien, setGanLaNguoiDaiDien] = useState(true)
  const [ganNgayChuyenDen, setGanNgayChuyenDen] = useState(todayStr())
  
  // Drawer state
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [editingUser, setEditingUser] = useState<any>(null)
  const [showPassword, setShowPassword] = useState(false)
  const [showPasswordEdit, setShowPasswordEdit] = useState(false)
  
  // Dialogs
  const [alertOpen, setAlertOpen] = useState(false)
  const [alertType, setAlertType] = useState<'delete' | 'unlock'>('delete')
  const [targetUser, setTargetUser] = useState<any>(null)
  
  // Toast
  const [toast, setToast] = useState<ToastData | null>(null)

  const showToast = (message: string, type: 'error' | 'success') => {
    setToast({ message, type })
    setTimeout(() => setToast(null), 3000)
  }

  const { register: registerAdd, handleSubmit: handleSubmitAdd, reset: resetAdd, watch: watchAdd, setValue: setValueAdd, formState: { errors: errorsAdd }, setError: setErrorAdd } = useForm<AddFormData>({
    resolver: zodResolver(addSchema)
  })

  const watchedAddUserId = watchAdd('idNguoiDung')
  const watchedAddPhanLoai = watchAdd('idPhanLoaiNguoiDung')
  const watchedAddToaNha = watchAdd('idToaNha')

  const { register: registerEdit, handleSubmit: handleSubmitEdit, reset: resetEdit, formState: { errors: errorsEdit }, setError: setErrorEdit } = useForm<EditFormData>({
    resolver: zodResolver(editSchema)
  })

  // BƯỚC 2: Helper functions
  const chuanHoa = (s: string) => s.normalize('NFC').trim().toLowerCase()
  const laCuDan = (idPhanLoai?: string) => {
    const pl = phanLoaiList.find(p => String(p.id) === String(idPhanLoai))
    return !!pl && chuanHoa(pl.tenPhanLoai) === 'cư dân'
  }

  const loadData = async (kw = keyword, tp = typeFilter, st = statusFilter) => {
    try {
      const res = await fetchDanhSachTaiKhoan(1, 50, kw, tp, st)
      if (res.success) setData(res.data.items)
    } catch (e) {
      showToast('Lỗi tải dữ liệu', 'error')
    }
  }

  const loadCanHo = async () => {
    try {
      const res = await fetchDanhSachCanHo(1, 500)
      if (res?.success && res?.data?.items) setCanHoList(res.data.items)
    } catch { /* ignore */ }
  }

  const loadUsers = async () => {
    const res = await fetchUsersWithoutAccount()
    if (res.success) setUsersWithoutAcc(res.data)
  }

  const loadPhanLoai = async () => {
    const res = await fetchPhanLoaiNguoiDung()
    if (res.success) setPhanLoaiList(res.data)
  }

  const loadToaNha = async () => {
    const res = await fetchToaNha()
    if (res.success) setToaNhaList(res.data)
  }

  useEffect(() => {
    const loadAll = async () => {
      setLoading(true)
      await Promise.all([loadData('', '', ''), loadUsers(), loadPhanLoai(), loadToaNha(), loadCanHo()])
      setLoading(false)
    }
    loadAll()
  }, [])

  useEffect(() => {
    const timer = setTimeout(() => {
      loadData(keyword, typeFilter, statusFilter)
    }, 300)
    return () => clearTimeout(timer)
  }, [keyword, typeFilter, statusFilter])

  const openDrawer = (user?: any) => {
    setShowPassword(false)
    setShowPasswordEdit(false)
    if (user) {
      setEditingUser(user)
      // BƯỚC 3: Form Sửa - nếu null thì dùng id của "Cư Dân"
      const cuDanItem = phanLoaiList.find(p => chuanHoa(p.tenPhanLoai) === 'cư dân')
      const phanLoaiValue = user.idPhanLoaiNguoiDung 
        ? user.idPhanLoaiNguoiDung.toString() 
        : (cuDanItem ? String(cuDanItem.id) : '')
      const toaNhaValue = user.idToaNha ? user.idToaNha.toString() : ''
      
      resetEdit({
        email: user.email || '',
        matKhau: '',
        xacNhanMatKhau: '',
        idPhanLoaiNguoiDung: phanLoaiValue,
        idToaNha: toaNhaValue,
        trangThaiHoatDong: user.trangThaiHoatDong
      })
    } else {
      setEditingUser(null)
      setGanIdCanHo('')
      setGanLoaiQuanHe(0)
      setGanLaNguoiDaiDien(true)
      setGanNgayChuyenDen(todayStr())
      loadCanHo()
      loadUsers()
      // BƯỚC 3: Form Thêm - mặc định là "Cư Dân"
      const cuDanItem = phanLoaiList.find(p => chuanHoa(p.tenPhanLoai) === 'cư dân')
      const defaultPhanLoai = cuDanItem ? String(cuDanItem.id) : ''
      
      resetAdd({
        idNguoiDung: '',
        email: '',
        matKhau: '',
        xacNhanMatKhau: '',
        idPhanLoaiNguoiDung: defaultPhanLoai,
        idToaNha: toaNhaList.length === 1 ? String(toaNhaList[0].id) : '',
      })
    }
    setDrawerOpen(true)
  }

  const onSubmitAdd = async (values: AddFormData) => {
    const cuDan = laCuDan(values.idPhanLoaiNguoiDung)
    if (!values.idToaNha) {
      setErrorAdd('idToaNha', { message: 'Vui lòng chọn tòa nhà' })
      return
    }

    const pickedUser = usersWithoutAcc.find(u => String(u.id) === String(values.idNguoiDung))
    const hasExistingHome = (pickedUser?.danhSachCanHo?.length ?? 0) > 0
    const mustAssignHome = cuDan && !hasExistingHome

    if (mustAssignHome) {
      if (!ganIdCanHo) {
        showToast('Tài khoản Cư dân bắt buộc phải chọn căn hộ', 'error')
        return
      }
      if (!ganNgayChuyenDen) {
        showToast('Vui lòng chọn ngày chuyển đến', 'error')
        return
      }
    }

    try {
      const payload: any = {
        idNguoiDung: Number(values.idNguoiDung),
        email: values.email,
        matKhau: values.matKhau,
        isAdmin: !cuDan,
        idPhanLoaiNguoiDung: Number(values.idPhanLoaiNguoiDung),
        idToaNha: Number(values.idToaNha),
      }
      if (mustAssignHome && ganIdCanHo) {
        payload.ganCanHo = {
          idCanHo: Number(ganIdCanHo),
          loaiQuanHe: ganLoaiQuanHe,
          laNguoiDaiDien: ganLaNguoiDaiDien,
          ngayChuyenDen: ganNgayChuyenDen,
        }
      }
      const res = await createTaiKhoan(payload)
      if (res.success) {
        showToast(res.message || 'Tạo tài khoản thành công', 'success')
        loadData()
        loadUsers()
        loadCanHo()
        setDrawerOpen(false)
      } else {
        showToast(res.message || 'Tạo thất bại', 'error')
      }
    } catch (e) {
      showToast('Lỗi kết nối server', 'error')
    }
  }

  const onSubmitEdit = async (values: EditFormData) => {
    const cuDan = laCuDan(values.idPhanLoaiNguoiDung)
    if (!values.idToaNha) {
      setErrorEdit('idToaNha', { message: 'Vui lòng chọn tòa nhà' })
      return
    }

    try {
      const payload = {
        email: values.email || undefined,
        matKhau: values.matKhau || undefined,
        isAdmin: !cuDan,
        idPhanLoaiNguoiDung: Number(values.idPhanLoaiNguoiDung),
        idToaNha: Number(values.idToaNha),
        trangThaiHoatDong: values.trangThaiHoatDong ?? true,
      }
      const res = await updateTaiKhoan(editingUser.id, payload)
      if (res.success) {
        showToast('Cập nhật thành công', 'success')
        loadData()
        setDrawerOpen(false)
      } else {
        showToast(res.message || 'Cập nhật thất bại', 'error')
      }
    } catch (e) {
      showToast('Lỗi kết nối server', 'error')
    }
  }

  const confirmAction = async () => {
    if (!targetUser) return
    if (alertType === 'delete') {
      const res = await deleteTaiKhoan(targetUser.id)
      if (res.success) showToast('Đã xóa tài khoản', 'success')
      else showToast(res.message || 'Xóa tài khoản thất bại', 'error')
    } else {
      const res = await moKhoaTaiKhoan(targetUser.id)
      if (res.success) showToast('Đã mở khóa tài khoản', 'success')
      else showToast(res.message || 'Mở khóa thất bại', 'error')
    }
    loadData()
    loadUsers()
    setAlertOpen(false)
  }

  const getInitials = (name: string) => name ? name.split(' ').pop()?.[0].toUpperCase() : 'U'

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="size-8 text-blue-600 animate-spin" />
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header & Actions */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">Danh sách tài khoản</h2>
          <p className="text-sm text-slate-500 mt-1">Quản lý quyền truy cập và tài khoản của người dùng.</p>
        </div>
        {can('TAI_KHOAN.THEM') && (
          <button onClick={() => openDrawer()} className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 transition">
            <Plus className="size-4" /> Thêm tài khoản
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
            placeholder="Tìm theo Email hoặc Tên..."
            className="h-10 w-full rounded-lg border border-slate-200 pl-9 pr-4 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition"
          />
        </div>
        <div className="relative">
          <select
            value={typeFilter}
            onChange={e => setTypeFilter(e.target.value)}
            className="h-10 appearance-none rounded-lg border border-slate-200 bg-white pl-4 pr-10 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition"
          >
            <option value="">Tất cả loại tài khoản</option>
            <option value="Admin">Admin hệ thống</option>
            <option value="Cư dân">Cư dân</option>
          </select>
          <Filter className="absolute right-3 top-1/2 -translate-y-1/2 size-4 text-slate-400 pointer-events-none" />
        </div>
        <div className="relative">
          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            className="h-10 appearance-none rounded-lg border border-slate-200 bg-white pl-4 pr-10 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition"
          >
            <option value="">Tất cả trạng thái</option>
            <option value="Hoạt động">Hoạt động</option>
            <option value="Đã khóa">Đã khóa</option>
          </select>
          <Filter className="absolute right-3 top-1/2 -translate-y-1/2 size-4 text-slate-400 pointer-events-none" />
        </div>
      </div>

      {/* Table */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-600">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-5 py-3 font-medium">Email</th>
                <th className="px-5 py-3 font-medium">Người dùng</th>
                <th className="px-5 py-3 font-medium">Phân loại</th>
                <th className="px-5 py-3 font-medium">Tòa nhà</th>
                <th className="px-5 py-3 font-medium">Trạng thái</th>
                <th className="px-5 py-3 font-medium">Lần đăng nhập cuối</th>
                <th className="px-5 py-3 font-medium text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.map(acc => (
                <tr key={acc.id} className="hover:bg-slate-50 transition cursor-pointer" onClick={() => openDrawer(acc)}>
                  <td className="px-5 py-3 font-medium text-slate-900">{acc.email}</td>
                  <td className="px-5 py-3 text-slate-600">
                    <div className="flex items-center gap-2.5">
                      {acc.anhDaiDien ? (
                        <img src={acc.anhDaiDien} alt={acc.hoVaTen || 'Avatar'} className="size-8 rounded-full object-cover border border-slate-200 shrink-0" />
                      ) : (
                        <div className="flex size-8 items-center justify-center rounded-full bg-blue-100 text-blue-700 font-bold text-xs uppercase shrink-0">
                          {getInitials(acc.hoVaTen)}
                        </div>
                      )}
                      <div>
                        <span className="block">{acc.hoVaTen || 'N/A'}</span>
                        {!acc.isAdmin && (
                          acc.danhSachCanHo && acc.danhSachCanHo.length > 0 ? (
                            <span className="flex flex-wrap items-center gap-1 text-[11px] font-medium text-blue-600">
                              <span>
                                {acc.danhSachCanHo.slice(0, 2).map((c: any) => `${c.maCanHo} (${c.tenLoaiQuanHe})`).join(', ')}
                              </span>
                              {acc.danhSachCanHo.length > 2 && (
                                <span
                                  title={acc.danhSachCanHo.map((c: any) => `${c.maCanHo} (${c.tenLoaiQuanHe})`).join('\n')}
                                  className="inline-flex items-center rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600"
                                >
                                  +{acc.danhSachCanHo.length - 2} căn khác
                                </span>
                              )}
                            </span>
                          ) : (
                            <span className="text-[11px] text-slate-400">Chưa gắn căn hộ</span>
                          )
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3 text-slate-600">
                    {acc.tenPhanLoai ? (
                      <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-medium ${
                        acc.isAdmin || acc.tenPhanLoai.toLowerCase() === 'admin'
                          ? 'bg-red-50 text-red-700'
                          : acc.tenPhanLoai === 'Ban Quản Lý'
                          ? 'bg-blue-50 text-blue-700'
                          : 'bg-emerald-50 text-emerald-700'
                      }`}>
                        {acc.tenPhanLoai}
                      </span>
                    ) : acc.isAdmin ? (
                      <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-medium bg-red-50 text-red-700">Admin</span>
                    ) : (
                      <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-medium bg-emerald-50 text-emerald-700">Cư dân</span>
                    )}
                  </td>
                  <td className="px-5 py-3 text-slate-600">{acc.tenToaNha || '-'}</td>
                  <td className="px-5 py-3">
                    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-medium whitespace-nowrap ${
                      acc.trangThaiHoatDong ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
                    }`}>
                      {acc.trangThaiHoatDong ? 'Hoạt động' : 'Đã khóa'}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-slate-500 whitespace-nowrap">{acc.lanDangNhapCuoi ? new Date(acc.lanDangNhapCuoi).toLocaleString('vi-VN') : 'Chưa đăng nhập'}</td>
                  <td className="px-5 py-3 text-right">
                    <div className="flex items-center justify-end gap-1" onClick={e => e.stopPropagation()}>
                      {can('TAI_KHOAN.SUA') && (
                        <button onClick={() => openDrawer(acc)} className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-md transition" title="Sửa"><Edit2 className="size-4" /></button>
                      )}
                      {can('TAI_KHOAN.XOA') && (
                        <button onClick={() => { setTargetUser(acc); setAlertType('delete'); setAlertOpen(true); }} className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md transition" title="Xóa"><Trash2 className="size-4" /></button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Right Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 overflow-hidden">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm transition-opacity" onClick={() => setDrawerOpen(false)} />
          <div className="absolute inset-y-0 right-0 w-full max-w-md bg-white shadow-2xl flex flex-col animate-in slide-in-from-right duration-300">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <h3 className="text-lg font-semibold text-slate-900">{editingUser ? 'Sửa thông tin tài khoản' : 'Thêm tài khoản mới'}</h3>
              <button onClick={() => setDrawerOpen(false)} className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"><X className="size-5" /></button>
            </div>
            
            {!editingUser ? (
              // FORM THÊM TÀI KHOẢN MỚI
              <form id="add-form" onSubmit={handleSubmitAdd(onSubmitAdd)} className="flex-1 overflow-y-auto px-6 py-5 flex flex-col gap-4">
                {/* 1. Người dùng (dropdown) */}
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">Người dùng *</label>
                  <select
                    {...registerAdd('idNguoiDung', { onChange: () => setGanIdCanHo('') })}
                    className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-blue-500 focus:ring-1 bg-white"
                  >
                    <option value="">-- Chọn cư dân / nhân viên --</option>
                    {usersWithoutAcc.map(u => <option key={u.id} value={u.id}>{u.hoVaTen} - {u.soDienThoai || 'Không có SĐT'}</option>)}
                  </select>
                  {errorsAdd.idNguoiDung && <p className="mt-1 text-xs text-red-600">{errorsAdd.idNguoiDung.message}</p>}
                </div>

                {/* 2. Email đăng nhập */}
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">Email đăng nhập *</label>
                  <input type="email" {...registerAdd('email')} className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-blue-500 focus:ring-1" />
                  {errorsAdd.email && <p className="mt-1 text-xs text-red-600">{errorsAdd.email.message}</p>}
                </div>

                {/* 3. Mật khẩu & Xác nhận */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-slate-700">Mật khẩu *</label>
                    <div className="relative">
                      <input type={showPassword ? 'text' : 'password'} {...registerAdd('matKhau')} className="h-10 w-full rounded-lg border border-slate-200 pl-3 pr-10 text-sm outline-none focus:border-blue-500 focus:ring-1" />
                      <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                        {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                      </button>
                    </div>
                    {errorsAdd.matKhau && <p className="mt-1 text-xs text-red-600">{errorsAdd.matKhau.message}</p>}
                  </div>
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-slate-700">Xác nhận MK *</label>
                    <input type={showPassword ? 'text' : 'password'} {...registerAdd('xacNhanMatKhau')} className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-blue-500 focus:ring-1" />
                    {errorsAdd.xacNhanMatKhau && <p className="mt-1 text-xs text-red-600">{errorsAdd.xacNhanMatKhau.message}</p>}
                  </div>
                </div>

                {/* 4. Phân loại người dùng - BƯỚC 1: XÓA option "Cư dân" thủ công */}
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">Phân loại người dùng *</label>
                  <select {...registerAdd('idPhanLoaiNguoiDung')} className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-blue-500 focus:ring-1 bg-white">
                    {phanLoaiList.map(pl => <option key={pl.id} value={pl.id}>{pl.tenPhanLoai}</option>)}
                  </select>
                  {errorsAdd.idPhanLoaiNguoiDung && <p className="mt-1 text-xs text-red-600">{errorsAdd.idPhanLoaiNguoiDung.message}</p>}
                </div>

                {/* 5. Tòa nhà (hiển thị cho tất cả phân loại kể cả Cư dân) */}
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">Tòa nhà *</label>
                  <select
                    {...registerAdd('idToaNha', {
                      onChange: e => {
                        const nextToaNha = e.target.value
                        const ch = canHoList.find(c => String(c.id) === ganIdCanHo)
                        if (ch && nextToaNha && String(ch.idToaNha) !== String(nextToaNha)) {
                          setGanIdCanHo('')
                        }
                      },
                    })}
                    className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-blue-500 focus:ring-1 bg-white"
                  >
                    <option value="">-- Chọn tòa nhà --</option>
                    {toaNhaList.map(tn => <option key={tn.id} value={tn.id}>{tn.tenToaNha}</option>)}
                  </select>
                  {errorsAdd.idToaNha && <p className="mt-1 text-xs text-red-600">{errorsAdd.idToaNha.message}</p>}
                </div>

                {/* 6. Gắn căn hộ cho tài khoản Cư dân (chỉ kiểm tra và hiển thị sau khi đã chọn Người dùng) */}
                {laCuDan(watchedAddPhanLoai) && !watchedAddUserId && (
                  <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-xs text-slate-500">
                    Vui lòng chọn <strong>Người dùng</strong> ở trên để hệ thống kiểm tra căn hộ hiện có hoặc yêu cầu xếp vào căn hộ.
                  </div>
                )}

                {laCuDan(watchedAddPhanLoai) && !!watchedAddUserId && (() => {
                  const pickedUser = usersWithoutAcc.find(u => String(u.id) === String(watchedAddUserId))
                  const existingHomes: any[] = pickedUser?.danhSachCanHo || []
                  const requiresApartment = existingHomes.length === 0
                  const existingIds = new Set(existingHomes.map((h: any) => h.idCanHo))
                  const availableCanHo = canHoList.filter(c =>
                    (!watchedAddToaNha || String(c.idToaNha) === String(watchedAddToaNha)) &&
                    !existingIds.has(c.id)
                  )
                  const selectedCanHo = availableCanHo.find(c => String(c.id) === ganIdCanHo)

                  if (!requiresApartment) {
                    return (
                      <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-3 text-xs text-blue-800">
                        <p className="font-semibold">Cư dân này hiện đang cư trú tại:</p>
                        <p className="mt-0.5">
                          {existingHomes.map((h: any) => `Căn hộ ${h.maCanHo} (${h.tenLoaiQuanHe})`).join(', ')}
                        </p>
                      </div>
                    )
                  }

                  return (
                    <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 space-y-3">
                      <div>
                        <span className="text-sm font-semibold text-slate-900">
                          Xếp vào căn hộ *
                        </span>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Tài khoản Cư dân bắt buộc gắn với ít nhất 1 căn hộ và tự động đồng bộ trạng thái phòng.
                        </p>
                      </div>

                      <div className="space-y-3 pt-2 border-t border-slate-200">
                        <div>
                          <label className="mb-1 block text-xs font-medium text-slate-700">Căn hộ *</label>
                          <select
                            value={ganIdCanHo}
                            onChange={e => {
                              const nextId = e.target.value
                              setGanIdCanHo(nextId)
                              const ch = canHoList.find(c => String(c.id) === nextId)
                              if (ch) {
                                setValueAdd('idToaNha', String(ch.idToaNha))
                                if (ch.daCoChuHo && ganLoaiQuanHe === 0) {
                                  setGanLoaiQuanHe(2)
                                  setGanLaNguoiDaiDien(false)
                                } else if (!ch.daCoChuHo && ganLoaiQuanHe === 0) {
                                  setGanLaNguoiDaiDien(true)
                                }
                              }
                            }}
                            className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none focus:border-blue-500 focus:ring-1"
                          >
                            <option value="">-- Chọn căn hộ --</option>
                            {availableCanHo.map(c => (
                              <option key={c.id} value={c.id}>
                                Căn {c.maCanHo} · Tầng {c.soTang} ({c.soCuDanDangO} người{c.daCoChuHo ? ' · Đã có chủ hộ' : ''})
                              </option>
                            ))}
                          </select>
                        </div>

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
                              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none focus:border-blue-500 focus:ring-1"
                            >
                              <option value={0} disabled={!!selectedCanHo?.daCoChuHo}>
                                Chủ hộ {selectedCanHo?.daCoChuHo ? '(Đã có chủ hộ)' : ''}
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
                              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none focus:border-blue-500 focus:ring-1"
                            />
                          </div>
                        </div>

                        <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={ganLaNguoiDaiDien}
                            onChange={e => setGanLaNguoiDaiDien(e.target.checked)}
                            className="size-4 rounded accent-blue-600 cursor-pointer"
                          />
                          <span>Đặt làm người đại diện căn hộ (nhận hóa đơn)</span>
                        </label>
                      </div>
                    </div>
                  )
                })()}
              </form>
            ) : (
              // FORM SỬA TÀI KHOẢN
              <form id="edit-form" onSubmit={handleSubmitEdit(onSubmitEdit)} className="flex-1 overflow-y-auto px-6 py-5 flex flex-col gap-4">
                {/* User info display */}
                <div className="mb-2 p-3 bg-slate-50 rounded-lg flex items-center gap-3 border border-slate-100">
                  {editingUser.anhDaiDien ? (
                    <img
                      src={editingUser.anhDaiDien}
                      alt={editingUser.hoVaTen || 'Avatar'}
                      className="size-10 rounded-full object-cover border border-slate-200 shrink-0"
                    />
                  ) : (
                    <div className="flex size-10 items-center justify-center rounded-full bg-blue-100 text-blue-700 font-bold uppercase shrink-0">
                      {getInitials(editingUser.hoVaTen)}
                    </div>
                  )}
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{editingUser.hoVaTen}</p>
                    <p className="text-xs text-slate-500">{editingUser.email}</p>
                  </div>
                </div>
                
                {/* Email (optional change) */}
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">Email</label>
                  <input type="email" {...registerEdit('email')} defaultValue={editingUser.email} className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-blue-500 focus:ring-1" />
                  {errorsEdit.email && <p className="mt-1 text-xs text-red-600">{errorsEdit.email.message}</p>}
                </div>

                {/* Mật khẩu & Xác nhận (optional) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-slate-700">Mật khẩu mới</label>
                    <div className="relative">
                      <input type={showPasswordEdit ? 'text' : 'password'} {...registerEdit('matKhau')} className="h-10 w-full rounded-lg border border-slate-200 pl-3 pr-10 text-sm outline-none focus:border-blue-500 focus:ring-1" />
                      <button type="button" onClick={() => setShowPasswordEdit(!showPasswordEdit)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                        {showPasswordEdit ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                      </button>
                    </div>
                    {errorsEdit.matKhau && <p className="mt-1 text-xs text-red-600">{errorsEdit.matKhau.message}</p>}
                    <p className="mt-1 text-xs text-slate-400">Để trống nếu không đổi mật khẩu</p>
                  </div>
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-slate-700">Xác nhận MK mới</label>
                    <input type={showPasswordEdit ? 'text' : 'password'} {...registerEdit('xacNhanMatKhau')} className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-blue-500 focus:ring-1" />
                    {errorsEdit.xacNhanMatKhau && <p className="mt-1 text-xs text-red-600">{errorsEdit.xacNhanMatKhau.message}</p>}
                  </div>
                </div>

                {/* 4. Phân loại người dùng - BƯỚC 1: XÓA option "Cư dân" thủ công */}
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">Phân loại người dùng *</label>
                  <select {...registerEdit('idPhanLoaiNguoiDung')} className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-blue-500 focus:ring-1 bg-white">
                    {phanLoaiList.map(pl => <option key={pl.id} value={pl.id}>{pl.tenPhanLoai}</option>)}
                  </select>
                  {errorsEdit.idPhanLoaiNguoiDung && <p className="mt-1 text-xs text-red-600">{errorsEdit.idPhanLoaiNguoiDung.message}</p>}
                </div>

                {/* 5. Tòa nhà (hiển thị cho tất cả phân loại kể cả Cư dân) */}
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">Tòa nhà *</label>
                  <select {...registerEdit('idToaNha')} className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-blue-500 focus:ring-1 bg-white">
                    <option value="">-- Chọn tòa nhà --</option>
                    {toaNhaList.map(tn => <option key={tn.id} value={tn.id}>{tn.tenToaNha}</option>)}
                  </select>
                  {errorsEdit.idToaNha && <p className="mt-1 text-xs text-red-600">{errorsEdit.idToaNha.message}</p>}
                </div>

                {/* Trạng thái hoạt động */}
                <div className="flex items-center justify-between p-3 border border-slate-200 rounded-lg mt-2">
                  <div>
                    <p className="text-sm font-medium text-slate-900">Trạng thái hoạt động</p>
                    <p className="text-xs text-slate-500 mt-0.5">Cho phép người dùng đăng nhập</p>
                  </div>
                  <label className={`relative inline-flex items-center ${can('TAI_KHOAN.KHOA') ? 'cursor-pointer' : 'cursor-not-allowed opacity-60'}`}>
                    <input type="checkbox" {...registerEdit('trangThaiHoatDong')} disabled={!can('TAI_KHOAN.KHOA')} className="sr-only peer" />
                    <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                  </label>
                </div>
              </form>
            )}

            <div className="border-t border-slate-100 p-4 flex justify-end gap-3 bg-slate-50">
              <button type="button" onClick={() => setDrawerOpen(false)} className="px-4 py-2 rounded-lg border border-slate-200 text-sm font-medium text-slate-600 hover:bg-white transition">Hủy</button>
              <button type="submit" form={editingUser ? 'edit-form' : 'add-form'} className="px-4 py-2 rounded-lg bg-blue-600 text-sm font-medium text-white shadow-sm hover:bg-blue-700 transition">Lưu tài khoản</button>
            </div>
          </div>
        </div>
      )}

      {/* Xác nhận xóa / mở khóa (SweetAlert2) */}
      <SwalConfirm
        open={alertOpen && !!targetUser}
        title={alertType === 'delete' ? 'Xác nhận xóa?' : 'Mở khóa tài khoản?'}
        html={
          alertType === 'delete'
            ? `Bạn có chắc muốn xóa tài khoản <b>${escapeHtml(targetUser?.email)}</b>?<br/>Người dùng sẽ không thể đăng nhập nữa.`
            : 'Mở khóa tài khoản này ngay bây giờ?'
        }
        confirmText={alertType === 'delete' ? 'Xóa' : 'Mở khóa'}
        icon={alertType === 'delete' ? 'warning' : 'question'}
        danger={alertType === 'delete'}
        onConfirm={confirmAction}
        onCancel={() => setAlertOpen(false)}
      />

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  )
}
