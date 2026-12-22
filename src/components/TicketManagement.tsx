import { useCallback, useEffect, useState } from 'react'
import { Eye, Loader2, MessageSquareText, Pin, Search, Send, Trash2, X } from 'lucide-react'
import ticketService, { type Ticket, type TicketStatus } from '../services/ticketService'
import {
  TICKET_CATEGORIES,
  TICKET_STATUS_LABELS,
  canTransitionStatus,
  formatDateTime,
  getStatusColor,
  getStatusLabel,
} from '../types/ticket'
import Toast, { type ToastData } from './Toast'
import { confirmDelete } from '../utils/alert'
import { can } from '../utils/permissionHelper'

const PAGE_SIZE = 10

export default function TicketManagement() {
  const [items, setItems] = useState<Ticket[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(false)

  const [keywordInput, setKeywordInput] = useState('')
  const [keyword, setKeyword] = useState('')
  const [status, setStatus] = useState('')
  const [category, setCategory] = useState('')
  const [categories, setCategories] = useState<string[]>(TICKET_CATEGORIES)

  const [detail, setDetail] = useState<Ticket | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [acting, setActing] = useState(false)
  const [statusNote, setStatusNote] = useState('')
  const [noteText, setNoteText] = useState('')
  const [toast, setToast] = useState<ToastData | null>(null)

  const notify = (message: string, type: 'success' | 'error') => setToast({ message, type })

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await ticketService.getAllTicketsFiltered(page, PAGE_SIZE, {
        keyword: keyword.trim() || undefined,
        status: status === '' ? undefined : (Number(status) as TicketStatus),
        category: category || undefined,
      })
      setItems(res.items)
      setTotal(res.total)
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Lỗi khi tải danh sách phản ánh', 'error')
    } finally {
      setLoading(false)
    }
  }, [page, keyword, status, category])

  useEffect(() => { load() }, [load])

  useEffect(() => {
    ticketService.getCategories().then(c => { if (c.length) setCategories(c) }).catch(() => {})
  }, [])

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))

  const applySearch = () => { setPage(1); setKeyword(keywordInput) }

  const openDetail = async (id: string) => {
    setDetailLoading(true)
    setStatusNote('')
    setNoteText('')
    try {
      setDetail(await ticketService.getTicketDetailAdmin(id))
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Không tải được chi tiết', 'error')
    } finally {
      setDetailLoading(false)
    }
  }

  const changeStatus = async (next: TicketStatus) => {
    if (!detail) return
    setActing(true)
    const res = await ticketService.updateTicketStatus(detail.id, { status: next, note: statusNote.trim() })
    setActing(false)
    if (res.success) {
      setDetail(res.data)
      setStatusNote('')
      notify(`Đã chuyển sang "${getStatusLabel(next)}"`, 'success')
      load()
    } else {
      notify(res.message, 'error')
    }
  }

  const addNote = async () => {
    if (!detail || !noteText.trim()) return
    setActing(true)
    const res = await ticketService.addAdminNote(detail.id, noteText.trim())
    setActing(false)
    if (res.success) {
      setDetail({ ...detail, adminNotes: [...detail.adminNotes, res.data] })
      setNoteText('')
      notify('Đã thêm ghi chú nội bộ', 'success')
    } else {
      notify(res.message, 'error')
    }
  }

  const togglePin = async (t: Ticket) => {
    const res = await ticketService.togglePin(t.id)
    if (res.success) {
      if (detail?.id === t.id) setDetail(res.data)
      load()
    } else {
      notify(res.message, 'error')
    }
  }

  const remove = async (t: Ticket) => {
    if (!(await confirmDelete(`phản ánh ${t.code}`))) return
    const res = await ticketService.deleteTicket(t.id)
    if (res.success) {
      notify('Đã xóa phản ánh', 'success')
      if (detail?.id === t.id) setDetail(null)
      load()
    } else {
      notify(res.message, 'error')
    }
  }

  const nextStatus = detail
    ? ([1, 2, 3] as TicketStatus[]).find(s => canTransitionStatus(detail.status, s))
    : undefined

  const inputClass = 'h-10 rounded-xl border border-orange-100 bg-white px-3 text-sm text-slate-700 outline-none focus:border-orange-300'

  return (
    <div>
      <Toast toast={toast} onClose={() => setToast(null)} />

      <div className="mb-5">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Phản ánh & Hỗ trợ</h1>
        <p className="mt-1 text-sm text-slate-500">Tiếp nhận và xử lý phản ánh của cư dân.</p>
      </div>

      {/* Bộ lọc */}
      <div className="mb-4 flex flex-wrap items-center gap-3 rounded-2xl border border-orange-100/70 bg-white/80 p-4">
        <div className="flex h-10 min-w-[240px] flex-1 items-center gap-2 rounded-xl border border-orange-100 bg-white px-3">
          <Search className="size-4 text-slate-400" />
          <input
            value={keywordInput}
            onChange={e => setKeywordInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && applySearch()}
            placeholder="Tìm theo mã, tiêu đề, nội dung, cư dân..."
            className="w-full bg-transparent text-sm outline-none placeholder:text-slate-400"
          />
        </div>
        <select value={status} onChange={e => { setPage(1); setStatus(e.target.value) }} className={inputClass}>
          <option value="">Tất cả trạng thái</option>
          {[0, 1, 2, 3, 4].map(s => <option key={s} value={s}>{TICKET_STATUS_LABELS[s]}</option>)}
        </select>
        <select value={category} onChange={e => { setPage(1); setCategory(e.target.value) }} className={inputClass}>
          <option value="">Tất cả loại</option>
          {categories.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
        <button onClick={applySearch} className="h-10 rounded-xl bg-slate-900 px-5 text-sm font-medium text-white hover:bg-slate-800">
          Tìm kiếm
        </button>
      </div>

      {/* Bảng */}
      <div className="overflow-x-auto rounded-2xl border border-orange-100/70 bg-white/80">
        <table className="w-full min-w-[900px] text-left text-sm">
          <thead className="border-b border-orange-100 bg-orange-50/50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Mã phiếu</th>
              <th className="px-4 py-3">Tiêu đề</th>
              <th className="px-4 py-3">Loại</th>
              <th className="px-4 py-3">Cư dân</th>
              <th className="px-4 py-3">Trạng thái</th>
              <th className="px-4 py-3">Ngày tạo</th>
              <th className="px-4 py-3 text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={7} className="py-12 text-center text-slate-400"><Loader2 className="mx-auto size-5 animate-spin" /></td></tr>
            ) : items.length === 0 ? (
              <tr><td colSpan={7} className="py-12 text-center text-slate-400">Không có phản ánh nào</td></tr>
            ) : items.map(t => (
              <tr key={t.id} className="border-b border-orange-50 last:border-0 hover:bg-orange-50/30">
                <td className="px-4 py-3 font-medium text-slate-700">
                  {t.pinned && <Pin className="mr-1 inline size-3.5 text-orange-500" />}
                  {t.code}
                </td>
                <td className="max-w-[260px] truncate px-4 py-3 text-slate-900">{t.title}</td>
                <td className="px-4 py-3 text-slate-600">{t.category}</td>
                <td className="px-4 py-3 text-slate-600">
                  {t.residentName}
                  {t.residentApartment && <span className="block text-xs text-slate-400">{t.residentApartment}</span>}
                </td>
                <td className="px-4 py-3">
                  <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${getStatusColor(t.status)}`}>{getStatusLabel(t.status)}</span>
                </td>
                <td className="px-4 py-3 text-slate-500">{formatDateTime(t.createdAt)}</td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-1">
                    <button onClick={() => openDetail(t.id)} title="Xem chi tiết" className="rounded-lg p-2 text-slate-500 hover:bg-orange-50 hover:text-orange-600"><Eye className="size-4" /></button>
                    {can('PHAN_ANH.XU_LY') && (
                      <button onClick={() => togglePin(t)} title={t.pinned ? 'Bỏ ghim' : 'Ghim'} className={`rounded-lg p-2 hover:bg-orange-50 ${t.pinned ? 'text-orange-500' : 'text-slate-500 hover:text-orange-600'}`}><Pin className="size-4" /></button>
                    )}
                    {can('PHAN_ANH.XOA') && (
                      <button onClick={() => remove(t)} title="Xóa" className="rounded-lg p-2 text-slate-500 hover:bg-red-50 hover:text-red-600"><Trash2 className="size-4" /></button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Phân trang */}
      <div className="mt-4 flex items-center justify-between text-sm text-slate-500">
        <span>Tổng {total} phản ánh</span>
        <div className="flex items-center gap-2">
          <button disabled={page <= 1} onClick={() => setPage(p => p - 1)} className="rounded-lg border border-orange-100 bg-white px-3 py-1.5 disabled:opacity-40">Trước</button>
          <span>Trang {page}/{totalPages}</span>
          <button disabled={page >= totalPages} onClick={() => setPage(p => p + 1)} className="rounded-lg border border-orange-100 bg-white px-3 py-1.5 disabled:opacity-40">Sau</button>
        </div>
      </div>

      {/* Drawer chi tiết */}
      {(detail || detailLoading) && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/30" onClick={() => !acting && setDetail(null)}>
          <div className="h-full w-full max-w-xl overflow-y-auto bg-white p-6 shadow-2xl" onClick={e => e.stopPropagation()}>
            {detailLoading || !detail ? (
              <div className="flex h-full items-center justify-center"><Loader2 className="size-6 animate-spin text-orange-500" /></div>
            ) : (
              <>
                <div className="mb-4 flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs text-slate-400">{detail.code}</p>
                    <h2 className="text-lg font-semibold text-slate-900">{detail.title}</h2>
                    <span className={`mt-2 inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${getStatusColor(detail.status)}`}>{getStatusLabel(detail.status)}</span>
                  </div>
                  <button onClick={() => setDetail(null)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"><X className="size-5" /></button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-2xl bg-orange-50/50 p-4 text-sm">
                  <div><p className="text-xs text-slate-400">Cư dân</p><p className="font-medium">{detail.residentName || '—'}</p></div>
                  <div><p className="text-xs text-slate-400">Căn hộ</p><p className="font-medium">{detail.residentApartment || '—'}</p></div>
                  <div><p className="text-xs text-slate-400">Loại</p><p className="font-medium">{detail.category}</p></div>
                  <div><p className="text-xs text-slate-400">Vị trí</p><p className="font-medium">{detail.location || '—'}</p></div>
                  <div><p className="text-xs text-slate-400">Ngày tạo</p><p className="font-medium">{formatDateTime(detail.createdAt)}</p></div>
                  {detail.completedAt && <div><p className="text-xs text-slate-400">Hoàn thành</p><p className="font-medium">{formatDateTime(detail.completedAt)}</p></div>}
                </div>

                <div className="mt-4">
                  <p className="text-xs text-slate-400">Nội dung</p>
                  <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">{detail.content}</p>
                </div>

                {detail.images.length > 0 && (
                  <div className="mt-4">
                    <p className="mb-2 text-xs text-slate-400">Hình ảnh</p>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {detail.images.map(img => (
                        <a key={img.id} href={img.url} target="_blank" rel="noreferrer">
                          <img src={img.url} alt={img.name} className="aspect-square w-full rounded-xl object-cover" />
                        </a>
                      ))}
                    </div>
                  </div>
                )}

                {detail.attachments.length > 0 && (
                  <div className="mt-4">
                    <p className="mb-2 text-xs text-slate-400">Tệp đính kèm</p>
                    <div className="flex flex-col gap-1">
                      {detail.attachments.map(a => (
                        <a key={a.id} href={a.url} target="_blank" rel="noreferrer" className="truncate text-sm text-orange-600 underline">{a.name}</a>
                      ))}
                    </div>
                  </div>
                )}

                {/* Xử lý */}
                {nextStatus !== undefined && can('PHAN_ANH.XU_LY') && (
                  <div className="mt-5 rounded-2xl border border-orange-100 p-4">
                    <p className="mb-2 text-sm font-semibold text-slate-900">Cập nhật xử lý</p>
                    <textarea
                      value={statusNote}
                      onChange={e => setStatusNote(e.target.value)}
                      rows={2}
                      placeholder="Ghi chú gửi kèm (hiển thị cho cư dân)..."
                      className="w-full resize-none rounded-xl border border-orange-100 p-3 text-sm outline-none focus:border-orange-300"
                    />
                    <button
                      disabled={acting}
                      onClick={() => changeStatus(nextStatus)}
                      className="mt-2 inline-flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-2 text-sm font-medium text-white hover:bg-orange-600 disabled:opacity-50"
                    >
                      {acting && <Loader2 className="size-4 animate-spin" />}
                      Chuyển sang "{getStatusLabel(nextStatus)}"
                    </button>
                  </div>
                )}

                {/* Lịch sử */}
                <div className="mt-5">
                  <p className="mb-3 text-sm font-semibold text-slate-900">Lịch sử xử lý</p>
                  <div className="flex flex-col gap-3">
                    {detail.statusHistory.map((h, i) => (
                      <div key={i} className="flex gap-3">
                        <span className="mt-1.5 size-2 shrink-0 rounded-full bg-orange-500" />
                        <div className="text-sm">
                          <p className="font-medium text-slate-800">{getStatusLabel(h.status)} <span className="font-normal text-slate-400">· {h.person}</span></p>
                          {h.note && <p className="text-slate-600">{h.note}</p>}
                          <p className="text-xs text-slate-400">{formatDateTime(h.date)}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Ghi chú nội bộ */}
                <div className="mt-5">
                  <p className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-900">
                    <MessageSquareText className="size-4 text-orange-500" /> Ghi chú nội bộ
                    <span className="text-xs font-normal text-slate-400">(cư dân không thấy)</span>
                  </p>
                  <div className="flex flex-col gap-2">
                    {detail.adminNotes.length === 0 && <p className="text-sm text-slate-400">Chưa có ghi chú</p>}
                    {detail.adminNotes.map(n => (
                      <div key={n.id} className="rounded-xl bg-slate-50 p-3 text-sm">
                        <p className="whitespace-pre-wrap text-slate-700">{n.content}</p>
                        <p className="mt-1 text-xs text-slate-400">{n.author} · {formatDateTime(n.createdAt)}</p>
                      </div>
                    ))}
                  </div>
                  {can('PHAN_ANH.GHI_CHU') && (
                    <div className="mt-3 flex gap-2">
                      <input
                        value={noteText}
                        onChange={e => setNoteText(e.target.value)}
                        onKeyDown={e => e.key === 'Enter' && addNote()}
                        placeholder="Thêm ghi chú nội bộ..."
                        className="h-10 flex-1 rounded-xl border border-orange-100 px-3 text-sm outline-none focus:border-orange-300"
                      />
                      <button disabled={acting || !noteText.trim()} onClick={addNote} className="flex size-10 items-center justify-center rounded-xl bg-slate-900 text-white disabled:opacity-40">
                        <Send className="size-4" />
                      </button>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
