import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import {
  Search,
  Plus,
  Filter,
  X,
  Edit2,
  Trash2,
  Eye,
  Users,
} from 'lucide-react'
import {
  fetchDanhSachCanHo,
  fetchChiTietCanHo,
  createCanHoApi,
  updateCanHoApi,
  deleteCanHoApi,
} from '../services/api'
import Toast, { type ToastData } from './Toast'
import SwalConfirm from './SwalConfirm'
import { escapeHtml } from '../utils/alert'
import { can } from '../utils/permissionHelper'

// --- Helper: chuyển giá trị input sang số, rỗng/NaN -> undefined ---
const toNumberOrUndefined = (v: unknown) => {
  if (v === '' || v === null || v === undefined) return undefined
  const n = Number(v)
  return Number.isNaN(n) ? undefined : n
}

const optionalNumber = (min: number, message: string) =>
  z.preprocess(toNumberOrUndefined, z.number().min(min, message).optional())

// --- Schema ---
const formSchema = z.object({
  maCanHo: z.string().min(1, 'Mã căn hộ là bắt buộc'),
  // Bắt buộc: rỗng/không hợp lệ -> 0 để hiện thông báo min(1)
  soTang: z.preprocess(
    (v) => toNumberOrUndefined(v) ?? 0,
    z.number().min(1, 'Tầng phải là số nguyên dương')
  ),
  dienTich: optionalNumber(0.01, 'Diện tích phải lớn hơn 0'),
  phongNgu: optionalNumber(1, 'Phòng ngủ phải là số nguyên dương'),
  nhaVeSinh: optionalNumber(1, 'Nhà vệ sinh phải là số nguyên dương'),
  trangThai: z.string().optional(),
  ngayBanGiao: z.string().optional(),
  ghiChu: z.string().optional(),
})

type FormData = z.infer<typeof formSchema>

// Mapping trạng thái sang màu badge
const trangThaiConfig: Record<string, { label: string; className: string }> = {
  '0': { label: 'Trống', className: 'bg-slate-100 text-slate-600' },
  '1': { label: 'Đang ở', className: 'bg-emerald-50 text-emerald-700' },
  '2': { label: 'Cho thuê', className: 'bg-amber-50 text-amber-700' },
}

const trangThaiOptions = [
  { value: '0', label: 'Trống' },
  { value: '1', label: 'Đang ở' },
  { value: '2', label: 'Cho thuê' },
]

const loaiQuanHeLabels: Record<number, string> = {
  0: 'Chủ hộ',
  1: 'Người thuê',
  2: 'Thành viên',
}

const inputClass =
  'h-10 w-full rounded-xl border border-orange-100 bg-white px-3 text-sm outline-none focus:border-orange-400 focus:ring-1 focus:ring-orange-400 disabled:bg-slate-50 disabled:cursor-not-allowed'

