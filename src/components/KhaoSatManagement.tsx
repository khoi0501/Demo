import { useState, useEffect } from 'react'
import {
  Plus, Search, Eye, Trash2, BarChart2,
  PlayCircle, PauseCircle, ClipboardList,
  ChevronDown, ChevronUp, X, GripVertical, CheckSquare,
  Circle, AlignLeft, Star
} from 'lucide-react'
import Toast, { type ToastData } from './Toast'
import SwalConfirm from './SwalConfirm'
import { escapeHtml } from '../utils/alert'
import { can } from '../utils/permissionHelper'
import {
  adminGetDanhSachKhaoSat, adminGetChiTietKhaoSat, adminTaoKhaoSat,
  adminCapNhatKhaoSat, adminDoiTrangThai, adminXoaKhaoSat, adminGetKetQua
} from '../services/khaoSatApi'

// ─── Constants ───────────────────────────────────────────────
const TRANG_THAI_LABEL: Record<number, { label: string; color: string }> = {
  0: { label: 'Nháp', color: 'bg-slate-100 text-slate-600' },
  1: { label: 'Đang mở', color: 'bg-green-100 text-green-700' },
  2: { label: 'Đã đóng', color: 'bg-red-100 text-red-600' },
}

const LOAI_CAU_HOI: Record<number, { label: string; icon: React.ReactNode }> = {
  1: { label: 'Tự luận', icon: <AlignLeft className="size-4" /> },
  2: { label: 'Một lựa chọn', icon: <Circle className="size-4" /> },
  3: { label: 'Nhiều lựa chọn', icon: <CheckSquare className="size-4" /> },
  4: { label: 'Thang điểm (1-5)', icon: <Star className="size-4" /> },
}

// ─── Types ────────────────────────────────────────────────────
interface LuaChon { id?: number; noiDungLuaChon: string; thuTuHienThi: number }
interface CauHoi {
  id?: number; noiDungCauHoi: string; loaiCauHoi: number;
  batBuocTraLoi: boolean; thuTuHienThi: number; luaChons: LuaChon[]
}
interface KhaoSatForm {
  tieuDe: string; moTa: string; ngayBatDau: string; ngayKetThuc: string;
  khaoSatAnDanh: boolean; cauHois: CauHoi[]
}

const emptyForm = (): KhaoSatForm => ({
  tieuDe: '', moTa: '', ngayBatDau: '', ngayKetThuc: '',
  khaoSatAnDanh: false, cauHois: []
})

const emptyCauHoi = (idx: number): CauHoi => ({
  noiDungCauHoi: '', loaiCauHoi: 2, batBuocTraLoi: true, thuTuHienThi: idx + 1,
  luaChons: [{ noiDungLuaChon: '', thuTuHienThi: 1 }]
})

