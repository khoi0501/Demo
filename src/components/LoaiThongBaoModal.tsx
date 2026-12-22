import { useEffect, useState } from 'react'
import { X, Plus, Edit2, Trash2, Loader2, Check, Tags } from 'lucide-react'
import {
  fetchLoaiThongBaoQuanLy,
  taoLoaiThongBaoApi,
  capNhatLoaiThongBaoApi,
  xoaLoaiThongBaoApi,
} from '../services/api'
import SwalConfirm from './SwalConfirm'
import { escapeHtml } from '../utils/alert'

type Props = {
  onClose: () => void
  onChanged: () => void
  showToast: (message: string, type: 'error' | 'success') => void
}

const MAU_GOI_Y = ['#f97316', '#0ea5e9', '#10b981', '#ef4444', '#8b5cf6', '#eab308', '#ec4899', '#64748b']

const safeColor = (mau?: string | null) => (mau && /^#[0-9a-fA-F]{6}$/.test(mau) ? mau : '#f97316')

export default function LoaiThongBaoModal({ onClose, onChanged, showToast }: Props) {
  const [list, setList] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  // Form thêm / sửa
  const [editingId, setEditingId] = useState<number | null>(null)
  const [tenLoai, setTenLoai] = useState('')
  const [maMau, setMaMau] = useState('#f97316')
  const [hoatDong, setHoatDong] = useState(true)
  const [saving, setSaving] = useState(false)

  const [deleting, setDeleting] = useState<any>(null)

  const load = async () => {
    setLoading(true)
    try {
      const res = await fetchLoaiThongBaoQuanLy()
      if (res.success) setList(res.data)
      else showToast(res.message || 'Không tải được danh sách loại', 'error')
    } catch (error: any) {
      showToast(error?.message || 'Không tải được danh sách loại', 'error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const resetForm = () => {
    setEditingId(null)
    setTenLoai('')
    setMaMau('#f97316')
    setHoatDong(true)
  }

  const startEdit = (l: any) => {
    setEditingId(l.id)
    setTenLoai(l.tenLoai)
    setMaMau(safeColor(l.maMau))
    setHoatDong(l.trangThaiHoatDong)
  }

  const handleSave = async () => {
    const ten = tenLoai.trim()
    if (!ten) {
      showToast('Vui lòng nhập tên loại', 'error')
      return
    }
    setSaving(true)
    try {
      const payload = { tenLoai: ten, maMau, trangThaiHoatDong: hoatDong }
      const res = editingId ? await capNhatLoaiThongBaoApi(editingId, payload) : await taoLoaiThongBaoApi(payload)
      if (res.success) {
        showToast(editingId ? 'Cập nhật loại thành công' : 'Thêm loại thành công', 'success')
        resetForm()
        await load()
        onChanged()
      } else {
        showToast(res.message || 'Lưu thất bại', 'error')
      }
    } catch (error: any) {
      showToast(error?.message || 'Lỗi kết nối server', 'error')
    } finally {
      setSaving(false)
    }
  }

  const handleToggle = async (l: any) => {
    try {
      const res = await capNhatLoaiThongBaoApi(l.id, {
        tenLoai: l.tenLoai,
        maMau: safeColor(l.maMau),
        trangThaiHoatDong: !l.trangThaiHoatDong,
      })
      if (res.success) {
        await load()
        onChanged()
      } else {
        showToast(res.message || 'Thất bại', 'error')
      }
    } catch (error: any) {
      showToast(error?.message || 'Lỗi kết nối server', 'error')
    }
  }

  const confirmDelete = async () => {
    if (!deleting) return
    try {
      const res = await xoaLoaiThongBaoApi(deleting.id)
      if (res.success) {
        showToast('Xóa loại thành công', 'success')
        if (editingId === deleting.id) resetForm()
        await load()
        onChanged()
      } else {
        showToast(res.message || 'Thất bại', 'error')
      }
    } catch (error: any) {
      showToast(error?.message || 'Không xóa được loại', 'error')
    }
    setDeleting(null)
  }

  const inputClass =
    'h-10 w-full rounded-xl border border-orange-100 bg-white px-3 text-sm outline-none focus:border-orange-400 focus:ring-1 focus:ring-orange-400'

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center overflow-hidden p-4">
      <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative flex max-h-[90vh] w-full max-w-xl flex-col rounded-3xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-orange-100 px-6 py-4">
          <h3 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
            <Tags className="size-5 text-orange-500" /> Quản lý loại thông báo
          </h3>
          <button onClick={onClose} className="rounded-full p-1.5 text-slate-400 hover:bg-orange-50 hover:text-slate-700">
            <X className="size-5" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
          {/* Form */}
          <div className="rounded-2xl border border-orange-100 bg-orange-50/40 p-4">
            <p className="mb-3 text-sm font-semibold text-slate-700">{editingId ? 'Sửa loại thông báo' : 'Thêm loại mới'}</p>
            <div className="space-y-3">
              <input
                value={tenLoai}
                onChange={(e) => setTenLoai(e.target.value)}
                maxLength={100}
                placeholder="VD: Bảo trì & sửa chữa"
                className={inputClass}
              />
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-slate-500">Màu:</span>
                {MAU_GOI_Y.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMaMau(m)}
                    className={`flex size-7 items-center justify-center rounded-full border-2 ${maMau === m ? 'border-slate-900' : 'border-white shadow'}`}
                    style={{ backgroundColor: m }}
                    aria-label={`Chọn màu ${m}`}
                  >
                    {maMau === m && <Check className="size-3.5 text-white" />}
                  </button>
                ))}
                <input
                  type="color"
                  value={maMau}
                  onChange={(e) => setMaMau(e.target.value)}
                  className="size-7 cursor-pointer rounded-full border border-orange-100 bg-white p-0.5"
                  title="Chọn màu khác"
                />
              </div>
              <label className="flex cursor-pointer items-center gap-2">
                <input type="checkbox" checked={hoatDong} onChange={(e) => setHoatDong(e.target.checked)} className="size-4 accent-orange-500" />
                <span className="text-sm text-slate-700">Đang hoạt động (hiện trong danh sách chọn)</span>
              </label>
              <div className="flex justify-end gap-2">
                {editingId && (
                  <button type="button" onClick={resetForm} className="rounded-full border border-orange-100 bg-white px-4 py-2 text-sm font-medium text-slate-600 hover:bg-orange-50">
                    Hủy sửa
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-full bg-orange-500 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-orange-600 disabled:opacity-60"
                >
                  {saving ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />}
                  {editingId ? 'Lưu thay đổi' : 'Thêm loại'}
                </button>
              </div>
            </div>
          </div>

          {/* Danh sách */}
          {loading ? (
            <div className="flex min-h-[120px] items-center justify-center">
              <Loader2 className="size-6 animate-spin text-orange-500" />
            </div>
          ) : list.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-400">Chưa có loại thông báo nào</p>
          ) : (
            <div className="divide-y divide-orange-50 rounded-2xl border border-orange-100">
              {list.map((l) => (
                <div key={l.id} className="flex items-center gap-3 px-4 py-3">
                  <span className="size-3.5 shrink-0 rounded-full" style={{ backgroundColor: safeColor(l.maMau) }} />
                  <div className="min-w-0 flex-1">
                    <p className={`truncate text-sm font-medium ${l.trangThaiHoatDong ? 'text-slate-900' : 'text-slate-400 line-through'}`}>{l.tenLoai}</p>
                    <p className="text-xs text-slate-400">{l.soThongBao} thông báo</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggle(l)}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${l.trangThaiHoatDong ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}
                    title="Bật / tắt hoạt động"
                  >
                    {l.trangThaiHoatDong ? 'Hoạt động' : 'Đã tắt'}
                  </button>
                  <button onClick={() => startEdit(l)} className="rounded-full p-2 text-slate-400 hover:bg-orange-50 hover:text-orange-600" title="Sửa">
                    <Edit2 className="size-4" />
                  </button>
                  <button onClick={() => setDeleting(l)} className="rounded-full p-2 text-slate-400 hover:bg-red-50 hover:text-red-600" title="Xóa">
                    <Trash2 className="size-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex justify-end border-t border-orange-100 bg-orange-50/40 p-4">
          <button onClick={onClose} className="rounded-full border border-orange-100 bg-white px-5 py-2 text-sm font-medium text-slate-600 hover:bg-orange-50">
            Đóng
          </button>
        </div>
      </div>

      {/* Xác nhận xóa (SweetAlert2) */}
      <SwalConfirm
        open={!!deleting}
        title="Xóa loại thông báo?"
        html={
          `Xóa loại <b>${escapeHtml(deleting?.tenLoai)}</b>?` +
          (deleting?.soThongBao > 0
            ? '<br/>Loại này đang có thông báo sử dụng nên hệ thống sẽ không cho xóa, bạn có thể tắt hoạt động thay thế.'
            : '')
        }
        confirmText="Xóa"
        danger
        onConfirm={confirmDelete}
        onCancel={() => setDeleting(null)}
      />
    </div>
  )
}
