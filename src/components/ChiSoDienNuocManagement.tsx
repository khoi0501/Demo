import { useCallback, useEffect, useMemo, useState } from 'react'
import chiSoDienNuocService, {
  type CanHo,
  type ChiSoBulkCreateDTO,
  type ChiSoDienNuoc,
  type ChiSoUpdateDTO,
  type LoaiPhi,
} from '../services/chiSoDienNuocService'
import { confirmDelete, notify } from '../utils/alert'
import { can } from '../utils/permissionHelper'

// ─── helpers ────────────────────────────────────────────────────────────────

const fmtSo = (n: number) =>
  n.toLocaleString('vi-VN', { minimumFractionDigits: 0, maximumFractionDigits: 2 })

const fmtTien = (n: number) =>
  n.toLocaleString('vi-VN', { minimumFractionDigits: 0, maximumFractionDigits: 0 }) + ' ₫'

const fmtNgay = (s: string) => {
  if (!s) return '—'
  const d = new Date(s)
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`
}

const currentYear = new Date().getFullYear()
// Tự động sinh danh sách năm từ 2024 đến năm sau (currentYear + 1)
const NAM_OPTIONS = Array.from(
  { length: Math.max(4, currentYear - 2024 + 2) },
  (_, i) => 2024 + i
)
const THANG_OPTIONS = Array.from({ length: 12 }, (_, i) => i + 1)

// ─── Inline edit modal ───────────────────────────────────────────────────────

interface EditModalProps {
  record: ChiSoDienNuoc
  onClose: () => void
  onSaved: (updated: ChiSoDienNuoc) => void
}

function EditModal({ record, onClose, onSaved }: EditModalProps) {
  const [chiSoCu, setChiSoCu] = useState(String(record.chiSoCu))
  const [chiSoMoi, setChiSoMoi] = useState(String(record.chiSoMoi))
  const [loading, setLoading] = useState(false)

  const handleSave = async () => {
    const cu = parseFloat(chiSoCu)
    const moi = parseFloat(chiSoMoi)
    if (isNaN(cu) || isNaN(moi)) {
      notify('Vui lòng nhập số hợp lệ', 'error')
      return
    }
    if (moi < cu) {
      notify('Chỉ số mới phải >= chỉ số cũ', 'error')
      return
    }
    setLoading(true)
    try {
      const dto: ChiSoUpdateDTO = { chiSoCu: cu, chiSoMoi: moi }
      const updated = await chiSoDienNuocService.capNhat(record.id, dto)
      notify('Cập nhật chỉ số thành công', 'success')
      onSaved(updated)
      onClose()
    } catch (err: unknown) {
      notify(err instanceof Error ? err.message : 'Lỗi khi cập nhật', 'error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-sm mx-4 p-6">
        <h3 className="text-lg font-bold text-orange-700 mb-4">
          Sửa chỉ số — {record.maCanHo}
        </h3>
        <p className="text-sm text-gray-500 mb-4">
          {record.tenPhi} · Tháng {record.thang}/{record.nam}
        </p>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Chỉ số cũ</label>
            <input
              type="number"
              min={0}
              value={chiSoCu}
              onChange={(e) => setChiSoCu(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-400"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Chỉ số mới</label>
            <input
              type="number"
              min={0}
              value={chiSoMoi}
              onChange={(e) => setChiSoMoi(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-400"
            />
          </div>
          {!isNaN(parseFloat(chiSoMoi)) && !isNaN(parseFloat(chiSoCu)) && (
            <div className="bg-orange-50 rounded-lg px-3 py-2 text-sm text-orange-800">
              Tiêu thụ: <strong>{fmtSo(Math.max(0, parseFloat(chiSoMoi) - parseFloat(chiSoCu)))}</strong>{' '}
              {record.donViTinh}
            </div>
          )}
        </div>

        <div className="flex gap-3 mt-6">
          <button
            onClick={onClose}
            className="flex-1 border border-gray-300 text-gray-700 rounded-lg py-2 hover:bg-gray-50 transition"
          >
            Hủy
          </button>
          <button
            onClick={handleSave}
            disabled={loading}
            className="flex-1 bg-orange-500 hover:bg-orange-600 text-white rounded-lg py-2 font-medium transition disabled:opacity-60"
          >
            {loading ? 'Đang lưu...' : 'Lưu'}
          </button>
        </div>
      </div>
    </div>
  )
}

// ─── Bulk create modal ───────────────────────────────────────────────────────

interface BulkRow {
  idCanHo: number
  maCanHo: string
  chiSoCu: string
  chiSoMoi: string
}

interface BulkModalProps {
  loaiPhiList: LoaiPhi[]
  canHoList: CanHo[]
  onClose: () => void
  onSaved: () => void
}

function BulkModal({ loaiPhiList, canHoList, onClose, onSaved }: BulkModalProps) {
  const now = new Date()
  const [thang, setThang] = useState(now.getMonth() + 1)
  const [nam, setNam] = useState(now.getFullYear())
  const [idLoaiPhi, setIdLoaiPhi] = useState<number | ''>(loaiPhiList[0]?.id ?? '')
  const [rows, setRows] = useState<BulkRow[]>([])
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState<string[]>([])

  // Build rows from canHoList
  useEffect(() => {
    setRows(
      canHoList.map((c) => ({
        idCanHo: c.id,
        maCanHo: c.maCanHo,
        chiSoCu: '',
        chiSoMoi: '',
      }))
    )
  }, [canHoList])

  const updateRow = (idx: number, field: 'chiSoCu' | 'chiSoMoi', val: string) => {
    setRows((prev) => prev.map((r, i) => (i === idx ? { ...r, [field]: val } : r)))
  }

  const handleSave = async () => {
    if (!idLoaiPhi) {
      notify('Vui lòng chọn loại phí', 'error')
      return
    }
    // Only submit rows that have both values filled
    const filled = rows.filter((r) => r.chiSoCu !== '' && r.chiSoMoi !== '')
    if (filled.length === 0) {
      notify('Vui lòng nhập ít nhất một chỉ số', 'error')
      return
    }

    const dto: ChiSoBulkCreateDTO = {
      thang,
      nam,
      idLoaiPhi: Number(idLoaiPhi),
      danhSach: filled.map((r) => ({
        idCanHo: r.idCanHo,
        chiSoCu: parseFloat(r.chiSoCu) || 0,
        chiSoMoi: parseFloat(r.chiSoMoi) || 0,
      })),
    }

    setLoading(true)
    setErrors([])
    try {
      const result = await chiSoDienNuocService.bulkCreate(dto)
      if (result.soLuongLuu > 0) {
        notify(
          `Đã lưu ${result.soLuongLuu} bản ghi thành công` +
            (result.errors.length > 0 ? ` (${result.errors.length} căn hộ bị bỏ qua do đã có chỉ số)` : ''),
          'success'
        )
      } else {
        notify(
          result.errors.length > 0
            ? result.errors[0]
            : 'Tất cả căn hộ đã có chỉ số trong tháng/năm này',
          'error'
        )
      }
      if (result.errors.length > 0) setErrors(result.errors)
      else {
        onSaved()
        onClose()
      }
    } catch (err: unknown) {
      notify(err instanceof Error ? err.message : 'Lỗi khi nhập hàng loạt', 'error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-2 sm:p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-3xl flex flex-col max-h-[92vh] sm:max-h-[90vh]">
        {/* Header */}
        <div className="px-4 sm:px-6 py-4 border-b border-gray-200 flex items-center justify-between">
          <h3 className="text-lg font-bold text-orange-700">Nhập chỉ số hàng loạt</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl leading-none">&times;</button>
        </div>

        {/* Filter row */}
        <div className="px-6 py-4 border-b border-gray-100 flex flex-wrap gap-4">
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Tháng</label>
            <select
              value={thang}
              onChange={(e) => setThang(Number(e.target.value))}
              className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:ring-2 focus:ring-orange-400 focus:outline-none"
            >
              {THANG_OPTIONS.map((t) => (
                <option key={t} value={t}>Tháng {t}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Năm</label>
            <select
              value={nam}
              onChange={(e) => setNam(Number(e.target.value))}
              className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:ring-2 focus:ring-orange-400 focus:outline-none"
            >
              {NAM_OPTIONS.map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>
          </div>
          <div className="flex-1 min-w-48">
            <label className="block text-xs font-medium text-gray-600 mb-1">Loại phí</label>
            <select
              value={idLoaiPhi}
              onChange={(e) => setIdLoaiPhi(Number(e.target.value))}
              className="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:ring-2 focus:ring-orange-400 focus:outline-none"
            >
              <option value="">-- Chọn loại phí --</option>
              {loaiPhiList.map((lp) => (
                <option key={lp.id} value={lp.id}>{lp.tenPhi}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Error list */}
        {errors.length > 0 && (
          <div className="mx-6 mt-4 bg-red-50 border border-red-200 rounded-lg p-3">
            <p className="text-sm font-medium text-red-700 mb-1">Các lỗi xảy ra:</p>
            <ul className="text-xs text-red-600 space-y-0.5 list-disc list-inside">
              {errors.map((e, i) => <li key={i}>{e}</li>)}
            </ul>
          </div>
        )}

        {/* Table */}
        <div className="flex-1 overflow-auto px-4 sm:px-6 py-4">
          <table className="w-full min-w-[440px] text-sm border-collapse">
            <thead>
              <tr className="bg-orange-50 text-orange-800">
                <th className="px-3 py-2 text-left rounded-tl-lg">Căn hộ</th>
                <th className="px-3 py-2 text-right">Chỉ số cũ</th>
                <th className="px-3 py-2 text-right rounded-tr-lg">Chỉ số mới</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, idx) => (
                <tr key={row.idCanHo} className="border-b border-gray-100 hover:bg-orange-50/40 transition">
                  <td className="px-3 py-2 font-medium text-gray-800">{row.maCanHo}</td>
                  <td className="px-3 py-2">
                    <input
                      type="number"
                      min={0}
                      placeholder="0"
                      value={row.chiSoCu}
                      onChange={(e) => updateRow(idx, 'chiSoCu', e.target.value)}
                      className="w-full text-right border border-gray-200 rounded px-2 py-1 focus:outline-none focus:ring-1 focus:ring-orange-400"
                    />
                  </td>
                  <td className="px-3 py-2">
                    <input
                      type="number"
                      min={0}
                      placeholder="0"
                      value={row.chiSoMoi}
                      onChange={(e) => updateRow(idx, 'chiSoMoi', e.target.value)}
                      className="w-full text-right border border-gray-200 rounded px-2 py-1 focus:outline-none focus:ring-1 focus:ring-orange-400"
                    />
                  </td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={3} className="px-3 py-8 text-center text-gray-400">Không có căn hộ nào</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-200 flex justify-end gap-3">
          <button
            onClick={onClose}
            className="px-5 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition"
          >
            Hủy
          </button>
          <button
            onClick={handleSave}
            disabled={loading}
            className="px-5 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-lg font-medium transition disabled:opacity-60"
          >
            {loading ? 'Đang lưu...' : 'Lưu tất cả'}
          </button>
        </div>
      </div>
    </div>
  )
}

// ─── Main component ──────────────────────────────────────────────────────────

export default function ChiSoDienNuocManagement() {
  const now = new Date()
  const [thang, setThang] = useState(now.getMonth() + 1)
  const [nam, setNam] = useState(now.getFullYear())
  const [idLoaiPhi, setIdLoaiPhi] = useState<number | ''>('')

  const [danhSach, setDanhSach] = useState<ChiSoDienNuoc[]>([])
  const [loaiPhiList, setLoaiPhiList] = useState<LoaiPhi[]>([])
  const [canHoList, setCanHoList] = useState<CanHo[]>([])
  const [loading, setLoading] = useState(false)

  const [editRecord, setEditRecord] = useState<ChiSoDienNuoc | null>(null)
  const [showBulk, setShowBulk] = useState(false)

  // Load loại phí + căn hộ once
  useEffect(() => {
    chiSoDienNuocService.getDanhSachLoaiPhi().then(setLoaiPhiList).catch(() => {})
    chiSoDienNuocService.getDanhSachCanHo().then(setCanHoList).catch(() => {})
  }, [])

  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      const data = await chiSoDienNuocService.getDanhSach(
        thang,
        nam,
        idLoaiPhi !== '' ? idLoaiPhi : undefined
      )
      setDanhSach(data)
    } catch (err: unknown) {
      notify(err instanceof Error ? err.message : 'Lỗi khi tải dữ liệu', 'error')
    } finally {
      setLoading(false)
    }
  }, [thang, nam, idLoaiPhi])

  useEffect(() => {
    loadData()
  }, [loadData])

  // Stats
  const stats = useMemo(() => {
    const tongCanHo = danhSach.length
    const tongTieuThu = danhSach.reduce((s, x) => s + x.soLuongTieuThu, 0)
    const tongThanhTien = danhSach.reduce((s, x) => s + x.thanhTien, 0)
    const donViTinh = danhSach[0]?.donViTinh ?? ''
    return { tongCanHo, tongTieuThu, tongThanhTien, donViTinh }
  }, [danhSach])

  const handleXoa = async (record: ChiSoDienNuoc) => {
    const ok = await confirmDelete(`chỉ số ${record.tenPhi} tháng ${record.thang}/${record.nam} của căn hộ ${record.maCanHo}`)
    if (!ok) return
    try {
      await chiSoDienNuocService.xoa(record.id)
      notify('Xóa chỉ số thành công', 'success')
      setDanhSach((prev) => prev.filter((x) => x.id !== record.id))
    } catch (err: unknown) {
      notify(err instanceof Error ? err.message : 'Lỗi khi xóa', 'error')
    }
  }

  const handleSaved = (updated: ChiSoDienNuoc) => {
    setDanhSach((prev) => prev.map((x) => (x.id === updated.id ? updated : x)))
  }

  const canNhap = can('CHI_SO.NHAP')

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-orange-700">Nhập chỉ số điện / nước</h1>
          <p className="text-sm text-gray-500 mt-0.5">Quản lý chỉ số tiêu thụ theo từng tháng</p>
        </div>
        {canNhap && (
          <button
            onClick={() => setShowBulk(true)}
            className="inline-flex items-center gap-2 bg-orange-500 hover:bg-orange-600 text-white font-medium px-5 py-2.5 rounded-lg shadow transition"
          >
            <span className="text-lg leading-none">⬆</span>
            Nhập hàng loạt
          </button>
        )}
      </div>

      {/* Filter bar */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm px-5 py-4 flex flex-wrap gap-4 items-end">
        <div>
          <label className="block text-xs font-semibold text-gray-600 mb-1">Tháng</label>
          <select
            value={thang}
            onChange={(e) => setThang(Number(e.target.value))}
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
          >
            {THANG_OPTIONS.map((t) => (
              <option key={t} value={t}>Tháng {t}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-gray-600 mb-1">Năm</label>
          <select
            value={nam}
            onChange={(e) => setNam(Number(e.target.value))}
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
          >
            {NAM_OPTIONS.map((n) => (
              <option key={n} value={n}>{n}</option>
            ))}
          </select>
        </div>
        <div className="flex-1 min-w-48">
          <label className="block text-xs font-semibold text-gray-600 mb-1">Loại phí</label>
          <select
            value={idLoaiPhi}
            onChange={(e) => setIdLoaiPhi(e.target.value ? Number(e.target.value) : '')}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
          >
            <option value="">Tất cả loại phí</option>
            {loaiPhiList.map((lp) => (
              <option key={lp.id} value={lp.id}>{lp.tenPhi}</option>
            ))}
          </select>
        </div>
        <button
          onClick={loadData}
          className="px-4 py-2 bg-orange-100 hover:bg-orange-200 text-orange-700 font-medium rounded-lg text-sm transition"
        >
          🔍 Tìm kiếm
        </button>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-orange-100 rounded-xl px-5 py-4 shadow-sm">
          <p className="text-xs text-gray-500 font-medium uppercase tracking-wide">Tổng căn hộ đã nhập</p>
          <p className="text-3xl font-bold text-orange-600 mt-1">{stats.tongCanHo}</p>
        </div>
        <div className="bg-white border border-orange-100 rounded-xl px-5 py-4 shadow-sm">
          <p className="text-xs text-gray-500 font-medium uppercase tracking-wide">
            Tổng tiêu thụ {stats.donViTinh ? `(${stats.donViTinh})` : ''}
          </p>
          <p className="text-3xl font-bold text-orange-600 mt-1">{fmtSo(stats.tongTieuThu)}</p>
        </div>
        <div className="bg-white border border-orange-100 rounded-xl px-5 py-4 shadow-sm">
          <p className="text-xs text-gray-500 font-medium uppercase tracking-wide">Thành tiền ước tính</p>
          <p className="text-3xl font-bold text-orange-600 mt-1">{fmtTien(stats.tongThanhTien)}</p>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="flex justify-center items-center py-16 text-orange-500">
            <svg className="animate-spin h-6 w-6 mr-2" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
            </svg>
            Đang tải dữ liệu...
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-orange-50 text-orange-800 text-left">
                  <th className="px-4 py-3 font-semibold">Căn hộ</th>
                  <th className="px-4 py-3 font-semibold">Loại phí</th>
                  <th className="px-4 py-3 font-semibold text-right">Chỉ số cũ</th>
                  <th className="px-4 py-3 font-semibold text-right">Chỉ số mới</th>
                  <th className="px-4 py-3 font-semibold text-right">Tiêu thụ</th>
                  <th className="px-4 py-3 font-semibold text-right">Đơn giá</th>
                  <th className="px-4 py-3 font-semibold text-right">Thành tiền</th>
                  <th className="px-4 py-3 font-semibold">Ngày ghi</th>
                  <th className="px-4 py-3 font-semibold">Người ghi</th>
                  {canNhap && <th className="px-4 py-3 font-semibold text-center">Thao tác</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {danhSach.length === 0 ? (
                  <tr>
                    <td colSpan={canNhap ? 10 : 9} className="px-4 py-12 text-center text-gray-400">
                      <div className="flex flex-col items-center gap-2">
                        <span className="text-4xl">📋</span>
                        <span>Chưa có dữ liệu chỉ số cho tháng {thang}/{nam}</span>
                      </div>
                    </td>
                  </tr>
                ) : (
                  danhSach.map((row) => (
                    <tr key={row.id} className="hover:bg-orange-50/50 transition">
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-orange-100 text-orange-700">
                          {row.maCanHo}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-gray-700">{row.tenPhi}</td>
                      <td className="px-4 py-3 text-right tabular-nums">{fmtSo(row.chiSoCu)}</td>
                      <td className="px-4 py-3 text-right tabular-nums">{fmtSo(row.chiSoMoi)}</td>
                      <td className="px-4 py-3 text-right tabular-nums font-medium text-orange-700">
                        {fmtSo(row.soLuongTieuThu)} {row.donViTinh}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-gray-500">
                        {row.thanhTien && row.soLuongTieuThu > 0
                          ? fmtTien(row.thanhTien / row.soLuongTieuThu)
                          : '—'}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums font-semibold text-gray-800">
                        {fmtTien(row.thanhTien)}
                      </td>
                      <td className="px-4 py-3 text-gray-500 whitespace-nowrap">{fmtNgay(row.ngayGhiNhan)}</td>
                      <td className="px-4 py-3 text-gray-600">{row.nguoiGhiNhan ?? '—'}</td>
                      {canNhap && (
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-center gap-2">
                            <button
                              onClick={() => setEditRecord(row)}
                              title="Sửa"
                              className="p-1.5 rounded-lg text-blue-600 hover:bg-blue-50 transition"
                            >
                              ✏️
                            </button>
                            <button
                              onClick={() => handleXoa(row)}
                              title="Xóa"
                              className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 transition"
                            >
                              🗑️
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Edit modal */}
      {editRecord && (
        <EditModal
          record={editRecord}
          onClose={() => setEditRecord(null)}
          onSaved={handleSaved}
        />
      )}

      {/* Bulk create modal */}
      {showBulk && (
        <BulkModal
          loaiPhiList={loaiPhiList}
          canHoList={canHoList}
          onClose={() => setShowBulk(false)}
          onSaved={loadData}
        />
      )}
    </div>
  )
}
