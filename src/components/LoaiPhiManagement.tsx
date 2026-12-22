import { useState, useEffect, useCallback, Fragment } from 'react'
import {
  Plus, Pencil, Trash2, Search, X, ToggleLeft, ToggleRight,
  Tag, Zap, Building2, Car, ChevronDown, ChevronUp,
  CheckCircle2, XCircle, AlertCircle,
} from 'lucide-react'
import { loaiPhiService, type LoaiPhi, type LoaiPhiCreateDTO } from '../services/loaiPhiService'
import { confirmDelete, confirmDialog, notify } from '../utils/alert'
import { can } from '../utils/permissionHelper'

// ─── Helpers ────────────────────────────────────────────────────────────────

const CACH_TINH_OPTIONS = [
  { value: 0, label: 'Cố định', desc: 'Mức phí không đổi, nhân theo tháng', icon: Tag },
  { value: 1, label: 'Theo m²', desc: 'Đơn giá × diện tích căn hộ (m²)', icon: Building2 },
  { value: 2, label: 'Theo chỉ số', desc: 'Đơn giá × lượng tiêu thụ (điện/nước)', icon: Zap },
  { value: 3, label: 'Theo phương tiện', desc: 'Đếm số lượng xe thực tế của từng căn hộ', icon: Car },
]

/** Chuyển tên tiếng Việt → mã phí dạng SNAKE_UPPER_CASE */
function autoMaPhi(ten: string): string {
  const map: Record<string, string> = {
    à: 'a', á: 'a', ả: 'a', ã: 'a', ạ: 'a',
    ă: 'a', ắ: 'a', ặ: 'a', ằ: 'a', ẳ: 'a', ẵ: 'a',
    â: 'a', ấ: 'a', ầ: 'a', ẩ: 'a', ẫ: 'a', ậ: 'a',
    è: 'e', é: 'e', ẻ: 'e', ẽ: 'e', ẹ: 'e',
    ê: 'e', ế: 'e', ề: 'e', ể: 'e', ễ: 'e', ệ: 'e',
    ì: 'i', í: 'i', ỉ: 'i', ĩ: 'i', ị: 'i',
    ò: 'o', ó: 'o', ỏ: 'o', õ: 'o', ọ: 'o',
    ô: 'o', ố: 'o', ồ: 'o', ổ: 'o', ỗ: 'o', ộ: 'o',
    ơ: 'o', ớ: 'o', ờ: 'o', ở: 'o', ỡ: 'o', ợ: 'o',
    ù: 'u', ú: 'u', ủ: 'u', ũ: 'u', ụ: 'u',
    ư: 'u', ứ: 'u', ừ: 'u', ử: 'u', ữ: 'u', ự: 'u',
    ỳ: 'y', ý: 'y', ỷ: 'y', ỹ: 'y', ỵ: 'y',
    đ: 'd',
  }
  return ten
    .toLowerCase()
    .split('')
    .map(c => map[c] ?? c)
    .join('')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .toUpperCase()
}

const DON_VI_GOI_Y: Record<number, string[]> = {
  0: ['tháng', 'năm', 'lần'],
  1: ['m²/tháng'],
  2: ['kWh', 'm³'],
  3: ['xe/tháng'],
}

function formatCurrency(n: number) {
  return n.toLocaleString('vi-VN') + ' ₫'
}

