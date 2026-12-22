import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import {
  Search,
  Plus,
  Edit2,
  Trash2,
  X,
  Loader2
} from 'lucide-react'
import { fetchDanhSachPhanLoaiNguoiDung, taoPhanLoaiNguoiDungApi, capNhatPhanLoaiNguoiDungApi, xoaPhanLoaiNguoiDungApi } from '../services/api'
import Toast, { type ToastData } from './Toast'
import SwalConfirm from './SwalConfirm'
import { escapeHtml } from '../utils/alert'
import { can } from '../utils/permissionHelper'

// --- Schema ---
const formSchema = z.object({
  tenPhanLoai: z.string().min(1, 'Tên phân loại là bắt buộc').max(100, 'Tên phân loại không được vượt quá 100 ký tự'),
})

type FormData = z.infer<typeof formSchema>

// --- Component ---
export default function PhanLoaiNguoiDungManagement() {
  const [data, setData] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [searchKeyword, setSearchKeyword] = useState('')

  // Drawer state
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<any>(null)

  // Alert dialog state
  const [alertOpen, setAlertOpen] = useState(false)
  const [deletingItem, setDeletingItem] = useState<any>(null)

  // Toast state
  const [toast, setToast] = useState<ToastData | null>(null)

  const showToast = (message: string, type: 'error' | 'success') => {
    setToast({ message, type })
    setTimeout(() => setToast(null), 3000)
  }

  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(formSchema) as any
  })

  const loadData = async () => {
    try {
      setLoading(true)
      const res = await fetchDanhSachPhanLoaiNguoiDung()
      if (res.success) {
        setData(res.data)
      }
    } catch (error) {
      showToast('Lỗi khi tải dữ liệu', 'error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const openDrawer = (item?: any) => {
    if (item) {
      setEditingItem(item)
      reset({ tenPhanLoai: item.tenPhanLoai })
    } else {
      setEditingItem(null)
      reset({ tenPhanLoai: '' })
    }
    setDrawerOpen(true)
  }

  const onSubmit = async (values: FormData) => {
    try {
      if (editingItem) {
        const res = await capNhatPhanLoaiNguoiDungApi(editingItem.id, values)
        if (res.success) {
          showToast('Cập nhật phân loại thành công', 'success')
          loadData()
          setDrawerOpen(false)
        } else {
          showToast(res?.message || 'Cập nhật thất bại', 'error')
        }
      } else {
        const res = await taoPhanLoaiNguoiDungApi(values)
        if (res.success) {
          showToast('Thêm phân loại thành công', 'success')
          loadData()
          setDrawerOpen(false)
        } else {
          showToast(res?.message || 'Thêm thất bại', 'error')
        }
      }
    } catch (error: any) {
      console.error('Error:', error)
      showToast(error?.message || 'Lỗi kết nối server', 'error')
    }
  }

  const confirmDelete = async () => {
    if (!deletingItem) return
    try {
      const res = await xoaPhanLoaiNguoiDungApi(deletingItem.id)
      if (res.success) {
        showToast('Xóa phân loại thành công', 'success')
        loadData()
      } else {
        showToast(res.message || 'Xóa thất bại', 'error')
      }
    } catch (error) {
      showToast('Lỗi kết nối server', 'error')
    }
    setAlertOpen(false)
  }

  const filteredData = data.filter(item =>
    item.tenPhanLoai.toLowerCase().includes(searchKeyword.toLowerCase())
  )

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
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">Phân loại người dùng</h2>
          <p className="text-sm text-slate-500 mt-1">Quản lý các nhóm phân loại cho nhân viên quản lý (Bảo vệ, Kỹ thuật, Kế toán...).</p>
        </div>
        {can('TAI_KHOAN.THEM') && (
          <button onClick={() => openDrawer()} className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 transition">
            <Plus className="size-4" /> Thêm phân loại
          </button>
        )}
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
        <input
          type="text"
          placeholder="Tìm theo tên phân loại..."
          value={searchKeyword}
          onChange={(e) => setSearchKeyword(e.target.value)}
          className="h-10 w-full rounded-lg border border-slate-200 pl-9 pr-4 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition"
        />
      </div>

      {/* Table */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-600">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-5 py-3 font-medium">Tên phân loại</th>
                <th className="px-5 py-3 font-medium text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredData.length === 0 ? (
                <tr>
                  <td colSpan={2} className="px-5 py-12 text-center text-slate-500">
                    {searchKeyword ? 'Không tìm thấy phân loại phù hợp' : 'Chưa có phân loại nào. Hãy thêm mới!'}
                  </td>
                </tr>
              ) : (
                filteredData.map(item => (
                  <tr key={item.id} className="hover:bg-slate-50 transition">
                    <td className="px-5 py-3 font-medium text-slate-900">{item.tenPhanLoai}</td>
                    <td className="px-5 py-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        {can('TAI_KHOAN.SUA') && (
                          <button onClick={() => openDrawer(item)} className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-md transition" title="Sửa">
                            <Edit2 className="size-4" />
                          </button>
                        )}
                        {can('TAI_KHOAN.XOA') && !['admin', 'ban quản lý', 'cư dân'].includes((item.tenPhanLoai || '').toLowerCase()) && (
                          <button
                            onClick={() => { setDeletingItem(item); setAlertOpen(true); }}
                            className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md transition"
                            title="Xóa"
                          >
                            <Trash2 className="size-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Right Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 overflow-hidden">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm transition-opacity animate-in fade-in" onClick={() => setDrawerOpen(false)} />
          <div className="absolute inset-y-0 right-0 w-full max-w-md bg-white shadow-2xl animate-in slide-in-from-right duration-300 flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <h3 className="text-lg font-semibold text-slate-900">
                {editingItem ? 'Sửa phân loại' : 'Thêm phân loại mới'}
              </h3>
              <button onClick={() => setDrawerOpen(false)} className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"><X className="size-5" /></button>
            </div>

            <form id="phanloai-form" onSubmit={handleSubmit(onSubmit)} className="flex-1 overflow-y-auto px-6 py-5 flex flex-col gap-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">Tên phân loại *</label>
                <input {...register('tenPhanLoai')} className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500" placeholder="VD: Nhân viên bảo vệ, Nhân viên kỹ thuật..." />
                {errors.tenPhanLoai && <p className="mt-1 text-xs text-red-600">{errors.tenPhanLoai.message}</p>}
              </div>
              <p className="text-xs text-slate-500">Tên phân loại sẽ hiển thị khi tạo/sửa tài khoản nhân viên BQL.</p>
            </form>

            <div className="border-t border-slate-100 p-4 flex justify-end gap-3 bg-slate-50">
              <button type="button" onClick={() => setDrawerOpen(false)} className="px-4 py-2 rounded-lg border border-slate-200 text-sm font-medium text-slate-600 hover:bg-white transition">Hủy</button>
              <button type="submit" form="phanloai-form" className="px-4 py-2 rounded-lg bg-blue-600 text-sm font-medium text-white shadow-sm hover:bg-blue-700 transition">
                {editingItem ? 'Lưu thay đổi' : 'Thêm mới'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Xác nhận xóa (SweetAlert2) */}
      <SwalConfirm
        open={alertOpen && !!deletingItem}
        title="Xác nhận xóa?"
        html={`Bạn có chắc muốn xóa <b>"${escapeHtml(deletingItem?.tenPhanLoai)}"</b>?`}
        confirmText="Xóa"
        danger
        onConfirm={confirmDelete}
        onCancel={() => setAlertOpen(false)}
      />

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  )
}
