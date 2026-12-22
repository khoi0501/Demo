import { useEffect, useState } from 'react'
import { AlertTriangle, Building2, FileText, MapPin, Phone, Printer, X } from 'lucide-react'
import { fetchThongTinToaNha } from '../services/api'

export interface HoaDonReceiptChiTiet {
  id: number
  tenPhi: string
  dienGiai?: string | null
  soLuong: number
  donViTinh?: string | null
  donGia: number
  thanhTien: number
}

export interface HoaDonReceiptThanhToan {
  id: number
  maGiaoDich: string
  soTien: number
  tenPhuongThuc: string
  ngayThanhToan: string
  nguoiXacNhan?: string | null
  ghiChu?: string | null
}

export interface HoaDonReceiptData {
  id: number
  soHoaDon: string
  maCanHo: string
  thang: number
  nam: number
  ngayLap: string
  hanThanhToan?: string | null
  tongTien: number
  soTienDaTra: number
  conLai: number
  trangThai: number
  tenTrangThai: string
  ghiChu?: string | null
  nguoiTao?: string | null
  ngayTao?: string | null
  chiTiet?: HoaDonReceiptChiTiet[]
  danhSachThanhToan?: HoaDonReceiptThanhToan[]
}

export function formatVND(n: number) {
  return (n ?? 0).toLocaleString('vi-VN') + ' ₫'
}

export function formatDate(val?: string | null, includeTime = false): string {
  if (!val) return '—'
  const m = val.match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}:\d{2}))?/)
  if (m) {
    const base = `${m[3]}/${m[2]}/${m[1]}`
    return includeTime && m[4] ? `${base} ${m[4]}` : base
  }
  return val
}

export function getOverdueDays(hanThanhToan?: string | null, trangThai?: number, conLai?: number): number {
  if (!hanThanhToan) return 0
  if (trangThai === 3 || trangThai === 5 || trangThai === 0) return 0
  if (conLai !== undefined && conLai <= 0) return 0
  const m = hanThanhToan.match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (!m) return 0
  const due = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const diff = Math.floor((today.getTime() - due.getTime()) / (1000 * 60 * 60 * 24))
  return diff > 0 ? diff : 0
}