// --- Component ---
export default function CanHoManagement() {
  const [data, setData] = useState<any[]>([])

  // Drawer state
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [editingCanHo, setEditingCanHo] = useState<any>(null)
  const [drawerMode, setDrawerMode] = useState<'view' | 'edit'>('edit')

  // Alert dialog state
  const [alertOpen, setAlertOpen] = useState(false)
  const [deletingCanHo, setDeletingCanHo] = useState<any>(null)

  // Toast state
  const [toast, setToast] = useState<ToastData | null>(null)

  const showToast = (message: string, type: 'error' | 'success') => {
    setToast({ message, type })
    setTimeout(() => setToast(null), 3000)
  }

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(formSchema) as any,
  })

  const loadData = async () => {
    try {
      const res = await fetchDanhSachCanHo(1, 10)
      console.log('fetchDanhSachCanHo response:', res)
      if (res.success) {
        setData(res.data.items)
      } else {
        console.error('API returned error:', res.message)
        showToast(res.message || 'Lỗi khi tải dữ liệu', 'error')
      }
    } catch (error: any) {
      console.error('fetchDanhSachCanHo error:', error)
      showToast(error?.message || 'Lỗi khi tải dữ liệu', 'error')
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const openDrawer = async (canHo?: any, mode: 'view' | 'edit' = 'edit') => {
    setDrawerMode(mode)

    // Thêm mới
    if (!canHo) {
      setEditingCanHo(null)
      reset({
        maCanHo: '',
        soTang: '',
        dienTich: '',
        phongNgu: '',
        nhaVeSinh: '',
        trangThai: '0',
        ngayBanGiao: '',
        ghiChu: '',
      } as any)
      setDrawerOpen(true)
      return
    }

    // Xem/Sửa: gọi API chi tiết để lấy kèm danh sách cư dân đang ở
    let chiTiet = canHo
    try {
      const res = await fetchChiTietCanHo(canHo.id)
      if (res.success && res.data) chiTiet = res.data
    } catch (error: any) {
      console.error('fetchChiTietCanHo error:', error)
      showToast(error?.message || 'Không tải được danh sách cư dân', 'error')
    }

    setEditingCanHo(chiTiet)
    // Chuyển null (từ DB) thành chuỗi rỗng để input hiển thị đúng
    reset({
      maCanHo: chiTiet.maCanHo ?? '',
      soTang: chiTiet.soTang ?? '',
      dienTich: chiTiet.dienTich ?? '',
      phongNgu: chiTiet.phongNgu ?? '',
      nhaVeSinh: chiTiet.nhaVeSinh ?? '',
      trangThai: chiTiet.trangThai != null ? String(chiTiet.trangThai) : '0',
      ngayBanGiao: chiTiet.ngayBanGiao ? String(chiTiet.ngayBanGiao).split('T')[0] : '',
      ghiChu: chiTiet.ghiChu ?? '',
    } as any)
    setDrawerOpen(true)
  }

  const onSubmit = async (values: FormData) => {
    try {
      // Làm sạch: giá trị rỗng -> undefined để backend không bị lỗi parse
      const payload: any = {
        maCanHo: values.maCanHo,
        soTang: values.soTang,
        dienTich: values.dienTich ?? undefined,
        phongNgu: values.phongNgu ?? undefined,
        nhaVeSinh: values.nhaVeSinh ?? undefined,
        trangThai: values.trangThai || '0',
        ngayBanGiao: values.ngayBanGiao ? values.ngayBanGiao : undefined,
        ghiChu: values.ghiChu || undefined,
      }
      console.log('Submitting payload:', payload)

      if (editingCanHo) {
        const res = await updateCanHoApi(editingCanHo.id, payload)
        console.log('updateCanHoApi response:', res)
        if (res && res.success) {
          showToast('Cập nhật thành công', 'success')
          loadData()
          setDrawerOpen(false)
        } else {
          console.error('Update failed:', res)
          showToast(res?.message || 'Cập nhật thất bại, kiểm tra lại dữ liệu', 'error')
        }
      } else {
        const res = await createCanHoApi(payload)
        console.log('createCanHoApi response:', res)
        if (res && res.success) {
          showToast('Thêm mới thành công', 'success')
          loadData()
          setDrawerOpen(false)
        } else {
          console.error('Create failed:', res)
          showToast(res?.message || 'Lỗi hệ thống', 'error')
        }
      }
    } catch (error: any) {
      console.error('Submit error:', error)
      showToast(error?.message || 'Lỗi kết nối server', 'error')
    }
  }

  const confirmDelete = async () => {
    if (!deletingCanHo) return
    try {
      const res = await deleteCanHoApi(deletingCanHo.id)
      console.log('deleteCanHoApi response:', res)
      if (res.success) {
        showToast('Xóa thành công', 'success')
        loadData()
      } else {
        console.error('Delete failed:', res)
        showToast(res.message || 'Lỗi hệ thống', 'error')
      }
    } catch (error) {
      console.error('Delete error:', error)
      showToast('Lỗi kết nối server', 'error')
    }
    setAlertOpen(false)
  }

  const isView = drawerMode === 'view'

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header & Actions */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900">Danh sách căn hộ</h2>
          <p className="text-sm text-slate-500 mt-1">Quản lý danh sách căn hộ trong tòa nhà.</p>
        </div>
        {can('CAN_HO.THEM') && (
          <button
            onClick={() => openDrawer()}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-orange-500 px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-orange-200 hover:bg-orange-600 transition"
          >
            <Plus className="size-4" /> Thêm căn hộ
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
          <input
            type="text"
            placeholder="Tìm theo mã căn hộ..."
            className="h-10 w-full rounded-full border border-orange-100 bg-white/80 pl-9 pr-4 text-sm outline-none focus:border-orange-400 focus:ring-1 focus:ring-orange-400 transition"
          />
        </div>
        <div className="relative">
          <select className="h-10 appearance-none rounded-full border border-orange-100 bg-white/80 pl-4 pr-10 text-sm outline-none focus:border-orange-400 focus:ring-1 focus:ring-orange-400 transition">
            <option value="">Tất cả trạng thái</option>
            <option value="0">Trống</option>
            <option value="1">Đang ở</option>
            <option value="2">Cho thuê</option>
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
                <th className="px-5 py-3 font-medium">Mã căn hộ</th>
                <th className="px-5 py-3 font-medium">Tầng</th>
                <th className="px-5 py-3 font-medium">Diện tích</th>
                <th className="px-5 py-3 font-medium">Phòng ngủ</th>
                <th className="px-5 py-3 font-medium">Nhà vệ sinh</th>
                <th className="px-5 py-3 font-medium">Trạng thái</th>
                <th className="px-5 py-3 font-medium">Số cư dân</th>
                <th className="px-5 py-3 font-medium">Ngày bàn giao</th>
                <th className="px-5 py-3 font-medium text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-orange-50">
              {data.map((canHo) => (
                <tr
                  key={canHo.id}
                  className="hover:bg-orange-50/40 transition cursor-pointer"
                  onClick={() => openDrawer(canHo, can('CAN_HO.SUA') ? 'edit' : 'view')}
                >
                  <td className="px-5 py-3">
                    <span className="font-semibold text-slate-900 whitespace-nowrap">{canHo.maCanHo}</span>
                  </td>
                  <td className="px-5 py-3">{canHo.soTang}</td>
                  <td className="px-5 py-3">{canHo.dienTich ? `${canHo.dienTich} m²` : '-'}</td>
                  <td className="px-5 py-3">{canHo.phongNgu ?? '-'}</td>
                  <td className="px-5 py-3">{canHo.nhaVeSinh ?? '-'}</td>
                  <td className="px-5 py-3">
                    {(() => {
                      const config = trangThaiConfig[canHo.trangThai?.toString()] || {
                        label: canHo.trangThai,
                        className: 'bg-slate-100 text-slate-600',
                      }
                      return (
                        <span
                          className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-medium whitespace-nowrap ${config.className}`}
                        >
                          {config.label}
                        </span>
                      )
                    })()}
                  </td>
                  <td className="px-5 py-3">
                    <span
                      className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-medium whitespace-nowrap ${
                        canHo.soCuDanDangO > 0 ? 'bg-orange-50 text-orange-700' : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {canHo.soCuDanDangO} cư dân
                    </span>
                  </td>
                  <td className="px-5 py-3 text-slate-500 whitespace-nowrap">
                    {canHo.ngayBanGiao ? new Date(canHo.ngayBanGiao).toLocaleDateString('vi-VN') : '-'}
                  </td>
                  <td className="px-5 py-3 text-right">
                    <div className="flex items-center justify-end gap-1" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={() => openDrawer(canHo, 'view')}
                        className="p-2 text-slate-400 hover:text-orange-600 hover:bg-orange-50 rounded-full transition"
                        title="Xem"
                      >
                        <Eye className="size-4" />
                      </button>
                      {can('CAN_HO.SUA') && (
                        <button
                          onClick={() => openDrawer(canHo, 'edit')}
                          className="p-2 text-slate-400 hover:text-orange-600 hover:bg-orange-50 rounded-full transition"
                          title="Sửa"
                        >
                          <Edit2 className="size-4" />
                        </button>
                      )}
                      {can('CAN_HO.XOA') && (
                        <button
                          onClick={() => {
                            setDeletingCanHo(canHo)
                            setAlertOpen(true)
                          }}
                          className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-full transition"
                          title="Xóa"
                        >
                          <Trash2 className="size-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex flex-col sm:flex-row items-center justify-between border-t border-orange-100 px-5 py-3 text-xs text-slate-500 gap-3">
          <span>Hiển thị 1-10 trong tổng số {data.length}</span>
          <div className="flex gap-1">
            <button className="px-3 py-1.5 border border-orange-100 rounded-full hover:bg-orange-50 disabled:opacity-50">
              Trước
            </button>
            <button className="px-3 py-1.5 border rounded-full bg-orange-50 text-orange-700 border-orange-200">
              1
            </button>
            <button className="px-3 py-1.5 border border-orange-100 rounded-full hover:bg-orange-50">2</button>
            <button className="px-3 py-1.5 border border-orange-100 rounded-full hover:bg-orange-50">Tiếp</button>
          </div>
        </div>
      </div>

      {/* Right Drawer (Sheet) */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 overflow-hidden">
          <div
            className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm transition-opacity animate-in fade-in"
            onClick={() => setDrawerOpen(false)}
          />
          <div className="absolute inset-y-0 right-0 w-full max-w-md bg-white shadow-2xl animate-in slide-in-from-right duration-300 flex flex-col">
            <div className="flex items-center justify-between border-b border-orange-100 px-6 py-4">
              <h3 className="text-lg font-semibold text-slate-900">
                {isView ? 'Xem thông tin căn hộ' : editingCanHo ? 'Sửa căn hộ' : 'Thêm căn hộ mới'}
              </h3>
              <button
                onClick={() => setDrawerOpen(false)}
                className="rounded-full p-1.5 text-slate-400 hover:bg-orange-50 hover:text-slate-700"
              >
                <X className="size-5" />
              </button>
            </div>

            <form
              id="canho-form"
              onSubmit={handleSubmit(onSubmit)}
              className="flex-1 overflow-y-auto px-6 py-5 flex flex-col gap-4"
            >
              {/* Mã căn hộ */}
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">Mã căn hộ *</label>
                <input
                  {...register('maCanHo')}
                  disabled={isView}
                  className={inputClass}
                  placeholder="VD: A-1201"
                />
                {errors.maCanHo && <p className="mt-1 text-xs text-red-600">{errors.maCanHo.message as string}</p>}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Tầng */}
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">Tầng *</label>
                  <input type="number" {...register('soTang')} disabled={isView} min="1" className={inputClass} />
                  {errors.soTang && <p className="mt-1 text-xs text-red-600">{errors.soTang.message as string}</p>}
                </div>

                {/* Diện tích */}
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">Diện tích (m²)</label>
                  <input
                    type="number"
                    step="0.01"
                    {...register('dienTich')}
                    disabled={isView}
                    min="0.01"
                    className={inputClass}
                  />
                  {errors.dienTich && (
                    <p className="mt-1 text-xs text-red-600">{errors.dienTich.message as string}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Phòng ngủ */}
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">Phòng ngủ</label>
                  <input type="number" {...register('phongNgu')} disabled={isView} min="1" className={inputClass} />
                  {errors.phongNgu && (
                    <p className="mt-1 text-xs text-red-600">{errors.phongNgu.message as string}</p>
                  )}
                </div>

                {/* Nhà vệ sinh */}
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">Nhà vệ sinh</label>
                  <input type="number" {...register('nhaVeSinh')} disabled={isView} min="1" className={inputClass} />
                  {errors.nhaVeSinh && (
                    <p className="mt-1 text-xs text-red-600">{errors.nhaVeSinh.message as string}</p>
                  )}
                </div>
              </div>

              {/* Trạng thái */}
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">Trạng thái</label>
                <select {...register('trangThai')} disabled={isView} className={inputClass}>
                  {trangThaiOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Ngày bàn giao */}
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">Ngày bàn giao</label>
                <input type="date" {...register('ngayBanGiao')} disabled={isView} className={inputClass} />
              </div>

              {/* Ghi chú */}
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">Ghi chú</label>
                <textarea
                  {...register('ghiChu')}
                  rows={3}
                  disabled={isView}
                  className="w-full rounded-xl border border-orange-100 bg-white p-3 text-sm outline-none focus:border-orange-400 focus:ring-1 focus:ring-orange-400 disabled:bg-slate-50 disabled:cursor-not-allowed"
                />
              </div>

              {/* Cư dân đang ở - chỉ hiện ở chế độ Xem */}
              {isView && editingCanHo && (
                <div className="border-t border-orange-100 pt-4">
                  <h4 className="text-sm font-semibold text-slate-700 mb-3">
                    Cư dân đang ở ({editingCanHo.danhSachCuDan?.length ?? 0})
                  </h4>
                  {editingCanHo.danhSachCuDan && editingCanHo.danhSachCuDan.length > 0 ? (
                    <div className="space-y-3">
                      {editingCanHo.danhSachCuDan.map((cuDan: any) => (
                        <div
                          key={cuDan.idNguoiDung}
                          className="flex items-center gap-3 p-3 rounded-2xl bg-orange-50/50 border border-orange-100"
                        >
                          {cuDan.anhDaiDien ? (
                            <img
                              src={cuDan.anhDaiDien}
                              alt={cuDan.hoVaTen}
                              className="size-10 shrink-0 rounded-full object-cover border border-slate-200"
                            />
                          ) : (
                            <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-orange-100 text-orange-700 font-bold text-xs uppercase">
                              {cuDan.hoVaTen?.split(' ').pop()?.[0]}
                            </div>
                          )}
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-slate-900 truncate">{cuDan.hoVaTen}</p>
                            <div className="flex items-center gap-2 mt-1">
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium bg-orange-100 text-orange-700">
                                {loaiQuanHeLabels[cuDan.loaiQuanHe] || `Loại ${cuDan.loaiQuanHe}`}
                              </span>
                              {cuDan.laNguoiDaiDien && (
                                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium bg-amber-50 text-amber-700">
                                  Đại diện
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-6 text-slate-500">
                      <Users className="mx-auto size-10 text-slate-300 mb-2" />
                      <p>Chưa có cư dân nào ở căn hộ này</p>
                    </div>
                  )}
                </div>
              )}
            </form>

            <div className="border-t border-orange-100 p-4 flex justify-end gap-3 bg-orange-50/40">
              {isView ? (
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className="px-5 py-2 rounded-full bg-orange-500 text-sm font-medium text-white shadow-sm hover:bg-orange-600 transition"
                >
                  Đóng
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setDrawerOpen(false)}
                    className="px-5 py-2 rounded-full border border-orange-100 bg-white text-sm font-medium text-slate-600 hover:bg-orange-50 transition"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    form="canho-form"
                    className="px-5 py-2 rounded-full bg-orange-500 text-sm font-medium text-white shadow-sm hover:bg-orange-600 transition"
                  >
                    {editingCanHo ? 'Lưu thay đổi' : 'Thêm mới'}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Xác nhận xóa (SweetAlert2) */}
      <SwalConfirm
        open={alertOpen && !!deletingCanHo}
        title="Xác nhận xóa?"
        html={`Bạn có chắc muốn xóa căn hộ <b>${escapeHtml(deletingCanHo?.maCanHo)}</b>?<br/>Hành động này không thể hoàn tác.`}
        confirmText="Xóa"
        danger
        onConfirm={confirmDelete}
        onCancel={() => setAlertOpen(false)}
      />

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  )
}