function CachTinhBadge({ value }: { value: number }) {
  const opt = CACH_TINH_OPTIONS[value] ?? CACH_TINH_OPTIONS[0]
  const Icon = opt.icon
  const colors = [
    'bg-blue-50 text-blue-700',
    'bg-purple-50 text-purple-700',
    'bg-amber-50 text-amber-700',
    'bg-emerald-50 text-emerald-700',
  ]
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${colors[value] ?? colors[0]}`}>
      <Icon className="size-3" />
      {opt.label}
    </span>
  )
}

// ─── Form thêm/sửa ────────────────────────────────────────────────────────

const EMPTY_FORM: LoaiPhiCreateDTO = {
  maPhi: '', tenPhi: '', cachTinh: 0, donGia: 0,
  donViTinh: 'tháng', laPhiDinhKy: true, trangThaiHoatDong: true,
}

function LoaiPhiForm({
  initial, onSave, onCancel, saving,
}: {
  initial?: Partial<LoaiPhiCreateDTO>
  onSave: (data: LoaiPhiCreateDTO) => void
  onCancel: () => void
  saving: boolean
}) {
  const [form, setForm] = useState<LoaiPhiCreateDTO>({ ...EMPTY_FORM, ...initial })
  const [errors, setErrors] = useState<Record<string, string>>({})

  const set = (k: keyof LoaiPhiCreateDTO, v: unknown) => {
    setForm(f => ({ ...f, [k]: v }))
    setErrors(e => ({ ...e, [k]: '' }))
  }

  const handleTenPhiChange = (val: string) => {
    const generatedMa = initial?.maPhi || autoMaPhi(val)
    setForm(f => ({ ...f, tenPhi: val, maPhi: generatedMa }))
    setErrors(e => ({ ...e, tenPhi: '', maPhi: '' }))
  }

  const validate = () => {
    const e: Record<string, string> = {}
    if (!form.tenPhi.trim()) e.tenPhi = 'Vui lòng nhập tên loại phí'
    if (form.donGia < 0) e.donGia = 'Đơn giá không được âm'
    
    // Đảm bảo mã phí luôn có giá trị tự động trước khi gửi
    const finalMa = form.maPhi?.trim() || autoMaPhi(form.tenPhi) || `LP_${Date.now()}`
    form.maPhi = finalMa

    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (validate()) onSave(form)
  }

  const inputCls = (key: string) =>
    `h-10 w-full rounded-xl border px-3 text-sm outline-none transition ${errors[key] ? 'border-red-400 focus:ring-1 focus:ring-red-400' : 'border-slate-200 focus:border-orange-400 focus:ring-1 focus:ring-orange-400'}`

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      {/* Tên phí */}
      <div>
        <label className="mb-1 block text-xs font-semibold text-slate-600">Tên loại phí *</label>
        <input
          value={form.tenPhi}
          onChange={e => handleTenPhiChange(e.target.value)}
          placeholder="VD: Phí quản lý, Phí vệ sinh, Phí gửi xe, Phí điện..."
          className={inputCls('tenPhi')}
          autoFocus
        />
        {errors.tenPhi && <p className="mt-1 text-xs text-red-500">{errors.tenPhi}</p>}
      </div>

      {/* Mã phí tự sinh ngầm — không hiển thị cho người dùng */}

      {/* Cách tính */}
      <div>
        <label className="mb-1.5 block text-xs font-semibold text-slate-600">Cách tính phí</label>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {CACH_TINH_OPTIONS.map(opt => {
            const Icon = opt.icon
            const selected = form.cachTinh === opt.value
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => { set('cachTinh', opt.value); set('donViTinh', DON_VI_GOI_Y[opt.value]?.[0] ?? '') }}
                className={`flex flex-col items-center gap-1 rounded-xl border p-2.5 text-center text-xs transition ${selected ? 'border-orange-400 bg-orange-50 font-semibold text-orange-700 ring-1 ring-orange-400' : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`}
              >
                <Icon className="size-4" />
                <span>{opt.label}</span>
                <span className="text-[10px] text-slate-400 font-normal">{opt.desc}</span>
              </button>
            )
          })}
        </div>
      </div>

      {/* Giải thích cách tính theo cachTinh */}
      {form.cachTinh === 1 && (
        <div className="rounded-xl border border-purple-100 bg-purple-50 px-4 py-3 text-xs text-purple-700 leading-relaxed">
          <p className="font-semibold mb-1">📐 Cách tính: Theo diện tích</p>
          <p>Tiền hóa đơn = <b>Đơn giá</b> × <b>Diện tích căn hộ (m²)</b></p>
          <p className="mt-1 text-purple-500">Ví dụ: Đơn giá 7.000₫/m², căn hộ 60m² → 420.000₫/tháng</p>
        </div>
      )}
      {form.cachTinh === 2 && (
        <div className="rounded-xl border border-amber-100 bg-amber-50 px-4 py-3 text-xs text-amber-700 leading-relaxed">
          <p className="font-semibold mb-1">⚡ Cách tính: Theo chỉ số tiêu thụ</p>
          <p>Tiền hóa đơn = <b>Đơn giá</b> × <b>(Chỉ số mới − Chỉ số cũ)</b></p>
          <p className="mt-1 text-amber-500">Ví dụ: Giá điện 3.500₫/kWh, dùng 150 kWh → 525.000₫</p>
        </div>
      )}
      {form.cachTinh === 0 && (
        <div className="rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-xs text-blue-700 leading-relaxed">
          <p className="font-semibold mb-1">📌 Cách tính: Cố định</p>
          <p>Mỗi căn hộ đóng <b>cùng một mức phí</b> cố định mỗi tháng.</p>
          <p className="mt-1 text-blue-500">Ví dụ: Phí dịch vụ chung 100.000₫/tháng</p>
        </div>
      )}
      {form.cachTinh === 3 && (
        <div className="rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-xs text-emerald-700 leading-relaxed">
          <p className="font-semibold mb-1">🚗 Cách tính: Theo phương tiện thực tế</p>
          <p>Hệ thống tự động quét danh sách xe đang sử dụng của mỗi căn hộ (Xe máy, Xe đạp, Ô tô) và nhân theo đơn giá trong danh mục Phương tiện.</p>
          <p className="mt-1 text-emerald-600">Đơn giá ở dưới để 0 hoặc ghi chú. Căn hộ không có phương tiện sẽ tự động không bị tính phí này.</p>
        </div>
      )}

      {/* Đơn giá & Đơn vị tính */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">
            Đơn giá (₫)
            {form.cachTinh === 1 && <span className="ml-1 font-normal text-purple-500">/ m²</span>}
            {form.cachTinh === 2 && <span className="ml-1 font-normal text-amber-500">/ đơn vị tiêu thụ</span>}
            {form.cachTinh === 3 && <span className="ml-1 font-normal text-emerald-600">(Tự động theo loại xe)</span>}
          </label>
          {form.cachTinh === 3 ? (
            <div className="h-10 rounded-xl border border-dashed border-emerald-300 bg-emerald-50/50 px-3 flex items-center text-xs text-emerald-700 font-medium">
              Tự động lấy theo từng loại xe (Xe máy, Xe đạp, Ô tô)
            </div>
          ) : (
            <input
              type="number" min={0} step={1000}
              value={form.donGia}
              onChange={e => set('donGia', Number(e.target.value))}
              className={inputCls('donGia')}
            />
          )}
          {errors.donGia && <p className="mt-1 text-xs text-red-500">{errors.donGia}</p>}
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">Đơn vị tính</label>
          <div className="flex gap-1">
            <input
              value={form.donViTinh ?? ''}
              onChange={e => set('donViTinh', e.target.value)}
              placeholder="tháng / kWh / m³"
              className={`${inputCls('donViTinh')} flex-1`}
            />
          </div>
          <div className="mt-1 flex flex-wrap gap-1">
            {(DON_VI_GOI_Y[form.cachTinh] ?? []).map(dv => (
              <button key={dv} type="button" onClick={() => set('donViTinh', dv)}
                className="rounded-full border border-orange-100 bg-orange-50 px-2 py-0.5 text-[10px] text-orange-600 hover:bg-orange-100">
                {dv}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Phí định kỳ & Trạng thái */}
      <div className="flex gap-4">
        <label className="flex cursor-pointer items-center gap-2 text-sm">
          <input type="checkbox" checked={form.laPhiDinhKy}
            onChange={e => set('laPhiDinhKy', e.target.checked)}
            className="size-4 rounded accent-orange-500" />
          <span className="font-medium text-slate-700">Phí định kỳ hàng tháng</span>
        </label>
        <label className="flex cursor-pointer items-center gap-2 text-sm">
          <input type="checkbox" checked={form.trangThaiHoatDong}
            onChange={e => set('trangThaiHoatDong', e.target.checked)}
            className="size-4 rounded accent-orange-500" />
          <span className="font-medium text-slate-700">Đang hoạt động</span>
        </label>
      </div>

      {/* Buttons */}
      <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
        <button type="button" onClick={onCancel}
          className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 transition">
          Hủy
        </button>
        <button type="submit" disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-orange-600 disabled:opacity-50 transition">
          {saving ? <div className="size-4 animate-spin rounded-full border-2 border-white border-t-transparent" /> : null}
          Lưu loại phí
        </button>
      </div>
    </form>
  )
}

// ─── Main Component ────────────────────────────────────────────────────────

export default function LoaiPhiManagement() {
  const [items, setItems] = useState<LoaiPhi[]>([])
  const [loading, setLoading] = useState(true)
  const [keyword, setKeyword] = useState('')
  const [filterActive, setFilterActive] = useState<'all' | 'active' | 'inactive'>('all')
  const [filterDinhKy, setFilterDinhKy] = useState<'all' | 'yes' | 'no'>('all')
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<LoaiPhi | null>(null)
  const [saving, setSaving] = useState(false)
  const [expandedId, setExpandedId] = useState<number | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await loaiPhiService.getDanhSach(keyword || undefined)
      if (res.success && res.data) setItems(res.data)
    } catch {
      notify('Lỗi khi tải danh sách loại phí', 'error')
    } finally {
      setLoading(false)
    }
  }, [keyword])

  useEffect(() => { load() }, [load])

  const filtered = items.filter(it => {
    if (filterActive === 'active' && !it.trangThaiHoatDong) return false
    if (filterActive === 'inactive' && it.trangThaiHoatDong) return false
    if (filterDinhKy === 'yes' && !it.laPhiDinhKy) return false
    if (filterDinhKy === 'no' && it.laPhiDinhKy) return false
    return true
  })

  const handleSave = async (data: LoaiPhiCreateDTO) => {
    setSaving(true)
    try {
      if (editing) {
        const res = await loaiPhiService.capNhat(editing.id, {
          tenPhi: data.tenPhi, cachTinh: data.cachTinh,
          donGia: data.donGia, donViTinh: data.donViTinh,
          laPhiDinhKy: data.laPhiDinhKy, trangThaiHoatDong: data.trangThaiHoatDong,
        })
        if (res.success) { notify('Cập nhật loại phí thành công', 'success'); closeForm(); load() }
        else notify(res.message ?? 'Lỗi khi cập nhật', 'error')
      } else {
        const res = await loaiPhiService.taoMoi(data)
        if (res.success) { notify('Thêm loại phí thành công', 'success'); closeForm(); load() }
        else notify(res.message ?? 'Lỗi khi thêm', 'error')
      }
    } catch {
      notify('Lỗi kết nối máy chủ', 'error')
    } finally {
      setSaving(false)
    }
  }

  const handleToggleActive = async (item: LoaiPhi) => {
    const confirmed = await confirmDialog({
      title: item.trangThaiHoatDong ? `Tắt loại phí "${item.tenPhi}"?` : `Kích hoạt loại phí "${item.tenPhi}"?`,
      html: item.trangThaiHoatDong
        ? 'Loại phí sẽ không xuất hiện khi tạo hóa đơn mới.'
        : 'Loại phí sẽ được dùng lại khi tạo hóa đơn.',
      icon: 'question',
    })
    if (!confirmed) return
    const res = await loaiPhiService.doiTrangThai(item.id)
    if (res.success) { notify(res.message ?? 'Đã cập nhật', 'success'); load() }
    else notify(res.message ?? 'Lỗi', 'error')
  }

  const handleDelete = async (item: LoaiPhi) => {
    if (item.soHoaDonDungToi > 0) {
      notify(`Không thể xóa – đang dùng trong ${item.soHoaDonDungToi} hóa đơn. Hãy dùng nút Tắt hoạt động.`, 'error')
      return
    }
    const ok = await confirmDelete(`loại phí "${item.tenPhi}"`)
    if (!ok) return
    const res = await loaiPhiService.xoa(item.id)
    if (res.success) { notify('Đã xóa loại phí', 'success'); load() }
    else notify(res.message ?? 'Lỗi khi xóa', 'error')
  }

  const openEdit = (item: LoaiPhi) => {
    setEditing(item)
    setShowForm(true)
  }

  const closeForm = () => { setShowForm(false); setEditing(null) }

  const statDinhKy = items.filter(i => i.laPhiDinhKy && i.trangThaiHoatDong).length
  const statPhatSinh = items.filter(i => !i.laPhiDinhKy && i.trangThaiHoatDong).length
  const statOff = items.filter(i => !i.trangThaiHoatDong).length

  return (
    <div className="flex flex-col gap-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Quản lý loại phí</h1>
          <p className="mt-1 text-sm text-slate-500">Danh mục các khoản phí áp dụng cho căn hộ trong tòa nhà</p>
        </div>
        {can('LOAI_PHI.QUAN_LY') && (
          <button
            onClick={() => { setEditing(null); setShowForm(true) }}
            className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-orange-600 transition"
          >
            <Plus className="size-4" /> Thêm loại phí
          </button>
        )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {[
          { label: 'Phí định kỳ hoạt động', value: statDinhKy, color: 'text-emerald-700 border-emerald-200 bg-emerald-50/60' },
          { label: 'Phí phát sinh hoạt động', value: statPhatSinh, color: 'text-blue-700 border-blue-200 bg-blue-50/60' },
          { label: 'Đã tắt hoạt động', value: statOff, color: 'text-slate-500 border-slate-200 bg-slate-50/60' },
        ].map(s => (
          <div key={s.label} className={`rounded-2xl border p-4 ${s.color}`}>
            <p className="text-xs font-semibold uppercase tracking-wide opacity-70">{s.label}</p>
            <p className="mt-1 text-3xl font-bold">{s.value}</p>
          </div>
        ))}
      </div>

      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-orange-100 bg-white/80 p-3 shadow-sm">
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
          <input
            value={keyword}
            onChange={e => setKeyword(e.target.value)}
            placeholder="Tìm theo tên hoặc mã phí..."
            className="h-9 w-full rounded-xl border border-orange-100 bg-white pl-9 pr-3 text-sm outline-none focus:border-orange-400"
          />
          {keyword && (
            <button onClick={() => setKeyword('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
              <X className="size-3.5" />
            </button>
          )}
        </div>

        <select value={filterActive} onChange={e => setFilterActive(e.target.value as 'all' | 'active' | 'inactive')}
          className="h-9 rounded-xl border border-orange-100 bg-white px-3 text-sm outline-none focus:border-orange-400">
          <option value="all">Tất cả trạng thái</option>
          <option value="active">Đang hoạt động</option>
          <option value="inactive">Đã tắt</option>
        </select>

        <select value={filterDinhKy} onChange={e => setFilterDinhKy(e.target.value as 'all' | 'yes' | 'no')}
          className="h-9 rounded-xl border border-orange-100 bg-white px-3 text-sm outline-none focus:border-orange-400">
          <option value="all">Tất cả loại</option>
          <option value="yes">Phí định kỳ</option>
          <option value="no">Phí phát sinh</option>
        </select>
      </div>

      {/* Form thêm/sửa (modal) */}
      {showForm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm"
          onClick={closeForm}
        >
          <div
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-orange-200 bg-white p-5 sm:p-6 shadow-2xl"
            onClick={e => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between border-b border-orange-100 pb-3">
              <h2 className="text-base font-bold text-slate-900">
                {editing ? `Chỉnh sửa: ${editing.tenPhi}` : 'Thêm loại phí mới'}
              </h2>
              <button
                type="button"
                onClick={closeForm}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition"
                aria-label="Đóng"
              >
                <X className="size-4" />
              </button>
            </div>
            <LoaiPhiForm
              key={editing?.id ?? 'new'}
              initial={editing ? {
                maPhi: editing.maPhi,
                tenPhi: editing.tenPhi,
                cachTinh: editing.cachTinh,
                donGia: editing.donGia,
                donViTinh: editing.donViTinh,
                laPhiDinhKy: editing.laPhiDinhKy,
                trangThaiHoatDong: editing.trangThaiHoatDong,
              } : undefined}
              onSave={handleSave}
              onCancel={closeForm}
              saving={saving}
            />
          </div>
        </div>
      )}

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-orange-100 bg-white shadow-sm">
        {loading ? (
          <div className="flex h-48 items-center justify-center">
            <div className="size-9 animate-spin rounded-full border-4 border-orange-400 border-t-transparent" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex h-48 flex-col items-center justify-center gap-2 text-slate-400">
            <AlertCircle className="size-10 text-slate-200" />
            <p className="font-medium text-slate-500">Chưa có loại phí nào</p>
            <p className="text-sm">Bấm "+ Thêm loại phí" để bắt đầu cấu hình danh mục phí</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-sm">
            <thead>
              <tr className="border-b border-orange-100 bg-orange-50/60">
                <th className="px-4 py-3 text-left text-xs font-bold uppercase tracking-wide text-slate-500">Tên loại phí</th>
                <th className="px-4 py-3 text-left text-xs font-bold uppercase tracking-wide text-slate-500">Cách tính</th>
                <th className="px-4 py-3 text-right text-xs font-bold uppercase tracking-wide text-slate-500">Đơn giá</th>
                <th className="px-4 py-3 text-center text-xs font-bold uppercase tracking-wide text-slate-500">Loại</th>
                <th className="px-4 py-3 text-center text-xs font-bold uppercase tracking-wide text-slate-500">Trạng thái</th>
                <th className="px-4 py-3 text-center text-xs font-bold uppercase tracking-wide text-slate-500">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-orange-50">
              {filtered.map(item => (
                <Fragment key={item.id}>
                  <tr className="group hover:bg-orange-50/30 transition">
                    {/* Tên */}
                    <td className="px-4 py-3 font-medium text-slate-800">{item.tenPhi}</td>

                    {/* Cách tính */}
                    <td className="px-4 py-3"><CachTinhBadge value={item.cachTinh} /></td>

                    {/* Đơn giá */}
                    <td className="px-4 py-3 text-right font-semibold text-slate-800">
                      {item.cachTinh === 3 ? (
                        <span className="text-xs font-medium text-emerald-600 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-lg">
                          Theo loại xe
                        </span>
                      ) : (
                        <>
                          {formatCurrency(item.donGia)}
                          {item.donViTinh && <span className="ml-1 text-xs font-normal text-slate-400">/ {item.donViTinh}</span>}
                        </>
                      )}
                    </td>

                    {/* Loại */}
                    <td className="px-4 py-3 text-center">
                      <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${item.laPhiDinhKy ? 'bg-emerald-50 text-emerald-700' : 'bg-sky-50 text-sky-700'}`}>
                        {item.laPhiDinhKy ? 'Định kỳ' : 'Phát sinh'}
                      </span>
                    </td>

                    {/* Trạng thái */}
                    <td className="px-4 py-3 text-center">
                      {item.trangThaiHoatDong
                        ? <CheckCircle2 className="mx-auto size-5 text-emerald-500" />
                        : <XCircle className="mx-auto size-5 text-slate-300" />}
                    </td>

                    {/* Thao tác */}
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-1">
                        <button onClick={() => setExpandedId(expandedId === item.id ? null : item.id)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition" title="Xem chi tiết">
                          {expandedId === item.id ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
                        </button>
                        {can('LOAI_PHI.QUAN_LY') && (
                          <>
                            <button onClick={() => handleToggleActive(item)}
                              className={`rounded-lg p-1.5 transition ${item.trangThaiHoatDong ? 'text-emerald-500 hover:bg-emerald-50' : 'text-slate-400 hover:bg-slate-100'}`}
                              title={item.trangThaiHoatDong ? 'Tắt hoạt động' : 'Bật hoạt động'}>
                              {item.trangThaiHoatDong ? <ToggleRight className="size-4" /> : <ToggleLeft className="size-4" />}
                            </button>
                            <button onClick={() => openEdit(item)}
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-orange-50 hover:text-orange-600 transition" title="Sửa">
                              <Pencil className="size-4" />
                            </button>
                            <button onClick={() => handleDelete(item)}
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 transition" title="Xóa">
                              <Trash2 className="size-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>

                  {/* Expanded row */}
                  {expandedId === item.id && (
                    <tr key={`${item.id}-detail`} className="bg-orange-50/40">
                      <td colSpan={6} className="px-6 py-3">
                        <div className="flex flex-wrap gap-6 text-xs text-slate-600">
                          <div>
                            <span className="font-semibold text-slate-500 uppercase tracking-wide">Đơn giá</span>
                            <p className="mt-0.5 font-bold text-orange-600">{formatCurrency(item.donGia)} / {item.donViTinh ?? '—'}</p>
                          </div>
                          <div>
                            <span className="font-semibold text-slate-500 uppercase tracking-wide">Cách tính</span>
                            <p className="mt-0.5">{CACH_TINH_OPTIONS[item.cachTinh]?.desc}</p>
                          </div>
                          <div>
                            <span className="font-semibold text-slate-500 uppercase tracking-wide">Phí định kỳ</span>
                            <p className="mt-0.5">{item.laPhiDinhKy ? 'Có – tự động tạo hàng tháng' : 'Không – phí phát sinh khi cần'}</p>
                          </div>
                          <div>
                            <span className="font-semibold text-slate-500 uppercase tracking-wide">Đang dùng trong</span>
                            <p className="mt-0.5">{item.soHoaDonDungToi} hóa đơn</p>
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
          </div>
        )}
      </div>
    </div>
  )
}
