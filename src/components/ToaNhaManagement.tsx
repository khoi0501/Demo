import { useState, useEffect, useRef } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import {
  Plus,
  X,
  Edit2,
  Camera,
  Building,
  Building2,
  Loader2
} from 'lucide-react'
import { fetchThongTinToaNha, khoiTaoToaNhaApi, capNhatToaNhaApi, uploadAvatarApi } from '../services/api'
import Toast, { type ToastData } from './Toast'
import { can } from '../utils/permissionHelper'

// --- Schema ---
const formSchema = z.object({
  maToaNha: z.string().min(1, 'Mã tòa nhà là bắt buộc').max(30, 'Mã tòa nhà không được vượt quá 30 ký tự'),
  tenToaNha: z.string().min(1, 'Tên tòa nhà là bắt buộc').max(200, 'Tên tòa nhà không được vượt quá 200 ký tự'),
  diaChi: z.string().min(1, 'Địa chỉ là bắt buộc').max(300, 'Địa chỉ không được vượt quá 300 ký tự'),
  phuong: z.string().max(100, 'Phường không được vượt quá 100 ký tự').optional(),
  quan: z.string().max(100, 'Quận không được vượt quá 100 ký tự').optional(),
  tinhThanh: z.string().max(100, 'Tỉnh/Thành phố không được vượt quá 100 ký tự').optional(),
  tongSoTang: z.coerce.number().int().min(0, 'Tổng số tầng phải là số nguyên không âm').optional().nullable(),
  soTangHam: z.coerce.number().int().min(0, 'Số tầng hầm phải là số nguyên không âm').optional().nullable(),
  soHotline: z.string().max(20, 'Số hotline không được vượt quá 20 ký tự').optional(),
  anhDaiDien: z.string().max(500, 'Link ảnh đại diện quá dài').optional(),
  moTa: z.string().optional(),
  trangThaiHoatDong: z.boolean().optional(),
})

type FormData = z.infer<typeof formSchema>

// --- Helpers ---
// Chuẩn hóa giá trị số: null / undefined / '' / NaN -> undefined, ngược lại trả về number
const toOptionalNumber = (val: unknown): number | undefined => {
  if (val === null || val === undefined || val === '') return undefined
  const num = Number(val)
  return Number.isNaN(num) ? undefined : num
}

