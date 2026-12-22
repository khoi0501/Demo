import { lazy, Suspense, useState, useEffect } from 'react'
import type { HopDongPrefillData } from './HopDongManagement'

const UserManagement = lazy(() => import('./UserManagement'))
const AccountManagement = lazy(() => import('./AccountManagement'))
const ToaNhaManagement = lazy(() => import('./ToaNhaManagement'))
const PhanLoaiNguoiDungManagement = lazy(() => import('./PhanLoaiNguoiDungManagement'))
const CanHoManagement = lazy(() => import('./CanHoManagement'))
const CanHoCuDanMasterDetail = lazy(() => import('./CanHoCuDanMasterDetail'))
const HopDongManagement = lazy(() => import('./HopDongManagement'))
const ThongBaoManagement = lazy(() => import('./ThongBaoManagement'))
const TicketManagement = lazy(() => import('./TicketManagement'))
const KhaoSatManagement = lazy(() => import('./KhaoSatManagement'))
const KetNoiCongDongManagement = lazy(() => import('./KetNoiCongDongManagement'))
const NhatKyManagement = lazy(() => import('./NhatKyManagement'))
const LoaiPhiManagement = lazy(() => import('./LoaiPhiManagement'))
const ChiSoDienNuocManagement = lazy(() => import('./ChiSoDienNuocManagement'))
const HoaDonManagement = lazy(() => import('./HoaDonManagement'))
const ParkingManagement = lazy(() => import('./ParkingManagement'))
const PhanQuyenManagement = lazy(() => import('./PhanQuyenManagement'))
const ThongKeManagement = lazy(() => import('./ThongKeManagement'))
import { API_BASE_URL, fetchThongKeTongQuan } from '../services/api'
import { can, canAccessModule } from '../utils/permissionHelper'
import { ticketService, type Ticket } from '../services/ticketService'
import { nhatKyService, type NhatKyItem } from '../services/nhatKyService'
import {
  Activity,
  BarChart3,
  Bell,
  Building2,
  Car,
  ChevronDown,
  CircleHelp,
  CreditCard,
  FileText,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  MessageSquareText,
  Plus,
  ShieldCheck,
  Users,
  WalletCards,
  X,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

type NavChild = { name: string; permission?: string }

type NavItem = {
  label: string
  icon: LucideIcon
  moduleCode?: string
  moduleCodes?: string[]
  children?: (string | NavChild)[]
}

const navigation: NavItem[] = [
  { label: 'Tổng quan', icon: LayoutDashboard },
  {
    label: 'Tài khoản & Phân quyền',
    icon: ShieldCheck,
    children: [
      { name: 'Thông tin người dùng', permission: 'CU_DAN.XEM' },
      { name: 'Danh sách tài khoản', permission: 'TAI_KHOAN.XEM' },
      { name: 'Phân loại người dùng', permission: 'TAI_KHOAN.XEM' },
      { name: 'Phân quyền chức năng', permission: 'TAI_KHOAN.PHAN_QUYEN' },
    ],
  },
  {
    label: 'Tòa nhà & Căn hộ',
    icon: Building2,
    moduleCodes: ['CAN_HO', 'CU_DAN', 'HOP_DONG'],
    children: [
      { name: 'Thông tin tòa nhà', permission: 'CAN_HO.XEM' },
      { name: 'Danh sách căn hộ', permission: 'CAN_HO.XEM' },
      { name: 'Cư dân theo căn hộ', permission: 'CU_DAN.XEM' },
      { name: 'Quản lý hợp đồng', permission: 'HOP_DONG.XEM' },
    ],
  },
  { label: 'Thông báo', icon: Bell, moduleCode: 'THONG_BAO' },
  { label: 'Phản ánh & Hỗ trợ', icon: MessageSquareText, moduleCode: 'PHAN_ANH' },
  { label: 'Khảo sát', icon: FileText, moduleCode: 'KHAO_SAT' },
  { label: 'Kết nối cộng đồng', icon: Users, moduleCode: 'CONG_DONG' },
  { label: 'Phương tiện & Gửi xe', icon: Car, moduleCode: 'PHUONG_TIEN' },
  {
    label: 'Phí & Thanh toán',
    icon: WalletCards,
    moduleCode: 'HOA_DON',
    children: [
      { name: 'Loại phí', permission: 'LOAI_PHI.QUAN_LY' },
      { name: 'Nhập chỉ số điện/nước', permission: 'CHI_SO.NHAP' },
      { name: 'Hóa đơn tháng', permission: 'HOA_DON.XEM' },
    ],
  },
  { label: 'Nhật ký hệ thống', icon: Activity, moduleCode: 'NHAT_KY' },
  { label: 'Thống kê & Báo cáo', icon: BarChart3, moduleCode: 'THONG_KE' },
]

const cardClass = 'rounded-3xl border border-orange-100/70 bg-white/80 p-6 shadow-[0_8px_30px_rgba(242,106,61,0.06)]'

function StatCard({ label, value, detail, icon: Icon }: { label: string; value: string; detail: string; icon: LucideIcon }) {
  return (
    <article className="rounded-2xl border border-orange-100/70 bg-white/80 p-5 shadow-[0_8px_30px_rgba(242,106,61,0.06)]">
      <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
        <Icon className="size-4 text-orange-500" aria-hidden="true" />
        {label}
      </div>
      <p className="mt-3 text-3xl font-semibold tracking-tight text-slate-900">{value}</p>
      <p className="mt-1 text-xs text-slate-400">{detail}</p>
    </article>
  )
}

function SectionHeader({ title, action }: { title: string; action?: string }) {
  return (
    <div className="mb-4 flex items-center justify-between">
      <h2 className="text-base font-semibold text-slate-900">{title}</h2>
      {action && <button className="text-xs font-medium text-orange-500 underline underline-offset-2 hover:text-orange-600">{action}</button>}
    </div>
  )
}

export function AdminDashboard({ onLogout }: { onLogout: () => void }) {
  const [active, setActive] = useState('Tổng quan')
  const [flyout, setFlyout] = useState<string | null>(null)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [mobileExpanded, setMobileExpanded] = useState<string | null>(null)
  const [userInfo, setUserInfo] = useState({ hoVaTen: '', anhDaiDien: '', isAdmin: false, tenPhanLoai: '' })
  const [hopDongPrefill, setHopDongPrefill] = useState<HopDongPrefillData | null>(null)

  // Dashboard stats from API
  const [dashStats, setDashStats] = useState<any>(null)
  const [recentTickets, setRecentTickets] = useState<Ticket[]>([])
  const [recentActivities, setRecentActivities] = useState<NhatKyItem[]>([])

  const handleChuyenSangTaoHopDong = (prefill: HopDongPrefillData) => {
    setHopDongPrefill(prefill)
    setActive('Quản lý hợp đồng')
  }

  useEffect(() => {
    setUserInfo({
      hoVaTen: localStorage.getItem('hoVaTen') || 'Người dùng',
      anhDaiDien: localStorage.getItem('anhDaiDien') || '',
      isAdmin: localStorage.getItem('isAdmin') === 'true',
      tenPhanLoai: localStorage.getItem('tenPhanLoai') || '',
    })

    // Tự động làm mới danh sách quyền mới nhất từ máy chủ khi vào Dashboard
    const refreshPermissions = async () => {
      try {
        const token = localStorage.getItem('token')
        if (!token) return
        const parts = token.split('.')
        if (parts.length < 2) return
        const payload = JSON.parse(atob(parts[1]))
        const taiKhoanId = payload?.TaiKhoanId
        if (!taiKhoanId) return
        const res = await fetch(`${API_BASE_URL}/api/phanquyen/tai-khoan/${taiKhoanId}`, {
          headers: { Authorization: `Bearer ${token}` },
        })
        if (res.ok) {
          const json = await res.json()
          if (json.success && json.data) {
            if (json.data.actionCodes) {
              localStorage.setItem('permissions', JSON.stringify(json.data.actionCodes))
            }
            if (json.data.isAdmin !== undefined) {
              localStorage.setItem('isAdmin', String(json.data.isAdmin))
              setUserInfo(prev => ({ ...prev, isAdmin: json.data.isAdmin }))
            }
            if (json.data.tenPhanLoai) {
              localStorage.setItem('tenPhanLoai', json.data.tenPhanLoai)
              setUserInfo(prev => ({ ...prev, tenPhanLoai: json.data.tenPhanLoai }))
            }
            if (!can('THONG_KE.XEM') && active === 'Tổng quan') {
              if (can('TAI_KHOAN.PHAN_QUYEN')) setActive('Phân quyền chức năng')
              else if (can('TAI_KHOAN.XEM')) setActive('Danh sách tài khoản')
            }
          }
        }
      } catch {
        // silent catch
      }
    }
    refreshPermissions()
  }, [])

  // Load dashboard data from APIs when on Tổng quan tab
  useEffect(() => {
    if (active !== 'Tổng quan') return
    const curYear = new Date().getFullYear()
    const curMonth = new Date().getMonth() + 1

    // Fetch stats
    fetchThongKeTongQuan(curYear, curMonth).then(res => {
      if (res?.success) setDashStats(res.data)
    }).catch(() => {})

    // Fetch recent tickets (phản ánh chưa xử lý)
    ticketService.getAllTicketsFiltered(1, 5, {}).then(res => {
      setRecentTickets(res.items || [])
    }).catch(() => {})

    // Fetch recent activities (nhật ký hệ thống)
    nhatKyService.getDanhSach({ pageNumber: 1, pageSize: 5 }).then(res => {
      if (res?.success && res.data?.items) setRecentActivities(res.data.items)
    }).catch(() => {})
  }, [active])

  const getInitials = (name: string) => {
    if (!name) return 'U'
    const parts = name.trim().split(' ')
    return parts[parts.length - 1][0].toUpperCase()
  }

  const today = new Date().toLocaleDateString('vi-VN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
  const firstName = userInfo.hoVaTen.split(' ').pop()
  const flyoutItem = navigation.find((n) => n.label === flyout)

  const timeAgo = (dateStr: string) => {
    const diff = Date.now() - new Date(dateStr).getTime()
    const mins = Math.floor(diff / 60000)
    if (mins < 1) return 'Vừa xong'
    if (mins < 60) return `${mins} phút trước`
    const hours = Math.floor(mins / 60)
    if (hours < 24) return `${hours} giờ trước`
    return `${Math.floor(hours / 24)} ngày trước`
  }

  const ticketStatusTone = (status: number) => {
    if (status === 0) return 'bg-red-50 text-red-600'
    if (status === 1) return 'bg-blue-50 text-blue-600'
    if (status === 2) return 'bg-amber-50 text-amber-700'
    if (status === 3) return 'bg-emerald-50 text-emerald-600'
    return 'bg-slate-50 text-slate-500'
  }
  const ticketStatusLabel = (status: number) => {
    if (status === 0) return 'Mới'
    if (status === 1) return 'Tiếp nhận'
    if (status === 2) return 'Đang xử lý'
    if (status === 3) return 'Hoàn thành'
    return 'Đã hủy'
  }

  const getChildName = (child: string | NavChild) => (typeof child === 'string' ? child : child.name)

  const hasAccessToItem = (item: NavItem) => {
    if (item.label === 'Tổng quan') return can('THONG_KE.XEM')
    if (item.children && item.children.length > 0) {
      return item.children.some((c) => hasAccessToChild(c))
    }
    if (item.moduleCode) return canAccessModule(item.moduleCode)
    if (item.moduleCodes) return item.moduleCodes.some((m) => canAccessModule(m))
    return false
  }

  const hasAccessToChild = (child: string | NavChild) => {
    if (typeof child === 'string') return true
    return child.permission ? can(child.permission) : true
  }

  const isCurrentActiveAllowed = () => {
    if (active === 'Tổng quan') return can('THONG_KE.XEM')
    for (const nav of navigation) {
      if (nav.label === active) return hasAccessToItem(nav)
      if (nav.children) {
        for (const c of nav.children) {
          if (getChildName(c) === active) return hasAccessToChild(c)
        }
      }
    }
    return true
  }

  const handleNavClick = (item: NavItem) => {
    if (!hasAccessToItem(item)) return

    if (item.children) {
      setFlyout(flyout === item.label ? null : item.label)
    } else {
      setActive(item.label)
      setFlyout(null)
      setMobileOpen(false)
    }
  }

  const chooseChild = (child: string | NavChild) => {
    const childName = getChildName(child)
    if (!hasAccessToChild(child)) return
    setActive(childName)
    setFlyout(null)
    setMobileOpen(false)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#fff3ec] via-[#fff8f4] to-white text-slate-900">
      {/* Lớp phủ đóng menu flyout trên Desktop */}
      {flyout && (
        <div className="fixed inset-0 z-30 hidden lg:block" onClick={() => setFlyout(null)} />
      )}

      {/* ==================== MOBILE SLIDE-OVER DRAWER (RESPONSIVE CHO ĐIỆN THOẠI & TABLET) ==================== */}
      <div
        className={`fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs transition-opacity duration-200 lg:hidden ${
          mobileOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        onClick={() => setMobileOpen(false)}
      >
        <aside
          onClick={(e) => e.stopPropagation()}
          className={`fixed inset-y-0 left-0 w-72 max-w-[85vw] bg-white shadow-2xl flex flex-col transition-transform duration-300 ease-out ${
            mobileOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          {/* Header Mobile Drawer */}
          <div className="flex items-center justify-between p-4 border-b border-orange-100">
            <div className="flex items-center gap-2.5">
              <div className="flex size-9 items-center justify-center rounded-xl bg-gradient-to-tr from-orange-600 to-amber-500 text-white shadow-xs">
                <Building2 className="size-5" />
              </div>
              <div>
                <p className="font-bold text-sm text-slate-800 leading-tight">Skyline Residence</p>
                <p className="text-[11px] text-slate-400">Quản trị chung cư</p>
              </div>
            </div>
            <button
              onClick={() => setMobileOpen(false)}
              className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 transition cursor-pointer"
              aria-label="Đóng"
            >
              <X className="size-5" />
            </button>
          </div>

          {/* Danh sách menu trên Mobile (kèm icon, tên và accordion submenu) */}
          <nav className="flex-1 overflow-y-auto p-3 space-y-1">
            {navigation.map((item) => {
              const Icon = item.icon
              const allowed = hasAccessToItem(item)
              if (!allowed) return null

              const childNames = item.children?.map((c) => getChildName(c))
              const isActive = active === item.label || !!childNames?.includes(active)
              const hasChildren = item.children && item.children.length > 0
              const isExpanded = mobileExpanded === item.label

              return (
                <div key={item.label} className="space-y-0.5">
                  <button
                    onClick={() => {
                      if (hasChildren) {
                        setMobileExpanded(isExpanded ? null : item.label)
                      } else {
                        setActive(item.label)
                        setMobileOpen(false)
                      }
                    }}
                    className={`w-full flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition cursor-pointer ${
                      isActive
                        ? 'bg-orange-50 text-orange-600 font-semibold shadow-2xs'
                        : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Icon className={`size-4.5 ${isActive ? 'text-orange-500' : 'text-slate-400'}`} />
                      <span>{item.label}</span>
                    </div>
                    {hasChildren && (
                      <ChevronDown
                        className={`size-4 text-slate-400 transition-transform ${
                          isExpanded ? 'rotate-180 text-orange-500' : ''
                        }`}
                      />
                    )}
                  </button>

                  {/* Submenu Accordion xổ xuống trên điện thoại */}
                  {hasChildren && isExpanded && (
                    <div className="pl-9 pr-2 py-1 space-y-1 bg-slate-50/70 rounded-xl my-1 border border-slate-100">
                      {item.children!.map((child) => {
                        const childName = getChildName(child)
                        const allowedChild = hasAccessToChild(child)
                        if (!allowedChild) return null
                        const isChildActive = active === childName

                        return (
                          <button
                            key={childName}
                            onClick={() => {
                              chooseChild(child)
                              setMobileOpen(false)
                            }}
                            className={`w-full text-left rounded-lg px-2.5 py-2 text-xs transition cursor-pointer ${
                              isChildActive
                                ? 'bg-orange-100/70 text-orange-600 font-bold'
                                : 'text-slate-600 hover:text-slate-900 hover:bg-white'
                            }`}
                          >
                            {childName}
                          </button>
                        )
                      })}
                    </div>
                  )}
                </div>
              )
            })}
          </nav>

          {/* Footer Mobile Drawer */}
          <div className="p-3 border-t border-slate-100 flex items-center justify-between bg-slate-50/50">
            <div className="flex items-center gap-2.5 min-w-0">
              {userInfo.anhDaiDien ? (
                <img src={userInfo.anhDaiDien} alt="" className="size-8 rounded-full object-cover shrink-0" />
              ) : (
                <div className="flex size-8 items-center justify-center rounded-full bg-orange-100 text-xs font-bold text-orange-600 shrink-0">
                  {getInitials(userInfo.hoVaTen)}
                </div>
              )}
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-800 truncate">{userInfo.hoVaTen}</p>
                <p className="text-[10px] text-slate-400 truncate">{userInfo.tenPhanLoai || (userInfo.isAdmin ? 'Admin' : 'Ban Quản Lý')}</p>
              </div>
            </div>
            <button
              onClick={onLogout}
              title="Đăng xuất"
              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
            >
              <LogOut className="size-4.5" />
            </button>
          </div>
        </aside>
      </div>

      {/* ==================== DESKTOP SIDEBAR (ICON NỔI TRÊN MÀN HÌNH LỚN) ==================== */}
      <aside className="hidden lg:flex fixed bottom-4 left-4 top-4 z-40 w-[72px] flex-col items-center rounded-3xl border border-orange-100/70 bg-white/90 py-4 shadow-[0_8px_30px_rgba(242,106,61,0.10)] backdrop-blur">
        <div className="flex size-11 items-center justify-center rounded-2xl bg-gradient-to-tr from-orange-600 to-amber-500 text-white shadow-sm shadow-orange-200">
          <Building2 className="size-5" aria-hidden="true" />
        </div>

        <nav className="mt-6 flex flex-1 flex-col items-center gap-1.5 overflow-y-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]" aria-label="Điều hướng chính">
          {navigation.map((item) => {
            const Icon = item.icon
            const allowed = hasAccessToItem(item)
            const childNames = item.children?.map((c) => getChildName(c))
            const isActive = active === item.label || !!childNames?.includes(active)

            if (!allowed) {
              return (
                <button
                  key={item.label}
                  disabled
                  title={`${item.label} (Bạn chưa được phân quyền)`}
                  aria-label={item.label}
                  className="flex size-11 shrink-0 cursor-not-allowed items-center justify-center rounded-full text-slate-300 opacity-30 transition-colors"
                >
                  <Icon className="size-[19px]" />
                </button>
              )
            }

            return (
              <button
                key={item.label}
                onClick={() => handleNavClick(item)}
                title={item.label}
                aria-label={item.label}
                className={`flex size-11 shrink-0 items-center justify-center rounded-full transition-colors ${
                  isActive ? 'bg-slate-900 text-white shadow-md' : 'text-slate-400 hover:bg-orange-50 hover:text-orange-500'
                }`}
              >
                <Icon className="size-[19px]" />
              </button>
            )
          })}
        </nav>

        <div className="mt-2 flex flex-col items-center gap-2 border-t border-orange-100 pt-3">
          <button title="Trung tâm trợ giúp" aria-label="Trung tâm trợ giúp" className="flex size-11 items-center justify-center rounded-full text-slate-400 hover:bg-orange-50 hover:text-orange-500">
            <CircleHelp className="size-[19px]" />
          </button>
          <button onClick={onLogout} title="Đăng xuất" aria-label="Đăng xuất" className="flex size-11 items-center justify-center rounded-full text-slate-400 hover:bg-orange-50 hover:text-orange-500">
            <LogOut className="size-[19px]" />
          </button>
        </div>
      </aside>

      {/* Menu con Desktop (flyout) */}
      {flyoutItem?.children && (
        <div className="hidden lg:block fixed left-[100px] top-6 z-40 w-64 rounded-2xl border border-orange-100 bg-white p-3 shadow-xl animate-in fade-in slide-in-from-left-2 duration-150">
          <div className="mb-2 flex items-center justify-between px-2">
            <p className="text-sm font-semibold text-slate-900">{flyoutItem.label}</p>
            <button onClick={() => setFlyout(null)} className="rounded-md p-1 text-slate-400 hover:bg-slate-100" aria-label="Đóng"><X className="size-4" /></button>
          </div>
          <div className="flex flex-col gap-1">
            {flyoutItem.children.map((child) => {
              const childName = getChildName(child)
              const allowedChild = hasAccessToChild(child)

              if (!allowedChild) {
                return (
                  <div
                    key={childName}
                    title="Chưa được cấp quyền"
                    className="flex items-center justify-between rounded-xl px-3 py-2 text-left text-sm text-slate-400 opacity-50 cursor-not-allowed select-none"
                  >
                    <span>{childName}</span>
                    <Lock className="size-3.5 text-slate-400" />
                  </div>
                )
              }

              return (
                <button
                  key={childName}
                  onClick={() => chooseChild(child)}
                  className={`rounded-xl px-3 py-2.5 text-left text-sm transition-colors ${
                    active === childName ? 'bg-orange-50 font-semibold text-orange-600' : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {childName}
                </button>
              )
            })}
          </div>
        </div>
      )}

      <div className="lg:pl-28">
        {/* Header */}
        <header className="sticky top-0 z-20 flex h-16 sm:h-20 items-center justify-between gap-4 bg-[#fff8f4]/80 px-4 sm:px-6 lg:px-8 backdrop-blur">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <button className="rounded-xl p-2 text-slate-600 hover:bg-orange-50 lg:hidden cursor-pointer" onClick={() => setMobileOpen(true)} aria-label="Mở menu"><Menu className="size-5" /></button>
            <div className="flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm min-w-0">
              <span className="font-semibold text-slate-800 shrink-0">Skyline Residence</span>
              <span className="text-slate-300 shrink-0">/</span>
              <span className="text-slate-600 font-medium truncate">{active}</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-3 rounded-full border border-orange-100 bg-white/80 py-1 pl-1 pr-4">
              {userInfo.anhDaiDien ? (
                <img src={userInfo.anhDaiDien} alt={userInfo.hoVaTen} className="size-9 rounded-full object-cover" />
              ) : (
                <div className="flex size-9 items-center justify-center rounded-full bg-orange-100 text-xs font-bold text-orange-600">{getInitials(userInfo.hoVaTen)}</div>
              )}
              <div className="hidden text-left sm:block">
                <p className="text-sm font-semibold leading-tight">{userInfo.hoVaTen}</p>
                <p className="text-[11px] text-slate-400">{userInfo.tenPhanLoai || (userInfo.isAdmin ? 'Admin' : 'Ban Quản Lý')}</p>
              </div>
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-[1600px] px-5 pb-10 pt-2 lg:px-8">
          {!isCurrentActiveAllowed() ? (
            <div className="flex h-[60vh] flex-col items-center justify-center text-center">
              <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-2xl bg-orange-50 text-orange-600">
                <Lock className="size-7" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">Không có quyền truy cập</h3>
              <p className="mt-1 max-w-sm text-sm text-slate-500">
                Tài khoản của bạn chưa được cấp quyền truy cập chức năng này. Vui lòng liên hệ Quản trị viên để được phân quyền.
              </p>
              <button
                onClick={() => setActive('Tổng quan')}
                className="mt-5 rounded-xl bg-orange-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-orange-700"
              >
                Quay lại Tổng quan
              </button>
            </div>
          ) : active === 'Tổng quan' ? (
            <>
              <div className="mb-6">
                <p className="mb-1 text-sm font-medium capitalize text-orange-500">{today}</p>
                <h1 className="text-3xl font-semibold tracking-tight text-slate-900">Chào mừng trở lại, {firstName}</h1>
                <p className="mt-1 text-sm text-slate-500">Đây là tình hình hoạt động của tòa nhà hôm nay.</p>
              </div>

              {/* Hero + thống kê */}
              <section className="grid gap-4 xl:grid-cols-[1.3fr_1fr]">
                <article className="relative min-h-[270px] overflow-hidden rounded-3xl bg-gradient-to-br from-orange-100 via-[#ffe9dd] to-orange-50">
                  <div className="relative z-10 flex h-full w-full sm:max-w-[300px] flex-col justify-center p-6 sm:p-8">
                    <h2 className="text-2xl font-semibold leading-tight text-slate-900">Quản lý tòa nhà gọn gàng, kịp thời</h2>
                    <p className="mt-3 text-sm text-slate-600">Theo dõi cư dân, phản ánh và phí dịch vụ của Skyline Residence ngay tại một nơi.</p>
                    <button
                      onClick={() => setActive('Thông báo')}
                      className="mt-5 inline-flex w-fit items-center gap-2 rounded-full bg-slate-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-slate-800"
                    >
                      <Plus className="size-4" /> Tạo thông báo
                    </button>
                  </div>
                  <img
                    src="/images/residence/building.png"
                    alt=""
                    className="absolute inset-y-0 right-0 h-full w-3/5 object-cover [mask-image:linear-gradient(to_right,transparent,black_35%)]"
                  />
                </article>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {(() => {
                    const curMonth = new Date().getMonth() + 1
                    const ch = dashStats?.canHoCuDan || {}
                    const tc = dashStats?.taiChinh || {}
                    const vh = dashStats?.hopDongVanHanh || {}
                    const soPhanAnhChuaXong = (vh.phanAnhDangXuLy ?? 0) + (vh.phanAnhChoTiepNhan ?? 0)
                    return (
                      <>
                        <StatCard
                          label="Tổng số cư dân"
                          value={dashStats ? String(ch.tongSoCuDan ?? 0) : '—'}
                          detail={dashStats ? `${ch.soCanHoCoNguoiO ?? 0} căn hộ có cư dân` : 'Đang tải...'}
                          icon={Users}
                        />
                        <StatCard
                          label="Tổng số căn hộ"
                          value={dashStats ? String(ch.tongSoCanHo ?? 0) : '—'}
                          detail={dashStats ? `Lấp đầy: ${ch.tyLeLapDay ?? 0}%` : 'Đang tải...'}
                          icon={Building2}
                        />
                        <StatCard
                          label="Phản ánh đang xử lý"
                          value={dashStats ? String(soPhanAnhChuaXong) : '—'}
                          detail={dashStats ? `Đã xử lý: ${vh.phanAnhDaXuLy ?? 0}/${vh.tongPhanAnh ?? 0}` : 'Đang tải...'}
                          icon={MessageSquareText}
                        />
                        <StatCard
                          label={`Tỷ lệ thu phí tháng ${curMonth}`}
                          value={dashStats ? `${tc.tyLeThuPhi ?? 0}%` : '—'}
                          detail={dashStats ? `Đã thu: ${(tc.tongDaThu ?? 0).toLocaleString('vi-VN')} ₫` : 'Đang tải...'}
                          icon={CreditCard}
                        />
                      </>
                    )
                  })()}
                </div>
              </section>

              {/* Phản ánh + hoạt động */}
              <section className="mt-5 grid gap-5 xl:grid-cols-[1.1fr_1fr]">
                <article className={cardClass}>
                  <SectionHeader title="Phản ánh cần xử lý" action="Xem tất cả" />
                  <div className="flex flex-col gap-3">
                    {recentTickets.length === 0 ? (
                      <p className="text-sm text-slate-400 text-center py-4">Không có phản ánh nào cần xử lý</p>
                    ) : recentTickets.map((t) => (
                      <div key={t.id} className="flex items-center gap-3 rounded-2xl border border-orange-100/60 bg-white p-3">
                        <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-orange-500">
                          <MessageSquareText className="size-5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-slate-900">{t.title}</p>
                          <p className="mt-0.5 text-xs text-slate-400">{t.residentApartment ? `Căn ${t.residentApartment} · ` : ''}{timeAgo(t.createdAt)}</p>
                        </div>
                        <span className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${ticketStatusTone(t.status)}`}>{ticketStatusLabel(t.status)}</span>
                      </div>
                    ))}
                  </div>
                </article>

                <article className={cardClass}>
                  <SectionHeader title="Hoạt động gần đây" />
                  <div className="flex flex-col gap-4">
                    {recentActivities.length === 0 ? (
                      <p className="text-sm text-slate-400 text-center py-4">Chưa có hoạt động nào</p>
                    ) : recentActivities.map((a) => (
                      <div key={a.id} className="flex items-start gap-3">
                        <span className="mt-1.5 size-2 shrink-0 rounded-full bg-orange-500" />
                        <div className="min-w-0 flex-1">
                          <p className="text-sm text-slate-700"><span className="font-semibold text-slate-900">{a.tenNguoiDung}</span> {a.moTa || `${a.hanhDong} ${a.tenDoiTuong}`}</p>
                        </div>
                        <span className="shrink-0 text-[11px] text-slate-400">{timeAgo(a.ngayTao)}</span>
                      </div>
                    ))}
                  </div>
                </article>
              </section>

              {/* Thu phí + thống kê tài chính */}
              <section className="mt-5 grid gap-5 xl:grid-cols-[1.35fr_1fr]">
                <article className={cardClass}>
                  <SectionHeader title="Tình hình thu phí" />
                  <p className="-mt-3 text-sm text-slate-400">
                    Doanh thu theo tháng, năm {new Date().getFullYear()}
                  </p>
                  <div className="mt-6 flex h-52 items-end gap-2 sm:gap-3">
                    {(() => {
                      const list12 = dashStats?.taiChinh?.doanhThu12Thang || []
                      const curMonth = new Date().getMonth() + 1
                      // Lấy các tháng tính tới tháng hiện tại (tối đa 7 tháng)
                      const filtered = list12.filter((m: any) => m.thangSo <= curMonth).slice(-7)
                      const displayList = filtered.length > 0 ? filtered : list12.slice(0, 7)

                      if (!dashStats) {
                        return (
                          <div className="flex flex-1 items-center justify-center text-sm text-slate-400">
                            Đang tải...
                          </div>
                        )
                      }
                      if (displayList.length === 0) {
                        return (
                          <div className="flex flex-1 items-center justify-center text-sm text-slate-400">
                            Chưa có dữ liệu doanh thu
                          </div>
                        )
                      }

                      return displayList.map((m: any, index: number, arr: any[]) => {
                        const pct = m.phaiThu > 0 ? Math.round((m.daThu / m.phaiThu) * 100) : 0
                        const isLast = index === arr.length - 1
                        return (
                          <div key={m.thang} className="flex flex-1 flex-col items-center gap-2">
                            <span className="text-xs font-semibold text-slate-500">{pct}%</span>
                            <div className="flex h-36 w-full items-end rounded-xl bg-orange-50">
                              <div
                                className={`w-full rounded-xl transition-all duration-300 ${isLast ? 'bg-orange-500' : 'bg-orange-300'}`}
                                style={{ height: `${Math.max(4, pct)}%` }}
                              />
                            </div>
                            <span className={`text-xs ${isLast ? 'font-semibold text-orange-500' : 'text-slate-400'}`}>{m.thang}</span>
                          </div>
                        )
                      })
                    })()}
                  </div>
                </article>

                <article className={cardClass}>
                  <SectionHeader title="Tóm tắt tài chính" />
                  {dashStats ? (
                    <div className="flex flex-col gap-4 mt-1">
                      <div className="flex items-center justify-between gap-3 rounded-xl bg-emerald-50/60 p-3">
                        <div>
                          <p className="text-xs text-slate-500">Đã thu tháng này</p>
                          <p className="text-sm font-bold text-emerald-700">{(dashStats.taiChinh?.tongDaThu ?? 0).toLocaleString('vi-VN')} ₫</p>
                        </div>
                        <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-[11px] font-medium text-emerald-700">{dashStats.taiChinh?.tyLeThuPhi ?? 0}%</span>
                      </div>
                      <div className="flex items-center justify-between gap-3 rounded-xl bg-amber-50/60 p-3">
                        <div>
                          <p className="text-xs text-slate-500">Còn nợ chưa thu</p>
                          <p className="text-sm font-bold text-amber-700">{(dashStats.taiChinh?.tongConNo ?? 0).toLocaleString('vi-VN')} ₫</p>
                        </div>
                        <span className="rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-medium text-amber-700">Chưa thu</span>
                      </div>
                      <div className="flex items-center justify-between gap-3 rounded-xl bg-blue-50/60 p-3">
                        <div>
                          <p className="text-xs text-slate-500">Tổng phải thu</p>
                          <p className="text-sm font-bold text-blue-700">{(dashStats.taiChinh?.tongPhaiThu ?? 0).toLocaleString('vi-VN')} ₫</p>
                        </div>
                        <span className="rounded-full bg-blue-100 px-2.5 py-1 text-[11px] font-medium text-blue-700">Tháng này</span>
                      </div>
                    </div>
                  ) : (
                    <p className="text-sm text-slate-400 text-center py-6">Đang tải dữ liệu...</p>
                  )}
                </article>
              </section>
            </>
          ) : (
            <Suspense
              fallback={
                <div className="flex h-[60vh] items-center justify-center">
                  <div className="size-9 animate-spin rounded-full border-4 border-orange-500 border-t-transparent" />
                </div>
              }
            >
              {active === 'Thông tin người dùng' ? (
                <UserManagement />
              ) : active === 'Danh sách tài khoản' ? (
                <AccountManagement />
              ) : active === 'Phân loại người dùng' ? (
                <PhanLoaiNguoiDungManagement />
              ) : active === 'Phân quyền chức năng' ? (
                <PhanQuyenManagement />
              ) : active === 'Thông tin tòa nhà' ? (
                <ToaNhaManagement />
              ) : active === 'Danh sách căn hộ' ? (
                <CanHoManagement />
              ) : active === 'Cư dân theo căn hộ' ? (
                <CanHoCuDanMasterDetail onChuyenSangTaoHopDong={handleChuyenSangTaoHopDong} />
              ) : active === 'Quản lý hợp đồng' ? (
                <HopDongManagement
                  initialPrefill={hopDongPrefill}
                  onClearPrefill={() => setHopDongPrefill(null)}
                />
              ) : active === 'Thông báo' ? (
                <ThongBaoManagement />
              ) : active === 'Phản ánh & Hỗ trợ' ? (
                <TicketManagement />
              ) : active === 'Khảo sát' ? (
                <KhaoSatManagement />
              ) : active === 'Kết nối cộng đồng' ? (
                <KetNoiCongDongManagement />
              ) : active === 'Phương tiện & Gửi xe' || active === 'Danh sách phương tiện' ? (
                <ParkingManagement />
              ) : active === 'Nhật ký hệ thống' ? (
                <NhatKyManagement />
              ) : active === 'Thống kê & Báo cáo' ? (
                <ThongKeManagement />
              ) : active === 'Loại phí' ? (
                <LoaiPhiManagement />
              ) : active === 'Nhập chỉ số điện/nước' ? (
                <ChiSoDienNuocManagement />
              ) : active === 'Hóa đơn tháng' ? (
                <HoaDonManagement />
              ) : (
                <div className="flex h-[60vh] items-center justify-center">
                  <div className="text-center">
                    <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-full bg-orange-50"><Activity className="size-6 text-orange-400" /></div>
                    <h3 className="text-lg font-medium text-slate-900">Tính năng đang phát triển</h3>
                    <p className="mt-1 text-sm text-slate-500">Nội dung trang <b>{active}</b> sẽ sớm được cập nhật.</p>
                  </div>
                </div>
              )}
            </Suspense>
          )}
        </main>
      </div>
    </div>
  )
}

export default AdminDashboard