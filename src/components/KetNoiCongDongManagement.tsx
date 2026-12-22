import { useCallback, useEffect, useState } from 'react'
import { Check, ChevronLeft, ChevronRight, Eye, Heart, Loader2, Pin, Search, Trash2, X } from 'lucide-react'
import congDongService, {
  TRANG_THAI_BAI_VIET,
  chuCaiDau,
  dinhDangNgayGio,
  type BaiVietCongDong,
  type BinhLuanBaiViet,
  type TepDinhKemBaiViet,
} from '../services/congDongService'
import Toast, { type ToastData } from './Toast'
import { confirmDelete, confirmDialog } from '../utils/alert'
import { can } from '../utils/permissionHelper'

const PAGE_SIZE = 10

const mauTrangThai: Record<number, string> = {
  0: 'bg-amber-50 text-amber-700',
  1: 'bg-emerald-50 text-emerald-700',
  2: 'bg-red-50 text-red-600',
}

function AvatarBaiViet({ ten, anh, size = 'size-10' }: { ten: string; anh?: string | null; size?: string }) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  if (anh && failedSrc !== anh) {
    return (
      <img
        src={anh}
        alt={ten}
        onError={() => setFailedSrc(anh)}
        className={`${size} shrink-0 rounded-full object-cover border border-slate-200`}
      />
    )
  }
  return (
    <span className={`flex ${size} shrink-0 items-center justify-center rounded-full bg-slate-200 text-xs font-bold text-slate-700`}>
      {chuCaiDau(ten)}
    </span>
  )
}

function ModalXemAnhQuanTri({
  danhSachAnh,
  currentIndex,
  onClose,
  onIndexChange,
}: {
  danhSachAnh: TepDinhKemBaiViet[]
  currentIndex: number
  onClose: () => void
  onIndexChange: (idx: number) => void
}) {
  const tongSo = danhSachAnh.length
  const hienTai = danhSachAnh[currentIndex]

  const sangTrai = useCallback(() => {
    onIndexChange((currentIndex - 1 + tongSo) % tongSo)
  }, [currentIndex, tongSo, onIndexChange])

  const sangPhai = useCallback(() => {
    onIndexChange((currentIndex + 1) % tongSo)
  }, [currentIndex, tongSo, onIndexChange])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.stopPropagation(); onClose() }
      if (e.key === 'ArrowLeft') sangTrai()
      if (e.key === 'ArrowRight') sangPhai()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose, sangTrai, sangPhai])

  if (!hienTai) return null

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 backdrop-blur-sm"
      onClick={e => { e.stopPropagation(); onClose() }}
    >
      <button
        type="button"
        onClick={e => { e.stopPropagation(); onClose() }}
        className="absolute right-4 top-4 z-10 flex size-10 items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-white/25"
        aria-label="Đóng"
      >
        <X className="size-5" />
      </button>

      {tongSo > 1 && (
        <div className="absolute top-5 left-1/2 -translate-x-1/2 rounded-full bg-black/50 px-3.5 py-1 text-xs font-medium text-white">
          {currentIndex + 1} / {tongSo}
        </div>
      )}

      {tongSo > 1 && (
        <button
          type="button"
          onClick={e => { e.stopPropagation(); sangTrai() }}
          className="absolute left-4 z-10 flex size-11 items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-white/30"
          aria-label="Ảnh trước"
        >
          <ChevronLeft className="size-6" />
        </button>
      )}

      <div className="relative flex max-h-[90vh] max-w-[90vw] items-center justify-center" onClick={e => e.stopPropagation()}>
        <img
          src={hienTai.url}
          alt={hienTai.ten || 'Hình ảnh'}
          className="max-h-[85vh] max-w-[85vw] rounded-lg object-contain shadow-2xl select-none"
        />
      </div>

      {tongSo > 1 && (
        <button
          type="button"
          onClick={e => { e.stopPropagation(); sangPhai() }}
          className="absolute right-4 z-10 flex size-11 items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-white/30"
          aria-label="Ảnh tiếp theo"
        >
          <ChevronRight className="size-6" />
        </button>
      )}
    </div>
  )
}