export function TrangThaiBadge({ trangThai, ten }: { trangThai: number; ten: string }) {
  const cls: Record<number, string> = {
    0: 'bg-slate-100 text-slate-700',
    1: 'bg-blue-100 text-blue-700',
    3: 'bg-green-100 text-green-700',
    4: 'bg-red-100 text-red-700',
    5: 'bg-gray-100 text-gray-500',
  }
  return (
    <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${cls[trangThai] ?? 'bg-gray-100 text-gray-600'}`}>
      {ten}
    </span>
  )
}

interface HoaDonReceiptModalProps {
  hd: HoaDonReceiptData | null
  loading?: boolean
  onClose: () => void
  extraContent?: React.ReactNode
}

export default function HoaDonReceiptModal({ hd, loading, onClose, extraContent }: HoaDonReceiptModalProps) {
  const [toaNha, setToaNha] = useState<{
    tenToaNha?: string
    diaChi?: string
    phuong?: string
    quan?: string
    tinhThanh?: string
    soHotline?: string
  } | null>(null)

  useEffect(() => {
    let mounted = true
    fetchThongTinToaNha()
      .then((res) => {
        if (!mounted) return
        if (res?.success && res?.data?.daKhoiTao && res?.data?.data) {
          setToaNha(res.data.data)
        }
      })
      .catch(() => {})
    return () => {
      mounted = false
    }
  }, [])

  if (!hd && !loading) return null

  const buildingName = toaNha?.tenToaNha?.trim() || 'Skyline Residence'
  const hotline = toaNha?.soHotline?.trim() || '1900 0000'
  const fullAddress =
    [toaNha?.diaChi, toaNha?.phuong, toaNha?.quan, toaNha?.tinhThanh]
      .map((s) => s?.trim())
      .filter(Boolean)
      .join(', ') || 'Ban Quản Lý Tòa Nhà'
  const overdueDays = hd ? getOverdueDays(hd.hanThanhToan, hd.trangThai, hd.conLai) : 0

  return (
    <div
      id="hoa-don-print-overlay"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-2 sm:p-4"
      onClick={onClose}
    >
      <div
        id="hoa-don-print-card"
        className="relative flex max-h-[94vh] sm:max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {loading || !hd ? (
          <div className="p-8 sm:p-12 text-center text-sm text-slate-400">Đang tải hóa đơn...</div>
        ) : (
          <>
            {/* Thanh công cụ trên màn hình (ẩn khi in) */}
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 bg-[#f4f7fe] px-4 sm:px-6 py-3 no-print">
              <div className="flex items-center gap-2 text-xs sm:text-sm font-medium text-slate-700 min-w-0">
                <FileText className="size-4 text-blue-600 shrink-0" />
                <span className="truncate">Phiếu thông báo phí dịch vụ — {hd.soHoaDon}</span>
              </div>
              <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="flex items-center gap-1.5 rounded-lg bg-blue-600 px-2.5 sm:px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 transition whitespace-nowrap"
                >
                  <Printer className="size-3.5 shrink-0" />
                  In hóa đơn
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-white transition shrink-0"
                  aria-label="Đóng"
                >
                  <X className="size-4" />
                </button>
              </div>
            </div>

            {/* Nội dung biên lai / hóa đơn */}
            <div className="hoa-don-scroll-body flex-1 overflow-y-auto px-3.5 py-4 sm:px-7 sm:py-6">
              {/* Header giống mẫu biên lai: Trái (Hotline + Địa chỉ), Phải (Logo tòa nhà) */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b-2 border-blue-600">
                <div className="space-y-1 text-xs text-slate-600">
                  <div className="flex items-center gap-2">
                    <Phone className="size-3.5 text-blue-600 shrink-0" />
                    <span className="font-semibold text-slate-800">{hotline}</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <MapPin className="size-3.5 text-blue-600 shrink-0 mt-0.5" />
                    <span className="max-w-sm leading-snug">{fullAddress}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Building2 className="size-7 text-blue-600 shrink-0" />
                  <span className="text-lg font-extrabold tracking-tight text-blue-700">{buildingName}</span>
                </div>
              </div>

              {/* Tiêu đề chính căn giữa */}
              <div className="my-4 sm:my-5 text-center">
                <h2 className="text-lg sm:text-xl font-bold text-slate-800">Hóa đơn phí dịch vụ căn hộ</h2>
                <p className="mt-0.5 text-xs text-slate-500">(Service Payment Invoice)</p>
              </div>

              {overdueDays > 0 && (
                <div className="no-print mb-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800">
                  <AlertTriangle className="size-4 shrink-0 text-rose-600 mt-0.5" />
                  <div>
                    <p className="font-bold text-rose-900">
                      Hóa đơn đã quá hạn thanh toán {overdueDays} ngày (Hạn: {formatDate(hd.hanThanhToan)})
                    </p>
                    <p className="mt-0.5 text-rose-700">
                      Vui lòng hoàn tất thanh toán số tiền còn lại <b>{formatVND(hd.conLai)}</b> trong thời gian sớm nhất.
                    </p>
                  </div>
                </div>
              )}

              {/* Bảng thông tin khung viền chuẩn biên lai (xếp dọc trên mobile, bảng 2 cột trên sm+ và bản in) */}
              <div className="border border-slate-300 text-sm">
                <table className="block w-full border-collapse sm:table print:table">
                  <tbody className="block sm:table-row-group print:table-row-group">
                    {/* Số hóa đơn & Trạng thái */}
                    <tr className="block border-b border-slate-300 sm:table-row print:table-row">
                      <td className="block border-b border-slate-200 bg-blue-50/40 px-3 py-2 align-top sm:table-cell sm:w-[33%] sm:border-b-0 sm:border-r sm:border-slate-300 print:table-cell print:w-[33%] print:border-b-0 print:border-r print:border-slate-300">
                        <p className="font-semibold text-slate-800">Số hóa đơn</p>
                        <p className="text-[11px] italic text-slate-500">Invoice Number</p>
                      </td>
                      <td className="block px-3 py-2 sm:table-cell print:table-cell">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-mono font-semibold text-slate-900">{hd.soHoaDon}</span>
                          <TrangThaiBadge trangThai={hd.trangThai} ten={hd.tenTrangThai} />
                        </div>
                      </td>
                    </tr>

                    {/* Căn hộ & Kỳ thanh toán */}
                    <tr className="block border-b border-slate-300 sm:table-row print:table-row">
                      <td className="block border-b border-slate-200 bg-blue-50/40 px-3 py-2 align-top sm:table-cell sm:border-b-0 sm:border-r sm:border-slate-300 print:table-cell print:border-b-0 print:border-r print:border-slate-300">
                        <p className="font-semibold text-slate-800">Căn hộ / Kỳ thu phí</p>
                        <p className="text-[11px] italic text-slate-500">Apartment / Billing Period</p>
                      </td>
                      <td className="block px-3 py-2 font-medium text-slate-800 sm:table-cell print:table-cell">
                        Căn hộ <span className="font-bold text-blue-700">{hd.maCanHo}</span> — Kỳ tháng {hd.thang}/{hd.nam}
                      </td>
                    </tr>

                    {/* Ngày lập & Hạn thanh toán (chia 2 cột trên sm+) */}
                    <tr className="block border-b border-slate-300 sm:table-row print:table-row">
                      <td className="block border-b border-slate-200 bg-blue-50/40 px-3 py-2 align-top sm:table-cell sm:border-b-0 sm:border-r sm:border-slate-300 print:table-cell print:border-b-0 print:border-r print:border-slate-300">
                        <p className="font-semibold text-slate-800">Ngày lập hóa đơn</p>
                        <p className="text-[11px] italic text-slate-500">Issue Date</p>
                      </td>
                      <td className="block p-0 sm:table-cell print:table-cell">
                        <div className="grid grid-cols-1 sm:grid-cols-2 print:grid-cols-2">
                          <div className="px-3 py-2 text-slate-800 font-medium">{formatDate(hd.ngayLap)}</div>
                          <div className="border-t border-slate-200 sm:border-t-0 sm:border-l sm:border-slate-300 print:border-t-0 print:border-l print:border-slate-300 px-3 py-2 flex items-center justify-between gap-2">
                            <div>
                              <span className="font-semibold text-slate-700 text-xs">Hạn thanh toán</span>
                              <p className="text-[10px] italic text-slate-500">Due Date</p>
                            </div>
                            <span className="font-semibold text-slate-900">{formatDate(hd.hanThanhToan)}</span>
                          </div>
                        </div>
                      </td>
                    </tr>

                    {/* Người lập & Ngày tạo (chia 2 cột trên sm+) */}
                    <tr className="block border-b border-slate-300 sm:table-row print:table-row">
                      <td className="block border-b border-slate-200 bg-blue-50/40 px-3 py-2 align-top sm:table-cell sm:border-b-0 sm:border-r sm:border-slate-300 print:table-cell print:border-b-0 print:border-r print:border-slate-300">
                        <p className="font-semibold text-slate-800">Người lập phiếu</p>
                        <p className="text-[11px] italic text-slate-500">Issued By</p>
                      </td>
                      <td className="block p-0 sm:table-cell print:table-cell">
                        <div className="grid grid-cols-1 sm:grid-cols-2 print:grid-cols-2">
                          <div className="px-3 py-2 text-slate-800">{hd.nguoiTao?.trim() || 'Ban Quản Lý'}</div>
                          <div className="border-t border-slate-200 sm:border-t-0 sm:border-l sm:border-slate-300 print:border-t-0 print:border-l print:border-slate-300 px-3 py-2 flex items-center justify-between gap-2">
                            <div>
                              <span className="font-semibold text-slate-700 text-xs">Ngày tạo</span>
                              <p className="text-[10px] italic text-slate-500">Created Time</p>
                            </div>
                            <span className="text-xs text-slate-700">
                              {hd.ngayTao ? formatDate(hd.ngayTao, true) : formatDate(hd.ngayLap)}
                            </span>
                          </div>
                        </div>
                      </td>
                    </tr>

                    {/* Chi tiết các khoản phí */}
                    <tr className="block border-b border-slate-300 sm:table-row print:table-row">
                      <td className="block border-b border-slate-200 bg-blue-50/40 px-3 py-2.5 align-top sm:table-cell sm:border-b-0 sm:border-r sm:border-slate-300 print:table-cell print:border-b-0 print:border-r print:border-slate-300">
                        <p className="font-semibold text-slate-800">Chi tiết các khoản phí</p>
                        <p className="text-[11px] italic text-slate-500">Fee Details</p>
                      </td>
                      <td className="block p-0 sm:table-cell print:table-cell">
                        {/* Mobile card view (< 640px) */}
                        <div className="divide-y divide-slate-200 sm:hidden print:hidden">
                          {(hd.chiTiet ?? []).map((ct) => (
                            <div key={ct.id} className="px-3 py-2.5 text-xs space-y-1">
                              <div className="flex items-start justify-between gap-2">
                                <span className="font-semibold text-slate-800">{ct.tenPhi}</span>
                                <span className="font-bold text-slate-900 whitespace-nowrap tabular-nums">
                                  {formatVND(ct.thanhTien)}
                                </span>
                              </div>
                              {ct.dienGiai && (
                                <p className="text-[11px] text-slate-500">{ct.dienGiai}</p>
                              )}
                              <div className="flex items-center justify-between gap-2 text-[11px] text-slate-600 tabular-nums pt-0.5">
                                <span>SL: {ct.soLuong.toLocaleString('vi-VN')} {ct.donViTinh ?? ''}</span>
                                <span>Đơn giá: {formatVND(ct.donGia)}</span>
                              </div>
                            </div>
                          ))}
                        </div>

                        {/* Desktop & Print table view (sm+ & print) */}
                        <div className="hidden sm:block print:block overflow-x-auto">
                          <table className="w-full text-xs border-collapse">
                            <thead className="bg-blue-50/70 text-blue-900 border-b border-slate-200">
                              <tr>
                                <th className="px-2.5 py-2 text-left font-semibold">Khoản phí</th>
                                <th className="px-2.5 py-2 text-left font-semibold">Diễn giải</th>
                                <th className="px-2.5 py-2 text-center font-semibold whitespace-nowrap">SL</th>
                                <th className="px-2.5 py-2 text-right font-semibold whitespace-nowrap">Đơn giá</th>
                                <th className="px-2.5 py-2 text-right font-semibold whitespace-nowrap">Thành tiền</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200">
                              {(hd.chiTiet ?? []).map((ct) => (
                                <tr key={ct.id}>
                                  <td className="px-2.5 py-2 font-medium text-slate-800">{ct.tenPhi}</td>
                                  <td className="px-2.5 py-2 text-slate-500">{ct.dienGiai ?? '—'}</td>
                                  <td className="px-2.5 py-2 text-center text-slate-700 whitespace-nowrap tabular-nums">
                                    {ct.soLuong.toLocaleString('vi-VN')} {ct.donViTinh ?? ''}
                                  </td>
                                  <td className="px-2.5 py-2 text-right text-slate-700 whitespace-nowrap tabular-nums">{formatVND(ct.donGia)}</td>
                                  <td className="px-2.5 py-2 text-right font-semibold text-slate-900 whitespace-nowrap tabular-nums">{formatVND(ct.thanhTien)}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </td>
                    </tr>

                    {/* Số tiền & Thanh toán */}
                    <tr className="block border-b border-slate-300 sm:table-row print:table-row">
                      <td className="block border-b border-slate-200 bg-blue-50/40 px-3 py-2.5 align-top sm:table-cell sm:border-b-0 sm:border-r sm:border-slate-300 print:table-cell print:border-b-0 print:border-r print:border-slate-300">
                        <p className="font-semibold text-slate-800">Số tiền thanh toán</p>
                        <p className="text-[11px] italic text-slate-500">Amount Summary</p>
                      </td>
                      <td className="block p-0 sm:table-cell print:table-cell">
                        <div className="grid grid-cols-1 sm:grid-cols-2 print:grid-cols-2">
                          <div className="px-3 py-2.5 space-y-1 text-xs">
                            <div className="flex justify-between gap-2">
                              <span className="text-slate-600">Tổng tiền hóa đơn:</span>
                              <span className="font-semibold text-slate-900 whitespace-nowrap tabular-nums">{formatVND(hd.tongTien)}</span>
                            </div>
                            <div className="flex justify-between gap-2">
                              <span className="text-slate-600">Đã thanh toán:</span>
                              <span className="font-semibold text-emerald-600 whitespace-nowrap tabular-nums">{formatVND(hd.soTienDaTra)}</span>
                            </div>
                          </div>
                          <div className="border-t border-slate-200 sm:border-t-0 sm:border-l sm:border-slate-300 print:border-t-0 print:border-l print:border-slate-300 bg-blue-50/30 px-3 py-2.5 flex items-center justify-between gap-2">
                            <div>
                              <p className="text-xs font-semibold text-slate-800">Còn phải nộp</p>
                              <p className="text-[10px] italic text-slate-500">Balance Due</p>
                            </div>
                            <span className="text-base font-bold text-blue-700 whitespace-nowrap tabular-nums">{formatVND(hd.conLai)}</span>
                          </div>
                        </div>
                      </td>
                    </tr>

                    {/* Lịch sử thanh toán */}
                    <tr className="block border-b border-slate-300 sm:table-row print:table-row">
                      <td className="block border-b border-slate-200 bg-blue-50/40 px-3 py-2.5 align-top sm:table-cell sm:border-b-0 sm:border-r sm:border-slate-300 print:table-cell print:border-b-0 print:border-r print:border-slate-300">
                        <p className="font-semibold text-slate-800">Lịch sử thanh toán</p>
                        <p className="text-[11px] italic text-slate-500">Payment History</p>
                      </td>
                      <td className={!hd.danhSachThanhToan || hd.danhSachThanhToan.length === 0 ? 'block px-3 py-2.5 text-xs text-slate-500 italic sm:table-cell print:table-cell' : 'block p-0 sm:table-cell print:table-cell'}>
                        {!hd.danhSachThanhToan || hd.danhSachThanhToan.length === 0 ? (
                          'Chưa có giao dịch thanh toán'
                        ) : (
                          <>
                            {/* Mobile card view (< 640px) */}
                            <div className="divide-y divide-slate-200 sm:hidden print:hidden">
                              {hd.danhSachThanhToan.map((tt) => (
                                <div key={tt.id} className="px-3 py-2 text-xs space-y-1">
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="font-mono font-medium text-slate-700">{tt.maGiaoDich}</span>
                                    <span className="font-semibold text-emerald-600 whitespace-nowrap tabular-nums">
                                      {formatVND(tt.soTien)}
                                    </span>
                                  </div>
                                  <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                                    <span>{formatDate(tt.ngayThanhToan, true)}</span>
                                    <span>{tt.tenPhuongThuc}</span>
                                  </div>
                                </div>
                              ))}
                            </div>

                            {/* Desktop & Print table view (sm+ & print) */}
                            <div className="hidden sm:block print:block overflow-x-auto">
                              <table className="w-full text-xs border-collapse">
                                <thead className="bg-blue-50/70 text-blue-900 border-b border-slate-200">
                                  <tr>
                                    <th className="px-2.5 py-1.5 text-left font-semibold">Mã GD</th>
                                    <th className="px-2.5 py-1.5 text-left font-semibold">Ngày</th>
                                    <th className="px-2.5 py-1.5 text-left font-semibold">Phương thức</th>
                                    <th className="px-2.5 py-1.5 text-right font-semibold">Số tiền</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-200">
                                  {hd.danhSachThanhToan.map((tt) => (
                                    <tr key={tt.id}>
                                      <td className="px-2.5 py-1.5 font-mono text-slate-700 whitespace-nowrap">{tt.maGiaoDich}</td>
                                      <td className="px-2.5 py-1.5 text-slate-600 whitespace-nowrap">{formatDate(tt.ngayThanhToan, true)}</td>
                                      <td className="px-2.5 py-1.5 text-slate-600">{tt.tenPhuongThuc}</td>
                                      <td className="px-2.5 py-1.5 text-right font-semibold text-emerald-600 whitespace-nowrap tabular-nums">{formatVND(tt.soTien)}</td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </>
                        )}
                      </td>
                    </tr>

                    {/* Nội dung / Ghi chú */}
                    <tr className="block sm:table-row print:table-row">
                      <td className="block border-b border-slate-200 bg-blue-50/40 px-3 py-2 align-top sm:table-cell sm:border-b-0 sm:border-r sm:border-slate-300 print:table-cell print:border-b-0 print:border-r print:border-slate-300">
                        <p className="font-semibold text-slate-800">Nội dung / Ghi chú</p>
                        <p className="text-[11px] italic text-slate-500">Details of Payment</p>
                      </td>
                      <td className="block px-3 py-2 text-xs text-slate-700 sm:table-cell print:table-cell">
                        {hd.ghiChu?.trim() || `Thanh toán phí dịch vụ căn hộ ${hd.maCanHo} kỳ ${hd.thang}/${hd.nam}.`}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Nội dung bổ sung (VD: mã QR thanh toán VietQR cho Cư dân, tự ẩn khi in) */}
              {extraContent && <div className="mt-5 no-print">{extraContent}</div>}
            </div>
          </>
        )}

        {/* CSS in ấn: ẩn header/footer trình duyệt, ẩn nền và căn 1 trang A4 */}
        <style>{`
          @media print {
            @page {
              size: A4 portrait;
              margin: 0;
            }
            html, body {
              margin: 0 !important;
              padding: 0 !important;
              background: #ffffff !important;
              height: auto !important;
              min-height: auto !important;
              overflow: visible !important;
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
            }
            header, aside, nav, footer, .no-print, .no-print * {
              display: none !important;
            }
            #root, main, div[class*="min-h-screen"] {
              margin: 0 !important;
              padding: 0 !important;
              height: auto !important;
              min-height: auto !important;
              background: #ffffff !important;
            }
            #hoa-don-print-overlay {
              position: static !important;
              inset: auto !important;
              display: block !important;
              padding: 12mm 15mm !important;
              background: #ffffff !important;
              height: auto !important;
            }
            #hoa-don-print-card {
              max-height: none !important;
              max-width: 100% !important;
              width: 100% !important;
              box-shadow: none !important;
              border-radius: 0 !important;
              overflow: visible !important;
              border: none !important;
              page-break-after: avoid !important;
              break-after: avoid !important;
            }
            .hoa-don-scroll-body {
              overflow: visible !important;
              padding: 0 !important;
            }
          }
        `}</style>
      </div>
    </div>
  )
}
