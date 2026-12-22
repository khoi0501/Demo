import { useState, useEffect, type ChangeEvent } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import {
  Search,
  Plus,
  Filter,
  X,
  Eye,
  Edit2,
  Trash2,
  Pin,
  Megaphone,
  Users,
  Home,
  Clock,
  Send,
  EyeOff,
  Loader2,
  Paperclip,
  FileText,
  Download,
  Calendar,
  CalendarCheck,
  User,
  AlertTriangle,
  Info,
} from 'lucide-react'
import {
  API_BASE_URL,
  fetchDanhSachThongBao,
  fetchChiTietThongBao,
  fetchLoaiThongBao,
  taoThongBaoApi,
  capNhatThongBaoApi,
  doiTrangThaiThongBaoApi,
  ghimThongBaoApi,
  xoaThongBaoApi,
  fetchDanhSachCanHo,
  fetchDanhSachNguoiDung,
  uploadTepThongBaoApi,
  xoaTepThongBaoApi,
} from '../services/api'
import Toast, { type ToastData } from './Toast'
import SwalConfirm from './SwalConfirm'
import { escapeHtml } from '../utils/alert'
import { can } from '../utils/permissionHelper'

// --- Schema ---
const formSchema = z.object({
  tieuDe: z.string().min(1, 'Tiêu đề là bắt buộc').max(250, 'Tiêu đề tối đa 250 ký tự'),
  noiDung: z.string().min(1, 'Nội dung là bắt buộc'),
  idLoaiThongBao: z.string().optional(),
  mucDoUuTien: z.coerce.number().min(0).max(2),
  doiTuongNhan: z.coerce.number().min(0).max(2),
  ghimThongBao: z.boolean(),
  ngayHetHan: z.string().optional(),
  trangThai: z.coerce.number().min(0).max(2),
})

type FormData = z.infer<typeof formSchema>

type Option = { id: number; label: string; sub?: string }

const PAGE_SIZE = 8

// Tệp đính kèm (khớp với giới hạn ở backend)
const MAX_FILES = 10
const MAX_FILE_SIZE = 10 * 1024 * 1024
const ALLOWED_EXT = ['.jpg', '.jpeg', '.png', '.webp', '.pdf', '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx', '.txt']

