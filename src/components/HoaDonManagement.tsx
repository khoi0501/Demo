import { useState, useEffect, useCallback } from 'react'
import {
  Search, Eye, CreditCard, Send, Trash2, X, Ban,
  FileText, TrendingUp, DollarSign, CheckCircle2,
  AlertCircle,
} from 'lucide-react'
import HoaDonReceiptModal, { formatVND, formatDate, getOverdueDays, TrangThaiBadge } from './HoaDonReceiptModal'
import {
  hoaDonService,
  type HoaDonList,
  type HoaDonChiTiet,
  type HoaDonBulkCreateDTO,
  type ThanhToanCreateDTO,
} from '../services/hoaDonService'
import { loaiPhiService, type LoaiPhi } from '../services/loaiPhiService'
import { confirmDelete, confirmDialog, notify } from '../utils/alert'
import { can } from '../utils/permissionHelper'

// ─── Helpers ─────────────────────────────────────────────────────────────────

function today() {
  return new Date().toISOString().split('T')[0]
}

const TRANG_THAI_OPTIONS = [
  { value: -1, label: 'Tất cả trạng thái' },
  { value: 0, label: 'Nháp' },
  { value: 1, label: 'Đã phát hành' },
  { value: 3, label: 'Đã thanh toán' },
  { value: 4, label: 'Quá hạn' },
]

const PHUONG_THUC_OPTIONS = [
  { value: 0, label: 'Tiền mặt' },
  { value: 1, label: 'Chuyển khoản' },
]

const currentYear = new Date().getFullYear()
// Tự động sinh danh sách năm từ 2024 đến năm sau (currentYear + 1)
const NAM_OPTIONS = Array.from(
  { length: Math.max(4, currentYear - 2024 + 2) },
  (_, i) => 2024 + i
)

// ─── Stats Card ───────────────────────────────────────────────────────────────

function StatCard({ label, value, sub, icon: Icon, color }: {
  label: string; value: string; sub?: string; icon: React.ElementType; color: string
}) {
  return (
    <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs text-slate-500">{label}</p>
          <p className="mt-1 text-xl font-bold text-slate-800">{value}</p>
          {sub && <p className="mt-0.5 text-xs text-slate-400">{sub}</p>}
        </div>
        <div className={`rounded-xl p-2.5 ${color}`}>
          <Icon className="size-5 text-white" />
        </div>
      </div>
    </div>
  )
}

// ─── ThanhToan Modal ──────────────────────────────────────────────────────────

