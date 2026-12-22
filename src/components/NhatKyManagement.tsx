import { useState, useEffect, useCallback } from 'react'
import {
  Search, Trash2, Filter, X,
  Activity, Shield, ShieldCheck, PlusCircle, Edit3, ChevronLeft,
  ChevronRight, CalendarDays, User, AlertCircle, Database,
  Info
} from 'lucide-react'
import { nhatKyService, type NhatKyItem, type NhatKySummary } from '../services/nhatKyService'
import { notify } from '../utils/alert'
import { can } from '../utils/permissionHelper'

// ---- Helpers ----------------------------------------------------------------

function formatDateTime(dateStr: string): string {
  try {
    const d = new Date(dateStr)
    return d.toLocaleString('vi-VN', {
      day: '2-digit', month: '2-digit', year: 'numeric',
      hour: '2-digit', minute: '2-digit', second: '2-digit',
    })
  } catch {
    return dateStr
  }
}

function getCutoffDate(days: number): string {
  const d = new Date()
  d.setDate(d.getDate() - days)
  return d.toLocaleDateString('vi-VN', {
    day: '2-digit', month: '2-digit', year: 'numeric',
  })
}

function getHanhDongStyle(hd: string) {
  const h = hd.toLowerCase()
  if (h.includes('xóa') || h.includes('xoa'))
    return 'bg-red-50 text-red-700 border-red-200'
  if (h.includes('thêm') || h.includes('tạo') || h.includes('them') || h.includes('tao'))
    return 'bg-emerald-50 text-emerald-700 border-emerald-200'
  if (h.includes('sửa') || h.includes('cập nhật') || h.includes('sua') || h.includes('cap nhat') || h.includes('đổi'))
    return 'bg-blue-50 text-blue-700 border-blue-200'
  if (h.includes('khóa') || h.includes('khoá'))
    return 'bg-amber-50 text-amber-700 border-amber-200'
  if (h.includes('duyệt'))
    return 'bg-purple-50 text-purple-700 border-purple-200'
  if (h.includes('đăng nhập'))
    return 'bg-indigo-50 text-indigo-700 border-indigo-200'
  if (h.includes('phân quyền') || h.includes('quyen') || h.includes('quyền'))
    return 'bg-violet-50 text-violet-700 border-violet-200'
  return 'bg-slate-100 text-slate-600 border-slate-200'
}

function getHanhDongIcon(hd: string) {
  const h = hd.toLowerCase()
  if (h.includes('xóa') || h.includes('xoa')) return <Trash2 className="size-3.5" />
  if (h.includes('thêm') || h.includes('tạo') || h.includes('them') || h.includes('tao')) return <PlusCircle className="size-3.5" />
  if (h.includes('sửa') || h.includes('cập nhật') || h.includes('sua') || h.includes('đổi')) return <Edit3 className="size-3.5" />
  if (h.includes('khóa') || h.includes('khoá')) return <Shield className="size-3.5" />
  if (h.includes('đăng nhập')) return <User className="size-3.5" />
  if (h.includes('phân quyền') || h.includes('quyen') || h.includes('quyền')) return <ShieldCheck className="size-3.5" />
  return <Activity className="size-3.5" />
}

function getDoiTuongLabel(dt: string) {
  const map: Record<string, string> = {
    CanHo: 'Căn hộ', CanHoCuDan: 'Cư dân-Căn hộ', NguoiDung: 'Người dùng',
    TaiKhoan: 'Tài khoản', ThongBao: 'Thông báo', PhanAnh: 'Phản ánh',
    KhaoSat: 'Khảo sát', KetNoiCongDong: 'Cộng đồng', ToaNha: 'Tòa nhà',
    NhatKyHeThong: 'Nhật ký', PhuongTien: 'Phương tiện',
    DonDangKyGuiXe: 'Đơn đăng ký gửi xe',
    LoaiPhi: 'Loại phí', ChiSoDienNuoc: 'Chỉ số điện/nước',
    HoaDon: 'Hóa đơn', ThanhToan: 'Thanh toán',
  }
  return map[dt] || dt
}