const formatSize = (bytes?: number | null) => {
  if (!bytes && bytes !== 0) return ''
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

const getExt = (name: string) => {
  const i = name.lastIndexOf('.')
  return i >= 0 ? name.slice(i).toLowerCase() : ''
}

const mucDoOptions = [
  { value: 0, label: 'Bình thường', active: 'border-emerald-500 bg-emerald-50 text-emerald-700' },
  { value: 1, label: 'Quan trọng', active: 'border-amber-500 bg-amber-50 text-amber-700' },
  { value: 2, label: 'Khẩn cấp', active: 'border-red-500 bg-red-50 text-red-700' },
]

const mucDoBadgeConfig: Record<number, { label: string; className: string; Icon: typeof Info }> = {
  0: { label: 'Bình thường', className: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200', Icon: Info },
  1: { label: 'Quan trọng', className: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200', Icon: AlertTriangle },
  2: { label: 'Khẩn cấp', className: 'bg-rose-50 text-rose-700 ring-1 ring-rose-200', Icon: AlertTriangle },
}

const renderMucDoBadge = (v: number, size: 'sm' | 'md' = 'sm') => {
  const cfg = mucDoBadgeConfig[v] ?? mucDoBadgeConfig[0]
  const Icon = cfg.Icon
  const sizeCls = size === 'md' ? 'gap-1.5 px-3.5 py-1 text-xs font-bold' : 'gap-1 px-2.5 py-1 text-[11px] font-semibold'
  const iconCls = size === 'md' ? 'size-3.5' : 'size-3'
  return (
    <span className={`inline-flex items-center rounded-full ${cfg.className} ${sizeCls}`}>
      <Icon className={iconCls} /> {cfg.label}
    </span>
  )
}

const renderLoaiBadge = (tenLoai?: string | null, size: 'sm' | 'md' = 'sm') => {
  if (!tenLoai) return null
  const sizeCls = size === 'md' ? 'gap-1.5 px-3.5 py-1 text-xs font-bold' : 'gap-1 px-2.5 py-1 text-[11px] font-semibold'
  const iconCls = size === 'md' ? 'size-3.5' : 'size-3'
  return (
    <span className={`inline-flex items-center rounded-full bg-blue-50 text-blue-700 ring-1 ring-blue-200 ${sizeCls}`}>
      <Megaphone className={iconCls} /> {tenLoai}
    </span>
  )
}

const doiTuongOptions = [
  { value: 0, label: 'Toàn tòa nhà' },
  { value: 1, label: 'Theo căn hộ' },
  { value: 2, label: 'Theo cư dân' },
]

const trangThaiConfig: Record<number, { label: string; className: string }> = {
  0: { label: 'Nháp', className: 'border border-black/15 bg-black/[0.06] text-black' },
  1: { label: 'Đã đăng', className: 'border border-black/15 bg-black/[0.06] text-black' },
  2: { label: 'Đã gỡ', className: 'border border-black/15 bg-black/[0.06] text-black' },
}

const defaultValues = {
  tieuDe: '',
  noiDung: '',
  idLoaiThongBao: '',
  mucDoUuTien: 0,
  doiTuongNhan: 0,
  ghimThongBao: false,
  ngayHetHan: '',
  trangThai: 1,
}

const inputClass =
  'h-10 w-full rounded-xl border border-orange-100 bg-white px-3 text-sm outline-none focus:border-orange-400 focus:ring-1 focus:ring-orange-400'

const formatDateTime = (d?: string | null) =>
  d ? new Date(d).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' }) : '-'

const formatDate = (d?: string | null) => (d ? new Date(d).toLocaleDateString('vi-VN') : '-')

const doiTuongLabel = (tb: any) =>
  tb.doiTuongNhan === 0 ? 'Toàn tòa nhà' : tb.doiTuongNhan === 1 ? `${tb.soNguoiNhan} căn hộ` : `${tb.soNguoiNhan} cư dân`

// --- Ô chọn nhiều (căn hộ / cư dân) ---
function MultiPicker({
  options,
  selected,
  onChange,
  placeholder,
}: {
  options: Option[]
  selected: number[]
  onChange: (ids: number[]) => void
  placeholder: string
}) {
  const [q, setQ] = useState('')
  const keyword = q.trim().toLowerCase()
  const filtered = options.filter(
    (o) => !keyword || o.label.toLowerCase().includes(keyword) || (o.sub ?? '').toLowerCase().includes(keyword)
  )
  const allFilteredSelected = filtered.length > 0 && filtered.every((o) => selected.includes(o.id))

  const toggle = (id: number) =>
    onChange(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id])

  const toggleAllFiltered = () => {
    const ids = filtered.map((o) => o.id)
    onChange(allFilteredSelected ? selected.filter((x) => !ids.includes(x)) : Array.from(new Set([...selected, ...ids])))
  }

  return (
    <div className="rounded-xl border border-orange-100 bg-white">
      <div className="flex items-center gap-2 border-b border-orange-100 px-3">
        <Search className="size-4 text-slate-400" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={placeholder}
          className="h-10 w-full bg-transparent text-sm outline-none"
        />
      </div>
      <div className="flex items-center justify-between px-3 py-2 text-xs text-slate-500">
        <span>Đã chọn {selected.length}</span>
        <button type="button" onClick={toggleAllFiltered} className="font-medium text-orange-600 hover:text-orange-700">
          {allFilteredSelected ? 'Bỏ chọn tất cả' : 'Chọn tất cả'}
        </button>
      </div>
      <div className="max-h-48 overflow-y-auto border-t border-orange-50">
        {filtered.length === 0 ? (
          <p className="px-3 py-4 text-center text-sm text-slate-400">Không có kết quả</p>
        ) : (
          filtered.map((o) => (
            <label key={o.id} className="flex cursor-pointer items-center gap-3 px-3 py-2 text-sm hover:bg-orange-50/50">
              <input
                type="checkbox"
                checked={selected.includes(o.id)}
                onChange={() => toggle(o.id)}
                className="size-4 accent-orange-500"
              />
              <span className="flex-1 truncate text-slate-800">{o.label}</span>
              {o.sub && <span className="text-xs text-slate-400">{o.sub}</span>}
            </label>
          ))
        )}
      </div>
    </div>
  )
}

// --- Component ---
export default function ThongBaoManagement() {
  const [data, setData] = useState<any[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)

  const [keywordInput, setKeywordInput] = useState('')
  const [keyword, setKeyword] = useState('')
  const [trangThaiFilter, setTrangThaiFilter] = useState('')
  const [loaiFilter, setLoaiFilter] = useState('')
  const [loaiList, setLoaiList] = useState<any[]>([])

  // Drawer
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [drawerMode, setDrawerMode] = useState<'view' | 'edit'>('edit')
  const [drawerLoading, setDrawerLoading] = useState(false)
  const [editing, setEditing] = useState<any>(null)
  const [saving, setSaving] = useState(false)

  // Danh sách chọn đối tượng nhận
  const [canHoOptions, setCanHoOptions] = useState<Option[]>([])
  const [nguoiDungOptions, setNguoiDungOptions] = useState<Option[]>([])
  const [optionsLoaded, setOptionsLoaded] = useState(false)
  const [selectedCanHo, setSelectedCanHo] = useState<number[]>([])
  const [selectedNguoiDung, setSelectedNguoiDung] = useState<number[]>([])

  // Tệp đính kèm
  const [newFiles, setNewFiles] = useState<File[]>([])
  const [removedTepIds, setRemovedTepIds] = useState<number[]>([])

  // Xóa
  const [deleting, setDeleting] = useState<any>(null)

  // Toast
  const [toast, setToast] = useState<ToastData | null>(null)
  const showToast = (message: string, type: 'error' | 'success') => {
    setToast({ message, type })
    setTimeout(() => setToast(null), 3000)
  }

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(formSchema) as any,
  })

  const watchedMucDo = Number(watch('mucDoUuTien'))
  const watchedDoiTuong = Number(watch('doiTuongNhan'))

  // --- Tải dữ liệu ---
  const loadData = async () => {
    setLoading(true)
    try {
      const res = await fetchDanhSachThongBao(page, PAGE_SIZE, keyword, trangThaiFilter, loaiFilter)
      if (res.success) {
        setData(res.data.items)
        setTotal(res.data.totalRecords)
      } else {
        showToast(res.message || 'Lỗi khi tải dữ liệu', 'error')
      }
    } catch (error: any) {
      showToast(error?.message || 'Lỗi khi tải dữ liệu', 'error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [page, keyword, trangThaiFilter, loaiFilter])

  const loadLoai = async () => {
    try {
      const res = await fetchLoaiThongBao()
      if (res.success) setLoaiList(res.data)
    } catch (error: any) {
      showToast(error?.message || 'Không tải được danh sách loại thông báo', 'error')
    }
  }

  useEffect(() => {
    loadLoai()
  }, [])

  // Tìm kiếm có trễ 400ms để không gọi API liên tục
  useEffect(() => {
    const t = setTimeout(() => {
      setKeyword(keywordInput.trim())
      setPage(1)
    }, 400)
    return () => clearTimeout(t)
  }, [keywordInput])

  const ensureOptions = async () => {
    if (optionsLoaded) return
    try {
      const [resCanHo, resNguoiDung] = await Promise.all([fetchDanhSachCanHo(1, 500), fetchDanhSachNguoiDung(1, 500)])
      if (resCanHo.success) {
        setCanHoOptions(
          resCanHo.data.items.map((c: any) => ({ id: c.id, label: c.maCanHo, sub: `Tầng ${c.soTang}` }))
        )
      }
      if (resNguoiDung.success) {
        setNguoiDungOptions(
          resNguoiDung.data.items
            .filter((u: any) => !u.taiKhoan?.isAdmin)
            .map((u: any) => ({ id: u.id, label: u.hoVaTen, sub: u.soDienThoai || '' }))
        )
      }
      setOptionsLoaded(true)
    } catch {
      showToast('Không tải được danh sách căn hộ / cư dân', 'error')
    }
  }

  // --- Drawer ---
  const fillForm = (d: any) => {
    reset({
      tieuDe: d.tieuDe ?? '',
      noiDung: d.noiDung ?? '',
      idLoaiThongBao: d.idLoaiThongBao ? String(d.idLoaiThongBao) : '',
      mucDoUuTien: d.mucDoUuTien,
      doiTuongNhan: d.doiTuongNhan,
      ghimThongBao: d.ghimThongBao,
      ngayHetHan: d.ngayHetHan ? String(d.ngayHetHan).split('T')[0] : '',
      trangThai: d.trangThai,
    } as any)
    setSelectedCanHo((d.canHoNhan ?? []).map((x: any) => x.id))
    setSelectedNguoiDung((d.nguoiDungNhan ?? []).map((x: any) => x.id))
    setNewFiles([])
    setRemovedTepIds([])
  }

  const openCreate = () => {
    setEditing(null)
    setDrawerMode('edit')
    reset(defaultValues as any)
    setSelectedCanHo([])
    setSelectedNguoiDung([])
    setNewFiles([])
    setRemovedTepIds([])
    setDrawerOpen(true)
    ensureOptions()
  }

  const openExisting = async (tb: any, mode: 'view' | 'edit') => {
    setDrawerMode(mode)
    setEditing(null)
    setDrawerOpen(true)
    setDrawerLoading(true)
    try {
      const res = await fetchChiTietThongBao(tb.id)
      if (!res.success) throw new Error(res.message || 'Không tải được thông báo')
      fillForm(res.data)
      setEditing(res.data)
      if (mode === 'edit') ensureOptions()
    } catch (error: any) {
      showToast(error?.message || 'Không tải được thông báo', 'error')
      setDrawerOpen(false)
    } finally {
      setDrawerLoading(false)
    }
  }

  const startEdit = () => {
    setDrawerMode('edit')
    ensureOptions()
  }

  const closeDrawer = () => setDrawerOpen(false)

  // --- Tệp đính kèm ---
  const soTepHienCo = (editing?.tepDinhKem ?? []).filter((t: any) => !removedTepIds.includes(t.id)).length

  const handlePickFiles = (e: ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(e.target.files ?? [])
    e.target.value = '' // cho phép chọn lại cùng một tệp
    if (picked.length === 0) return

    const accepted: File[] = []
    for (const f of picked) {
      if (!ALLOWED_EXT.includes(getExt(f.name))) {
        showToast(`"${f.name}" không được hỗ trợ (chỉ nhận ảnh, PDF, Word, Excel, PowerPoint, TXT)`, 'error')
        continue
      }
      if (f.size > MAX_FILE_SIZE) {
        showToast(`"${f.name}" vượt quá 10MB`, 'error')
        continue
      }
      if (soTepHienCo + newFiles.length + accepted.length >= MAX_FILES) {
        showToast(`Mỗi thông báo chỉ được đính kèm tối đa ${MAX_FILES} tệp`, 'error')
        break
      }
      if (newFiles.some((x) => x.name === f.name && x.size === f.size) || accepted.some((x) => x.name === f.name && x.size === f.size)) {
        continue
      }
      accepted.push(f)
    }
    if (accepted.length > 0) setNewFiles((prev) => [...prev, ...accepted])
  }

  const removeNewFile = (index: number) => setNewFiles((prev) => prev.filter((_, i) => i !== index))

  const toggleRemoveExisting = (id: number) =>
    setRemovedTepIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))

  // --- Lưu ---
  const onSubmit = async (values: FormData) => {
    const doiTuong = Number(values.doiTuongNhan)
    if (doiTuong === 1 && selectedCanHo.length === 0) {
      showToast('Vui lòng chọn ít nhất một căn hộ', 'error')
      return
    }
    if (doiTuong === 2 && selectedNguoiDung.length === 0) {
      showToast('Vui lòng chọn ít nhất một cư dân', 'error')
      return
    }

    const payload = {
      tieuDe: values.tieuDe.trim(),
      noiDung: values.noiDung.trim(),
      idLoaiThongBao: values.idLoaiThongBao ? Number(values.idLoaiThongBao) : null,
      mucDoUuTien: Number(values.mucDoUuTien),
      doiTuongNhan: doiTuong,
      ghimThongBao: values.ghimThongBao,
      ngayHetHan: values.ngayHetHan ? values.ngayHetHan : null,
      trangThai: Number(values.trangThai),
      danhSachIdCanHo: doiTuong === 1 ? selectedCanHo : [],
      danhSachIdNguoiDung: doiTuong === 2 ? selectedNguoiDung : [],
    }

    setSaving(true)
    try {
      const res = editing ? await capNhatThongBaoApi(editing.id, payload) : await taoThongBaoApi(payload)
      if (res && res.success) {
        const idThongBao: number | undefined = editing ? editing.id : res.data?.id
        let loiTep = ''

        if (idThongBao) {
          for (const tepId of removedTepIds) {
            try {
              await xoaTepThongBaoApi(tepId)
            } catch (error: any) {
              loiTep = error?.message || 'Không xóa được tệp cũ'
            }
          }
          if (newFiles.length > 0) {
            try {
              await uploadTepThongBaoApi(idThongBao, newFiles)
            } catch (error: any) {
              loiTep = error?.message || 'Không tải được tệp đính kèm'
            }
          }
        }

        if (loiTep) {
          showToast(`Đã lưu thông báo nhưng lỗi tệp đính kèm: ${loiTep}`, 'error')
        } else {
          showToast(editing ? 'Cập nhật thông báo thành công' : 'Tạo thông báo thành công', 'success')
        }
        setDrawerOpen(false)
        loadData()
      } else {
        showToast(res?.message || 'Lưu thông báo thất bại', 'error')
      }
    } catch (error: any) {
      showToast(error?.message || 'Lỗi kết nối server', 'error')
    } finally {
      setSaving(false)
    }
  }

  // --- Hành động nhanh ---
  const handleDoiTrangThai = async (tb: any, trangThai: number) => {
    try {
      const res = await doiTrangThaiThongBaoApi(tb.id, trangThai)
      if (res.success) {
        showToast(trangThai === 1 ? 'Đã đăng thông báo' : 'Đã gỡ thông báo', 'success')
        loadData()
      } else {
        showToast(res.message || 'Thất bại', 'error')
      }
    } catch (error: any) {
      showToast(error?.message || 'Lỗi kết nối server', 'error')
    }
  }

  const handleGhim = async (tb: any) => {
    try {
      const res = await ghimThongBaoApi(tb.id)
      if (res.success) {
        showToast(res.message, 'success')
        loadData()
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
      const res = await xoaThongBaoApi(deleting.id)
      if (res.success) {
        showToast('Xóa thông báo thành công', 'success')
        // Nếu xóa phần tử cuối của trang thì lùi về trang trước
        if (data.length === 1 && page > 1) setPage(page - 1)
        else loadData()
      } else {
        showToast(res.message || 'Thất bại', 'error')
      }
    } catch (error: any) {
      showToast(error?.message || 'Lỗi kết nối server', 'error')
    }
    setDeleting(null)
  }

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))
  const from = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1
  const to = Math.min(page * PAGE_SIZE, total)

  const loaiChip = (tb: any) => renderLoaiBadge(tb.tenLoai, 'sm')

  const mucDoBadge = (v: number) => renderMucDoBadge(v, 'sm')

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900">Thông báo</h2>
          <p className="mt-1 text-sm text-slate-500">Soạn và gửi thông báo đến cư dân trong tòa nhà.</p>
        </div>
        {can('THONG_BAO.THEM') && (
          <button
            onClick={openCreate}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-orange-500 px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-orange-200 transition hover:bg-orange-600"
          >
            <Plus className="size-4" /> Tạo thông báo
          </button>
        )}
      </div>

      {/* Bộ lọc */}
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative max-w-sm flex-1">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={keywordInput}
            onChange={(e) => setKeywordInput(e.target.value)}
            placeholder="Tìm theo tiêu đề hoặc nội dung..."
            className="h-10 w-full rounded-full border border-orange-100 bg-white/80 pl-9 pr-4 text-sm outline-none transition focus:border-orange-400 focus:ring-1 focus:ring-orange-400"
          />
        </div>
        <div className="relative">
          <select
            value={trangThaiFilter}
            onChange={(e) => { setTrangThaiFilter(e.target.value); setPage(1) }}
            className="h-10 appearance-none rounded-full border border-orange-100 bg-white/80 pl-4 pr-10 text-sm outline-none transition focus:border-orange-400 focus:ring-1 focus:ring-orange-400"
          >
            <option value="">Tất cả trạng thái</option>
            <option value="0">Nháp</option>
            <option value="1">Đã đăng</option>
            <option value="2">Đã gỡ</option>
          </select>
          <Filter className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
        </div>
        <select
          value={loaiFilter}
          onChange={(e) => { setLoaiFilter(e.target.value); setPage(1) }}
          className="h-10 rounded-full border border-orange-100 bg-white/80 px-4 text-sm outline-none transition focus:border-orange-400 focus:ring-1 focus:ring-orange-400"
        >
          <option value="">Tất cả loại</option>
          {loaiList.map((l) => (
            <option key={l.id} value={l.id}>{l.tenLoai}</option>
          ))}
        </select>
      </div>

      {/* Danh sách */}
      <div className="rounded-3xl border border-orange-100/70 bg-white/80 shadow-[0_8px_30px_rgba(242,106,61,0.06)]">
        {loading ? (
          <div className="flex min-h-[260px] items-center justify-center">
            <Loader2 className="size-7 animate-spin text-orange-500" />
          </div>
        ) : data.length === 0 ? (
          <div className="flex min-h-[260px] flex-col items-center justify-center text-center">
            <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-orange-50">
              <Megaphone className="size-6 text-orange-400" />
            </div>
            <p className="font-medium text-slate-900">Chưa có thông báo nào</p>
            <p className="mt-1 text-sm text-slate-500">Bấm “Tạo thông báo” để soạn thông báo đầu tiên.</p>
          </div>
        ) : (
          <div className="divide-y divide-orange-50">
            {data.map((tb) => {
              const cfg = trangThaiConfig[tb.trangThai] ?? trangThaiConfig[0]
              return (
                <div
                  key={tb.id}
                  className="flex flex-col gap-3 p-5 transition hover:bg-orange-50/30 lg:flex-row lg:items-center"
                >
                  <div className="min-w-0 flex-1 cursor-pointer" onClick={() => openExisting(tb, 'view')}>
                    <div className="flex flex-wrap items-center gap-2">
                      {tb.ghimThongBao && <Pin className="size-4 fill-orange-500 text-orange-500" />}
                      <h3 className="truncate text-base font-semibold text-slate-900">{tb.tieuDe}</h3>
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      {loaiChip(tb)}
                      {mucDoBadge(tb.mucDoUuTien)}
                      <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-medium ${cfg.className}`}>
                        {cfg.label}
                      </span>
                      {tb.daHetHan && tb.trangThai === 1 && (
                        <span className="inline-flex items-center rounded-full border border-black/15 bg-black/[0.06] px-2.5 py-1 text-[11px] font-medium text-black">
                          Đã hết hạn
                        </span>
                      )}
                    </div>
                    <p className="mt-2 line-clamp-2 text-sm text-slate-600">{tb.noiDung}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        {tb.doiTuongNhan === 1 ? <Home className="size-3.5" /> : <Users className="size-3.5" />}
                        {doiTuongLabel(tb)}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="size-3.5" />
                        {tb.ngayDang ? `Đăng ${formatDateTime(tb.ngayDang)}` : `Tạo ${formatDateTime(tb.ngayTao)}`}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Eye className="size-3.5" /> {tb.soLuotXem} lượt xem
                      </span>
                      {tb.soTep > 0 && (
                        <span className="inline-flex items-center gap-1">
                          <Paperclip className="size-3.5" /> {tb.soTep} tệp
                        </span>
                      )}
                      <span>Bởi {tb.tenNguoiTao}</span>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    {can('THONG_BAO.DANG_GO') && (
                      tb.trangThai === 1 ? (
                        <button
                          onClick={() => handleDoiTrangThai(tb, 2)}
                          className="inline-flex items-center gap-1.5 rounded-full border border-orange-100 px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-orange-50"
                        >
                          <EyeOff className="size-3.5" /> Gỡ
                        </button>
                      ) : (
                        <button
                          onClick={() => handleDoiTrangThai(tb, 1)}
                          className="inline-flex items-center gap-1.5 rounded-full bg-orange-500 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-orange-600"
                        >
                          <Send className="size-3.5" /> Đăng
                        </button>
                      )
                    )}
                    {can('THONG_BAO.GHIM') && (
                      <button
                        onClick={() => handleGhim(tb)}
                        className={`rounded-full p-2 transition hover:bg-orange-50 ${tb.ghimThongBao ? 'text-orange-500' : 'text-slate-400 hover:text-orange-600'}`}
                        title={tb.ghimThongBao ? 'Bỏ ghim' : 'Ghim'}
                      >
                        <Pin className="size-4" />
                      </button>
                    )}
                    <button onClick={() => openExisting(tb, 'view')} className="rounded-full p-2 text-slate-400 transition hover:bg-orange-50 hover:text-orange-600" title="Xem">
                      <Eye className="size-4" />
                    </button>
                    {can('THONG_BAO.SUA') && (
                      <button onClick={() => openExisting(tb, 'edit')} className="rounded-full p-2 text-slate-400 transition hover:bg-orange-50 hover:text-orange-600" title="Sửa">
                        <Edit2 className="size-4" />
                      </button>
                    )}
                    {can('THONG_BAO.XOA') && (
                      <button onClick={() => setDeleting(tb)} className="rounded-full p-2 text-slate-400 transition hover:bg-red-50 hover:text-red-600" title="Xóa">
                        <Trash2 className="size-4" />
                      </button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {/* Phân trang */}
        <div className="flex flex-col items-center justify-between gap-3 border-t border-orange-100 px-5 py-3 text-xs text-slate-500 sm:flex-row">
          <span>Hiển thị {from}-{to} trong tổng số {total}</span>
          <div className="flex items-center gap-1">
            <button
              disabled={page <= 1}
              onClick={() => setPage(page - 1)}
              className="rounded-full border border-orange-100 px-3 py-1.5 hover:bg-orange-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Trước
            </button>
            <span className="rounded-full border border-orange-200 bg-orange-50 px-3 py-1.5 text-orange-700">
              {page} / {totalPages}
            </span>
            <button
              disabled={page >= totalPages}
              onClick={() => setPage(page + 1)}
              className="rounded-full border border-orange-100 px-3 py-1.5 hover:bg-orange-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Tiếp
            </button>
          </div>
        </div>
      </div>

      {/* Modal xem chi tiết (đồng bộ giao diện Cổng cư dân) */}
      {drawerOpen && drawerMode === 'view' && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs transition-opacity"
          onClick={closeDrawer}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl border border-slate-100"
          >
            <button
              onClick={closeDrawer}
              aria-label="Đóng"
              className="absolute top-4 right-4 z-20 flex size-9 items-center justify-center rounded-full bg-slate-100/80 text-slate-400 hover:bg-slate-200 hover:text-slate-700 transition"
            >
              <X className="size-4.5" />
            </button>

            {drawerLoading || !editing ? (
              <div className="flex items-center justify-center py-20">
                <Loader2 className="size-7 animate-spin text-blue-600" />
              </div>
            ) : (
              <div className="flex flex-col flex-1 overflow-hidden">
                {/* 1. HEADER: TIÊU ĐỀ + PHÂN LOẠI + LOA PHÁT THANH */}
                <div className="relative overflow-hidden shrink-0 bg-gradient-to-r from-blue-50/60 via-white to-sky-50/70 p-6 border-b border-slate-100">
                  <svg className="absolute -bottom-2 right-12 h-24 w-36 text-blue-200/40 pointer-events-none select-none" viewBox="0 0 160 100" fill="currentColor">
                    <rect x="10" y="30" width="30" height="70" rx="3" fill="#BFDBFE" opacity="0.6"/>
                    <rect x="16" y="38" width="6" height="8" rx="1" fill="#FFFFFF"/>
                    <rect x="26" y="38" width="6" height="8" rx="1" fill="#FFFFFF"/>
                    <rect x="16" y="52" width="6" height="8" rx="1" fill="#FFFFFF"/>
                    <rect x="26" y="52" width="6" height="8" rx="1" fill="#FFFFFF"/>
                    <rect x="16" y="66" width="6" height="8" rx="1" fill="#FFFFFF"/>
                    <rect x="26" y="66" width="6" height="8" rx="1" fill="#FFFFFF"/>
                    <rect x="45" y="10" width="36" height="90" rx="3" fill="#93C5FD" opacity="0.5"/>
                    <rect x="52" y="18" width="8" height="10" rx="1" fill="#FFFFFF"/>
                    <rect x="65" y="18" width="8" height="10" rx="1" fill="#FFFFFF"/>
                    <rect x="52" y="34" width="8" height="10" rx="1" fill="#FFFFFF"/>
                    <rect x="65" y="34" width="8" height="10" rx="1" fill="#FFFFFF"/>
                    <rect x="52" y="50" width="8" height="10" rx="1" fill="#FFFFFF"/>
                    <rect x="65" y="50" width="8" height="10" rx="1" fill="#FFFFFF"/>
                    <rect x="52" y="66" width="8" height="10" rx="1" fill="#FFFFFF"/>
                    <rect x="65" y="66" width="8" height="10" rx="1" fill="#FFFFFF"/>
                    <rect x="88" y="25" width="28" height="75" rx="3" fill="#DBEAFE" opacity="0.7"/>
                    <rect x="94" y="34" width="6" height="8" rx="1" fill="#FFFFFF"/>
                    <rect x="104" y="34" width="6" height="8" rx="1" fill="#FFFFFF"/>
                    <rect x="94" y="48" width="6" height="8" rx="1" fill="#FFFFFF"/>
                    <rect x="104" y="48" width="6" height="8" rx="1" fill="#FFFFFF"/>
                  </svg>

                  <div className="relative z-10 flex items-start gap-4 pr-10">
                    <div className="relative flex size-20 shrink-0 items-center justify-center rounded-3xl bg-gradient-to-br from-blue-100 via-sky-50 to-blue-200/50 p-2 shadow-inner border border-blue-200/60">
                      <Megaphone className="size-10 text-blue-600 -rotate-12 drop-shadow-md" />
                      <span className="absolute -top-1 -right-1 size-3 rounded-full bg-blue-400 opacity-60 animate-pulse" />
                      <span className="absolute top-1 -right-3 size-2 rounded-full bg-blue-300 opacity-80" />
                      <span className="absolute -bottom-1 -left-1.5 size-2 rounded-full bg-sky-400 opacity-70" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <h2 className="text-lg sm:text-xl font-extrabold leading-snug text-slate-900">
                        {editing.tieuDe}
                      </h2>
                      <div className="mt-3.5 flex flex-wrap items-center gap-2">
                        {renderMucDoBadge(editing.mucDoUuTien, 'md')}
                        {renderLoaiBadge(editing.tenLoai || 'Thông báo chung', 'md')}
                        <span className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-bold ${(trangThaiConfig[editing.trangThai] ?? trangThaiConfig[0]).className}`}>
                          {(trangThaiConfig[editing.trangThai] ?? trangThaiConfig[0]).label}
                        </span>
                        {editing.daHetHan && editing.trangThai === 1 && (
                          <span className="inline-flex items-center rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-500">
                            Đã hết hạn
                          </span>
                        )}
                        {editing.ghimThongBao && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-700 ring-1 ring-amber-200">
                            <Pin className="size-3.5" /> Đã ghim
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* 2. BODY */}
                <div className="flex-1 overflow-y-auto p-6 space-y-5">
                  {/* Bảng ô kẻ thông tin chung */}
                  <div className="rounded-2xl border border-slate-200 bg-slate-50/50 shadow-2xs overflow-hidden divide-y divide-slate-100">
                    <div className="grid grid-cols-1 divide-y sm:grid-cols-3 sm:divide-x sm:divide-y-0 divide-slate-100">
                      <div className="flex items-center gap-3 p-3.5">
                        <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 border border-blue-100 shadow-xs">
                          <Calendar className="size-4.5" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Ngày thông báo</p>
                          <p className="font-bold text-slate-900 text-sm">{formatDateTime(editing.ngayDang)}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 p-3.5">
                        <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 border border-blue-100 shadow-xs">
                          <CalendarCheck className="size-4.5" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Ngày hết hạn</p>
                          <p className="font-bold text-slate-900 text-sm">
                            {editing.ngayHetHan ? formatDate(editing.ngayHetHan) : 'Không giới hạn'}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 p-3.5">
                        <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 border border-blue-100 shadow-xs">
                          <User className="size-4.5" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Người tạo</p>
                          <p className="font-bold text-slate-900 text-sm truncate">{editing.tenNguoiTao || 'Ban Quản lý'}</p>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 divide-y sm:grid-cols-3 sm:divide-x sm:divide-y-0 divide-slate-100 bg-white/60">
                      <div className="flex items-center gap-3 p-3.5">
                        <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
                          <Clock className="size-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Ngày tạo</p>
                          <p className="font-medium text-slate-700 text-xs">{formatDateTime(editing.ngayTao)}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 p-3.5">
                        <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
                          <Eye className="size-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Lượt xem</p>
                          <p className="font-bold text-slate-900 text-sm">{editing.soLuotXem ?? 0}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 p-3.5">
                        <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
                          <Edit2 className="size-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Cập nhật</p>
                          <p className="font-medium text-slate-700 text-xs">{formatDateTime(editing.ngayCapNhat)}</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Nội dung thông báo */}
                  <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
                    <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/80 px-4 py-3">
                      <div className="flex items-center gap-2">
                        <FileText className="size-4 text-blue-600" />
                        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">Nội dung thông báo</h3>
                      </div>
                      <span className="text-xs text-slate-400 font-medium">Toàn văn</span>
                    </div>
                    <div className="p-5 text-sm leading-relaxed text-slate-800 whitespace-pre-wrap selection:bg-blue-100">
                      {editing.noiDung}
                    </div>
                  </div>

                  {/* Tệp đính kèm */}
                  <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
                    <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/80 px-4 py-3">
                      <div className="flex items-center gap-2">
                        <Download className="size-4 text-blue-600" />
                        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                          Tệp đính kèm ({(editing.tepDinhKem ?? []).length})
                        </h3>
                      </div>
                    </div>
                    {(editing.tepDinhKem ?? []).length === 0 ? (
                      <p className="p-4 text-sm text-slate-400 italic">Không có tệp đính kèm</p>
                    ) : (
                      <div className="p-4 flex flex-col gap-2.5">
                        {editing.tepDinhKem.map((t: any) => (
                          <a
                            key={t.id}
                            href={t.duongDanTep?.startsWith('http') ? t.duongDanTep : `${API_BASE_URL}/${(t.duongDanTep || '').replace(/^\/+/, '')}`}
                            target="_blank"
                            rel="noreferrer"
                            className="flex items-center gap-3 rounded-xl border border-slate-200/80 bg-slate-50/60 p-3 text-sm transition hover:border-blue-300 hover:bg-blue-50/40"
                          >
                            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-blue-100 text-blue-600">
                              <FileText className="size-4.5" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="truncate font-semibold text-slate-800">{t.tenTep}</p>
                              <p className="text-xs text-slate-400">{formatSize(t.dungLuong)}</p>
                            </div>
                            <span className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-2xs hover:border-blue-400 hover:text-blue-600">
                              <Download className="size-3.5" /> Tải về
                            </span>
                          </a>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Đối tượng nhận */}
                  <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
                    <div className="flex items-center gap-2 border-b border-slate-100 bg-slate-50/80 px-4 py-3">
                      <Users className="size-4 text-blue-600" />
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">Đối tượng nhận</h3>
                    </div>
                    <div className="p-4">
                      {editing.doiTuongNhan === 0 && (
                        <p className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-3.5 py-1.5 text-xs font-semibold text-blue-700 ring-1 ring-blue-200">
                          <Users className="size-3.5" /> Toàn bộ cư dân trong tòa nhà
                        </p>
                      )}
                      {editing.doiTuongNhan === 1 && (
                        <div className="flex flex-wrap gap-2">
                          {editing.canHoNhan.map((c: any) => (
                            <span key={c.id} className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700 ring-1 ring-blue-200">
                              {c.ten}
                            </span>
                          ))}
                        </div>
                      )}
                      {editing.doiTuongNhan === 2 && (
                        <div className="flex flex-wrap gap-2">
                          {editing.nguoiDungNhan.map((u: any) => (
                            <span key={u.id} className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700 ring-1 ring-blue-200">
                              {u.ten}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Lời kết ký tên */}
                  <div className="flex items-center justify-between px-1 text-xs text-slate-500 pt-1">
                    <div className="flex items-center gap-2">
                      <div className="h-3.5 w-1 rounded-full bg-blue-600" />
                      <span className="font-bold text-slate-800 tracking-wider">BAN QUẢN LÝ SKYLINE RESIDENCE</span>
                    </div>
                    <span className="italic">Trân trọng thông báo!</span>
                  </div>
                </div>

                {/* 3. FOOTER */}
                <div className="flex items-center justify-end gap-3 shrink-0 border-t border-slate-100 bg-slate-50/50 px-6 py-4">
                  <button
                    onClick={closeDrawer}
                    className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-100"
                  >
                    Đóng
                  </button>
                  {can('THONG_BAO.SUA') && (
                    <button
                      onClick={startEdit}
                      className="rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white shadow-md shadow-blue-200 transition hover:bg-blue-700 active:scale-95"
                    >
                      Sửa thông báo
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Drawer thêm / sửa */}
      {drawerOpen && drawerMode !== 'view' && (
        <div className="fixed inset-0 z-50 overflow-hidden">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm animate-in fade-in" onClick={closeDrawer} />
          <div className="absolute inset-y-0 right-0 flex w-full max-w-xl flex-col bg-white shadow-2xl animate-in slide-in-from-right duration-300">
            <div className="flex items-center justify-between border-b border-orange-100 px-6 py-4">
              <h3 className="text-lg font-semibold text-slate-900">
                {editing ? 'Sửa thông báo' : 'Tạo thông báo mới'}
              </h3>
              <button onClick={closeDrawer} className="rounded-full p-1.5 text-slate-400 hover:bg-orange-50 hover:text-slate-700">
                <X className="size-5" />
              </button>
            </div>

            {drawerLoading ? (
              <div className="flex flex-1 items-center justify-center">
                <Loader2 className="size-7 animate-spin text-orange-500" />
              </div>
            ) : (
              <>
                {/* Chế độ thêm / sửa */}
                <form id="thongbao-form" onSubmit={handleSubmit(onSubmit)} className="flex flex-1 flex-col gap-4 overflow-y-auto px-6 py-5">
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-slate-700">Tiêu đề *</label>
                    <input {...register('tieuDe')} className={inputClass} placeholder="VD: Lịch bảo trì thang máy tháng 10" />
                    {errors.tieuDe && <p className="mt-1 text-xs text-red-600">{errors.tieuDe.message as string}</p>}
                  </div>

                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-slate-700">Nội dung *</label>
                    <textarea
                      {...register('noiDung')}
                      rows={7}
                      className="w-full rounded-xl border border-orange-100 bg-white p-3 text-sm outline-none focus:border-orange-400 focus:ring-1 focus:ring-orange-400"
                      placeholder="Nhập nội dung thông báo..."
                    />
                    {errors.noiDung && <p className="mt-1 text-xs text-red-600">{errors.noiDung.message as string}</p>}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="mb-1.5 block text-sm font-medium text-slate-700">Loại thông báo</label>
                      <select {...register('idLoaiThongBao')} className={inputClass}>
                        <option value="">-- Không chọn --</option>
                        {editing?.idLoaiThongBao && !loaiList.some((l) => l.id === editing.idLoaiThongBao) && (
                          <option value={editing.idLoaiThongBao}>{editing.tenLoai} (đã tắt)</option>
                        )}
                        {loaiList.map((l) => (
                          <option key={l.id} value={l.id}>{l.tenLoai}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1.5 block text-sm font-medium text-slate-700">Trạng thái</label>
                      <select {...register('trangThai')} className={inputClass}>
                        <option value={1}>Đăng ngay</option>
                        <option value={0}>Lưu nháp</option>
                        <option value={2} disabled={!can('THONG_BAO.DANG_GO')}>Đã gỡ</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-slate-700">Mức độ ưu tiên</label>
                    <div className="flex gap-2">
                      {mucDoOptions.map((opt) => (
                        <label
                          key={opt.value}
                          className={`flex flex-1 cursor-pointer items-center justify-center rounded-xl border-2 px-3 py-2 text-sm font-medium transition-colors ${
                            watchedMucDo === opt.value ? opt.active : 'border-orange-100 text-slate-600 hover:border-orange-300'
                          }`}
                        >
                          <input type="radio" value={opt.value} {...register('mucDoUuTien')} className="sr-only" />
                          {opt.label}
                        </label>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-slate-700">Gửi đến</label>
                    <div className="flex gap-2">
                      {doiTuongOptions.map((opt) => (
                        <label
                          key={opt.value}
                          className={`flex flex-1 cursor-pointer items-center justify-center rounded-xl border-2 px-3 py-2 text-sm font-medium transition-colors ${
                            watchedDoiTuong === opt.value
                              ? 'border-orange-500 bg-orange-50 text-orange-700'
                              : 'border-orange-100 text-slate-600 hover:border-orange-300'
                          }`}
                        >
                          <input type="radio" value={opt.value} {...register('doiTuongNhan')} className="sr-only" />
                          {opt.label}
                        </label>
                      ))}
                    </div>

                    {watchedDoiTuong === 1 && (
                      <div className="mt-3">
                        <MultiPicker options={canHoOptions} selected={selectedCanHo} onChange={setSelectedCanHo} placeholder="Tìm mã căn hộ..." />
                      </div>
                    )}
                    {watchedDoiTuong === 2 && (
                      <div className="mt-3">
                        <MultiPicker options={nguoiDungOptions} selected={selectedNguoiDung} onChange={setSelectedNguoiDung} placeholder="Tìm tên hoặc SĐT..." />
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-slate-700">Ngày hết hạn (không bắt buộc)</label>
                    <input type="date" {...register('ngayHetHan')} className={inputClass} />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-slate-700">Tệp đính kèm</label>

                    {(editing?.tepDinhKem ?? []).length > 0 && (
                      <div className="mb-2 flex flex-col gap-2">
                        {editing.tepDinhKem.map((t: any) => {
                          const removed = removedTepIds.includes(t.id)
                          return (
                            <div key={t.id} className={`flex items-center gap-3 rounded-xl border px-3 py-2 text-sm ${removed ? 'border-red-100 bg-red-50/50' : 'border-orange-100 bg-white'}`}>
                              <FileText className={`size-5 shrink-0 ${removed ? 'text-red-300' : 'text-orange-500'}`} />
                              <a href={t.duongDanTep} target="_blank" rel="noreferrer" className={`min-w-0 flex-1 truncate ${removed ? 'text-slate-400 line-through' : 'font-medium text-slate-800 hover:text-orange-600'}`}>
                                {t.tenTep}
                              </a>
                              <span className="shrink-0 text-xs text-slate-400">{formatSize(t.dungLuong)}</span>
                              <button
                                type="button"
                                onClick={() => toggleRemoveExisting(t.id)}
                                className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium ${removed ? 'bg-white text-slate-600 hover:bg-orange-50' : 'text-red-600 hover:bg-red-50'}`}
                              >
                                {removed ? 'Hoàn tác' : 'Xóa'}
                              </button>
                            </div>
                          )
                        })}
                      </div>
                    )}

                    {newFiles.length > 0 && (
                      <div className="mb-2 flex flex-col gap-2">
                        {newFiles.map((f, i) => (
                          <div key={`${f.name}-${i}`} className="flex items-center gap-3 rounded-xl border border-dashed border-orange-300 bg-orange-50/40 px-3 py-2 text-sm">
                            <Paperclip className="size-4 shrink-0 text-orange-500" />
                            <span className="min-w-0 flex-1 truncate text-slate-800">{f.name}</span>
                            <span className="shrink-0 text-xs text-slate-400">{formatSize(f.size)}</span>
                            <button type="button" onClick={() => removeNewFile(i)} className="shrink-0 rounded-full p-1 text-slate-400 hover:bg-red-50 hover:text-red-600" title="Bỏ tệp này">
                              <X className="size-4" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-orange-200 px-3 py-3 text-sm font-medium text-orange-600 transition hover:border-orange-400 hover:bg-orange-50/50">
                      <Paperclip className="size-4" /> Chọn tệp đính kèm
                      <input
                        type="file"
                        multiple
                        accept={ALLOWED_EXT.join(',')}
                        onChange={handlePickFiles}
                        className="sr-only"
                      />
                    </label>
                    <p className="mt-1.5 text-xs text-slate-400">
                      Ảnh, PDF, Word, Excel, PowerPoint, TXT. Tối đa {MAX_FILES} tệp, mỗi tệp không quá 10MB.
                    </p>
                  </div>

                  <label className="flex cursor-pointer items-center gap-2">
                    <input type="checkbox" {...register('ghimThongBao')} className="size-4 accent-orange-500" />
                    <span className="text-sm font-medium text-slate-700">Ghim thông báo lên đầu</span>
                  </label>
                </form>

                <div className="flex justify-end gap-3 border-t border-orange-100 bg-orange-50/40 p-4">
                  <button type="button" onClick={closeDrawer} className="rounded-full border border-orange-100 bg-white px-5 py-2 text-sm font-medium text-slate-600 transition hover:bg-orange-50">Hủy</button>
                  <button
                    type="submit"
                    form="thongbao-form"
                    disabled={saving}
                    className="inline-flex items-center gap-2 rounded-full bg-orange-500 px-5 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-orange-600 disabled:opacity-60"
                  >
                    {saving && <Loader2 className="size-4 animate-spin" />}
                    {editing ? 'Lưu thay đổi' : 'Tạo thông báo'}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Xác nhận xóa (SweetAlert2) */}
      <SwalConfirm
        open={!!deleting}
        title="Xác nhận xóa?"
        html={`Xóa thông báo <b>${escapeHtml(deleting?.tieuDe)}</b>?<br/>Lượt xem và danh sách người nhận của thông báo cũng sẽ bị xóa.<br/>Nếu chỉ muốn ẩn khỏi cư dân, hãy dùng nút <b>Gỡ</b>.`}
        confirmText="Xóa"
        danger
        onConfirm={confirmDelete}
        onCancel={() => setDeleting(null)}
      />

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  )
}