function ThanhToanModal({
  hd, onClose, onSuccess,
}: { hd: HoaDonList; onClose: () => void; onSuccess: () => void }) {
  const [form, setForm] = useState<ThanhToanCreateDTO>({
    soTien: hd.conLai,
    phuongThuc: 0,
    ngayThanhToan: today(),
    ghiChu: '',
  })
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (hd.conLai <= 0) { notify('Số tiền phải lớn hơn 0', 'error'); return }
    setSaving(true)
    try {
      const res = await hoaDonService.ghiNhanThanhToan(hd.id, { ...form, soTien: hd.conLai })
      if (res.success) {
        await notify('Ghi nhận thanh toán thành công', 'success')
        onSuccess()
      } else {
        notify(res.message ?? 'Có lỗi xảy ra', 'error')
      }
    } finally {
      setSaving(false)
    }
  }

  const inputCls = 'h-10 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none transition focus:border-orange-400 focus:ring-1 focus:ring-orange-400'

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-2 sm:p-4">
      <div className="w-full max-w-md rounded-2xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-4 sm:px-6 py-4">
          <div>
            <h2 className="text-base font-semibold text-slate-800">Ghi nhận thanh toán</h2>
            <p className="text-xs text-slate-500">{hd.soHoaDon}</p>
          </div>
          <button onClick={onClose} className="rounded-lg p-1.5 hover:bg-slate-100">
            <X className="size-5 text-slate-500" />
          </button>
        </div>

        {/* Tóm tắt */}
        <div className="mx-4 sm:mx-6 mt-4 grid grid-cols-1 sm:grid-cols-3 gap-2 rounded-xl bg-orange-50 p-3 text-center text-xs">
          <div>
            <p className="text-slate-500">Tổng tiền</p>
            <p className="font-semibold text-slate-800">{formatVND(hd.tongTien)}</p>
          </div>
          <div>
            <p className="text-slate-500">Đã thu</p>
            <p className="font-semibold text-green-600">{formatVND(hd.soTienDaTra)}</p>
          </div>
          <div>
            <p className="text-slate-500">Còn lại</p>
            <p className="font-bold text-orange-600">{formatVND(hd.conLai)}</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="px-4 sm:px-6 py-5 space-y-4">
          {/* Số tiền */}
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Số tiền thanh toán (₫) *</label>
            <input
              type="number"
              className={`${inputCls} bg-slate-100 text-slate-500 cursor-not-allowed`}
              value={hd.conLai}
              readOnly
              disabled
              required
            />
          </div>

          {/* Phương thức */}
          <div>
            <label className="mb-2 block text-xs font-medium text-slate-700">Phương thức *</label>
            <div className="flex gap-3">
              {PHUONG_THUC_OPTIONS.map(opt => (
                <label key={opt.value} className="flex cursor-pointer items-center gap-2 text-sm">
                  <input
                    type="radio"
                    name="phuongThuc"
                    value={opt.value}
                    checked={form.phuongThuc === opt.value}
                    onChange={() => setForm(f => ({ ...f, phuongThuc: opt.value }))}
                    className="accent-orange-500"
                  />
                  {opt.label}
                </label>
              ))}
            </div>
          </div>

          {/* Ngày thanh toán */}
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Ngày thanh toán *</label>
            <input
              type="date"
              className={inputCls}
              value={form.ngayThanhToan}
              onChange={e => setForm(f => ({ ...f, ngayThanhToan: e.target.value }))}
              required
            />
          </div>

          {/* Ghi chú */}
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Ghi chú</label>
            <textarea
              rows={2}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none transition focus:border-orange-400 focus:ring-1 focus:ring-orange-400 resize-none"
              value={form.ghiChu}
              onChange={e => setForm(f => ({ ...f, ghiChu: e.target.value }))}
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-5 py-2 text-sm text-slate-600 hover:bg-slate-50"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-2 rounded-xl bg-orange-500 px-5 py-2 text-sm font-medium text-white hover:bg-orange-600 disabled:opacity-60"
            >
              <CheckCircle2 className="size-4" />
              {saving ? 'Đang lưu...' : 'Xác nhận thu'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ─── Bulk Create Modal ────────────────────────────────────────────────────────

function BulkCreateModal({
  onClose, onSuccess,
}: { onClose: () => void; onSuccess: () => void }) {
  const curMonth = new Date().getMonth() + 1
  const curYear = new Date().getFullYear()
  const [form, setForm] = useState<HoaDonBulkCreateDTO>({
    thang: curMonth,
    nam: curYear,
    ngayLap: today(),
    hanThanhToan: '',
    ghiChu: '',
  })
  const [saving, setSaving] = useState(false)
  const [danhSachLoaiPhi, setDanhSachLoaiPhi] = useState<LoaiPhi[]>([])
  const [selectedFeeIds, setSelectedFeeIds] = useState<number[]>([])
  const [loadingFees, setLoadingFees] = useState(true)

  useEffect(() => {
    let mounted = true
    loaiPhiService.getDanhSach(undefined, true).then(res => {
      if (!mounted) return
      if (res.success && res.data) {
        setDanhSachLoaiPhi(res.data)
        // Mặc định chọn tất cả phí định kỳ đang hoạt động
        const defaultIds = res.data.filter(l => l.laPhiDinhKy).map(l => l.id)
        setSelectedFeeIds(defaultIds.length > 0 ? defaultIds : res.data.map(l => l.id))
      }
      setLoadingFees(false)
    }).catch(() => {
      if (mounted) setLoadingFees(false)
    })
    return () => { mounted = false }
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (selectedFeeIds.length === 0) {
      notify('Vui lòng chọn ít nhất 1 loại phí để đưa vào hóa đơn', 'error')
      return
    }
    if (form.hanThanhToan && form.hanThanhToan < form.ngayLap) {
      notify('Hạn thanh toán không được nhỏ hơn ngày lập', 'error')
      return
    }
    const ok = await confirmDialog({
      title: 'Xác nhận tạo hàng loạt',
      html: `Tạo hóa đơn tháng <b>${form.thang}/${form.nam}</b> cho tất cả căn hộ đang ở / cho thuê với <b>${selectedFeeIds.length} loại phí</b> được chọn?`,
      confirmText: 'Tạo hóa đơn',
      icon: 'question',
    })
    if (!ok) return
    setSaving(true)
    try {
      const payload: HoaDonBulkCreateDTO = {
        ...form,
        hanThanhToan: form.hanThanhToan || undefined,
        idLoaiPhis: selectedFeeIds,
      }
      const res = await hoaDonService.taoBulk(payload)
      if (res.success) {
        const d = res.data as { soThanhCong?: number; soBoqua?: number; soLoi?: number } | undefined
        if (d && d.soThanhCong === 0 && d.soBoqua && d.soBoqua > 0) {
          notify(`Không có hóa đơn mới được tạo (đã bỏ qua ${d.soBoqua} căn hộ do đã lập trước đó hoặc chưa có dữ liệu tính phí như chỉ số điện/nước, phương tiện)`, 'error')
        } else if (d && d.soLoi && d.soLoi > 0 && d.soThanhCong === 0) {
          notify(`Tạo thất bại: có ${d.soLoi} lỗi xảy ra khi tạo hóa đơn`, 'error')
        } else {
          const msg = d
            ? `Tạo hàng loạt hoàn tất: ${d.soThanhCong ?? 0} thành công, ${d.soBoqua ?? 0} bỏ qua, ${d.soLoi ?? 0} lỗi`
            : 'Tạo hàng loạt hoàn tất thành công'
          await notify(msg, 'success')
        }
        onSuccess()
      } else {
        notify(res.message ?? 'Có lỗi xảy ra khi tạo hóa đơn', 'error')
      }
    } catch (err: unknown) {
      notify(err instanceof Error ? err.message : 'Có lỗi xảy ra khi kết nối máy chủ', 'error')
    } finally {
      setSaving(false)
    }
  }

  const inputCls = 'h-10 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none transition focus:border-orange-400 focus:ring-1 focus:ring-orange-400'
  const selectCls = 'h-10 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none transition focus:border-orange-400 focus:ring-1 focus:ring-orange-400'

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="relative flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h2 className="text-base font-semibold text-slate-800">Tạo hóa đơn hàng loạt</h2>
          <button onClick={onClose} className="rounded-lg p-1.5 hover:bg-slate-100">
            <X className="size-5 text-slate-500" />
          </button>
        </div>

        {/* Thông báo */}
        <div className="mx-6 mt-4 flex gap-2 rounded-xl bg-blue-50 p-3 text-xs text-blue-700">
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          Hệ thống sẽ tạo hóa đơn tổng hợp cho tất cả căn hộ đang ở và đang cho thuê dựa trên các khoản phí được chọn dưới đây.
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-6 py-4 space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Tháng *</label>
              <select
                className={selectCls}
                value={form.thang}
                onChange={e => setForm(f => ({ ...f, thang: Number(e.target.value) }))}
              >
                {Array.from({ length: 12 }, (_, i) => i + 1).map(m => (
                  <option key={m} value={m}>Tháng {m}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Năm *</label>
              <select
                className={selectCls}
                value={form.nam}
                onChange={e => setForm(f => ({ ...f, nam: Number(e.target.value) }))}
              >
                {NAM_OPTIONS.map(y => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Chọn danh sách khoản phí */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-700">
                Khoản phí đưa vào hóa đơn ({selectedFeeIds.length}/{danhSachLoaiPhi.length}) *
              </label>
              {danhSachLoaiPhi.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    if (selectedFeeIds.length === danhSachLoaiPhi.length) {
                      setSelectedFeeIds([])
                    } else {
                      setSelectedFeeIds(danhSachLoaiPhi.map(l => l.id))
                    }
                  }}
                  className="text-[11px] font-medium text-orange-600 hover:underline"
                >
                  {selectedFeeIds.length === danhSachLoaiPhi.length ? 'Bỏ chọn tất cả' : 'Chọn tất cả'}
                </button>
              )}
            </div>

            {loadingFees ? (
              <p className="text-xs text-slate-400 py-2">Đang tải danh mục phí...</p>
            ) : danhSachLoaiPhi.length === 0 ? (
              <p className="text-xs text-amber-600 bg-amber-50 p-2.5 rounded-xl border border-amber-200">
                Chưa có loại phí nào đang hoạt động trong hệ thống.
              </p>
            ) : (
              <div className="max-h-36 overflow-y-auto rounded-xl border border-slate-200 divide-y divide-slate-100 bg-slate-50/50 p-1">
                {danhSachLoaiPhi.map(lp => {
                  const isChecked = selectedFeeIds.includes(lp.id)
                  const cachTinhLabel =
                    lp.cachTinh === 0 ? 'Cố định' :
                    lp.cachTinh === 1 ? 'Theo m²' :
                    lp.cachTinh === 2 ? 'Theo chỉ số' : 'Theo phương tiện'
                  return (
                    <label
                      key={lp.id}
                      className={`flex items-center justify-between p-2 rounded-lg cursor-pointer transition text-xs ${isChecked ? 'bg-white shadow-2xs font-medium text-slate-800' : 'text-slate-500 hover:bg-slate-100'}`}
                    >
                      <div className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={e => {
                            if (e.target.checked) {
                              setSelectedFeeIds(prev => [...prev, lp.id])
                            } else {
                              setSelectedFeeIds(prev => prev.filter(id => id !== lp.id))
                            }
                          }}
                          className="size-3.5 rounded accent-orange-500"
                        />
                        <span>{lp.tenPhi}</span>
                      </div>
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-500 font-normal">
                        {cachTinhLabel}
                      </span>
                    </label>
                  )
                })}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Ngày lập *</label>
              <input
                type="date"
                className={inputCls}
                value={form.ngayLap}
                onChange={e => setForm(f => ({ ...f, ngayLap: e.target.value }))}
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Hạn thanh toán</label>
              <input
                type="date"
                min={form.ngayLap}
                className={inputCls}
                value={form.hanThanhToan}
                onChange={e => setForm(f => ({ ...f, hanThanhToan: e.target.value }))}
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-5 py-2 text-sm text-slate-600 hover:bg-slate-50 transition"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-2 rounded-xl bg-orange-500 px-5 py-2 text-sm font-medium text-white hover:bg-orange-600 disabled:opacity-60 transition"
            >
              <Send className="size-4" />
              {saving ? 'Đang tạo...' : 'Tạo hóa đơn hàng loạt'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function HoaDonManagement() {
  const curMonth = new Date().getMonth() + 1
  const curYear = new Date().getFullYear()

  const [danhSach, setDanhSach] = useState<HoaDonList[]>([])
  const [loading, setLoading] = useState(true)
  const [filterThang, setFilterThang] = useState(curMonth)
  const [filterNam, setFilterNam] = useState(curYear)
  const [filterTrangThai, setFilterTrangThai] = useState(-1)
  const [keyword, setKeyword] = useState('')

  const [detailModal, setDetailModal] = useState<HoaDonChiTiet | null>(null)
  const [thanhToanHD, setThanhToanHD] = useState<HoaDonList | null>(null)
  const [showBulkModal, setShowBulkModal] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await hoaDonService.getDanhSach({
        thang: filterThang,
        nam: filterNam,
        trangThai: filterTrangThai === -1 ? undefined : filterTrangThai,
        keyword: keyword.trim() || undefined,
      })
      setDanhSach(res.data ?? [])
    } finally {
      setLoading(false)
    }
  }, [filterThang, filterNam, filterTrangThai, keyword])

  useEffect(() => { load() }, [load])

  const handleXemChiTiet = async (id: number) => {
    const res = await hoaDonService.getChiTiet(id)
    if (res.success && res.data) setDetailModal(res.data)
    else notify(res.message ?? 'Lỗi khi tải chi tiết', 'error')
  }

  const handlePhatHanh = async (hd: HoaDonList) => {
    const ok = await confirmDialog({
      title: `Phát hành hóa đơn ${hd.soHoaDon}?`,
      html: `Căn hộ <b>${hd.maCanHo}</b> — tháng ${hd.thang}/${hd.nam}`,
      confirmText: 'Phát hành',
      icon: 'question',
    })
    if (!ok) return
    const res = await hoaDonService.phatHanh(hd.id)
    if (res.success) { await notify('Phát hành thành công', 'success'); load() }
    else notify(res.message ?? 'Có lỗi xảy ra', 'error')
  }

  const handleXoa = async (hd: HoaDonList) => {
    const ok = await confirmDelete(`hóa đơn ${hd.soHoaDon}`, 'Chỉ xóa được hóa đơn ở trạng thái Nháp hoặc Đã hủy.')
    if (!ok) return
    const res = await hoaDonService.xoa(hd.id)
    if (res.success) { await notify('Xóa hóa đơn thành công', 'success'); load() }
    else notify(res.message ?? 'Có lỗi xảy ra', 'error')
  }

  const handleHuy = async (hd: HoaDonList) => {
    const ok = await confirmDialog({
      title: `Hủy hóa đơn ${hd.soHoaDon}?`,
      html: `Căn hộ <b>${hd.maCanHo}</b> — tháng ${hd.thang}/${hd.nam}.<br/>Sau khi hủy bạn có thể tạo lại hóa đơn mới cho kỳ này.`,
      confirmText: 'Hủy hóa đơn',
      icon: 'warning',
    })
    if (!ok) return
    const res = await hoaDonService.huy(hd.id)
    if (res.success) { await notify('Hủy hóa đơn thành công', 'success'); load() }
    else notify(res.message ?? 'Có lỗi xảy ra', 'error')
  }

  // Stats
  const tongHoaDon = danhSach.length
  const tongPhaiThu = danhSach.reduce((s, h) => s + h.tongTien, 0)
  const tongDaThu = danhSach.reduce((s, h) => s + h.soTienDaTra, 0)
  const tyLeThu = tongPhaiThu > 0 ? Math.round((tongDaThu / tongPhaiThu) * 100) : 0

  const selectCls = 'h-9 rounded-xl border border-slate-200 px-3 text-sm outline-none transition focus:border-orange-400 focus:ring-1 focus:ring-orange-400'

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="mx-auto max-w-7xl space-y-5 no-print">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-slate-800">Hóa đơn &amp; Thanh toán</h1>
            <p className="text-sm text-slate-500">Quản lý hóa đơn phí dịch vụ chung cư Skyline Residence</p>
          </div>
          <div className="flex gap-2">
            {can('HOA_DON.TAO') && (
              <button
                onClick={() => setShowBulkModal(true)}
                className="flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-2 text-sm font-medium text-white hover:bg-orange-600"
              >
                <Send className="size-4" />
                Tạo hàng loạt
              </button>
            )}
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard label={`Tổng hóa đơn tháng ${filterThang}/${filterNam}`} value={tongHoaDon.toString()} icon={FileText} color="bg-blue-500" />
          <StatCard label="Tổng tiền phải thu" value={formatVND(tongPhaiThu)} icon={DollarSign} color="bg-orange-500" />
          <StatCard label="Đã thu được" value={formatVND(tongDaThu)} icon={TrendingUp} color="bg-green-500" />
          <StatCard label="Tỷ lệ thu phí" value={`${tyLeThu}%`} sub={`${formatVND(tongDaThu)} / ${formatVND(tongPhaiThu)}`} icon={CheckCircle2} color="bg-purple-500" />
        </div>

        {/* Filter */}
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
          {/* Tháng */}
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500">Tháng</span>
            <select className={selectCls} value={filterThang} onChange={e => setFilterThang(Number(e.target.value))}>
              {Array.from({ length: 12 }, (_, i) => i + 1).map(m => <option key={m} value={m}>{m}</option>)}
            </select>
          </div>
          {/* Năm */}
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500">Năm</span>
            <select className={selectCls} value={filterNam} onChange={e => setFilterNam(Number(e.target.value))}>
              {NAM_OPTIONS.map(y => <option key={y} value={y}>{y}</option>)}
            </select>
          </div>
          {/* Trạng thái */}
          <select
            className={selectCls}
            value={filterTrangThai}
            onChange={e => setFilterTrangThai(Number(e.target.value))}
          >
            {TRANG_THAI_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
          {/* Tìm kiếm */}
          <div className="relative ml-auto flex-1 min-w-48 max-w-xs">
            <Search className="absolute left-3 top-2.5 size-4 text-slate-400" />
            <input
              type="text"
              placeholder="Tìm số HĐ, mã căn hộ..."
              className="h-9 w-full rounded-xl border border-slate-200 pl-9 pr-3 text-sm outline-none transition focus:border-orange-400 focus:ring-1 focus:ring-orange-400"
              value={keyword}
              onChange={e => setKeyword(e.target.value)}
            />
          </div>
        </div>

        {/* Table */}
        <div className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-xs text-slate-500">
                <tr>
                  <th className="px-4 py-3 text-left">Số hóa đơn</th>
                  <th className="px-4 py-3 text-left">Căn hộ</th>
                  <th className="px-4 py-3 text-center">Tháng/Năm</th>
                  <th className="px-4 py-3 text-left">Ngày lập</th>
                  <th className="px-4 py-3 text-left">Hạn TT</th>
                  <th className="px-4 py-3 text-right">Tổng tiền</th>
                  <th className="px-4 py-3 text-right">Đã thu</th>
                  <th className="px-4 py-3 text-right">Còn lại</th>
                  <th className="px-4 py-3 text-center">Trạng thái</th>
                  <th className="px-4 py-3 text-center">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={10} className="py-12 text-center text-slate-400">
                      <div className="flex items-center justify-center gap-2">
                        <div className="size-4 animate-spin rounded-full border-2 border-orange-400 border-t-transparent" />
                        Đang tải...
                      </div>
                    </td>
                  </tr>
                ) : danhSach.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="py-12 text-center text-slate-400">
                      <FileText className="mx-auto mb-2 size-8 opacity-30" />
                      Không có hóa đơn nào
                    </td>
                  </tr>
                ) : (
                  danhSach.map(hd => {
                    const overdueDays = getOverdueDays(hd.hanThanhToan, hd.trangThai, hd.conLai)
                    return (
                    <tr key={hd.id} className="hover:bg-slate-50/60">
                      <td className="px-4 py-3 font-mono text-xs font-medium text-slate-800">{hd.soHoaDon}</td>
                      <td className="px-4 py-3 font-medium text-slate-700">{hd.maCanHo}</td>
                      <td className="px-4 py-3 text-center text-slate-600">{hd.thang}/{hd.nam}</td>
                      <td className="px-4 py-3 text-slate-600">{formatDate(hd.ngayLap)}</td>
                      <td className="px-4 py-3">
                        <span className={overdueDays > 0 ? 'font-semibold text-rose-600' : 'text-slate-600'}>
                          {formatDate(hd.hanThanhToan)}
                        </span>
                        {overdueDays > 0 && (
                          <p className="text-[11px] font-medium text-rose-600">Quá hạn {overdueDays} ngày</p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right font-medium text-slate-800">{formatVND(hd.tongTien)}</td>
                      <td className="px-4 py-3 text-right text-green-600">{formatVND(hd.soTienDaTra)}</td>
                      <td className="px-4 py-3 text-right font-semibold text-orange-600">{formatVND(hd.conLai)}</td>
                      <td className="px-4 py-3 text-center">
                        <TrangThaiBadge trangThai={hd.trangThai} ten={hd.tenTrangThai} />
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-center gap-1">
                          {/* Xem chi tiết */}
                          <button
                            onClick={() => handleXemChiTiet(hd.id)}
                            title="Xem chi tiết"
                            className="rounded-lg p-1.5 text-blue-500 hover:bg-blue-50"
                          >
                            <Eye className="size-4" />
                          </button>

                          {/* Thu tiền: Cho phép thu tiền khi Đã phát hành (1) hoặc Quá hạn (4) */}
                          {can('HOA_DON.THANH_TOAN') && (hd.trangThai === 1 || hd.trangThai === 4) && (
                            <button
                              onClick={() => setThanhToanHD(hd)}
                              title="Thu tiền"
                              className="rounded-lg p-1.5 text-green-500 hover:bg-green-50"
                            >
                              <CreditCard className="size-4" />
                            </button>
                          )}

                          {/* Phát hành */}
                          {can('HOA_DON.PHAT_HANH') && hd.trangThai === 0 && (
                            <button
                              onClick={() => handlePhatHanh(hd)}
                              title="Phát hành"
                              className="rounded-lg p-1.5 text-orange-500 hover:bg-orange-50"
                            >
                              <Send className="size-4" />
                            </button>
                          )}

                          {/* Hủy hóa đơn (chưa thanh toán đủ & chưa hủy) */}
                          {(can('HOA_DON.XOA') || can('HOA_DON.PHAT_HANH')) && hd.trangThai !== 3 && hd.trangThai !== 5 && (
                            <button
                              onClick={() => handleHuy(hd)}
                              title="Hủy hóa đơn"
                              className="rounded-lg p-1.5 text-amber-500 hover:bg-amber-50"
                            >
                              <Ban className="size-4" />
                            </button>
                          )}

                          {/* Xóa (Nháp hoặc Đã hủy) */}
                          {can('HOA_DON.XOA') && (hd.trangThai === 0 || hd.trangThai === 5) && (
                            <button
                              onClick={() => handleXoa(hd)}
                              title="Xóa"
                              className="rounded-lg p-1.5 text-red-400 hover:bg-red-50"
                            >
                              <Trash2 className="size-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Modals */}
      {detailModal && (
        <HoaDonReceiptModal hd={detailModal} onClose={() => setDetailModal(null)} />
      )}

      {thanhToanHD && (
        <ThanhToanModal
          hd={thanhToanHD}
          onClose={() => setThanhToanHD(null)}
          onSuccess={() => { setThanhToanHD(null); load() }}
        />
      )}

      {showBulkModal && (
        <BulkCreateModal
          onClose={() => setShowBulkModal(false)}
          onSuccess={() => { setShowBulkModal(false); load() }}
        />
      )}
    </div>
  )
}
