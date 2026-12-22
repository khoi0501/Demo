import { useState, useEffect } from 'react'
import {
  ClipboardList,
  CheckCircle2,
  Clock,
  ChevronRight,
  Star,
  Circle,
  CheckSquare,
  AlignLeft,
  Users,
  ArrowLeft,
} from 'lucide-react'
import Toast, { type ToastData } from './Toast'
import { cuDanGetDanhSach, cuDanGetChiTietKhaoSat, cuDanNopBai } from '../services/khaoSatApi'

const LOAI_ICON: Record<number, React.ReactNode> = {
  1: <AlignLeft className="size-4 text-slate-400" />,
  2: <Circle className="size-4 text-orange-400" />,
  3: <CheckSquare className="size-4 text-orange-400" />,
  4: <Star className="size-4 text-amber-400" />,
}

const formatNgay = (dateStr?: string | Date | null) => {
  if (!dateStr) return ''
  const d = new Date(dateStr)
  if (isNaN(d.getTime())) return ''
  const day = String(d.getDate()).padStart(2, '0')
  const month = String(d.getMonth() + 1).padStart(2, '0')
  return `${day}/${month}/${d.getFullYear()}`
}

export default function KhaoSatCuDan() {
  const [danhSach, setDanhSach] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [activeKhaoSat, setActiveKhaoSat] = useState<any>(null)
  const [answers, setAnswers] = useState<Record<number, any>>({})
  const [submitting, setSubmitting] = useState(false)
  const [done, setDone] = useState(false)
  const [toast, setToast] = useState<ToastData | null>(null)
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type })
    setTimeout(() => setToast(null), 3000)
  }

  useEffect(() => {
    setLoading(true)
    cuDanGetDanhSach()
      .then(async r => {
        if (r.success) {
          const raw = r.data || []
          // Đồng bộ trạng thái đã làm khảo sát từ backend
          const checked = await Promise.all(
            raw.map(async (ks: any) => {
              if (ks.daLamKhaoSat) return ks
              try {
                const detail = await cuDanGetChiTietKhaoSat(ks.id)
                if (detail.success && detail.data?.daLamKhaoSat) {
                  return { ...ks, daLamKhaoSat: true }
                }
              } catch {}
              return ks
            })
          )
          setDanhSach(checked)
        }
      })
      .catch(() => showToast('Lỗi tải danh sách khảo sát', 'error'))
      .finally(() => setLoading(false))
  }, [])

  const openKhaoSat = async (ks: any) => {
    try {
      const res = await cuDanGetChiTietKhaoSat(ks.id)
      if (res.success) {
        const isCompleted = res.data?.daLamKhaoSat || ks.daLamKhaoSat
        setActiveKhaoSat({ ...res.data, daLamKhaoSat: isCompleted })
        setAnswers({})
        setDone(Boolean(isCompleted))
        if (isCompleted) {
          setDanhSach(prev => prev.map(item => (item.id === ks.id ? { ...item, daLamKhaoSat: true } : item)))
        }
      } else {
        showToast(res.message || 'Lỗi khi tải khảo sát', 'error')
      }
    } catch {
      showToast('Lỗi kết nối', 'error')
    }
  }

  const setAnswer = (idCauHoi: number, value: any) => {
    setAnswers(prev => ({ ...prev, [idCauHoi]: value }))
  }

  const toggleMultiChoice = (idCauHoi: number, idLuaChon: number) => {
    setAnswers(prev => {
      const cur: number[] = prev[idCauHoi]?.dsIdLuaChon || []
      const next = cur.includes(idLuaChon) ? cur.filter(x => x !== idLuaChon) : [...cur, idLuaChon]
      return { ...prev, [idCauHoi]: { dsIdLuaChon: next } }
    })
  }

  const handleSubmit = async () => {
    if (!activeKhaoSat) return

    // Kiểm tra bắt buộc
    const unanswered = activeKhaoSat.cauHois?.filter((ch: any) => {
      if (!ch.batBuocTraLoi) return false
      const ans = answers[ch.id]
      if (!ans) return true
      if (ch.loaiCauHoi === 1 && !ans.noiDungTraLoi?.trim()) return true
      if (ch.loaiCauHoi === 2 && !ans.idLuaChon) return true
      if (ch.loaiCauHoi === 3 && (!ans.dsIdLuaChon || ans.dsIdLuaChon.length === 0)) return true
      if (ch.loaiCauHoi === 4 && !ans.giaTriThangDiem) return true
      return false
    })

    if (unanswered?.length > 0) return showToast('Vui lòng trả lời tất cả câu hỏi bắt buộc', 'error')

    setSubmitting(true)
    try {
      const dsTraLoi = activeKhaoSat.cauHois.map((ch: any) => {
        const ans = answers[ch.id] || {}
        return { idCauHoi: ch.id, ...ans }
      })

      const res = await cuDanNopBai({ idKhaoSat: activeKhaoSat.id, dsTraLoi })
      if (res.success) {
        setDone(true)
        // Cập nhật trạng thái đã làm trong danh sách
        setDanhSach(prev => prev.map(ks => (ks.id === activeKhaoSat.id ? { ...ks, daLamKhaoSat: true } : ks)))
      } else {
        showToast(res.message || 'Có lỗi khi nộp bài', 'error')
      }
    } catch {
      showToast('Không thể kết nối server', 'error')
    } finally {
      setSubmitting(false)
    }
  }

  // ─── Màn hình làm khảo sát ────────────────────────────────
  if (activeKhaoSat) {
    return (
      <div className="space-y-6 max-w-4xl mx-auto py-2">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setActiveKhaoSat(null)}
            className="flex size-10 shrink-0 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-blue-600 transition shadow-2xs cursor-pointer"
            title="Quay lại danh sách"
          >
            <ArrowLeft className="size-5" />
          </button>
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">{activeKhaoSat.tieuDe}</h2>
            {activeKhaoSat.moTa && <p className="text-sm text-slate-500 mt-0.5">{activeKhaoSat.moTa}</p>}
          </div>
        </div>

        {done ? (
          <div className="flex flex-col items-center justify-center py-20 text-center rounded-3xl border border-slate-100 bg-white p-8 sm:p-12 shadow-xs">
            <div className="flex size-20 items-center justify-center rounded-2xl bg-emerald-50 border border-emerald-100 mb-4">
              <CheckCircle2 className="size-10 text-emerald-500" />
            </div>
            <h3 className="text-2xl font-bold text-slate-900">
              {activeKhaoSat?.daLamKhaoSat ? 'Bạn đã hoàn thành khảo sát này!' : 'Cảm ơn bạn đã tham gia!'}
            </h3>
            <p className="text-slate-500 text-center max-w-sm mt-2 text-sm leading-relaxed">
              {activeKhaoSat?.daLamKhaoSat
                ? 'Ý kiến đóng góp của bạn đã được hệ thống ghi nhận trước đó. Cảm ơn bạn đã tham gia khảo sát cùng cộng đồng cư dân!'
                : 'Ý kiến đóng góp của bạn đã được ghi nhận thành công và sẽ giúp Ban Quản lý nâng cao chất lượng dịch vụ.'}
            </p>
            <button
              onClick={() => setActiveKhaoSat(null)}
              className="mt-6 rounded-2xl bg-blue-600 px-6 py-2.5 text-sm font-bold text-white shadow-md shadow-blue-600/20 hover:bg-blue-700 transition cursor-pointer"
            >
              Quay lại danh sách khảo sát
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {activeKhaoSat.cauHois?.map((ch: any, index: number) => (
              <div key={ch.id} className="rounded-2xl border border-slate-100 bg-white p-5 sm:p-6 shadow-xs">
                <div className="flex items-start gap-3 mb-4">
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-600">
                    {index + 1}
                  </span>
                  <div className="flex-1">
                    <p className="font-semibold text-slate-900 leading-snug">{ch.noiDungCauHoi}</p>
                    <div className="flex items-center gap-2 mt-1.5">
                      {LOAI_ICON[ch.loaiCauHoi]}
                      <span className="text-xs text-slate-400">
                        {ch.loaiCauHoi === 1
                          ? 'Tự luận'
                          : ch.loaiCauHoi === 2
                          ? 'Chọn 1 đáp án'
                          : ch.loaiCauHoi === 3
                          ? 'Chọn nhiều đáp án'
                          : 'Thang điểm 1-5'}
                        {ch.batBuocTraLoi && <span className="ml-1 text-red-500 font-bold">*</span>}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Tự luận */}
                {ch.loaiCauHoi === 1 && (
                  <textarea
                    rows={3}
                    placeholder="Nhập câu trả lời của bạn..."
                    value={answers[ch.id]?.noiDungTraLoi || ''}
                    onChange={e => setAnswer(ch.id, { noiDungTraLoi: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 resize-none transition"
                  />
                )}

                {/* Một lựa chọn */}
                {ch.loaiCauHoi === 2 && (
                  <div className="space-y-2">
                    {ch.luaChons?.map((lc: any) => (
                      <label
                        key={lc.id}
                        className="flex items-center gap-3 rounded-xl border border-slate-100 px-4 py-3 cursor-pointer hover:bg-blue-50/50 transition has-[:checked]:border-blue-500 has-[:checked]:bg-blue-50/60"
                      >
                        <input
                          type="radio"
                          name={`q-${ch.id}`}
                          value={lc.id}
                          checked={answers[ch.id]?.idLuaChon === lc.id}
                          onChange={() => setAnswer(ch.id, { idLuaChon: lc.id })}
                          className="size-4 text-blue-600 focus:ring-blue-500"
                        />
                        <span className="text-sm font-medium text-slate-700">{lc.noiDungLuaChon}</span>
                      </label>
                    ))}
                  </div>
                )}

                {/* Nhiều lựa chọn */}
                {ch.loaiCauHoi === 3 && (
                  <div className="space-y-2">
                    {ch.luaChons?.map((lc: any) => {
                      const checked = answers[ch.id]?.dsIdLuaChon?.includes(lc.id)
                      return (
                        <label
                          key={lc.id}
                          className="flex items-center gap-3 rounded-xl border border-slate-100 px-4 py-3 cursor-pointer hover:bg-blue-50/50 transition"
                          style={{
                            borderColor: checked ? '#2563eb' : '',
                            backgroundColor: checked ? '#eff6ff' : '',
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={!!checked}
                            onChange={() => toggleMultiChoice(ch.id, lc.id)}
                            className="size-4 rounded text-blue-600 focus:ring-blue-500"
                          />
                          <span className="text-sm font-medium text-slate-700">{lc.noiDungLuaChon}</span>
                        </label>
                      )
                    })}
                  </div>
                )}

                {/* Thang điểm */}
                {ch.loaiCauHoi === 4 && (
                  <div className="flex items-center gap-2 pt-1">
                    {[1, 2, 3, 4, 5].map(s => {
                      const sel = answers[ch.id]?.giaTriThangDiem >= s
                      return (
                        <button
                          key={s}
                          type="button"
                          onClick={() => setAnswer(ch.id, { giaTriThangDiem: s })}
                          className="p-1 transition hover:scale-110 cursor-pointer"
                        >
                          <Star className={`size-8 ${sel ? 'fill-amber-400 text-amber-400' : 'text-slate-200'}`} />
                        </button>
                      )
                    })}
                    {answers[ch.id]?.giaTriThangDiem && (
                      <span className="ml-2 text-sm font-bold text-amber-600">
                        {answers[ch.id].giaTriThangDiem}/5 sao
                      </span>
                    )}
                  </div>
                )}
              </div>
            ))}

            <div className="sticky bottom-0 bg-white/90 backdrop-blur border-t border-slate-100 px-4 py-4 rounded-2xl flex justify-end gap-3 shadow-sm">
              <button
                type="button"
                onClick={() => setActiveKhaoSat(null)}
                className="px-5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-600 hover:bg-slate-50 transition cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={handleSubmit}
                disabled={submitting}
                className="px-6 py-2.5 rounded-xl bg-blue-600 text-sm font-bold text-white shadow-md shadow-blue-600/20 hover:bg-blue-700 disabled:opacity-60 transition cursor-pointer"
              >
                {submitting ? 'Đang nộp...' : 'Nộp bài khảo sát'}
              </button>
            </div>
          </div>
        )}
        <Toast toast={toast} onClose={() => setToast(null)} />
      </div>
    )
  }

  // ─── Danh sách khảo sát ───────────────────────────────────
  return (
    <div className="space-y-8 py-2">
      {/* Header trang với icon squircle xanh dương */}
        <div className="flex items-center gap-4 sm:gap-5">
          <div className="flex size-15 sm:size-16 shrink-0 items-center justify-center rounded-2xl bg-[#ebf3ff] border border-blue-100/90 shadow-2xs text-blue-600">
            <ClipboardList className="size-7 sm:size-8 stroke-[1.8]" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Khảo sát cư dân
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Các khảo sát đang mở dành cho bạn tham gia.
            </p>
          </div>
        </div>

        {/* Trạng thái tải dữ liệu */}
        {loading && (
          <div className="py-20 text-center">
            <div className="inline-block size-8 animate-spin rounded-full border-3 border-blue-600 border-t-transparent" />
            <p className="mt-3 text-sm text-slate-500 font-medium">Đang tải danh sách khảo sát...</p>
          </div>
        )}

        {/* Trạng thái không có khảo sát */}
        {!loading && danhSach.length === 0 && (
          <div className="flex flex-col items-center justify-center py-20 text-center rounded-3xl border border-slate-100 bg-white/80 p-8 shadow-xs max-w-md">
            <div className="flex size-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 mb-3">
              <ClipboardList className="size-7" />
            </div>
            <h3 className="font-bold text-slate-800 text-lg">Không có khảo sát nào</h3>
            <p className="text-sm text-slate-400 mt-1 max-w-xs">
              Hiện tại chưa có khảo sát nào đang mở dành cho bạn.
            </p>
          </div>
        )}

        {/* Grid danh sách thẻ khảo sát - Định dạng thẻ ngang chuẩn media_1795341311455_4b781c6e.jpg */}
        <div className="grid gap-6 grid-cols-1 lg:grid-cols-2 max-w-5xl">
          {danhSach.map(ks => {
            const isHetHan = ks.ngayKetThuc && new Date(ks.ngayKetThuc) < new Date()
            const soCauHoi = ks.soCauHoi ?? ks.cauHois?.length ?? 0

            return (
              <div
                key={ks.id}
                className={`group flex flex-col justify-between rounded-3xl border border-slate-100/90 bg-white p-6 sm:p-7 shadow-xs hover:shadow-md transition-all duration-200 ${
                  ks.daLamKhaoSat ? 'opacity-90' : 'cursor-pointer hover:border-slate-200'
                }`}
                onClick={() => openKhaoSat(ks)}
              >
                {/* Phần thân trên: Hình minh họa 3D bên trái + Thông tin khảo sát bên phải */}
                <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 sm:gap-6">
                  {/* Hình minh họa 3D Clipboard khảo sát */}
                  <div className="shrink-0 flex items-center justify-center">
                    <img
                      src="/images/residence/survey-clipboard-3d.png"
                      alt="Khảo sát"
                      className="w-28 sm:w-32 lg:w-36 h-auto object-contain select-none pointer-events-none drop-shadow-xs"
                    />
                  </div>

                  {/* Cột thông tin chi tiết */}
                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    {/* Hàng badge hạn chót */}
                    <div className="flex items-center justify-between">
                      {ks.daLamKhaoSat ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 border border-emerald-100 self-start">
                          <CheckCircle2 className="size-3.5 text-emerald-600" /> Đã hoàn thành
                        </span>
                      ) : isHetHan ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600 border border-slate-200 self-start">
                          <Clock className="size-3.5 text-slate-500" /> Đã kết thúc
                        </span>
                      ) : ks.ngayKetThuc ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-50/90 px-3 py-1 text-xs font-semibold text-orange-600 border border-orange-100/80 self-start">
                          <Clock className="size-3.5 text-orange-500 stroke-[2.2]" /> Hết hạn {formatNgay(ks.ngayKetThuc)}
                        </span>
                      ) : null}
                    </div>

                    {/* Tiêu đề khảo sát */}
                    <h3 className="mt-3 text-base sm:text-lg font-bold text-slate-900 leading-snug line-clamp-2 group-hover:text-blue-600 transition-colors">
                      {ks.tieuDe}
                    </h3>

                    {/* Mô tả khảo sát */}
                    {ks.moTa && (
                      <p className="mt-2 text-xs sm:text-sm text-slate-500 line-clamp-2 leading-relaxed">
                        {ks.moTa}
                      </p>
                    )}
                  </div>
                </div>

                {/* Đường phân cách */}
                <div className="my-5 border-t border-slate-100/90" />

                {/* Phần chân thẻ: Icon Users + Số câu hỏi + Nút Làm ngay màu xanh */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs sm:text-sm font-medium text-slate-600">
                    <Users className="size-4.5 text-blue-500 stroke-[2]" />
                    <span>{soCauHoi} câu hỏi</span>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      openKhaoSat(ks)
                    }}
                    className={`inline-flex items-center gap-1 text-sm font-bold transition-colors cursor-pointer ${
                      ks.daLamKhaoSat ? 'text-emerald-600 hover:text-emerald-700' : 'text-blue-600 hover:text-blue-700'
                    }`}
                  >
                    <span>{ks.daLamKhaoSat ? 'Đã hoàn thành' : 'Làm ngay'}</span>
                    <ChevronRight className={`size-4 stroke-[2.5] transition-transform group-hover:translate-x-0.5 ${
                      ks.daLamKhaoSat ? 'text-emerald-600' : 'text-blue-600'
                    }`} />
                  </button>
                </div>
              </div>
            )
          })}
        </div>

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  )
}