function LuoiAnhQuanTri({ anh }: { anh: TepDinhKemBaiViet[] }) {
  const [xemIndex, setXemIndex] = useState<number | null>(null)
  if (anh.length === 0) return null

  const mo = (index: number, cls: string, extra?: React.ReactNode) => (
    <button
      key={anh[index].id}
      type="button"
      onClick={() => setXemIndex(index)}
      className={`relative block overflow-hidden bg-slate-100 text-left focus:outline-none ${cls}`}
    >
      <img
        src={anh[index].url}
        alt={anh[index].ten}
        className="size-full object-cover transition duration-300 hover:scale-[1.02]"
      />
      {extra}
    </button>
  )

  const con = anh.length - 3
  return (
    <>
      {anh.length === 1 && <div>{mo(0, 'max-h-[460px] w-full')}</div>}
      {anh.length === 2 && (
        <div className="grid h-72 grid-cols-2 gap-0.5">
          {mo(0, 'h-full')}
          {mo(1, 'h-full')}
        </div>
      )}
      {anh.length >= 3 && (
        <div className="grid h-80 grid-cols-3 grid-rows-2 gap-0.5">
          {mo(0, 'col-span-2 row-span-2')}
          {mo(1, '')}
          {mo(2, '', con > 0 && (
            <span className="absolute inset-0 flex items-center justify-center bg-slate-900/55 text-2xl font-semibold text-white">
              +{con}
            </span>
          ))}
        </div>
      )}

      {xemIndex !== null && (
        <ModalXemAnhQuanTri
          danhSachAnh={anh}
          currentIndex={xemIndex}
          onClose={() => setXemIndex(null)}
          onIndexChange={setXemIndex}
        />
      )}
    </>
  )
}

type TabKey = '0' | '1' | '2' | ''