// ─── KetQua Modal ─────────────────────────────────────────────
function KetQuaModal({ id, onClose }: { id: number; onClose: () => void }) {
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    adminGetKetQua(id).then(r => { if (r.success) setData(r.data) }).finally(() => setLoading(false))
  }, [id])

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
      <div className="relative w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-2xl bg-white shadow-2xl">
        <div className="sticky top-0 flex items-center justify-between border-b bg-white px-6 py-4 z-10">
          <div><h2 className="font-semibold text-slate-900">Kết quả khảo sát</h2>
            {data && <p className="text-sm text-slate-500 mt-0.5">Tổng {data.tongSoLuot} lượt tham gia</p>}
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400"><X className="size-5" /></button>
        </div>
        <div className="p-6 space-y-6">
          {loading && <p className="text-center text-slate-500 py-10">Đang tải...</p>}
          {!loading && !data && <p className="text-center text-slate-500 py-10">Không có dữ liệu</p>}
          {data?.ketQuaCauHois?.map((ch: any, i: number) => (
            <div key={ch.idCauHoi} className="rounded-xl border border-slate-100 p-4">
              <p className="font-medium text-slate-900 mb-3">
                <span className="text-orange-500 mr-2">{i + 1}.</span>{ch.noiDungCauHoi}
                <span className="ml-2 text-xs text-slate-400">({ch.tongSoTraLoi} trả lời)</span>
              </p>
              {/* Thang điểm */}
              {ch.loaiCauHoi === 4 && (
                <div className="flex items-center gap-3">
                  <span className="text-2xl font-bold text-orange-500">{ch.diemTrungBinh?.toFixed(1)}</span>
                  <div className="flex gap-0.5">{[1,2,3,4,5].map(s => (
                    <Star key={s} className={`size-5 ${s <= Math.round(ch.diemTrungBinh) ? 'fill-orange-400 text-orange-400' : 'text-slate-200'}`} />
                  ))}</div>
                  <span className="text-sm text-slate-500">/ 5 điểm</span>
                </div>
              )}
              {/* Tự luận */}
              {ch.loaiCauHoi === 1 && (
                <div className="space-y-1.5 max-h-40 overflow-y-auto">
                  {ch.dsTraLoiTuLuan?.map((t: string, j: number) => (
                    <p key={j} className="text-sm bg-slate-50 rounded-lg px-3 py-2 text-slate-700">"{t}"</p>
                  ))}
                </div>
              )}
              {/* Lựa chọn */}
              {(ch.loaiCauHoi === 2 || ch.loaiCauHoi === 3) && (
                <div className="space-y-2">
                  {ch.ketQuaLuaChons?.map((lc: any) => (
                    <div key={lc.idLuaChon}>
                      <div className="flex justify-between text-sm mb-1">
                        <span className="text-slate-700">{lc.noiDungLuaChon}</span>
                        <span className="font-medium text-slate-900">{lc.soLuotChon} ({lc.tiLePhanTram.toFixed(1)}%)</span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                        <div className="h-full bg-orange-400 rounded-full transition-all" style={{ width: `${lc.tiLePhanTram}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

// ─── CauHoi Editor ────────────────────────────────────────────
function CauHoiEditor({ cauHoi, index, onChange, onRemove }: {
  cauHoi: CauHoi; index: number; onChange: (c: CauHoi) => void; onRemove: () => void
}) {
  const [open, setOpen] = useState(true)
  const needsChoices = cauHoi.loaiCauHoi === 2 || cauHoi.loaiCauHoi === 3

  const update = (patch: Partial<CauHoi>) => onChange({ ...cauHoi, ...patch })

  const addChoice = () => update({ luaChons: [...cauHoi.luaChons, { noiDungLuaChon: '', thuTuHienThi: cauHoi.luaChons.length + 1 }] })
  const removeChoice = (i: number) => update({ luaChons: cauHoi.luaChons.filter((_, j) => j !== i) })
  const updateChoice = (i: number, val: string) => update({ luaChons: cauHoi.luaChons.map((l, j) => j === i ? { ...l, noiDungLuaChon: val } : l) })

  return (
    <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
      <div className="flex items-center gap-2 px-4 py-3 bg-slate-50 cursor-pointer select-none" onClick={() => setOpen(o => !o)}>
        <GripVertical className="size-4 text-slate-300 shrink-0" />
        <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-orange-100 text-xs font-bold text-orange-600">{index + 1}</span>
        <p className="flex-1 truncate text-sm font-medium text-slate-800">{cauHoi.noiDungCauHoi || 'Câu hỏi chưa đặt tên'}</p>
        <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium ${cauHoi.batBuocTraLoi ? 'bg-red-50 text-red-600' : 'bg-slate-100 text-slate-500'}`}>
          {cauHoi.batBuocTraLoi ? 'Bắt buộc' : 'Không bắt buộc'}
        </span>
        <button onClick={(e) => { e.stopPropagation(); onRemove() }} className="p-1 text-slate-400 hover:text-red-500 rounded"><Trash2 className="size-4" /></button>
        {open ? <ChevronUp className="size-4 text-slate-400 shrink-0" /> : <ChevronDown className="size-4 text-slate-400 shrink-0" />}
      </div>

      {open && (
        <div className="p-4 space-y-3">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Nội dung câu hỏi *</label>
            <textarea value={cauHoi.noiDungCauHoi} onChange={e => update({ noiDungCauHoi: e.target.value })}
              rows={2} placeholder="Nhập câu hỏi..."
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-orange-400 resize-none" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Loại câu hỏi</label>
              <select value={cauHoi.loaiCauHoi} onChange={e => update({ loaiCauHoi: +e.target.value, luaChons: +e.target.value <= 1 || +e.target.value === 4 ? [] : cauHoi.luaChons.length ? cauHoi.luaChons : [{ noiDungLuaChon: '', thuTuHienThi: 1 }] })}
                className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none focus:border-orange-400">
                {Object.entries(LOAI_CAU_HOI).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
              </select>
            </div>
            <div className="flex items-end">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={cauHoi.batBuocTraLoi} onChange={e => update({ batBuocTraLoi: e.target.checked })}
                  className="rounded border-slate-300 text-orange-500 focus:ring-orange-400" />
                <span className="text-sm text-slate-700">Bắt buộc trả lời</span>
              </label>
            </div>
          </div>

          {needsChoices && (
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">Các lựa chọn</label>
              <div className="space-y-1.5">
                {cauHoi.luaChons.map((lc, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <span className="text-xs text-slate-400 w-4 text-right">{i + 1}.</span>
                    <input value={lc.noiDungLuaChon} onChange={e => updateChoice(i, e.target.value)}
                      placeholder={`Lựa chọn ${i + 1}`}
                      className="flex-1 h-8 rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-orange-400" />
                    <button onClick={() => removeChoice(i)} disabled={cauHoi.luaChons.length <= 1}
                      className="p-1 text-slate-300 hover:text-red-500 disabled:opacity-30 rounded"><X className="size-3.5" /></button>
                  </div>
                ))}
              </div>
              <button onClick={addChoice} className="mt-2 text-sm text-orange-500 hover:text-orange-600 font-medium">+ Thêm lựa chọn</button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

// ─── Form Drawer ──────────────────────────────────────────────
function KhaoSatDrawer({ editingId, onClose, onSaved }: {
  editingId: number | null; onClose: () => void; onSaved: () => void
}) {
  const [form, setForm] = useState<KhaoSatForm>(emptyForm())
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState<ToastData | null>(null)
  const showToast = (message: string, type: 'success' | 'error') => { setToast({ message, type }); setTimeout(() => setToast(null), 3000) }

  useEffect(() => {
    if (!editingId) return
    setLoading(true)
    adminGetChiTietKhaoSat(editingId).then(r => {
      if (r.success) {
        const d = r.data
        setForm({
          tieuDe: d.tieuDe || '', moTa: d.moTa || '',
          ngayBatDau: d.ngayBatDau ? d.ngayBatDau.substring(0, 16) : '',
          ngayKetThuc: d.ngayKetThuc ? d.ngayKetThuc.substring(0, 16) : '',
          khaoSatAnDanh: d.khaoSatAnDanh || false,
          cauHois: (d.cauHois || []).map((ch: any) => ({
            id: ch.id, noiDungCauHoi: ch.noiDungCauHoi, loaiCauHoi: ch.loaiCauHoi,
            batBuocTraLoi: ch.batBuocTraLoi, thuTuHienThi: ch.thuTuHienThi,
            luaChons: ch.luaChons || []
          }))
        })
      }
    }).finally(() => setLoading(false))
  }, [editingId])

  const updateCH = (i: number, ch: CauHoi) => {
    const arr = [...form.cauHois]; arr[i] = ch; setForm(f => ({ ...f, cauHois: arr }))
  }
  const removeCH = (i: number) => setForm(f => ({ ...f, cauHois: f.cauHois.filter((_, j) => j !== i) }))
  const addCH = () => setForm(f => ({ ...f, cauHois: [...f.cauHois, emptyCauHoi(f.cauHois.length)] }))

  const handleSave = async () => {
    if (!form.tieuDe.trim()) return showToast('Vui lòng nhập tiêu đề khảo sát', 'error')
    if (form.cauHois.length === 0) return showToast('Khảo sát phải có ít nhất 1 câu hỏi', 'error')
    if (form.cauHois.some(ch => !ch.noiDungCauHoi.trim())) return showToast('Tất cả câu hỏi phải có nội dung', 'error')

    setSaving(true)
    const payload = {
      ...form,
      ngayBatDau: form.ngayBatDau || null,
      ngayKetThuc: form.ngayKetThuc || null,
      cauHois: form.cauHois.map((ch, i) => ({
        ...ch, thuTuHienThi: i + 1,
        luaChons: ch.luaChons.filter(l => l.noiDungLuaChon.trim()).map((l, j) => ({ ...l, thuTuHienThi: j + 1 }))
      }))
    }

    try {
      const res = editingId ? await adminCapNhatKhaoSat(editingId, payload) : await adminTaoKhaoSat(payload)
      if (res.success) { showToast(editingId ? 'Đã cập nhật khảo sát' : 'Đã tạo khảo sát mới', 'success'); setTimeout(() => { onClose(); onSaved() }, 600) }
      else showToast(res.message || 'Có lỗi xảy ra', 'error')
    } catch { showToast('Không thể kết nối server', 'error') }
    finally { setSaving(false) }
  }

  return (
    <>
      <div className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-sm" onClick={onClose} />
      <div className="fixed inset-y-0 right-0 z-50 flex w-full max-w-xl flex-col bg-white shadow-2xl animate-in slide-in-from-right duration-300">
        <div className="flex items-center justify-between border-b px-6 py-4">
          <h2 className="font-semibold text-slate-900">{editingId ? 'Chỉnh sửa khảo sát' : 'Tạo khảo sát mới'}</h2>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400"><X className="size-5" /></button>
        </div>

        {loading ? (
          <div className="flex flex-1 items-center justify-center text-slate-400">Đang tải...</div>
        ) : (
          <div className="flex-1 overflow-y-auto p-6 space-y-5">
            {/* Thông tin chung */}
            <div className="rounded-xl border border-slate-100 bg-slate-50 p-4 space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Thông tin chung</p>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Tiêu đề *</label>
                <input value={form.tieuDe} onChange={e => setForm(f => ({ ...f, tieuDe: e.target.value }))}
                  placeholder="Nhập tiêu đề khảo sát..."
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-orange-400" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Mô tả</label>
                <textarea value={form.moTa} onChange={e => setForm(f => ({ ...f, moTa: e.target.value }))}
                  rows={2} placeholder="Mô tả ngắn về khảo sát..."
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-orange-400 resize-none" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Ngày bắt đầu</label>
                  <input type="datetime-local" value={form.ngayBatDau} onChange={e => setForm(f => ({ ...f, ngayBatDau: e.target.value }))}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-orange-400" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Ngày kết thúc</label>
                  <input type="datetime-local" value={form.ngayKetThuc} onChange={e => setForm(f => ({ ...f, ngayKetThuc: e.target.value }))}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-orange-400" />
                </div>
              </div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={form.khaoSatAnDanh} onChange={e => setForm(f => ({ ...f, khaoSatAnDanh: e.target.checked }))}
                  className="rounded border-slate-300 text-orange-500 focus:ring-orange-400" />
                <span className="text-sm text-slate-700">Khảo sát ẩn danh (không lưu tên người trả lời)</span>
              </label>
            </div>

            {/* Câu hỏi */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <p className="text-sm font-semibold text-slate-800">Danh sách câu hỏi <span className="ml-1 rounded-full bg-orange-100 px-2 py-0.5 text-xs font-medium text-orange-600">{form.cauHois.length}</span></p>
              </div>
              <div className="space-y-3">
                {form.cauHois.map((ch, i) => (
                  <CauHoiEditor key={i} index={i} cauHoi={ch} onChange={c => updateCH(i, c)} onRemove={() => removeCH(i)} />
                ))}
              </div>
              <button onClick={addCH} className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-orange-200 py-3 text-sm font-medium text-orange-500 hover:border-orange-400 hover:bg-orange-50 transition">
                <Plus className="size-4" /> Thêm câu hỏi
              </button>
            </div>
          </div>
        )}

        <div className="border-t bg-slate-50 px-6 py-4 flex justify-end gap-3">
          <button onClick={onClose} className="px-4 py-2 rounded-lg border border-slate-200 text-sm font-medium text-slate-600 hover:bg-white transition">Hủy</button>
          <button onClick={handleSave} disabled={saving}
            className="px-5 py-2 rounded-lg bg-orange-500 text-sm font-semibold text-white hover:bg-orange-600 disabled:opacity-60 transition">
            {saving ? 'Đang lưu...' : (editingId ? 'Cập nhật' : 'Tạo khảo sát')}
          </button>
        </div>
      </div>
      <Toast toast={toast} onClose={() => setToast(null)} />
    </>
  )
}

// ─── Main Component ───────────────────────────────────────────
export default function KhaoSatManagement() {
  const [data, setData] = useState<any[]>([])
  const [totalRecords, setTotalRecords] = useState(0)
  const [page, setPage] = useState(1)
  const PAGE_SIZE = 10
  const [keyword, setKeyword] = useState('')
  const [filterTT, setFilterTT] = useState('')
  const [loading, setLoading] = useState(false)

  const [drawerOpen, setDrawerOpen] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [ketQuaId, setKetQuaId] = useState<number | null>(null)

  const [alertItem, setAlertItem] = useState<{ id: number; email?: string } | null>(null)
  const [alertAction, setAlertAction] = useState<'delete' | 'open' | 'close'>('delete')

  const [toast, setToast] = useState<ToastData | null>(null)
  const showToast = (message: string, type: 'success' | 'error') => { setToast({ message, type }); setTimeout(() => setToast(null), 3500) }

  const load = async () => {
    setLoading(true)
    try {
      const res = await adminGetDanhSachKhaoSat(page, PAGE_SIZE, filterTT)
      if (res.success) { setData(res.data.danhSach || []); setTotalRecords(res.data.tongSo || 0) }
    } catch { showToast('Lỗi tải dữ liệu', 'error') }
    finally { setLoading(false) }
  }

  useEffect(() => { load() }, [page, filterTT])

  const filtered = keyword ? data.filter(d => d.tieuDe?.toLowerCase().includes(keyword.toLowerCase())) : data

  const handleDoiTrangThai = async (id: number, newTT: number) => {
    const res = await adminDoiTrangThai(id, newTT)
    if (res.success) { showToast(newTT === 1 ? 'Đã mở khảo sát' : 'Đã đóng khảo sát', 'success'); load() }
    else showToast(res.message || 'Có lỗi xảy ra', 'error')
    setAlertItem(null)
  }

  const handleXoa = async (id: number) => {
    const res = await adminXoaKhaoSat(id)
    if (res.success) { showToast('Đã xóa khảo sát', 'success'); load() }
    else showToast(res.message || 'Có lỗi xảy ra', 'error')
    setAlertItem(null)
  }

  const totalPages = Math.ceil(totalRecords / PAGE_SIZE)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">Quản lý khảo sát</h2>
          <p className="text-sm text-slate-500 mt-1">Tạo và quản lý các khảo sát dành cho cư dân.</p>
        </div>
        {can('KHAO_SAT.THEM') && (
          <button onClick={() => { setEditingId(null); setDrawerOpen(true) }}
            className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-orange-600 transition">
            <Plus className="size-4" /> Tạo khảo sát mới
          </button>
        )}
      </div>

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
          <input value={keyword} onChange={e => setKeyword(e.target.value)}
            placeholder="Tìm theo tiêu đề..."
            className="h-10 w-full rounded-lg border border-slate-200 pl-9 pr-4 text-sm outline-none focus:border-orange-400 focus:ring-1 focus:ring-orange-200" />
        </div>
        <select value={filterTT} onChange={e => { setFilterTT(e.target.value); setPage(1) }}
          className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none focus:border-orange-400">
          <option value="">Tất cả trạng thái</option>
          <option value="0">Nháp</option>
          <option value="1">Đang mở</option>
          <option value="2">Đã đóng</option>
        </select>
      </div>

      {/* Table */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 text-xs uppercase tracking-wide">
              <tr>
                <th className="px-5 py-3 font-medium">Tiêu đề</th>
                <th className="px-5 py-3 font-medium text-center">Câu hỏi</th>
                <th className="px-5 py-3 font-medium text-center">Lượt tham gia</th>
                <th className="px-5 py-3 font-medium">Thời gian</th>
                <th className="px-5 py-3 font-medium text-center">Trạng thái</th>
                <th className="px-5 py-3 font-medium text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading && (
                <tr><td colSpan={6} className="py-16 text-center text-slate-400">Đang tải dữ liệu...</td></tr>
              )}
              {!loading && filtered.length === 0 && (
                <tr><td colSpan={6} className="py-16 text-center">
                  <ClipboardList className="mx-auto size-10 text-slate-200 mb-2" />
                  <p className="text-slate-400">Chưa có khảo sát nào</p>
                </td></tr>
              )}
              {!loading && filtered.map(ks => {
                const tt = TRANG_THAI_LABEL[ks.trangThai] ?? TRANG_THAI_LABEL[0]
                return (
                  <tr key={ks.id} className="hover:bg-orange-50/30 transition-colors">
                    <td className="px-5 py-4">
                      <p className="font-medium text-slate-900">{ks.tieuDe}</p>
                      {ks.moTa && <p className="text-xs text-slate-400 mt-0.5 line-clamp-1">{ks.moTa}</p>}
                      {ks.khaoSatAnDanh && <span className="mt-1 inline-block text-[10px] font-medium rounded-full bg-blue-50 text-blue-600 px-2 py-0.5">Ẩn danh</span>}
                    </td>
                    <td className="px-5 py-4 text-center font-medium text-slate-700">{ks.soCauHoi ?? '-'}</td>
                    <td className="px-5 py-4 text-center font-medium text-slate-700">{ks.soLuotThamGia ?? 0}</td>
                    <td className="px-5 py-4 text-slate-500 text-xs">
                      {ks.ngayBatDau ? new Date(ks.ngayBatDau).toLocaleDateString('vi-VN') : '—'}
                      {ks.ngayKetThuc ? ` → ${new Date(ks.ngayKetThuc).toLocaleDateString('vi-VN')}` : ''}
                    </td>
                    <td className="px-5 py-4 text-center">
                      <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ${tt.color}`}>{tt.label}</span>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        {ks.trangThai === 0 && can('KHAO_SAT.DONG_MO') && (
                          <button onClick={() => { setAlertItem({ id: ks.id, email: ks.tieuDe }); setAlertAction('open') }}
                            title="Mở khảo sát" className="p-2 text-slate-400 hover:text-green-600 hover:bg-green-50 rounded-lg transition">
                            <PlayCircle className="size-4" />
                          </button>
                        )}
                        {ks.trangThai === 1 && can('KHAO_SAT.DONG_MO') && (
                          <button onClick={() => { setAlertItem({ id: ks.id, email: ks.tieuDe }); setAlertAction('close') }}
                            title="Đóng khảo sát" className="p-2 text-slate-400 hover:text-orange-600 hover:bg-orange-50 rounded-lg transition">
                            <PauseCircle className="size-4" />
                          </button>
                        )}
                        {ks.trangThai !== 0 && (
                          <button onClick={() => setKetQuaId(ks.id)} title="Xem kết quả"
                            className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition">
                            <BarChart2 className="size-4" />
                          </button>
                        )}
                        {ks.trangThai === 0 && can('KHAO_SAT.SUA') && (
                          <button onClick={() => { setEditingId(ks.id); setDrawerOpen(true) }} title="Chỉnh sửa"
                            className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition">
                            <Eye className="size-4" />
                          </button>
                        )}
                        {ks.trangThai === 0 && can('KHAO_SAT.XOA') && (
                          <button onClick={() => { setAlertItem({ id: ks.id, email: ks.tieuDe }); setAlertAction('delete') }}
                            title="Xóa" className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition">
                            <Trash2 className="size-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3">
            <p className="text-sm text-slate-500">Hiển thị {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, totalRecords)} trong {totalRecords}</p>
            <div className="flex gap-1">
              <button onClick={() => setPage(p => p - 1)} disabled={page === 1}
                className="px-3 py-1.5 rounded-lg border border-slate-200 text-sm text-slate-600 hover:bg-slate-50 disabled:opacity-40 transition">Trước</button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).filter(p => Math.abs(p - page) <= 2).map(p => (
                <button key={p} onClick={() => setPage(p)}
                  className={`px-3 py-1.5 rounded-lg border text-sm transition ${p === page ? 'bg-orange-500 border-orange-500 text-white' : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`}>{p}</button>
              ))}
              <button onClick={() => setPage(p => p + 1)} disabled={page === totalPages}
                className="px-3 py-1.5 rounded-lg border border-slate-200 text-sm text-slate-600 hover:bg-slate-50 disabled:opacity-40 transition">Sau</button>
            </div>
          </div>
        )}
      </div>

      {/* Drawer */}
      {drawerOpen && (
        <KhaoSatDrawer editingId={editingId} onClose={() => setDrawerOpen(false)} onSaved={load} />
      )}

      {/* KetQua Modal */}
      {ketQuaId && <KetQuaModal id={ketQuaId} onClose={() => setKetQuaId(null)} />}

      {/* Xác nhận xóa / mở / đóng khảo sát (SweetAlert2) */}
      <SwalConfirm
        open={!!alertItem}
        title={alertAction === 'delete' ? 'Xác nhận xóa?' : alertAction === 'open' ? 'Mở khảo sát?' : 'Đóng khảo sát?'}
        html={
          alertAction === 'delete'
            ? `Bạn có chắc muốn xóa khảo sát <b>"${escapeHtml(alertItem?.email)}"</b>?<br/>Hành động này không thể hoàn tác.`
            : alertAction === 'open'
              ? `Mở khảo sát <b>"${escapeHtml(alertItem?.email)}"</b> để cư dân có thể tham gia?`
              : `Đóng khảo sát <b>"${escapeHtml(alertItem?.email)}"</b>?<br/>Cư dân sẽ không thể nộp bài thêm.`
        }
        confirmText={alertAction === 'delete' ? 'Xóa' : alertAction === 'open' ? 'Mở' : 'Đóng'}
        icon={alertAction === 'open' ? 'question' : 'warning'}
        danger={alertAction === 'delete'}
        onConfirm={() => {
          if (!alertItem) return
          if (alertAction === 'delete') handleXoa(alertItem.id)
          else if (alertAction === 'open') handleDoiTrangThai(alertItem.id, 1)
          else handleDoiTrangThai(alertItem.id, 2)
        }}
        onCancel={() => setAlertItem(null)}
      />

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  )
}
