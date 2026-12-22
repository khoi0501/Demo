import { useState, useEffect, useMemo } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import {
  Search,
  Plus,
  Users,
  Home,
  History,
  Star,
  AlertCircle,
  MoreVertical,
  Calendar,
  Phone,
  Loader2,
  X,
  FileText,
  Eye,
} from 'lucide-react'
import {
  fetchDanhSachCanHoMasterList,
  fetchCuDanTheoCanHo,
  fetchLichSuCuTru,
  fetchNguoiDungKhaDung,
  themCuDanVaoCanHo,
  suaQuanHeCuDan,
  datLamDaiDien,
  chuyenDiCuDan,
  xoaLienKetCuDan,
  fetchHopDongTheoCanHoCuDan,
  fetchChiTietNguoiDung,
} from '../services/api'
import HopDongA4View, { type HopDongData } from './HopDongA4View'
import type { HopDongPrefillData } from './HopDongManagement'
import Toast, { type ToastData } from './Toast'
import SwalConfirm from './SwalConfirm'
import { escapeHtml, confirmDialog } from '../utils/alert'
import { can } from '../utils/permissionHelper'

// --- Schema ---
const formSchema = z.object({
  idNguoiDung: z.coerce.number().min(1, 'Vui lòng chọn người dùng'),
  loaiQuanHe: z.coerce.number().min(0).max(2),
  laNguoiDaiDien: z.boolean(),
  ngayChuyenDen: z.string().min(1, 'Ngày chuyển đến là bắt buộc'),
})

type FormData = z.infer<typeof formSchema>

// Mapping loại quan hệ
const loaiQuanHeOptions = [
  { value: 0, label: 'Chủ hộ', color: 'bg-blue-100 text-blue-700' },
  { value: 1, label: 'Người thuê', color: 'bg-amber-100 text-amber-700' },
  { value: 2, label: 'Thành viên', color: 'bg-slate-100 text-slate-700' },
]

const loaiQuanHeLabels = {
  0: 'Chủ hộ',
  1: 'Người thuê',
  2: 'Thành viên',
}

// --- Avatar: hiện ảnh đại diện, lỗi/không có ảnh thì hiện chữ cái đầu ---
function Avatar({
  src,
  name,
  sizeClass = 'size-12',
}: {
  src?: string | null
  name?: string
  sizeClass?: string
}) {
  const [error, setError] = useState(false)

  // Nếu đổi sang ảnh khác thì thử tải lại
  useEffect(() => {
    setError(false)
  }, [src])

  if (src && !error) {
    return (
      <img
        src={src}
        alt={name}
        onError={() => setError(true)}
        className={`${sizeClass} shrink-0 rounded-full object-cover border border-slate-200`}
      />
    )
  }

  return (
    <div
      className={`flex ${sizeClass} shrink-0 items-center justify-center rounded-full bg-blue-100 text-blue-700 font-bold text-xs uppercase`}
    >
      {name?.split(' ').pop()?.[0]}
    </div>
  )
}

// --- Component ---
interface CanHoCuDanMasterDetailProps {
  onChuyenSangTaoHopDong?: (prefill: HopDongPrefillData) => void
}