// --- Component ---
export default function ToaNhaManagement() {
  const [hasToaNha, setHasToaNha] = useState(false)
  const [toaNhaData, setToaNhaData] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  // Drawer state (cho trạng thái 2: đã có dữ liệu)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [drawerMode, setDrawerMode] = useState<'view' | 'edit'>('view')

  // Avatar state
  const [selectedAvatarFile, setSelectedAvatarFile] = useState<File | null>(null)
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Toast state
  const [toast, setToast] = useState<ToastData | null>(null)

  const showToast = (message: string, type: 'error' | 'success') => {
    setToast({ message, type })
    setTimeout(() => setToast(null), 3000)
  }

  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(formSchema) as any,
    defaultValues: {
      maToaNha: '',
      tenToaNha: '',
      diaChi: '',
      phuong: '',
      quan: '',
      tinhThanh: '',
      tongSoTang: null,
      soTangHam: null,
      soHotline: '',
      anhDaiDien: '',
      moTa: '',
      trangThaiHoatDong: true,
    }
  })

  const loadToaNha = async () => {
    try {
      setLoading(true)
      const res = await fetchThongTinToaNha()
      if (res.success && res.data) {
        if (res.data.daKhoiTao && res.data.data) {
          setHasToaNha(true)
          setToaNhaData(res.data.data)
        } else {
          setHasToaNha(false)
          setToaNhaData(null)
        }
      }
    } catch (error) {
      showToast('Lỗi khi tải thông tin tòa nhà', 'error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadToaNha()
  }, [])

  const openDrawer = (mode: 'view' | 'edit' = 'view') => {
    if (!toaNhaData) return
    setSelectedAvatarFile(null)
    setDrawerMode(mode)
    setAvatarPreview(toaNhaData.anhDaiDien || null)

    // Reset form với dữ liệu hiện tại
    const safeData = { ...toaNhaData }
    Object.keys(safeData).forEach(key => {
      if (safeData[key] === null) safeData[key] = ''
    })
    reset(safeData)
    setDrawerOpen(true)
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
    if (!validTypes.includes(file.type)) {
      showToast('Chỉ chấp nhận ảnh định dạng JPG, PNG, WEBP', 'error')
      return
    }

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
    return await uploadAvatarApi(file)
  }

  const handleKhoiTao = async (values: FormData) => {
    try {
      if (selectedAvatarFile) {
        values.anhDaiDien = await uploadAvatar(selectedAvatarFile)
      } else if (!avatarPreview) {
        values.anhDaiDien = undefined
      }

      const payload: any = {
        ...values,
        tongSoTang: toOptionalNumber(values.tongSoTang),
        soTangHam: toOptionalNumber(values.soTangHam),
        soHotline: values.soHotline || undefined,
        phuong: values.phuong || undefined,
        quan: values.quan || undefined,
        tinhThanh: values.tinhThanh || undefined,
        anhDaiDien: values.anhDaiDien || undefined,
        moTa: values.moTa || undefined,
      }

      const res = await khoiTaoToaNhaApi(payload)
      if (res.success) {
        showToast('Khởi tạo thông tin tòa nhà thành công', 'success')
        setHasToaNha(true)
        setToaNhaData(res.data)
        setDrawerOpen(false)
      } else {
        showToast(res?.message || 'Khởi tạo thất bại', 'error')
      }
    } catch (error: any) {
      console.error('Khoi tao error:', error)
      showToast(error?.message || 'Lỗi kết nối server', 'error')
    }
  }

  const handleCapNhat = async (values: FormData) => {
    try {
      if (selectedAvatarFile) {
        values.anhDaiDien = await uploadAvatar(selectedAvatarFile)
      } else if (!avatarPreview) {
        values.anhDaiDien = undefined
      }

      const payload: any = {
        ...values,
        tongSoTang: toOptionalNumber(values.tongSoTang),
        soTangHam: toOptionalNumber(values.soTangHam),
        soHotline: values.soHotline || undefined,
        phuong: values.phuong || undefined,
        quan: values.quan || undefined,
        tinhThanh: values.tinhThanh || undefined,
        anhDaiDien: values.anhDaiDien || undefined,
        moTa: values.moTa || undefined,
        trangThaiHoatDong: values.trangThaiHoatDong ?? true,
      }

      const res = await capNhatToaNhaApi(toaNhaData.id, payload)
      if (res.success) {
        showToast('Cập nhật thông tin tòa nhà thành công', 'success')
        setToaNhaData(res.data)
        setDrawerOpen(false)
      } else {
        showToast(res?.message || 'Cập nhật thất bại', 'error')
      }
    } catch (error: any) {
      console.error('Cap nhat error:', error)
      showToast(error?.message || 'Lỗi kết nối server', 'error')
    }
  }

  const onSubmit = (values: FormData) => {
    if (hasToaNha) {
      handleCapNhat(values)
    } else {
      handleKhoiTao(values)
    }
  }

  // Loading state
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="size-8 text-blue-600 animate-spin" />
      </div>
    )
  }

  // TRẠNG THÁI 1: CHƯA CÓ DỮ LIỆU TÒA NHÀ
  if (!hasToaNha) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[500px] px-6 text-center">
        <Building className="size-24 text-slate-300 mb-6" />
        <h2 className="text-2xl font-bold text-slate-900 mb-2">Chưa có thông tin tòa nhà</h2>
        <p className="text-slate-500 mb-8 max-w-md">
          Vui lòng khởi tạo thông tin tòa nhà để bắt đầu sử dụng hệ thống
        </p>
        <button
          onClick={() => {
            reset({
              maToaNha: '',
              tenToaNha: '',
              diaChi: '',
              phuong: '',
              quan: '',
              tinhThanh: '',
              tongSoTang: null,
              soTangHam: null,
              soHotline: '',
              anhDaiDien: '',
              moTa: '',
              trangThaiHoatDong: true,
            })
            setSelectedAvatarFile(null)
            setAvatarPreview(null)
            setDrawerOpen(true)
          }}
          className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-6 py-3 text-base font-semibold text-white shadow-sm hover:bg-blue-700 transition"
        >
          <Plus className="size-5" /> Khởi tạo thông tin tòa nhà
        </button>

        {/* Drawer Khởi tạo */}
        {drawerOpen && (
          <div className="fixed inset-0 z-50 overflow-hidden">
            <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm transition-opacity animate-in fade-in" onClick={() => setDrawerOpen(false)} />
            <div className="absolute inset-y-0 right-0 w-full max-w-3xl bg-white shadow-2xl animate-in slide-in-from-right duration-300 flex flex-col">
              <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
                <h3 className="text-lg font-semibold text-slate-900">Khởi tạo thông tin tòa nhà</h3>
                <button onClick={() => setDrawerOpen(false)} className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"><X className="size-5" /></button>
              </div>

              <form id="toanha-form" onSubmit={handleSubmit(onSubmit)} className="flex-1 overflow-y-auto px-6 py-5 flex flex-col gap-4">
                {/* Ảnh đại diện */}
                <div className="flex flex-col items-center justify-center py-2">
                  <p className="mb-3 text-xs font-medium text-slate-500 uppercase tracking-wide">Ảnh đại diện tòa nhà</p>
                  <div className="relative group">
                    <input
                      type="file"
                      accept="image/jpeg, image/png, image/webp"
                      className="hidden"
                      ref={fileInputRef}
                      onChange={handleFileChange}
                    />
                    <div
                      onClick={() => fileInputRef.current?.click()}
                      className={`relative flex size-28 cursor-pointer flex-col items-center justify-center overflow-hidden rounded-xl border-2 border-dashed transition-all duration-200 ${
                        avatarPreview
                          ? 'border-transparent'
                          : 'border-slate-300 hover:border-blue-500 bg-slate-50 hover:bg-blue-50'
                      }`}
                    >
                      {avatarPreview ? (
                        <>
                          <img src={avatarPreview} alt="Preview" className="size-full object-cover rounded-xl" />
                          <div className="absolute inset-0 flex flex-col items-center justify-center rounded-xl bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity">
                            <Camera className="size-5 text-white mb-0.5" />
                            <span className="text-[9px] font-medium text-white">Đổi ảnh</span>
                          </div>
                        </>
                      ) : (
                        <>
                          <Camera className="size-8 text-slate-400 group-hover:text-blue-500 mb-1 transition-colors" />
                          <span className="text-[10px] font-medium text-slate-500 group-hover:text-blue-600 transition-colors">Chọn ảnh</span>
                        </>
                      )}
                    </div>
                    {avatarPreview && (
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

                {/* Thông tin cơ bản */}
                <fieldset className="border border-slate-200 rounded-xl p-4 space-y-4">
                  <legend className="text-sm font-semibold text-slate-700 px-2">Thông tin cơ bản</legend>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="mb-1.5 block text-sm font-medium text-slate-700">Mã tòa nhà *</label>
                      <input {...register('maToaNha')} className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500" />
                      {errors.maToaNha && <p className="mt-1 text-xs text-red-600">{errors.maToaNha.message}</p>}
                    </div>
                    <div>
                      <label className="mb-1.5 block text-sm font-medium text-slate-700">Tên tòa nhà *</label>
                      <input {...register('tenToaNha')} className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500" />
                      {errors.tenToaNha && <p className="mt-1 text-xs text-red-600">{errors.tenToaNha.message}</p>}
                    </div>
                  </div>
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-slate-700">Địa chỉ *</label>
                    <input {...register('diaChi')} className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500" />
                    {errors.diaChi && <p className="mt-1 text-xs text-red-600">{errors.diaChi.message}</p>}
                  </div>
                </fieldset>

                {/* Địa chỉ chi tiết */}
                <fieldset className="border border-slate-200 rounded-xl p-4 space-y-4">
                  <legend className="text-sm font-semibold text-slate-700 px-2">Địa chỉ chi tiết</legend>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="mb-1.5 block text-sm font-medium text-slate-700">Phường/Xã</label>
                      <input {...register('phuong')} className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500" />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-sm font-medium text-slate-700">Quận/Huyện</label>
                      <input {...register('quan')} className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500" />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-sm font-medium text-slate-700">Tỉnh/Thành phố</label>
                      <input {...register('tinhThanh')} className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500" />
                    </div>
                  </div>
                </fieldset>

                {/* Thông tin xây dựng */}
                <fieldset className="border border-slate-200 rounded-xl p-4 space-y-4">
                  <legend className="text-sm font-semibold text-slate-700 px-2">Thông tin xây dựng</legend>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="mb-1.5 block text-sm font-medium text-slate-700">Tổng số tầng</label>
                      <input type="number" min="0" {...register('tongSoTang', { valueAsNumber: true })} className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500" />
                      {errors.tongSoTang && <p className="mt-1 text-xs text-red-600">{errors.tongSoTang.message}</p>}
                    </div>
                    <div>
                      <label className="mb-1.5 block text-sm font-medium text-slate-700">Số tầng hầm</label>
                      <input type="number" min="0" {...register('soTangHam', { valueAsNumber: true })} className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500" />
                      {errors.soTangHam && <p className="mt-1 text-xs text-red-600">{errors.soTangHam.message}</p>}
                    </div>
                    <div>
                      <label className="mb-1.5 block text-sm font-medium text-slate-700">Số hotline</label>
                      <input {...register('soHotline')} className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500" />
                      {errors.soHotline && <p className="mt-1 text-xs text-red-600">{errors.soHotline.message}</p>}
                    </div>
                  </div>
                </fieldset>

                {/* Mô tả */}
                <fieldset className="border border-slate-200 rounded-xl p-4 space-y-4">
                  <legend className="text-sm font-semibold text-slate-700 px-2">Mô tả</legend>
                  <div>
                    <textarea {...register('moTa')} rows={4} className="w-full rounded-lg border border-slate-200 p-3 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500" placeholder="Mô tả thêm về tòa nhà..." />
                  </div>
                </fieldset>
              </form>

              <div className="border-t border-slate-100 p-4 flex justify-end gap-3 bg-slate-50">
                <button type="button" onClick={() => setDrawerOpen(false)} className="px-4 py-2 rounded-lg border border-slate-200 text-sm font-medium text-slate-600 hover:bg-white transition">Hủy</button>
                <button type="submit" form="toanha-form" className="px-4 py-2 rounded-lg bg-blue-600 text-sm font-medium text-white shadow-sm hover:bg-blue-700 transition">Khởi tạo</button>
              </div>
            </div>
          </div>
        )}

        <Toast toast={toast} onClose={() => setToast(null)} />
      </div>
    )
  }

  // TRẠNG THÁI 2: ĐÃ CÓ DỮ LIỆU TÒA NHÀ
  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">Thông tin tòa nhà</h2>
          <p className="text-sm text-slate-500 mt-1">Quản lý thông tin chung của tòa nhà Skyline Residence.</p>
        </div>
        {can('CAN_HO.SUA') && (
          <button onClick={() => openDrawer('edit')} className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 transition">
            <Edit2 className="size-4" /> Chỉnh sửa
          </button>
        )}
      </div>

      {/* Hiển thị thông tin tòa nhà (Read-only view) */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-sm">
        {toaNhaData && (
          <div className="p-6 space-y-6">
            {/* Ảnh đại diện + Tên + Mã + Trạng thái */}
            <div className="flex flex-col md:flex-row gap-6 items-center md:items-start">
              <div className="relative size-32 shrink-0">
                {toaNhaData.anhDaiDien ? (
                  <img src={toaNhaData.anhDaiDien} alt={toaNhaData.tenToaNha} className="size-full object-cover rounded-xl border border-slate-200" />
                ) : (
                  <div className="size-full flex items-center justify-center rounded-xl bg-blue-100 border border-slate-200">
                    <Building2 className="size-12 text-blue-600" />
                  </div>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-3 flex-wrap mb-2">
                  <h3 className="text-xl font-bold text-slate-900">{toaNhaData.tenToaNha}</h3>
                  <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-medium whitespace-nowrap ${
                    toaNhaData.trangThaiHoatDong ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'
                  }`}>
                    {toaNhaData.trangThaiHoatDong ? 'Đang hoạt động' : 'Ngừng hoạt động'}
                  </span>
                </div>
                <p className="text-sm text-slate-500">Mã tòa nhà: <span className="font-medium text-slate-700">{toaNhaData.maToaNha}</span></p>
              </div>
            </div>

            <div className="border-t border-slate-200 pt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {/* Thông tin cơ bản */}
              <div className="space-y-3">
                <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">Thông tin cơ bản</p>
                <div className="space-y-2 text-sm text-slate-600">
                  <div className="flex justify-between"><span className="text-slate-400">Địa chỉ</span><span className="font-medium text-slate-900 truncate pr-2">{toaNhaData.diaChi}</span></div>
                  <div className="flex justify-between"><span className="text-slate-400">Phường/Xã</span><span className="font-medium text-slate-900">{toaNhaData.phuong || '-'}</span></div>
                  <div className="flex justify-between"><span className="text-slate-400">Quận/Huyện</span><span className="font-medium text-slate-900">{toaNhaData.quan || '-'}</span></div>
                  <div className="flex justify-between"><span className="text-slate-400">Tỉnh/Thành phố</span><span className="font-medium text-slate-900">{toaNhaData.tinhThanh || '-'}</span></div>
                </div>
              </div>

              {/* Thông tin xây dựng */}
              <div className="space-y-3">
                <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">Thông tin xây dựng</p>
                <div className="space-y-2 text-sm text-slate-600">
                  <div className="flex justify-between"><span className="text-slate-400">Tổng số tầng</span><span className="font-medium text-slate-900">{toaNhaData.tongSoTang ?? '-'}</span></div>
                  <div className="flex justify-between"><span className="text-slate-400">Số tầng hầm</span><span className="font-medium text-slate-900">{toaNhaData.soTangHam ?? '-'}</span></div>
                  <div className="flex justify-between"><span className="text-slate-400">Số hotline</span><span className="font-medium text-slate-900">{toaNhaData.soHotline || '-'}</span></div>
                </div>
              </div>

              {/* Ngày tạo/cập nhật */}
              <div className="space-y-3">
                <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">Thời gian</p>
                <div className="space-y-2 text-sm text-slate-600">
                  <div className="flex justify-between"><span className="text-slate-400">Ngày tạo</span><span className="font-medium text-slate-900">{new Date(toaNhaData.ngayTao).toLocaleDateString('vi-VN')}</span></div>
                  <div className="flex justify-between"><span className="text-slate-400">Cập nhật lần cuối</span><span className="font-medium text-slate-900">{toaNhaData.ngayCapNhat ? new Date(toaNhaData.ngayCapNhat).toLocaleDateString('vi-VN') : '-'}</span></div>
                </div>
              </div>
            </div>

            {/* Mô tả */}
            {toaNhaData.moTa && (
              <div className="border-t border-slate-200 pt-6">
                <p className="text-xs font-medium text-slate-500 uppercase tracking-wide mb-2">Mô tả</p>
                <p className="text-sm text-slate-600 whitespace-pre-wrap">{toaNhaData.moTa}</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Drawer Xem/Sửa */}
      {drawerOpen && toaNhaData && (
        <div className="fixed inset-0 z-50 overflow-hidden">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm transition-opacity animate-in fade-in" onClick={() => setDrawerOpen(false)} />
          <div className="absolute inset-y-0 right-0 w-full max-w-3xl bg-white shadow-2xl animate-in slide-in-from-right duration-300 flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <h3 className="text-lg font-semibold text-slate-900">
                {drawerMode === 'view' ? 'Xem thông tin tòa nhà' : 'Chỉnh sửa thông tin tòa nhà'}
              </h3>
              <button onClick={() => setDrawerOpen(false)} className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"><X className="size-5" /></button>
            </div>

            <form id="toanha-form" onSubmit={handleSubmit(onSubmit)} className="flex-1 overflow-y-auto px-6 py-5 flex flex-col gap-4">
              {/* Ảnh đại diện */}
              <div className="flex flex-col items-center justify-center py-2">
                <p className="mb-3 text-xs font-medium text-slate-500 uppercase tracking-wide">Ảnh đại diện tòa nhà</p>
                <div className="relative group">
                  <input
                    type="file"
                    accept="image/jpeg, image/png, image/webp"
                    className="hidden"
                    ref={fileInputRef}
                    onChange={handleFileChange}
                    disabled={drawerMode === 'view'}
                  />
                  <div
                    onClick={() => drawerMode !== 'view' && fileInputRef.current?.click()}
                    className={`relative flex size-28 cursor-pointer flex-col items-center justify-center overflow-hidden rounded-xl border-2 border-dashed transition-all duration-200 ${
                      avatarPreview
                        ? 'border-transparent'
                        : drawerMode === 'view'
                        ? 'border-slate-200 bg-slate-50 cursor-default'
                        : 'border-slate-300 hover:border-blue-500 bg-slate-50 hover:bg-blue-50'
                    }`}
                  >
                    {avatarPreview ? (
                      <>
                        <img src={avatarPreview} alt="Preview" className="size-full object-cover rounded-xl" />
                        {drawerMode !== 'view' && (
                          <>
                            <div className="absolute inset-0 flex flex-col items-center justify-center rounded-xl bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity">
                              <Camera className="size-5 text-white mb-0.5" />
                              <span className="text-[9px] font-medium text-white">Đổi ảnh</span>
                            </div>
                          </>
                        )}
                      </>
                    ) : (
                      <>
                        <Camera className="size-8 text-slate-400 group-hover:text-blue-500 mb-1 transition-colors" />
                        <span className="text-[10px] font-medium text-slate-500 group-hover:text-blue-600 transition-colors">Chọn ảnh</span>
                      </>
                    )}
                  </div>
                  {avatarPreview && drawerMode !== 'view' && (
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

              {/* Thông tin cơ bản */}
              <fieldset className="border border-slate-200 rounded-xl p-4 space-y-4">
                <legend className="text-sm font-semibold text-slate-700 px-2">Thông tin cơ bản</legend>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-slate-700">Mã tòa nhà *</label>
                    <input {...register('maToaNha')} disabled={drawerMode === 'view'} className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 disabled:bg-slate-50 disabled:cursor-not-allowed" />
                    {errors.maToaNha && <p className="mt-1 text-xs text-red-600">{errors.maToaNha.message}</p>}
                  </div>
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-slate-700">Tên tòa nhà *</label>
                    <input {...register('tenToaNha')} disabled={drawerMode === 'view'} className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 disabled:bg-slate-50 disabled:cursor-not-allowed" />
                    {errors.tenToaNha && <p className="mt-1 text-xs text-red-600">{errors.tenToaNha.message}</p>}
                  </div>
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">Địa chỉ *</label>
                  <input {...register('diaChi')} disabled={drawerMode === 'view'} className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 disabled:bg-slate-50 disabled:cursor-not-allowed" />
                  {errors.diaChi && <p className="mt-1 text-xs text-red-600">{errors.diaChi.message}</p>}
                </div>
              </fieldset>

              {/* Địa chỉ chi tiết */}
              <fieldset className="border border-slate-200 rounded-xl p-4 space-y-4">
                <legend className="text-sm font-semibold text-slate-700 px-2">Địa chỉ chi tiết</legend>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-slate-700">Phường/Xã</label>
                    <input {...register('phuong')} disabled={drawerMode === 'view'} className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 disabled:bg-slate-50 disabled:cursor-not-allowed" />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-slate-700">Quận/Huyện</label>
                    <input {...register('quan')} disabled={drawerMode === 'view'} className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 disabled:bg-slate-50 disabled:cursor-not-allowed" />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-slate-700">Tỉnh/Thành phố</label>
                    <input {...register('tinhThanh')} disabled={drawerMode === 'view'} className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 disabled:bg-slate-50 disabled:cursor-not-allowed" />
                  </div>
                </div>
              </fieldset>

              {/* Thông tin xây dựng */}
              <fieldset className="border border-slate-200 rounded-xl p-4 space-y-4">
                <legend className="text-sm font-semibold text-slate-700 px-2">Thông tin xây dựng</legend>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-slate-700">Tổng số tầng</label>
                    <input type="number" min="0" {...register('tongSoTang', { valueAsNumber: true })} disabled={drawerMode === 'view'} className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 disabled:bg-slate-50 disabled:cursor-not-allowed" />
                    {errors.tongSoTang && <p className="mt-1 text-xs text-red-600">{errors.tongSoTang.message}</p>}
                  </div>
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-slate-700">Số tầng hầm</label>
                    <input type="number" min="0" {...register('soTangHam', { valueAsNumber: true })} disabled={drawerMode === 'view'} className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 disabled:bg-slate-50 disabled:cursor-not-allowed" />
                    {errors.soTangHam && <p className="mt-1 text-xs text-red-600">{errors.soTangHam.message}</p>}
                  </div>
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-slate-700">Số hotline</label>
                    <input {...register('soHotline')} disabled={drawerMode === 'view'} className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 disabled:bg-slate-50 disabled:cursor-not-allowed" />
                    {errors.soHotline && <p className="mt-1 text-xs text-red-600">{errors.soHotline.message}</p>}
                  </div>
                </div>
              </fieldset>

              {/* Mô tả */}
              <fieldset className="border border-slate-200 rounded-xl p-4 space-y-4">
                <legend className="text-sm font-semibold text-slate-700 px-2">Mô tả</legend>
                <div>
                  <textarea {...register('moTa')} rows={4} disabled={drawerMode === 'view'} className="w-full rounded-lg border border-slate-200 p-3 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 disabled:bg-slate-50 disabled:cursor-not-allowed" placeholder="Mô tả thêm về tòa nhà..." />
                </div>
              </fieldset>

              {/* Trạng thái hoạt động (chỉ khi edit) */}
              {drawerMode === 'edit' && (
                <fieldset className="border border-slate-200 rounded-xl p-4 space-y-4">
                  <legend className="text-sm font-semibold text-slate-700 px-2">Trạng thái</legend>
                  <div className="flex items-center gap-4">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input type="checkbox" {...register('trangThaiHoatDong')} className="h-4 w-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500" />
                      <span className="text-sm font-medium text-slate-700">Tòa nhà đang hoạt động</span>
                    </label>
                  </div>
                </fieldset>
              )}
            </form>

            <div className="border-t border-slate-100 p-4 flex justify-end gap-3 bg-slate-50">
              {drawerMode === 'view' ? (
                <>
                  <button type="button" onClick={() => openDrawer('edit')} className="px-4 py-2 rounded-lg border border-slate-200 text-sm font-medium text-slate-600 hover:bg-white transition">Chỉnh sửa</button>
                  <button type="button" onClick={() => setDrawerOpen(false)} className="px-4 py-2 rounded-lg bg-blue-600 text-sm font-medium text-white shadow-sm hover:bg-blue-700 transition">Đóng</button>
                </>
              ) : (
                <>
                  <button type="button" onClick={() => setDrawerOpen(false)} className="px-4 py-2 rounded-lg border border-slate-200 text-sm font-medium text-slate-600 hover:bg-white transition">Hủy</button>
                  <button type="submit" form="toanha-form" className="px-4 py-2 rounded-lg bg-blue-600 text-sm font-medium text-white shadow-sm hover:bg-blue-700 transition">Lưu thay đổi</button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  )
}