function getInitials(name: string) {
  const parts = name.trim().split(' ')
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[parts.length - 2]?.[0] ?? '') + (parts[parts.length - 1]?.[0] ?? '')
}

// ---- Stat Card --------------------------------------------------------------
function StatCard({
  label, value, color, icon: Icon,
}: { label: string; value: number; color: string; icon: React.ElementType }) {
  return (
    <div className={`flex items-center gap-3 rounded-2xl border p-4 bg-white/80 shadow-sm ${color}`}>
      <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-current/10">
        <Icon className="size-5" />
      </div>
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider opacity-70">{label}</p>
        <p className="text-2xl font-bold">{value.toLocaleString('vi-VN')}</p>
      </div>
    </div>
  )
}

// ---- Main Component ---------------------------------------------------------
export default function NhatKyManagement() {
  const [items, setItems] = useState<NhatKyItem[]>([])
  const [summary, setSummary] = useState<NhatKySummary>({ totalLogs: 0, totalThem: 0, totalSua: 0, totalXoa: 0, totalKhac: 0 })
  const [loading, setLoading] = useState(true)
  const [keyword, setKeyword] = useState('')
  const [hanhDong, setHanhDong] = useState('')
  const [tenDoiTuong, setTenDoiTuong] = useState('')
  const [tuNgay, setTuNgay] = useState('')
  const [denNgay, setDenNgay] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [total, setTotal] = useState(0)
  const [hanhDongOptions, setHanhDongOptions] = useState<string[]>([])
  const [doiTuongOptions, setDoiTuongOptions] = useState<string[]>([])
  const [showFilter, setShowFilter] = useState(false)
  const [selectedItem, setSelectedItem] = useState<NhatKyItem | null>(null)
  const [showCleanModal, setShowCleanModal] = useState(false)
  const [cleanDays, setCleanDays] = useState(90)
  const [cleaning, setCleaning] = useState(false)
  const PAGE_SIZE = 15

  const handleCleanLogs = async () => {
    setCleaning(true)
    try {
      const res = await nhatKyService.xoaNhatKyCu(cleanDays)
      if (res.success) {
        notify(res.message || `Đã dọn dẹp nhật ký cũ hơn ${cleanDays} ngày`, 'success')
        setShowCleanModal(false)
        setPage(1)
        loadData(1)
      } else {
        notify(res.message || 'Lỗi khi dọn dẹp nhật ký', 'error')
      }
    } catch {
      notify('Lỗi kết nối khi dọn dẹp nhật ký hệ thống', 'error')
    } finally {
      setCleaning(false)
    }
  }

  const loadData = useCallback(async (p = page) => {
    setLoading(true)
    try {
      const res = await nhatKyService.getDanhSach({
        pageNumber: p,
        pageSize: PAGE_SIZE,
        keyword: keyword.trim() || undefined,
        hanhDong: hanhDong || undefined,
        tenDoiTuong: tenDoiTuong || undefined,
        tuNgay: tuNgay || undefined,
        denNgay: denNgay || undefined,
      })
      if (res.success && res.data) {
        setItems(res.data.items)
        setTotal(res.data.total)
        setTotalPages(res.data.totalPages)
        setSummary(res.data.summary)
      }
    } catch {
      notify('Lỗi khi tải nhật ký hệ thống', 'error')
    } finally {
      setLoading(false)
    }
  }, [page, keyword, hanhDong, tenDoiTuong, tuNgay, denNgay])

  const loadMeta = async () => {
    try {
      const res = await nhatKyService.getMeta()
      if (res.success && res.data) {
        setHanhDongOptions(res.data.hanhDongs)
        setDoiTuongOptions(res.data.doiTuongs)
      }
    } catch { /* ignore */ }
  }

  useEffect(() => {
    loadMeta()
  }, [])

  useEffect(() => {
    loadData(page)
  }, [page])

  const handleSearch = () => {
    setPage(1)
    loadData(1)
  }

  const handleReset = () => {
    setKeyword(''); setHanhDong(''); setTenDoiTuong(''); setTuNgay(''); setDenNgay('')
    setPage(1)
    setTimeout(() => loadData(1), 0)
  }

  const hasActiveFilter = keyword || hanhDong || tenDoiTuong || tuNgay || denNgay

  return (
    <div className="flex flex-col gap-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Nhật ký hệ thống</h1>
          <p className="mt-1 text-sm text-slate-500">Lịch sử toàn bộ thao tác của quản trị viên trên hệ thống</p>
        </div>
        {can('NHAT_KY.DON_DEP') && (
          <button
            onClick={() => setShowCleanModal(true)}
            className="inline-flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-600 transition hover:bg-red-100 hover:border-red-300 shadow-sm"
            title="Dọn dẹp nhật ký cũ"
          >
            <Trash2 className="size-4" />
            Dọn dẹp nhật ký
          </button>
        )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        <StatCard label="Tổng nhật ký" value={summary.totalLogs} color="text-slate-700 border-slate-200" icon={Database} />
        <StatCard label="Thêm / Tạo" value={summary.totalThem} color="text-emerald-700 border-emerald-200" icon={PlusCircle} />
        <StatCard label="Sửa / Cập nhật" value={summary.totalSua} color="text-blue-700 border-blue-200" icon={Edit3} />
        <StatCard label="Xóa" value={summary.totalXoa} color="text-red-700 border-red-200" icon={Trash2} />
        <StatCard label="Hành động khác" value={summary.totalKhac} color="text-amber-700 border-amber-200" icon={Activity} />
      </div>

      {/* Search + Filter bar */}
      <div className="rounded-2xl border border-orange-100 bg-white/80 p-4 shadow-sm">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Tìm kiếm theo tên, hành động, mô tả..."
              value={keyword}
              onChange={e => setKeyword(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSearch()}
              className="h-10 w-full rounded-xl border border-orange-100 bg-white pl-9 pr-4 text-sm outline-none focus:border-orange-400 focus:ring-1 focus:ring-orange-400"
            />
          </div>
          <button
            onClick={() => setShowFilter(f => !f)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-4 py-2.5 text-sm font-medium transition ${showFilter || hasActiveFilter ? 'border-orange-400 bg-orange-50 text-orange-700' : 'border-orange-100 bg-white text-slate-600 hover:bg-orange-50'}`}
          >
            <Filter className="size-4" />
            Bộ lọc
            {hasActiveFilter && <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-orange-500 text-[10px] font-bold text-white">!</span>}
          </button>
          <button
            onClick={handleSearch}
            className="inline-flex items-center gap-1.5 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-orange-600"
          >
            <Search className="size-4" /> Tìm kiếm
          </button>
          {hasActiveFilter && (
            <button onClick={handleReset} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50">
              <X className="size-4" /> Xóa lọc
            </button>
          )}
        </div>

        {/* Advanced filters */}
        {showFilter && (
          <div className="mt-4 grid grid-cols-1 gap-3 border-t border-orange-100 pt-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-slate-500">Hành động</label>
              <select
                value={hanhDong}
                onChange={e => setHanhDong(e.target.value)}
                className="h-9 rounded-xl border border-orange-100 px-3 text-sm outline-none focus:border-orange-400"
              >
                <option value="">-- Tất cả --</option>
                {hanhDongOptions.map(h => <option key={h} value={h}>{h}</option>)}
              </select>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-slate-500">Phân hệ / Đối tượng</label>
              <select
                value={tenDoiTuong}
                onChange={e => setTenDoiTuong(e.target.value)}
                className="h-9 rounded-xl border border-orange-100 px-3 text-sm outline-none focus:border-orange-400"
              >
                <option value="">-- Tất cả --</option>
                {doiTuongOptions.map(d => <option key={d} value={d}>{getDoiTuongLabel(d)}</option>)}
              </select>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-slate-500 flex items-center gap-1"><CalendarDays className="size-3.5" /> Từ ngày</label>
              <input type="date" value={tuNgay} onChange={e => setTuNgay(e.target.value)}
                className="h-9 rounded-xl border border-orange-100 px-3 text-sm outline-none focus:border-orange-400" />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-slate-500 flex items-center gap-1"><CalendarDays className="size-3.5" /> Đến ngày</label>
              <input type="date" value={denNgay} onChange={e => setDenNgay(e.target.value)}
                className="h-9 rounded-xl border border-orange-100 px-3 text-sm outline-none focus:border-orange-400" />
            </div>
          </div>
        )}
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-orange-100 bg-white shadow-sm">
        {loading ? (
          <div className="flex h-64 items-center justify-center">
            <div className="h-10 w-10 animate-spin rounded-full border-4 border-orange-400 border-t-transparent" />
          </div>
        ) : items.length === 0 ? (
          <div className="flex h-64 flex-col items-center justify-center gap-3 text-slate-400">
            <AlertCircle className="size-12 text-slate-200" />
            <p className="text-lg font-semibold text-slate-500">Không có dữ liệu nhật ký</p>
            <p className="text-sm">Chưa có bản ghi nhật ký nào hoặc không tìm thấy kết quả phù hợp.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-orange-100 bg-orange-50/60">
                  <th className="px-4 py-3.5 text-left text-xs font-bold uppercase tracking-wider text-slate-500">STT</th>
                  <th className="px-4 py-3.5 text-left text-xs font-bold uppercase tracking-wider text-slate-500">Người thực hiện</th>
                  <th className="px-4 py-3.5 text-left text-xs font-bold uppercase tracking-wider text-slate-500">Hành động</th>
                  <th className="px-4 py-3.5 text-left text-xs font-bold uppercase tracking-wider text-slate-500">Phân hệ</th>
                  <th className="px-4 py-3.5 text-left text-xs font-bold uppercase tracking-wider text-slate-500 max-w-xs">Mô tả</th>
                  <th className="px-4 py-3.5 text-left text-xs font-bold uppercase tracking-wider text-slate-500 whitespace-nowrap">Thời gian</th>
                  <th className="px-4 py-3.5 text-center text-xs font-bold uppercase tracking-wider text-slate-500">Chi tiết</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-orange-50">
                {items.map((item, idx) => (
                  <tr key={item.id} className="group transition hover:bg-orange-50/40">
                    {/* STT */}
                    <td className="px-4 py-3 text-xs text-slate-400">
                      {(page - 1) * PAGE_SIZE + idx + 1}
                    </td>

                    {/* Người thực hiện */}
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        {item.anhDaiDien ? (
                          <img src={item.anhDaiDien} alt={item.tenNguoiDung}
                            className="size-8 rounded-full object-cover ring-2 ring-orange-100" />
                        ) : (
                          <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-orange-100 text-xs font-bold text-orange-700">
                            {getInitials(item.tenNguoiDung)}
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-slate-800">{item.tenNguoiDung}</p>
                          {item.email && <p className="truncate text-xs text-slate-400">{item.email}</p>}
                        </div>
                      </div>
                    </td>

                    {/* Hành động */}
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${getHanhDongStyle(item.hanhDong)}`}>
                        {getHanhDongIcon(item.hanhDong)}
                        {item.hanhDong}
                      </span>
                    </td>

                    {/* Phân hệ */}
                    <td className="px-4 py-3">
                      <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
                        {getDoiTuongLabel(item.tenDoiTuong)}
                      </span>
                    </td>

                    {/* Mô tả */}
                    <td className="max-w-xs px-4 py-3">
                      <p className="line-clamp-2 text-sm text-slate-700">{item.moTa || '—'}</p>
                    </td>

                    {/* Thời gian */}
                    <td className="px-4 py-3 whitespace-nowrap text-xs text-slate-500">
                      {formatDateTime(item.ngayTao)}
                    </td>

                    {/* Chi tiết */}
                    <td className="px-4 py-3 text-center">
                      <button
                        onClick={() => setSelectedItem(item)}
                        className="inline-flex items-center rounded-lg p-1.5 text-slate-400 transition hover:bg-blue-50 hover:text-blue-600"
                        title="Xem chi tiết"
                      >
                        <Info className="size-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-xs text-slate-500">
            Hiển thị {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, total)} / <b>{total}</b> bản ghi
          </p>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1}
              className="inline-flex items-center rounded-xl border border-orange-100 bg-white px-3 py-2 text-sm text-slate-600 transition hover:bg-orange-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft className="size-4" />
            </button>
            {Array.from({ length: Math.min(totalPages, 7) }, (_, i) => {
              let p: number
              if (totalPages <= 7) p = i + 1
              else if (page <= 4) p = i + 1
              else if (page >= totalPages - 3) p = totalPages - 6 + i
              else p = page - 3 + i
              return (
                <button
                  key={p}
                  onClick={() => setPage(p)}
                  className={`inline-flex h-9 w-9 items-center justify-center rounded-xl border text-sm font-medium transition ${p === page
                    ? 'border-orange-500 bg-orange-500 text-white shadow-sm'
                    : 'border-orange-100 bg-white text-slate-600 hover:bg-orange-50'}`}
                >
                  {p}
                </button>
              )
            })}
            <button
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="inline-flex items-center rounded-xl border border-orange-100 bg-white px-3 py-2 text-sm text-slate-600 transition hover:bg-orange-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronRight className="size-4" />
            </button>
          </div>
        </div>
      )}

      {/* Detail Modal */}
      {selectedItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4" onClick={() => setSelectedItem(null)}>
          <div
            className="w-full max-w-lg overflow-hidden rounded-3xl bg-white shadow-2xl"
            onClick={e => e.stopPropagation()}
          >
            {/* Modal header */}
            <div className="flex items-center justify-between border-b border-slate-100 p-5">
              <div className="flex items-center gap-3">
                <div className="flex size-10 items-center justify-center rounded-xl bg-orange-100 text-orange-600">
                  <Activity className="size-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900">Chi tiết nhật ký</h3>
                  <p className="text-xs text-slate-400">ID #{selectedItem.id}</p>
                </div>
              </div>
              <button onClick={() => setSelectedItem(null)} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition">
                <X className="size-5" />
              </button>
            </div>

            {/* Modal body */}
            <div className="flex flex-col gap-4 p-5">
              {/* Người thực hiện */}
              <div className="flex items-center gap-3 rounded-2xl bg-slate-50 p-4">
                {selectedItem.anhDaiDien ? (
                  <img src={selectedItem.anhDaiDien} alt={selectedItem.tenNguoiDung}
                    className="size-12 rounded-full object-cover ring-2 ring-orange-100" />
                ) : (
                  <div className="flex size-12 items-center justify-center rounded-full bg-orange-100 text-sm font-bold text-orange-700">
                    {getInitials(selectedItem.tenNguoiDung)}
                  </div>
                )}
                <div>
                  <p className="font-semibold text-slate-900">{selectedItem.tenNguoiDung}</p>
                  {selectedItem.email && <p className="text-sm text-slate-500">{selectedItem.email}</p>}
                  {selectedItem.soDienThoai && <p className="text-xs text-slate-400">{selectedItem.soDienThoai}</p>}
                </div>
              </div>

              {/* Info grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-2xl border border-slate-100 bg-slate-50/60 p-3.5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Hành động</p>
                  <span className={`mt-1.5 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${getHanhDongStyle(selectedItem.hanhDong)}`}>
                    {getHanhDongIcon(selectedItem.hanhDong)}
                    {selectedItem.hanhDong}
                  </span>
                </div>
                <div className="rounded-2xl border border-slate-100 bg-slate-50/60 p-3.5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Phân hệ</p>
                  <p className="mt-1.5 font-semibold text-slate-800">{getDoiTuongLabel(selectedItem.tenDoiTuong)}</p>
                  <p className="text-xs text-slate-400">ID đối tượng: #{selectedItem.idDoiTuong}</p>
                </div>
                <div className="sm:col-span-2 rounded-2xl border border-slate-100 bg-slate-50/60 p-3.5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Thời gian thực hiện</p>
                  <p className="mt-1.5 font-semibold text-slate-800">{formatDateTime(selectedItem.ngayTao)}</p>
                </div>
              </div>

              {/* Mô tả */}
              {selectedItem.moTa && (
                <div className="rounded-2xl border border-slate-200/80 bg-slate-50/40 p-4">
                  <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">Mô tả chi tiết</p>
                  <p className="text-sm leading-relaxed text-slate-700">{selectedItem.moTa}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal Dọn dẹp nhật ký cũ */}
      {showCleanModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4" onClick={() => !cleaning && setShowCleanModal(false)}>
          <div
            className="w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl"
            onClick={e => e.stopPropagation()}
          >
            {/* Modal header */}
            <div className="flex items-center justify-between border-b border-slate-100 p-5">
              <div className="flex items-center gap-3">
                <div className="flex size-10 items-center justify-center rounded-xl bg-red-100 text-red-600">
                  <Trash2 className="size-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900">Dọn dẹp nhật ký cũ</h3>
                </div>
              </div>
              <button
                disabled={cleaning}
                onClick={() => setShowCleanModal(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition disabled:opacity-50"
              >
                <X className="size-5" />
              </button>
            </div>

            {/* Modal body */}
            <div className="flex flex-col gap-4 p-5">
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Chọn thời gian lưu giữ
                </label>
                <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {[
                    { days: 30, label: 'Cũ hơn 30 ngày (~1 tháng)' },
                    { days: 60, label: 'Cũ hơn 60 ngày (~2 tháng)' },
                    { days: 90, label: 'Cũ hơn 90 ngày (~3 tháng)' },
                    { days: 180, label: 'Cũ hơn 180 ngày (~6 tháng)' },
                  ].map(opt => (
                    <button
                      key={opt.days}
                      type="button"
                      disabled={cleaning}
                      onClick={() => setCleanDays(opt.days)}
                      className={`rounded-xl border p-3 text-left transition ${
                        cleanDays === opt.days
                          ? 'border-orange-500 bg-orange-50/70 font-semibold text-orange-800 ring-1 ring-orange-400'
                          : 'border-slate-200 bg-slate-50/50 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <p className="text-xs font-bold">{opt.days} ngày</p>
                      <p className="text-[11px] text-slate-500 mt-0.5">{opt.label}</p>
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
                Mốc xóa: Xóa các bản ghi trước ngày <span className="font-bold text-slate-900">{getCutoffDate(cleanDays)}</span>
              </div>
            </div>

            {/* Modal footer */}
            <div className="flex items-center justify-end gap-2 border-t border-slate-100 bg-slate-50/50 p-4">
              <button
                type="button"
                disabled={cleaning}
                onClick={() => setShowCleanModal(false)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100 transition disabled:opacity-50"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                disabled={cleaning}
                onClick={handleCleanLogs}
                className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700 shadow-sm transition disabled:opacity-50"
              >
                {cleaning ? (
                  <>
                    <div className="size-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    Đang dọn dẹp...
                  </>
                ) : (
                  <>
                    <Trash2 className="size-4" />
                    Xác nhận dọn dẹp
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