export default function KetNoiCongDongManagement() {
  const [items, setItems] = useState<BaiVietCongDong[]>([])
  const [total, setTotal] = useState(0)
  const [counts, setCounts] = useState({ choDuyet: 0, daDuyet: 0, tuChoi: 0 })
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(false)

  const [tab, setTab] = useState<TabKey>('0') // mặc định xem bài đang chờ duyệt
  const [keywordInput, setKeywordInput] = useState('')
  const [keyword, setKeyword] = useState('')
  const [loai, setLoai] = useState('')
  const [loaiList, setLoaiList] = useState<string[]>([])

  const [detail, setDetail] = useState<BaiVietCongDong | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [acting, setActing] = useState(false)
  const [toast, setToast] = useState<ToastData | null>(null)

  const notify = (message: string, type: 'success' | 'error') => setToast({ message, type })
  const loiMsg = (e: unknown, macDinh: string) => (e instanceof Error && e.message ? e.message : macDinh)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await congDongService.getDanhSachQuanTri(page, PAGE_SIZE, {
        keyword: keyword.trim() || undefined,
        status: tab === '' ? undefined : Number(tab),
        loai: loai || undefined,
      })
      setItems(res.items)
      setTotal(res.total)
      setCounts(res.counts)
    } catch (e) {
      notify(loiMsg(e, 'Lỗi khi tải danh sách bài viết'), 'error')
    } finally {
      setLoading(false)
    }
  }, [page, keyword, tab, loai])

  useEffect(() => { load() }, [load])

  useEffect(() => {
    congDongService.getLoai().then(setLoaiList).catch(() => {})
  }, [])

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))
  const applySearch = () => { setPage(1); setKeyword(keywordInput) }

  const openDetail = async (id: number) => {
    setDetailLoading(true)
    try {
      setDetail(await congDongService.getChiTietQuanTri(id))
    } catch (e) {
      notify(loiMsg(e, 'Không tải được chi tiết bài viết'), 'error')
    } finally {
      setDetailLoading(false)
    }
  }

  const duyet = async (b: BaiVietCongDong) => {
    setActing(true)
    try {
      const updated = await congDongService.duyet(b.id)
      if (detail?.id === b.id) setDetail({ ...updated, binhLuan: detail.binhLuan })
      notify('Đã duyệt bài, bài viết đã hiển thị ở trang Cộng đồng của cư dân', 'success')
      load()
    } catch (e) {
      notify(loiMsg(e, 'Duyệt bài thất bại'), 'error')
    } finally {
      setActing(false)
    }
  }

  const tuChoi = async (b: BaiVietCongDong) => {
    const daDuyet = b.trangThai === 1
    const ok = await confirmDialog({
      title: daDuyet ? 'Gỡ bài viết?' : 'Từ chối bài viết?',
      html: daDuyet
        ? 'Gỡ bài viết đã duyệt này?<br/>Bài sẽ không còn hiển thị với cư dân.'
        : 'Từ chối bài viết này?<br/>Bài sẽ không hiển thị với cư dân.',
      confirmText: daDuyet ? 'Gỡ bài' : 'Từ chối',
      icon: 'warning',
      danger: true,
    })
    if (!ok) return
    setActing(true)
    try {
      const updated = await congDongService.tuChoi(b.id)
      if (detail?.id === b.id) setDetail({ ...updated, binhLuan: detail.binhLuan })
      notify('Đã từ chối bài viết', 'success')
      load()
    } catch (e) {
      notify(loiMsg(e, 'Từ chối bài thất bại'), 'error')
    } finally {
      setActing(false)
    }
  }

  const ghim = async (b: BaiVietCongDong) => {
    try {
      const updated = await congDongService.ghim(b.id)
      if (detail?.id === b.id) setDetail({ ...updated, binhLuan: detail.binhLuan })
      load()
    } catch (e) {
      notify(loiMsg(e, 'Ghim bài thất bại'), 'error')
    }
  }

  const xoa = async (b: BaiVietCongDong) => {
    if (!(await confirmDelete('bài viết này', 'Bình luận và lượt thích cũng sẽ bị xóa vĩnh viễn. Hành động không thể hoàn tác.'))) return
    try {
      await congDongService.xoaQuanTri(b.id)
      notify('Đã xóa bài viết', 'success')
      if (detail?.id === b.id) setDetail(null)
      load()
    } catch (e) {
      notify(loiMsg(e, 'Xóa bài viết thất bại'), 'error')
    }
  }

  const xoaBinhLuan = async (c: BinhLuanBaiViet) => {
    if (!detail) return
    if (!(await confirmDelete('bình luận này'))) return
    try {
      const res = await congDongService.xoaBinhLuan(c.id)
      setDetail({
        ...detail,
        soBinhLuan: res.soBinhLuan,
        binhLuan: detail.binhLuan.filter(x => x.id !== c.id && x.idBinhLuanCha !== c.id),
      })
      load()
    } catch (e) {
      notify(loiMsg(e, 'Xóa bình luận thất bại'), 'error')
    }
  }

  const tabs: { key: TabKey; label: string; count?: number }[] = [
    { key: '0', label: 'Chờ duyệt', count: counts.choDuyet },
    { key: '1', label: 'Đã duyệt', count: counts.daDuyet },
    { key: '2', label: 'Từ chối', count: counts.tuChoi },
    { key: '', label: 'Tất cả', count: counts.choDuyet + counts.daDuyet + counts.tuChoi },
  ]

  const inputClass = 'h-10 rounded-xl border border-orange-100 bg-white px-3 text-sm text-slate-700 outline-none focus:border-orange-300'
  const anhCuaBai = (b: BaiVietCongDong) => b.tepDinhKem.filter(t => t.loai.startsWith('image/'))

  return (
    <div>
      <Toast toast={toast} onClose={() => setToast(null)} />

      <div className="mb-5">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Kết nối cộng đồng</h1>
        <p className="mt-1 text-sm text-slate-500">Duyệt bài viết cư dân gửi lên. Bài được duyệt sẽ hiển thị ở trang Cộng đồng của cư dân, bài bị từ chối thì không hiển thị.</p>
      </div>

      {/* Tab trạng thái */}
      <div className="mb-4 flex flex-wrap gap-2">
        {tabs.map(t => (
          <button
            key={t.key || 'all'}
            onClick={() => { setPage(1); setTab(t.key) }}
            className={`rounded-xl border px-4 py-2 text-sm font-medium ${tab === t.key ? 'border-orange-300 bg-orange-50 text-orange-600' : 'border-orange-100 bg-white text-slate-600 hover:bg-orange-50/50'}`}
          >
            {t.label}
            {t.count !== undefined && (
              <span className={`ml-2 rounded-full px-2 py-0.5 text-xs ${t.key === '0' && t.count > 0 ? 'bg-orange-500 text-white' : 'bg-slate-100 text-slate-500'}`}>{t.count}</span>
            )}
          </button>
        ))}
      </div>

      {/* Bộ lọc */}
      <div className="mb-4 flex flex-wrap items-center gap-3 rounded-2xl border border-orange-100/70 bg-white/80 p-4">
        <div className="flex h-10 min-w-[240px] flex-1 items-center gap-2 rounded-xl border border-orange-100 bg-white px-3">
          <Search className="size-4 text-slate-400" />
          <input
            value={keywordInput}
            onChange={e => setKeywordInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && applySearch()}
            placeholder="Tìm theo tiêu đề, nội dung, người đăng..."
            className="w-full bg-transparent text-sm outline-none placeholder:text-slate-400"
          />
        </div>
        <select value={loai} onChange={e => { setPage(1); setLoai(e.target.value) }} className={inputClass}>
          <option value="">Tất cả loại</option>
          {loaiList.map(l => <option key={l} value={l}>{l}</option>)}
        </select>
        <button onClick={applySearch} className="h-10 rounded-xl bg-slate-900 px-5 text-sm font-medium text-white hover:bg-slate-800">
          Tìm kiếm
        </button>
      </div>

      {/* Bảng */}
      <div className="overflow-x-auto rounded-2xl border border-orange-100/70 bg-white/80">
        <table className="w-full min-w-[960px] text-left text-sm">
          <thead className="border-b border-orange-100 bg-orange-50/50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Bài viết</th>
              <th className="px-4 py-3">Loại</th>
              <th className="px-4 py-3">Người đăng</th>
              <th className="px-4 py-3">Ngày đăng</th>
              <th className="px-4 py-3">Trạng thái</th>
              <th className="px-4 py-3 text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={6} className="py-12 text-center text-slate-400"><Loader2 className="mx-auto size-5 animate-spin" /></td></tr>
            ) : items.length === 0 ? (
              <tr><td colSpan={6} className="py-12 text-center text-slate-400">Không có bài viết nào</td></tr>
            ) : items.map(b => (
              <tr key={b.id} className="border-b border-orange-50 last:border-0 hover:bg-orange-50/30">
                <td className="max-w-[320px] px-4 py-3">
                  <p className="truncate font-medium text-slate-900">
                    {b.ghimBaiViet && <Pin className="mr-1 inline size-3.5 text-orange-500" />}
                    {b.tieuDe || b.noiDung}
                  </p>
                  {b.tieuDe && <p className="truncate text-xs text-slate-400">{b.noiDung}</p>}
                </td>
                <td className="px-4 py-3 text-slate-600">{b.tenLoaiBaiViet}</td>
                <td className="px-4 py-3 text-slate-600">
                  {b.nguoiDang.hoVaTen}
                  {b.nguoiDang.canHo && <span className="block text-xs text-slate-400">{b.nguoiDang.canHo}</span>}
                </td>
                <td className="px-4 py-3 text-slate-500">{dinhDangNgayGio(b.ngayTao)}</td>
                <td className="px-4 py-3">
                  <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${mauTrangThai[b.trangThai]}`}>{TRANG_THAI_BAI_VIET[b.trangThai]}</span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-1">
                    <button onClick={() => openDetail(b.id)} title="Xem chi tiết" className="rounded-lg p-2 text-slate-500 hover:bg-orange-50 hover:text-orange-600"><Eye className="size-4" /></button>
                    {can('CONG_DONG.DUYET_BAI') && b.trangThai !== 1 && (
                      <button disabled={acting} onClick={() => duyet(b)} title="Duyệt" className="rounded-lg p-2 text-slate-500 hover:bg-emerald-50 hover:text-emerald-600 disabled:opacity-40"><Check className="size-4" /></button>
                    )}
                    {can('CONG_DONG.DUYET_BAI') && b.trangThai !== 2 && (
                      <button disabled={acting} onClick={() => tuChoi(b)} title={b.trangThai === 1 ? 'Gỡ bài' : 'Từ chối'} className="rounded-lg p-2 text-slate-500 hover:bg-red-50 hover:text-red-600 disabled:opacity-40"><X className="size-4" /></button>
                    )}
                    {can('CONG_DONG.DUYET_BAI') && b.trangThai === 1 && (
                      <button onClick={() => ghim(b)} title={b.ghimBaiViet ? 'Bỏ ghim' : 'Ghim'} className={`rounded-lg p-2 hover:bg-orange-50 ${b.ghimBaiViet ? 'text-orange-500' : 'text-slate-500 hover:text-orange-600'}`}><Pin className="size-4" /></button>
                    )}
                    {can('CONG_DONG.XOA_BAI') && (
                      <button onClick={() => xoa(b)} title="Xóa" className="rounded-lg p-2 text-slate-500 hover:bg-red-50 hover:text-red-600"><Trash2 className="size-4" /></button>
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
        <span>Tổng {total} bài viết</span>
        <div className="flex items-center gap-2">
          <button disabled={page <= 1} onClick={() => setPage(p => p - 1)} className="rounded-lg border border-orange-100 bg-white px-3 py-1.5 disabled:opacity-40">Trước</button>
          <span>Trang {page}/{totalPages}</span>
          <button disabled={page >= totalPages} onClick={() => setPage(p => p + 1)} className="rounded-lg border border-orange-100 bg-white px-3 py-1.5 disabled:opacity-40">Sau</button>
        </div>
      </div>

      {/* Modal chi tiết ở giữa màn hình */}
      {(detail || detailLoading) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-3 sm:p-4 backdrop-blur-[1px]" onClick={() => !acting && setDetail(null)}>
          <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-slate-50 shadow-2xl" onClick={e => e.stopPropagation()}>
            {/* Thanh tiêu đề modal */}
            <div className="flex shrink-0 items-center justify-between border-b border-slate-200 bg-white px-5 py-3.5">
              <h2 className="text-base font-semibold text-slate-900">Chi tiết bài viết</h2>
              <button onClick={() => !acting && setDetail(null)} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600" aria-label="Đóng">
                <X className="size-5" />
              </button>
            </div>

            {detailLoading || !detail ? (
              <div className="flex min-h-[260px] flex-1 items-center justify-center"><Loader2 className="size-6 animate-spin text-orange-500" /></div>
            ) : (
              <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
                {/* Thẻ bài viết trình bày theo bố cục trang cư dân, giữ nguyên màu trung tính */}
                <article key={detail.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                  {detail.ghimBaiViet && (
                    <div className="flex items-center gap-1.5 border-b border-slate-100 bg-slate-50 px-4 py-2 text-xs font-medium text-slate-600">
                      <Pin className="size-3.5" /> Bài viết được ghim bởi Ban quản lý
                    </div>
                  )}

                  {/* Người đăng + thời gian + loại + trạng thái */}
                  <header className="flex items-start justify-between gap-3 px-4 pb-3 pt-4">
                    <div className="flex min-w-0 items-center gap-3">
                      <AvatarBaiViet ten={detail.nguoiDang.hoVaTen} anh={detail.nguoiDang.anhDaiDien} size="size-11" />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <p className="truncate font-semibold leading-tight text-slate-900">{detail.nguoiDang.hoVaTen}</p>
                          {detail.nguoiDang.canHo && (
                            <span className="text-xs text-slate-500">· Căn hộ {detail.nguoiDang.canHo}</span>
                          )}
                        </div>
                        <p className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-slate-400">
                          <span>{dinhDangNgayGio(detail.ngayTao)}</span>
                          <span>·</span>
                          <span className="rounded-full bg-slate-100 px-2 py-0.5 font-medium text-slate-600">
                            {detail.tenLoaiBaiViet}
                          </span>
                        </p>
                      </div>
                    </div>

                    <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium ${mauTrangThai[detail.trangThai]}`}>
                      {TRANG_THAI_BAI_VIET[detail.trangThai]}
                    </span>
                  </header>

                  {/* Tiêu đề & Nội dung */}
                  <div className="px-4 pb-3.5">
                    {detail.tieuDe && (
                      <h3 className="text-[17px] font-bold leading-snug text-slate-900">{detail.tieuDe}</h3>
                    )}
                    <div className={`whitespace-pre-wrap break-words text-[15px] leading-relaxed text-slate-800 ${detail.tieuDe ? 'mt-1.5' : ''}`}>
                      {detail.noiDung}
                    </div>
                  </div>

                  {/* Lưới ảnh giống trang cư dân */}
                  <LuoiAnhQuanTri anh={anhCuaBai(detail)} />

                  {/* Ghi chú trạng thái hiển thị (Chờ duyệt / Từ chối) */}
                  {detail.trangThai === 0 && (
                    <p className="mx-4 my-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs text-slate-600">
                      Bài viết đang chờ Ban quản lý duyệt. Sau khi được duyệt sẽ hiển thị ở Bảng tin cư dân.
                    </p>
                  )}
                  {detail.trangThai === 2 && (
                    <p className="mx-4 my-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs text-slate-600">
                      Bài viết đã bị từ chối hoặc gỡ bỏ nên không hiển thị trên Bảng tin cư dân.
                    </p>
                  )}

                  {/* Thông tin kiểm duyệt */}
                  {detail.ngayDuyet && (
                    <div className="border-t border-slate-100 px-4 py-2.5 text-xs text-slate-400">
                      {detail.trangThai === 2 ? 'Từ chối lúc' : 'Duyệt lúc'}{' '}
                      <span className="font-medium text-slate-600">{dinhDangNgayGio(detail.ngayDuyet)}</span>
                      {detail.nguoiDuyet && <> · bởi <span className="font-medium text-slate-600">{detail.nguoiDuyet}</span></>}
                    </div>
                  )}

                  {/* Số liệu tương tác & bình luận (khi đã duyệt hoặc đã có bình luận) */}
                  {(detail.trangThai === 1 || detail.binhLuan.length > 0) && (
                    <>
                      <div className="flex items-center justify-between border-t border-slate-100 px-4 py-2.5 text-xs sm:text-sm text-slate-500">
                        <span className="inline-flex items-center gap-1.5">
                          <Heart className="size-4" />
                          <span>{detail.soLuotTuongTac} lượt thích</span>
                        </span>
                        <span className="flex items-center gap-3">
                          <span>{detail.soBinhLuan} bình luận</span>
                          <span className="inline-flex items-center gap-1"><Eye className="size-4" />{detail.luotXem}</span>
                        </span>
                      </div>

                      <div className="border-t border-slate-100 px-4 py-3.5">
                        {detail.binhLuan.length === 0 ? (
                          <p className="text-sm text-slate-400">Chưa có bình luận</p>
                        ) : (() => {
                          const idsGoc = new Set(detail.binhLuan.filter(c => c.idBinhLuanCha == null).map(c => c.id))
                          const goc = detail.binhLuan.filter(c => c.idBinhLuanCha == null || !idsGoc.has(c.idBinhLuanCha))
                          const traLoi = (id: number) => detail.binhLuan.filter(c => c.idBinhLuanCha === id)

                          const renderComment = (c: BinhLuanBaiViet, isReply = false) => (
                            <div key={c.id} className={`flex items-start gap-2.5 ${isReply ? 'ml-10' : ''}`}>
                              <AvatarBaiViet ten={c.nguoiBinhLuan.hoVaTen} anh={c.nguoiBinhLuan.anhDaiDien} size="size-8" />
                              <div className="min-w-0 flex-1">
                                <div className="flex items-start justify-between gap-2">
                                  <div className="inline-block max-w-full rounded-2xl rounded-tl-md bg-slate-100 px-3.5 py-2">
                                    <p className="text-sm font-semibold text-slate-900">{c.nguoiBinhLuan.hoVaTen}</p>
                                    <p className="whitespace-pre-wrap break-words text-sm text-slate-700">{c.noiDung}</p>
                                  </div>
                                  {can('CONG_DONG.XOA_BAI') && (
                                    <button
                                      onClick={() => xoaBinhLuan(c)}
                                      title="Xóa bình luận"
                                      className="shrink-0 rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                                    >
                                      <Trash2 className="size-4" />
                                    </button>
                                  )}
                                </div>
                                <p className="mt-1 px-2 text-xs text-slate-400">{dinhDangNgayGio(c.ngayTao)}</p>
                              </div>
                            </div>
                          )

                          return (
                            <div className="flex flex-col gap-3">
                              {goc.map(c => (
                                <div key={c.id} className="flex flex-col gap-2.5">
                                  {renderComment(c)}
                                  {traLoi(c.id).map(r => renderComment(r, true))}
                                </div>
                              ))}
                            </div>
                          )
                        })()}
                      </div>
                    </>
                  )}
                </article>

                {/* Thao tác kiểm duyệt dành cho Admin/BQL */}
                {(can('CONG_DONG.DUYET_BAI') || can('CONG_DONG.XOA_BAI')) && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white p-4">
                    <div className="flex flex-wrap gap-2">
                      {can('CONG_DONG.DUYET_BAI') && detail.trangThai !== 1 && (
                        <button
                          disabled={acting}
                          onClick={() => duyet(detail)}
                          className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-600 disabled:opacity-50"
                        >
                          {acting ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />} Duyệt bài
                        </button>
                      )}
                      {can('CONG_DONG.DUYET_BAI') && detail.trangThai !== 2 && (
                        <button
                          disabled={acting}
                          onClick={() => tuChoi(detail)}
                          className="inline-flex items-center gap-2 rounded-xl border border-red-200 bg-white px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
                        >
                          <X className="size-4" /> {detail.trangThai === 1 ? 'Gỡ bài' : 'Từ chối'}
                        </button>
                      )}
                      {can('CONG_DONG.DUYET_BAI') && detail.trangThai === 1 && (
                        <button
                          onClick={() => ghim(detail)}
                          className="inline-flex items-center gap-2 rounded-xl border border-orange-200 bg-white px-4 py-2 text-sm font-medium text-orange-600 hover:bg-orange-50"
                        >
                          <Pin className="size-4" /> {detail.ghimBaiViet ? 'Bỏ ghim' : 'Ghim bài'}
                        </button>
                      )}
                    </div>

                    {can('CONG_DONG.XOA_BAI') && (
                      <button onClick={() => xoa(detail)} className="inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-red-600">
                        <Trash2 className="size-4" /> Xóa vĩnh viễn
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