export default function CanHoCuDanMasterDetail({ onChuyenSangTaoHopDong }: CanHoCuDanMasterDetailProps = {}) {
  const [canHoList, setCanHoList] = useState<any[]>([])
  const [selectedCanHoId, setSelectedCanHoId] = useState<number | null>(null)
  const [cuDanDangO, setCuDanDangO] = useState<any[]>([])
  const [lichSuCuTru, setLichSuCuTru] = useState<any[]>([])
  const [nguoiDungKhaDung, setNguoiDungKhaDung] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'active' | 'history'>('active')
  const [search, setSearch] = useState('')
  const [menuOpenId, setMenuOpenId] = useState<number | null>(null)

  // Drawer state
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [editingCuDan, setEditingCuDan] = useState<any>(null)

  // Alert dialog state
  const [alertOpen, setAlertOpen] = useState(false)
  const [alertType, setAlertType] = useState<'delete' | 'chuyen-di' | 'dat-dai-dien' | ''>('')
  const [targetCuDan, setTargetCuDan] = useState<any>(null)
  const [daiDienCu, setDaiDienCu] = useState<any>(null)

  // Toast state
  const [toast, setToast] = useState<ToastData | null>(null)
  const [hopDongXemIn, setHopDongXemIn] = useState<HopDongData | null>(null)

  // Modal/Drawer xem thông tin cá nhân cư dân (chỉ đọc)
  const [profileOpen, setProfileOpen] = useState(false)
  const [profileLoading, setProfileLoading] = useState(false)
  const [viewingProfile, setViewingProfile] = useState<any>(null)

  const handleXemThongTinCuDan = async (item: any) => {
    setProfileOpen(true)
    setProfileLoading(true)
    setViewingProfile(null)
    try {
      const res = await fetchChiTietNguoiDung(item.idNguoiDung)
      if (res?.success && res?.data) {
        setViewingProfile(res.data)
      } else {
        showToast(res?.message || 'Không tải được thông tin cư dân', 'error')
        setProfileOpen(false)
      }
    } catch (e: any) {
      showToast(e?.message || 'Không tải được thông tin cư dân', 'error')
      setProfileOpen(false)
    } finally {
      setProfileLoading(false)
    }
  }

  const handleMoHopDongCuDan = async (item: any) => {
    try {
      const res = await fetchHopDongTheoCanHoCuDan(item.id)
      const loaiTen = item.loaiQuanHe === 0 ? 'mua bán căn hộ' : 'thuê căn hộ'
      const loaiHdValue = item.loaiQuanHe === 0 ? 0 : 1
      const maCanHoHienTai = item.maCanHo || selectedCanHo?.maCanHo || ''

      if (res.success && res.data) {
        const hd = res.data

        // 1. Nếu hợp đồng đang CÒN HIỆU LỰC (trangThai == 1 và chưa hết hạn)
        if (hd.trangThai === 1 && !hd.daHetHan) {
          setHopDongXemIn(hd)
          return
        }

        // 2. Nếu hợp đồng ĐÃ THANH LÝ (trangThai == 2), ĐÃ HỦY (3) hoặc ĐÃ HẾT HẠN
        if (!can('HOP_DONG.TAO')) {
          // Nếu không có quyền tạo hợp đồng mới, chỉ mở xem lại hợp đồng cũ
          setHopDongXemIn(hd)
          return
        }

        const trangThaiText = hd.trangThai === 2 ? 'ĐÃ ĐƯỢC THANH LÝ' : (hd.trangThai === 3 ? 'ĐÃ BỊ HỦY' : 'ĐÃ HẾT HẠN')
        const dongY = await confirmDialog({
          title: 'Hợp đồng không còn hiệu lực',
          html: `Hợp đồng trước đó (mã <b>${escapeHtml(hd.maHopDong)}</b>) của cư dân <b>${escapeHtml(item.hoVaTen)}</b> tại căn hộ <b>${escapeHtml(maCanHoHienTai)}</b> <b>${trangThaiText}</b>.<br/><br/>Hiện tại cư dân này <b>chưa có hợp đồng mới còn hiệu lực</b>.<br/>Bạn có muốn chuyển sang trang <b>Quản lý hợp đồng</b> để tạo <b>Hợp đồng ${loaiTen} mới</b> không?`,
          confirmText: 'Tạo hợp đồng mới',
          cancelText: 'Xem lại hợp đồng cũ',
          icon: 'warning',
        })

        if (dongY) {
          if (onChuyenSangTaoHopDong) {
            onChuyenSangTaoHopDong({
              idCanHo: item.idCanHo || selectedCanHo?.id || 0,
              maCanHo: maCanHoHienTai,
              idNguoiDung: item.idNguoiDung,
              hoVaTen: item.hoVaTen,
              soDienThoai: item.soDienThoai,
              loaiHopDong: loaiHdValue,
            })
          }
        } else {
          // Người dùng bấm nút phụ -> Mở xem lại bản hợp đồng cũ đã thanh lý/hết hạn
          setHopDongXemIn(hd)
        }
      } else {
        // Chưa có hợp đồng
        if (!can('HOP_DONG.TAO')) {
          await confirmDialog({
            title: 'Cư dân chưa có hợp đồng',
            html: `Cư dân <b>${escapeHtml(item.hoVaTen)}</b> tại căn hộ <b>${escapeHtml(maCanHoHienTai)}</b> hiện chưa có hợp đồng trong hệ thống.<br/><br/><span class="text-amber-600 font-medium">Lưu ý: Tài khoản của bạn không có quyền tạo hợp đồng mới (HOP_DONG.TAO). Vui lòng liên hệ Quản trị viên để được hỗ trợ.</span>`,
            confirmText: 'Đã hiểu',
            icon: 'info',
          })
          return
        }

        // Nếu có quyền tạo -> Bật thông báo hỏi xác nhận chuyển qua trang Quản lý hợp đồng
        const dongY = await confirmDialog({
          title: 'Cư dân chưa có hợp đồng',
          html: `Cư dân <b>${escapeHtml(item.hoVaTen)}</b> tại căn hộ <b>${escapeHtml(maCanHoHienTai)}</b> hiện chưa có hợp đồng.<br/><br/>Bạn có muốn chuyển sang trang <b>Quản lý hợp đồng</b> để tạo <b>Hợp đồng ${loaiTen}</b> cho cư dân này ngay bây giờ?`,
          confirmText: 'Tạo hợp đồng ngay',
          cancelText: 'Để sau',
          icon: 'question',
        })

        if (dongY && onChuyenSangTaoHopDong) {
          onChuyenSangTaoHopDong({
            idCanHo: item.idCanHo || selectedCanHo?.id || 0,
            maCanHo: maCanHoHienTai,
            idNguoiDung: item.idNguoiDung,
            hoVaTen: item.hoVaTen,
            soDienThoai: item.soDienThoai,
            loaiHopDong: loaiHdValue,
          })
        }
      }
    } catch (e: any) {
      showToast(e.message || 'Lỗi khi kiểm tra hợp đồng', 'error')
    }
  }

  const showToast = (message: string, type: 'error' | 'success') => {
    setToast({ message, type })
    setTimeout(() => setToast(null), 3000)
  }

  const {
    register,
    handleSubmit,
    reset,
    watch,
    control,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(formSchema) as any,
  })

  const watchedLaNguoiDaiDien = watch('laNguoiDaiDien')
  const watchedIdNguoiDung = watch('idNguoiDung')
  const watchedLaQuanHe = watch('loaiQuanHe')

  const loadCanHoList = async () => {
    try {
      const res = await fetchDanhSachCanHoMasterList()
      if (res.success && res.data?.items) {
        setCanHoList(res.data.items)
        if (res.data.items.length > 0 && !selectedCanHoId) {
          setSelectedCanHoId(res.data.items[0].id)
        }
      }
    } catch (error) {
      showToast('Lỗi khi tải danh sách căn hộ', 'error')
    }
  }

  const loadCuDanData = async (idCanHo: number) => {
    try {
      const [resCuDan, resLichSu] = await Promise.all([
        fetchCuDanTheoCanHo(idCanHo),
        fetchLichSuCuTru(idCanHo),
      ])
      if (resCuDan.success) setCuDanDangO(resCuDan.data)
      if (resLichSu.success) setLichSuCuTru(resLichSu.data)
    } catch (error) {
      showToast('Lỗi khi tải dữ liệu cư dân', 'error')
    }
  }

  const loadNguoiDungKhaDung = async (idCanHo: number) => {
    try {
      const res = await fetchNguoiDungKhaDung(idCanHo)
      if (res.success && Array.isArray(res.data)) {
        const sorted = [...res.data].sort((a, b) =>
          (a.hoVaTen || '').localeCompare(b.hoVaTen || '', 'vi')
        )
        setNguoiDungKhaDung(sorted)
      }
    } catch (error) {
      showToast('Lỗi khi tải người dùng khả dụng', 'error')
    }
  }

  // Tải lại dữ liệu cư dân + số cư dân ở danh sách căn hộ
  const refreshAll = async () => {
    if (selectedCanHoId) await loadCuDanData(selectedCanHoId)
    await loadCanHoList()
  }

  useEffect(() => {
    const init = async () => {
      setLoading(true)
      await loadCanHoList()
      setLoading(false)
    }
    init()
  }, [])

  useEffect(() => {
    if (selectedCanHoId) {
      loadCuDanData(selectedCanHoId)
    }
  }, [selectedCanHoId])

  const handleSelectCanHo = (canHo: any) => {
    setSelectedCanHoId(canHo.id)
    setMenuOpenId(null)
  }

  const openDrawer = (cuDan?: any) => {
    setEditingCuDan(cuDan || null)
    if (cuDan) {
      reset({
        idNguoiDung: cuDan.idNguoiDung,
        loaiQuanHe: cuDan.loaiQuanHe,
        laNguoiDaiDien: cuDan.laNguoiDaiDien,
        ngayChuyenDen: cuDan.ngayChuyenDen?.split('T')[0] || '',
      })
    } else {
      reset({
        idNguoiDung: 0,
        loaiQuanHe: 0,
        laNguoiDaiDien: false,
        ngayChuyenDen: new Date().toISOString().split('T')[0],
      })
      loadNguoiDungKhaDung(selectedCanHoId!)
    }
    setDrawerOpen(true)
  }

  const onSubmit = async (values: FormData) => {
    try {
      const payload = {
        idCanHo: selectedCanHoId,
        idNguoiDung: values.idNguoiDung,
        loaiQuanHe: values.loaiQuanHe,
        laNguoiDaiDien: values.laNguoiDaiDien,
        ngayChuyenDen: values.ngayChuyenDen,
      }

      if (editingCuDan) {
        const res = await suaQuanHeCuDan(editingCuDan.id, payload)
        if (res.success) {
          showToast('Cập nhật thành công', 'success')
          refreshAll()
          setDrawerOpen(false)
        } else {
          showToast(res.message || 'Cập nhật thất bại', 'error')
        }
      } else {
        const res = await themCuDanVaoCanHo(payload)
        if (res.success) {
          showToast('Thêm cư dân thành công', 'success')
          refreshAll()
          setDrawerOpen(false)
        } else {
          showToast(res.message || 'Thêm thất bại', 'error')
        }
      }
    } catch (error: any) {
      showToast(error?.message || 'Lỗi kết nối server', 'error')
    }
  }

  const closeAlert = () => {
    setAlertOpen(false)
    setTargetCuDan(null)
  }

  const handleDatDaiDien = (cuDan: any) => {
    setTargetCuDan(cuDan)
    setDaiDienCu(cuDanDangO.find((c) => c.laNguoiDaiDien) || null)
    setAlertType('dat-dai-dien')
    setAlertOpen(true)
  }

  const confirmDatDaiDien = async () => {
    if (!targetCuDan) return
    try {
      const res = await datLamDaiDien(targetCuDan.id, targetCuDan.loaiQuanHe)
      if (res.success) {
        showToast('Đặt làm đại diện thành công', 'success')
        refreshAll()
      } else {
        showToast(res.message || 'Thất bại', 'error')
      }
    } catch (error) {
      showToast('Lỗi kết nối server', 'error')
    }
    closeAlert()
  }

  const handleChuyenDi = (cuDan: any) => {
    setTargetCuDan(cuDan)
    setAlertType('chuyen-di')
    setAlertOpen(true)
  }

  const confirmChuyenDi = async () => {
    if (!targetCuDan) return
    try {
      const res = await chuyenDiCuDan(targetCuDan.id)
      if (res.success) {
        showToast('Đã chuyển đi thành công', 'success')
        refreshAll()
      } else {
        showToast(res.message || 'Thất bại', 'error')
      }
    } catch (error) {
      showToast('Lỗi kết nối server', 'error')
    }
    closeAlert()
  }

  const handleXoa = (cuDan: any) => {
    setTargetCuDan(cuDan)
    setAlertType('delete')
    setAlertOpen(true)
  }

  const confirmXoa = async () => {
    if (!targetCuDan) return
    try {
      const res = await xoaLienKetCuDan(targetCuDan.id)
      if (res.success) {
        showToast('Xóa thành công', 'success')
        refreshAll()
      } else {
        showToast(res.message || 'Thất bại', 'error')
      }
    } catch (error) {
      showToast('Lỗi kết nối server', 'error')
    }
    closeAlert()
  }

  const selectedCanHo = useMemo(
    () => canHoList.find((c) => c.id === selectedCanHoId),
    [canHoList, selectedCanHoId]
  )

  const filteredCanHoList = useMemo(() => {
    const keyword = search.trim().toLowerCase()
    if (!keyword) return canHoList
    return canHoList.filter((c) => String(c.maCanHo ?? '').toLowerCase().includes(keyword))
  }, [canHoList, search])

  const hasDaiDien = cuDanDangO.some((c) => c.laNguoiDaiDien)

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="size-8 text-blue-600 animate-spin" />
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">Cư dân theo căn hộ</h2>
          <p className="text-sm text-slate-500 mt-1">Quản lý cư dân chi tiết theo từng căn hộ.</p>
        </div>
      </div>

      {/* Master-Detail Layout */}
      <div className="flex flex-col lg:flex-row gap-6">
        {/* Cột trái: Danh sách căn hộ */}
        <aside className="w-full lg:w-1/3 lg:flex-shrink-0">
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden h-full lg:h-[calc(100vh-200px)] flex flex-col">
            {/* Search */}
            <div className="p-4 border-b border-slate-200">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Tìm theo mã căn hộ..."
                  className="h-10 w-full rounded-lg border border-slate-200 pl-9 pr-4 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition"
                />
              </div>
            </div>

            {/* Danh sách căn hộ */}
            <div className="flex-1 overflow-y-auto">
              {filteredCanHoList.length === 0 ? (
                <div className="p-8 text-center text-slate-500">
                  <Home className="mx-auto size-12 text-slate-300 mb-2" />
                  <p>{canHoList.length === 0 ? 'Chưa có căn hộ nào' : 'Không tìm thấy căn hộ phù hợp'}</p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {filteredCanHoList.map((canHo) => (
                    <button
                      key={canHo.id}
                      onClick={() => handleSelectCanHo(canHo)}
                      className={`w-full px-4 py-3 text-left transition-colors flex items-center justify-between gap-2 ${
                        selectedCanHoId === canHo.id
                          ? 'bg-blue-50 border-l-4 border-blue-600'
                          : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-slate-900 truncate">{canHo.maCanHo}</p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {canHo.soCuDanDangO ?? 0} cư dân
                        </p>
                      </div>
                      {selectedCanHoId === canHo.id && (
                        <div className="w-1.5 h-6 bg-blue-600 rounded-r-full" />
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </aside>

        {/* Cột phải: Chi tiết cư dân */}
        <main className="flex-1 lg:w-2/3 min-w-0">
          {selectedCanHoId ? (
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
              {/* Header */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-4 border-b border-slate-200">
                <div>
                  <h2 className="text-lg font-semibold text-slate-900">Căn hộ {selectedCanHo?.maCanHo}</h2>
                  <p className="text-sm text-slate-500">
                    Tầng {selectedCanHo?.soTang} · {selectedCanHo?.dienTich} m² · {selectedCanHo?.phongNgu}PN{' '}
                    {selectedCanHo?.nhaVeSinh}VS
                  </p>
                </div>
                {can('CU_DAN.GAN_CAN_HO') && (
                  <button
                    onClick={() => openDrawer()}
                    className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 transition"
                  >
                    <Plus className="size-4" /> Thêm cư dân
                  </button>
                )}
              </div>

              {/* Tabs */}
              <div className="border-b border-slate-200">
                <nav className="flex -mb-px" aria-label="Tabs">
                  <button
                    onClick={() => setActiveTab('active')}
                    className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
                      activeTab === 'active'
                        ? 'border-blue-600 text-blue-600'
                        : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <Users className="inline size-4 mr-1" /> Đang ở ({cuDanDangO.length})
                  </button>
                  <button
                    onClick={() => setActiveTab('history')}
                    className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
                      activeTab === 'history'
                        ? 'border-blue-600 text-blue-600'
                        : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <History className="inline size-4 mr-1" /> Lịch sử cư trú ({lichSuCuTru.length})
                  </button>
                </nav>
              </div>

              {/* Tab Content */}
              <div className="p-4">
                {activeTab === 'active' ? (
                  <div className="space-y-3">
                    {cuDanDangO.length === 0 ? (
                      <div className="text-center py-12">
                        <Users className="mx-auto size-16 text-slate-300 mb-3" />
                        <p className="text-slate-500">Căn hộ này chưa có cư dân, bấm Thêm cư dân để bắt đầu</p>
                      </div>
                    ) : (
                      cuDanDangO.map((item: any) => (
                        <div
                          key={item.id}
                          className="flex items-center gap-3 p-3 rounded-lg border border-slate-100 hover:bg-slate-50 transition-colors"
                        >
                          <Avatar src={item.anhDaiDien} name={item.hoVaTen} sizeClass="size-12" />
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-slate-900 truncate">{item.hoVaTen}</p>
                            <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-slate-500">
                              <Phone className="size-4 shrink-0" />
                              <span>{item.soDienThoai || '-'}</span>
                              <span
                                className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium ${
                                  loaiQuanHeOptions.find((o) => o.value === item.loaiQuanHe)?.color ||
                                  'bg-slate-100 text-slate-600'
                                }`}
                              >
                                {loaiQuanHeLabels[item.loaiQuanHe as keyof typeof loaiQuanHeLabels] ||
                                  `Loại ${item.loaiQuanHe}`}
                              </span>
                              {item.laNguoiDaiDien && (
                                <span className="flex items-center gap-1 text-amber-600 text-xs font-medium">
                                  <Star className="size-3" /> Đại diện
                                </span>
                              )}
                            </div>
                            <p className="mt-1 text-xs text-slate-400 flex items-center gap-1">
                              <Calendar className="size-3" />
                              {item.ngayChuyenDen
                                ? new Date(item.ngayChuyenDen).toLocaleDateString('vi-VN')
                                : 'Chưa có ngày'}
                            </p>
                          </div>

                          {/* Menu hành động */}
                          <div className="flex items-center gap-1.5">
                            {(item.loaiQuanHe === 0 || item.loaiQuanHe === 1) && can('HOP_DONG.XEM') && (
                              <button
                                type="button"
                                onClick={() => handleMoHopDongCuDan(item)}
                                title="Xem / Tạo hợp đồng cho cư dân này"
                                className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-100 transition cursor-pointer"
                              >
                                <FileText className="size-3.5" />
                                <span>Hợp đồng</span>
                              </button>
                            )}

                            {can('CU_DAN.XEM') && (
                              <button
                                type="button"
                                onClick={() => handleXemThongTinCuDan(item)}
                                title="Xem thông tin cá nhân"
                                className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-600 transition cursor-pointer"
                              >
                                <Eye className="size-4" />
                              </button>
                            )}

                            {(can('CU_DAN.GAN_CAN_HO') || can('CU_DAN.SUA') || can('HOP_DONG.XEM')) && (
                            <div className="relative">
                              <button
                                onClick={() => setMenuOpenId(menuOpenId === item.id ? null : item.id)}
                                className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition"
                              >
                                <MoreVertical className="size-4" />
                              </button>
                              {menuOpenId === item.id && (
                                <>
                                  <div className="fixed inset-0 z-10" onClick={() => setMenuOpenId(null)} />
                                  <div className="absolute right-0 top-full mt-1 w-40 rounded-lg border bg-white shadow-lg py-1 z-20">
                                    {can('HOP_DONG.XEM') && (
                                      <button
                                        onClick={() => {
                                          setMenuOpenId(null)
                                          handleMoHopDongCuDan(item)
                                        }}
                                        className="w-full px-3 py-2 text-left text-sm text-blue-600 hover:bg-blue-50 flex items-center gap-2"
                                      >
                                        <FileText className="size-3.5" /> Hợp đồng
                                      </button>
                                    )}
                                    {!item.laNguoiDaiDien && can('CU_DAN.GAN_CAN_HO') && (
                                      <button
                                        onClick={() => {
                                          setMenuOpenId(null)
                                          handleDatDaiDien(item)
                                        }}
                                        className="w-full px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50"
                                      >
                                        Đặt làm đại diện
                                      </button>
                                    )}
                                    {can('CU_DAN.SUA') && (
                                      <button
                                        onClick={() => {
                                          setMenuOpenId(null)
                                          openDrawer(item)
                                        }}
                                        className="w-full px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50"
                                      >
                                        Sửa
                                      </button>
                                    )}
                                    {can('CU_DAN.GAN_CAN_HO') && (
                                      <button
                                        onClick={() => {
                                          setMenuOpenId(null)
                                          handleChuyenDi(item)
                                        }}
                                        className="w-full px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50"
                                      >
                                        Chuyển đi
                                      </button>
                                    )}
                                    {can('CU_DAN.GAN_CAN_HO') && (
                                      <button
                                        onClick={() => {
                                          setMenuOpenId(null)
                                          handleXoa(item)
                                        }}
                                        className="w-full px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50"
                                      >
                                        Xóa
                                      </button>
                                    )}
                                  </div>
                                </>
                              )}
                            </div>
                            )}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                ) : (
                  <div className="space-y-3">
                    {lichSuCuTru.length === 0 ? (
                      <div className="text-center py-12">
                        <History className="mx-auto size-12 text-slate-300 mb-2" />
                        <p className="text-slate-500">Chưa có lịch sử cư trú nào</p>
                      </div>
                    ) : (
                      <div className="rounded-lg border border-slate-200 overflow-x-auto">
                        <table className="w-full text-sm text-left">
                          <thead className="bg-slate-50 border-b border-slate-200">
                            <tr>
                              <th className="px-4 py-2 font-medium text-slate-500">Họ và tên</th>
                              <th className="px-4 py-2 font-medium text-slate-500">Loại quan hệ</th>
                              <th className="px-4 py-2 font-medium text-slate-500">Ngày chuyển đến</th>
                              <th className="px-4 py-2 font-medium text-slate-500">Ngày chuyển đi</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {lichSuCuTru.map((item: any) => (
                              <tr key={item.id} className="hover:bg-slate-50">
                                <td className="px-4 py-3 font-medium text-slate-900">
                                  <div className="flex items-center gap-3">
                                    <Avatar src={item.anhDaiDien} name={item.hoVaTen} sizeClass="size-8" />
                                    <span>{item.hoVaTen}</span>
                                  </div>
                                </td>
                                <td className="px-4 py-3">
                                  <span
                                    className={`inline-flex items-center px-2 py-1 rounded-full text-[10px] font-medium ${
                                      loaiQuanHeOptions.find((o) => o.value === item.loaiQuanHe)?.color ||
                                      'bg-slate-100 text-slate-600'
                                    }`}
                                  >
                                    {loaiQuanHeLabels[item.loaiQuanHe as keyof typeof loaiQuanHeLabels] ||
                                      `Loại ${item.loaiQuanHe}`}
                                  </span>
                                </td>
                                <td className="px-4 py-3 text-slate-600">
                                  {item.ngayChuyenDen
                                    ? new Date(item.ngayChuyenDen).toLocaleDateString('vi-VN')
                                    : '-'}
                                </td>
                                <td className="px-4 py-3">
                                  {item.ngayChuyenDi ? (
                                    new Date(item.ngayChuyenDi).toLocaleDateString('vi-VN')
                                  ) : (
                                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-50 text-emerald-700">
                                      Đang ở
                                    </span>
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm h-[calc(100vh-200px)] flex items-center justify-center">
              <div className="text-center">
                <Home className="mx-auto size-16 text-slate-300 mb-4" />
                <h3 className="text-lg font-medium text-slate-900">Chọn một căn hộ</h3>
                <p className="mt-2 text-sm text-slate-500">
                  Chọn căn hộ từ danh sách bên trái để xem chi tiết cư dân
                </p>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Drawer Thêm/Sửa */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 overflow-hidden">
          <div
            className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm transition-opacity animate-in fade-in"
            onClick={() => setDrawerOpen(false)}
          />
          <div className="absolute inset-y-0 right-0 w-full max-w-md bg-white shadow-2xl animate-in slide-in-from-right duration-300 flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <h3 className="text-lg font-semibold text-slate-900">
                {editingCuDan ? 'Sửa quan hệ' : 'Thêm cư dân mới'}
              </h3>
              <button
                onClick={() => setDrawerOpen(false)}
                className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="size-5" />
              </button>
            </div>

            <form
              id="cudan-form"
              onSubmit={handleSubmit(onSubmit)}
              className="flex-1 overflow-y-auto px-6 py-5 flex flex-col gap-4"
            >
              {/* Người dùng */}
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">Người dùng *</label>
                <Controller
                  name="idNguoiDung"
                  control={control}
                  render={({ field }) => (
                    <select
                      {...field}
                      value={field.value || ''}
                      disabled={!!editingCuDan}
                      className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 bg-white disabled:bg-slate-50 disabled:text-slate-500"
                    >
                      <option value="">-- Chọn người dùng --</option>
                      {editingCuDan && (
                        <option value={editingCuDan.idNguoiDung}>{editingCuDan.hoVaTen}</option>
                      )}
                      {nguoiDungKhaDung
                        .slice()
                        .sort((a: any, b: any) => (a.hoVaTen || '').localeCompare(b.hoVaTen || '', 'vi'))
                        .map((u: any) => (
                        <option key={u.id} value={u.id}>
                          {u.hoVaTen} - {u.soDienThoai}
                        </option>
                      ))}
                    </select>
                  )}
                />
                {errors.idNguoiDung && (
                  <p className="mt-1 text-xs text-red-600">{errors.idNguoiDung.message}</p>
                )}
                {watchedIdNguoiDung && hasDaiDien && watchedLaNguoiDaiDien && (
                  <p className="mt-1.5 text-xs text-amber-600 flex items-center gap-1">
                    <AlertCircle className="size-3" />
                    Người đại diện hiện tại sẽ được thay thế
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">Loại quan hệ *</label>
                  <div className="flex gap-2">
                    {loaiQuanHeOptions.map((opt) => (
                      <label
                        key={opt.value}
                        className={`flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-lg border-2 text-sm font-medium cursor-pointer transition-colors ${
                          Number(watchedLaQuanHe) === opt.value
                            ? `border-blue-600 ${opt.color}`
                            : 'border-slate-200 text-slate-600 hover:border-blue-300'
                        }`}
                      >
                        <input
                          type="radio"
                          value={opt.value}
                          {...register('loaiQuanHe')}
                          className="sr-only"
                        />
                        {opt.label}
                      </label>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">Ngày chuyển đến *</label>
                  <input
                    type="date"
                    {...register('ngayChuyenDen')}
                    className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                  />
                  {errors.ngayChuyenDen && (
                    <p className="mt-1 text-xs text-red-600">{errors.ngayChuyenDen.message}</p>
                  )}
                </div>
              </div>

              <div>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    {...register('laNguoiDaiDien')}
                    className="h-4 w-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500"
                  />
                  <span className="text-sm font-medium text-slate-700">
                    Đặt làm người đại diện căn hộ (nhận hóa đơn)
                  </span>
                </label>
              </div>
            </form>

            <div className="border-t border-slate-100 p-4 flex justify-end gap-3 bg-slate-50">
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="px-4 py-2 rounded-lg border border-slate-200 text-sm font-medium text-slate-600 hover:bg-white transition"
              >
                Hủy
              </button>
              <button
                type="submit"
                form="cudan-form"
                className="px-4 py-2 rounded-lg bg-blue-600 text-sm font-medium text-white shadow-sm hover:bg-blue-700 transition"
              >
                {editingCuDan ? 'Lưu thay đổi' : 'Thêm mới'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Hộp thoại xác nhận (SweetAlert2) */}
      <SwalConfirm
        open={alertOpen && !!targetCuDan}
        title={
          alertType === 'dat-dai-dien' ? 'Đặt làm đại diện?'
          : alertType === 'chuyen-di' ? 'Xác nhận chuyển đi?'
          : 'Xác nhận xóa?'
        }
        html={
          alertType === 'dat-dai-dien'
            ? daiDienCu
              ? `Đặt <b>${escapeHtml(targetCuDan?.hoVaTen)}</b> làm người đại diện?<br/>Người đại diện hiện tại (<b>${escapeHtml(daiDienCu.hoVaTen)}</b>) sẽ không còn là đại diện.`
              : `Đặt <b>${escapeHtml(targetCuDan?.hoVaTen)}</b> làm người đại diện của căn hộ?`
            : alertType === 'chuyen-di'
              ? `Xác nhận <b>${escapeHtml(targetCuDan?.hoVaTen)}</b> đã chuyển đi khỏi căn hộ này?<br/>Thông tin sẽ được chuyển vào lịch sử cư trú.`
              : 'Xóa hẳn liên kết này? Dùng khi thêm nhầm,<br/><b style="color:#dc2626">không dùng cho trường hợp cư dân chuyển đi thật</b>.'
        }
        confirmText={
          alertType === 'dat-dai-dien' ? 'Xác nhận'
          : alertType === 'chuyen-di' ? 'Xác nhận chuyển đi'
          : 'Xóa hẳn'
        }
        icon={alertType === 'dat-dai-dien' ? 'question' : 'warning'}
        danger={alertType === 'delete'}
        onConfirm={() => {
          if (alertType === 'dat-dai-dien') confirmDatDaiDien()
          else if (alertType === 'chuyen-di') confirmChuyenDi()
          else confirmXoa()
        }}
        onCancel={closeAlert}
      />

      <Toast toast={toast} onClose={() => setToast(null)} />

      {/* Modal Xem & In hợp đồng A4 từ chi tiết cư dân */}
      {hopDongXemIn && (
        <HopDongA4View
          hopDong={hopDongXemIn}
          isResidentMode={false}
          onClose={() => setHopDongXemIn(null)}
          onSuccess={updated => setHopDongXemIn(updated)}
        />
      )}

      {/* Drawer Xem thông tin cá nhân cư dân (chỉ đọc) */}
      {profileOpen && (
        <div className="fixed inset-0 z-50 overflow-hidden">
          <div
            className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm transition-opacity"
            onClick={() => setProfileOpen(false)}
          />
          <div className="absolute inset-y-0 right-0 w-full max-w-md bg-white shadow-2xl flex flex-col animate-in slide-in-from-right duration-300">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <h3 className="text-lg font-semibold text-slate-900">Thông tin cá nhân cư dân</h3>
              <button
                type="button"
                onClick={() => setProfileOpen(false)}
                className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="size-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5">
              {profileLoading ? (
                <div className="flex items-center justify-center py-16">
                  <Loader2 className="size-7 text-blue-600 animate-spin" />
                </div>
              ) : viewingProfile ? (
                <div className="space-y-5">
                  <div className="flex items-center gap-3.5 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
                    <Avatar src={viewingProfile.anhDaiDien} name={viewingProfile.hoVaTen} sizeClass="size-14" />
                    <div className="min-w-0 flex-1">
                      <p className="text-base font-semibold text-slate-900 truncate">{viewingProfile.hoVaTen}</p>
                      <div className="mt-1 flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                            viewingProfile.trangThai === 'Đang cư trú'
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {viewingProfile.trangThai || '—'}
                        </span>
                        {viewingProfile.taiKhoan?.email && (
                          <span className="text-xs text-slate-500 truncate">{viewingProfile.taiKhoan.email}</span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div className="rounded-lg border border-slate-100 p-3">
                      <p className="text-xs text-slate-400">Số điện thoại</p>
                      <p className="mt-0.5 font-medium text-slate-800">{viewingProfile.soDienThoai || '—'}</p>
                    </div>
                    <div className="rounded-lg border border-slate-100 p-3">
                      <p className="text-xs text-slate-400">Giới tính</p>
                      <p className="mt-0.5 font-medium text-slate-800">
                        {viewingProfile.gioiTinh === 1 ? 'Nam' : viewingProfile.gioiTinh === 0 ? 'Nữ' : '—'}
                      </p>
                    </div>
                    <div className="rounded-lg border border-slate-100 p-3">
                      <p className="text-xs text-slate-400">Ngày sinh</p>
                      <p className="mt-0.5 font-medium text-slate-800">
                        {viewingProfile.ngaySinh
                          ? new Date(viewingProfile.ngaySinh).toLocaleDateString('vi-VN')
                          : '—'}
                      </p>
                    </div>
                    <div className="rounded-lg border border-slate-100 p-3">
                      <p className="text-xs text-slate-400">Số CCCD</p>
                      <p className="mt-0.5 font-medium text-slate-800">{viewingProfile.soCccd || '—'}</p>
                    </div>
                    <div className="rounded-lg border border-slate-100 p-3">
                      <p className="text-xs text-slate-400">Quê quán</p>
                      <p className="mt-0.5 font-medium text-slate-800">{viewingProfile.queQuan || '—'}</p>
                    </div>
                    <div className="rounded-lg border border-slate-100 p-3">
                      <p className="text-xs text-slate-400">Quốc tịch</p>
                      <p className="mt-0.5 font-medium text-slate-800">{viewingProfile.quocTich || '—'}</p>
                    </div>
                  </div>

                  <div className="rounded-lg border border-slate-100 p-3 text-sm">
                    <p className="text-xs text-slate-400">Địa chỉ</p>
                    <p className="mt-0.5 font-medium text-slate-800">{viewingProfile.diaChi || '—'}</p>
                  </div>

                  <div className="rounded-lg border border-slate-100 p-3 text-sm">
                    <p className="text-xs text-slate-400">Ghi chú</p>
                    <p className="mt-0.5 font-medium text-slate-800 whitespace-pre-wrap">
                      {viewingProfile.ghiChu || 'Không có ghi chú'}
                    </p>
                  </div>

                  {viewingProfile.danhSachCanHo && viewingProfile.danhSachCanHo.length > 0 && (
                    <div className="border-t border-slate-100 pt-4">
                      <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                        Căn hộ đang ở ({viewingProfile.danhSachCanHo.length})
                      </p>
                      <div className="space-y-2">
                        {viewingProfile.danhSachCanHo.map((ch: any) => (
                          <div
                            key={ch.idCanHo}
                            className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50/60 px-3 py-2 text-sm"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <Home className="size-4 shrink-0 text-blue-600" />
                              <span className="font-medium text-slate-800 truncate">
                                Căn {ch.maCanHo} · Tầng {ch.soTang}
                              </span>
                            </div>
                            <span className="inline-flex items-center rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-blue-700 shrink-0">
                              {ch.tenLoaiQuanHe}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : null}
            </div>

            <div className="border-t border-slate-100 p-4 flex justify-end bg-slate-50">
              <button
                type="button"
                onClick={() => setProfileOpen(false)}
                className="px-5 py-2 rounded-lg bg-slate-900 text-sm font-medium text-white hover:bg-slate-800 transition"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}


    </div>
  )
}