import { useState, useEffect, useMemo } from 'react'
import {
  Shield,
  ShieldCheck,
  ShieldAlert,
  Search,
  Save,
  CheckSquare,
  Square,
  Building2,
  Users,
  Car,
  Bell,
  MessageSquareText,
  FileText,
  Activity,
  UserCog,
  WalletCards,
  RefreshCw,
  Sparkles,
  FileCheck2,
  BarChart3,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import {
  phanQuyenService,
  type ChucNangItem,
  type TaiKhoanPhanQuyenItem,
} from '../services/phanQuyenService'
import Toast, { type ToastData } from './Toast'

// Map icon tương ứng cho từng phân hệ
const MODULE_ICONS: Record<string, LucideIcon> = {
  CAN_HO: Building2,
  CU_DAN: Users,
  PHUONG_TIEN: Car,
  THONG_BAO: Bell,
  PHAN_ANH: MessageSquareText,
  KHAO_SAT: FileText,
  CONG_DONG: Users,
  TAI_KHOAN: UserCog,
  NHAT_KY: Activity,
  HOA_DON: WalletCards,
  HOP_DONG: FileCheck2,
  THONG_KE: BarChart3,
}

// Helper lấy initials tên
function getInitials(name?: string | null): string {
  if (!name) return 'U'
  const parts = name.trim().split(' ')
  return parts[parts.length - 1][0].toUpperCase()
}

export default function PhanQuyenManagement() {
  const [catalog, setCatalog] = useState<ChucNangItem[]>([])
  const [accounts, setAccounts] = useState<TaiKhoanPhanQuyenItem[]>([])
  const [selectedAccountId, setSelectedAccountId] = useState<number | null>(null)
  const [selectedActionIds, setSelectedActionIds] = useState<number[]>([])
  const [initialActionIds, setInitialActionIds] = useState<number[]>([])

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [loadingAccountDetail, setLoadingAccountDetail] = useState(false)

  const [accountSearch, setAccountSearch] = useState('')
  const [moduleFilter, setModuleFilter] = useState('')
  const [roleFilter, setRoleFilter] = useState<'ALL' | 'ADMIN' | 'BQL'>('ALL')

  const [toast, setToast] = useState<ToastData | null>(null)

  const showToast = (message: string, type: 'error' | 'success') => {
    setToast({ message, type })
    setTimeout(() => setToast(null), 3000)
  }

  // Tải danh mục chức năng và danh sách tài khoản
  useEffect(() => {
    loadInitialData()
  }, [])

  const loadInitialData = async () => {
    setLoading(true)
    try {
      const [catRes, accRes] = await Promise.all([
        phanQuyenService.getDanhMuc(),
        phanQuyenService.getDanhSachTaiKhoan(),
      ])

      if (catRes.success && catRes.data) {
        setCatalog(catRes.data)
      } else {
        showToast(catRes.message || 'Lỗi tải danh mục quyền', 'error')
      }

      if (accRes.success && accRes.data) {
        setAccounts(accRes.data)
        // Mặc định chọn tài khoản đầu tiên (nếu có)
        if (accRes.data.length > 0 && selectedAccountId === null) {
          // Ưu tiên chọn tài khoản BQL hoặc Cư Dân không phải Admin
          const defaultAcc = accRes.data.find((a) => !a.isAdmin) || accRes.data[0]
          setSelectedAccountId(defaultAcc.id)
        }
      } else {
        showToast(accRes.message || 'Lỗi tải danh sách tài khoản', 'error')
      }
    } catch {
      showToast('Lỗi kết nối tới máy chủ khi tải dữ liệu phân quyền', 'error')
    } finally {
      setLoading(false)
    }
  }

  // Khi chọn tài khoản khác, tải danh sách quyền của tài khoản đó
  useEffect(() => {
    if (!selectedAccountId) return

    const fetchPermissions = async () => {
      setLoadingAccountDetail(true)
      try {
        const res = await phanQuyenService.getQuyenTaiKhoan(selectedAccountId)
        if (res.success && res.data) {
          setSelectedActionIds(res.data.actionIds)
          setInitialActionIds(res.data.actionIds)
        } else {
          showToast(res.message || 'Lỗi tải quyền tài khoản', 'error')
        }
      } catch {
        showToast('Lỗi kết nối khi tải chi tiết quyền tài khoản', 'error')
      } finally {
        setLoadingAccountDetail(false)
      }
    }

    fetchPermissions()
  }, [selectedAccountId])

  // Lấy tài khoản đang được chọn
  const selectedAccount = useMemo(() => {
    return accounts.find((a) => a.id === selectedAccountId) || null
  }, [accounts, selectedAccountId])

  const isFixedRole = (acc?: TaiKhoanPhanQuyenItem | null) =>
    !!acc && (acc.coToanQuyen || acc.isAdmin)

  // Kiểm tra xem đã có thay đổi chưa (dirty state)
  const isDirty = useMemo(() => {
    if (!selectedAccount || isFixedRole(selectedAccount)) return false
    if (selectedActionIds.length !== initialActionIds.length) return true
    const setA = new Set(selectedActionIds)
    return !initialActionIds.every((id) => setA.has(id))
  }, [selectedActionIds, initialActionIds, selectedAccount])

  // Lọc danh sách tài khoản theo từ khóa và phân loại
  const filteredAccounts = useMemo(() => {
    return accounts.filter((acc) => {
      const matchKeyword =
        !accountSearch.trim() ||
        acc.email.toLowerCase().includes(accountSearch.toLowerCase()) ||
        (acc.hoVaTen && acc.hoVaTen.toLowerCase().includes(accountSearch.toLowerCase()))

      let matchRole = true
      if (roleFilter === 'ADMIN') matchRole = acc.isAdmin
      else if (roleFilter === 'BQL') matchRole = acc.tenPhanLoai?.includes('Quản Lý') ?? false

      return matchKeyword && matchRole
    })
  }, [accounts, accountSearch, roleFilter])

  // Lọc phân hệ theo từ khóa
  const filteredCatalog = useMemo(() => {
    if (!moduleFilter.trim()) return catalog
    const q = moduleFilter.toLowerCase()
    return catalog.filter(
      (m) =>
        m.tenChucNang.toLowerCase().includes(q) ||
        m.maChucNang.toLowerCase().includes(q) ||
        m.hanhDongs.some((h) => h.tenHanhDong.toLowerCase().includes(q) || h.maHanhDong.toLowerCase().includes(q))
    )
  }, [catalog, moduleFilter])

  // Tổng số hành động trong toàn hệ thống
  const allActionIds = useMemo(() => {
    const ids: number[] = []
    catalog.forEach((c) => c.hanhDongs.forEach((h) => ids.push(h.id)))
    return ids
  }, [catalog])

  // Toggle một hành động
  const toggleAction = (id: number) => {
    if (isFixedRole(selectedAccount)) return
    setSelectedActionIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    )
  }

  // Toggle toàn bộ hành động của 1 phân hệ
  const toggleModuleAll = (module: ChucNangItem) => {
    if (isFixedRole(selectedAccount)) return
    const moduleActionIds = module.hanhDongs.map((h) => h.id)
    const isAllChecked = moduleActionIds.every((id) => selectedActionIds.includes(id))

    if (isAllChecked) {
      // Bỏ chọn tất cả của module này
      setSelectedActionIds((prev) => prev.filter((id) => !moduleActionIds.includes(id)))
    } else {
      // Chọn tất cả của module này
      const newIds = new Set([...selectedActionIds, ...moduleActionIds])
      setSelectedActionIds(Array.from(newIds))
    }
  }

  // Chọn tất cả quyền trên toàn hệ thống
  const selectAll = () => {
    if (isFixedRole(selectedAccount)) return
    setSelectedActionIds(allActionIds)
  }

  // Bỏ chọn tất cả quyền
  const deselectAll = () => {
    if (isFixedRole(selectedAccount)) return
    setSelectedActionIds([])
  }

  // Lưu phân quyền
  const handleSave = async () => {
    if (!selectedAccountId || !selectedAccount) return
    if (selectedAccount.coToanQuyen) {
      showToast('Tài khoản Ban Quản Lý mặc định nắm toàn quyền hệ thống, không cần lưu.', 'error')
      return
    }
    if (selectedAccount.isAdmin) {
      showToast('Tài khoản Admin mặc định chỉ quản lý và phân quyền tài khoản, không cần lưu.', 'error')
      return
    }

    setSaving(true)
    try {
      const res = await phanQuyenService.capNhatQuyen(selectedAccountId, selectedActionIds)
      if (res.success) {
        showToast(res.message || 'Cập nhật phân quyền thành công!', 'success')
        setInitialActionIds([...selectedActionIds])
        // Cập nhật lại số lượng quyền hiển thị ở danh sách bên trái
        setAccounts((prev) =>
          prev.map((acc) =>
            acc.id === selectedAccountId
              ? { ...acc, soLuongQuyen: selectedActionIds.length }
              : acc
          )
        )
      } else {
        showToast(res.message || 'Cập nhật thất bại', 'error')
      }
    } catch {
      showToast('Lỗi kết nối máy chủ khi lưu phân quyền', 'error')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="flex h-[60vh] flex-col items-center justify-center gap-3">
        <RefreshCw className="size-8 animate-spin text-orange-500" />
        <p className="text-sm font-medium text-slate-900">Đang tải cấu hình phân quyền hệ thống...</p>
      </div>
    )
  }

  return (
    <div className="space-y-6 pb-12">
      {/* Tiêu đề & Giới thiệu */}
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex size-9 items-center justify-center rounded-xl bg-orange-100 text-orange-600">
              <ShieldCheck className="size-5" />
            </span>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Phân quyền chức năng</h1>
          </div>
          <p className="mt-1 text-sm text-slate-900">
            Thiết lập quyền thao tác nghiệp vụ cho từng tài khoản nhân viên Ban Quản Lý và Quản trị viên.
          </p>
        </div>

        {/* Nút lưu quyền nổi bật */}
        <div className="flex items-center gap-3">
          <button
            onClick={loadInitialData}
            title="Tải lại dữ liệu"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:bg-slate-50"
          >
            <RefreshCw className="size-4" />
          </button>
          <button
            onClick={handleSave}
            disabled={saving || !selectedAccount || selectedAccount.isAdmin || !isDirty}
            className={`inline-flex h-10 items-center gap-2 rounded-xl px-5 text-sm font-semibold shadow-sm transition ${
              isDirty && !selectedAccount?.isAdmin
                ? 'bg-orange-600 text-white shadow-orange-200 hover:bg-orange-700'
                : 'cursor-not-allowed bg-slate-100 text-slate-400'
            }`}
          >
            {saving ? (
              <>
                <RefreshCw className="size-4 animate-spin" />
                <span>Đang lưu...</span>
              </>
            ) : (
              <>
                <Save className="size-4" />
                <span>Lưu thay đổi {isDirty && '•'}</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Bố cục 2 cột: Cột trái chọn tài khoản, Cột phải ma trận quyền */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* === CỘT TRÁI: DANH SÁCH TÀI KHOẢN (4 cols) === */}
        <div className="flex flex-col gap-4 lg:col-span-4">
          <div className="rounded-3xl border border-orange-100/70 bg-white p-5 shadow-[0_8px_30px_rgba(242,106,61,0.06)]">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">Chọn tài khoản</h2>
              <span className="rounded-full bg-orange-50 px-2.5 py-0.5 text-xs font-semibold text-slate-900">
                {filteredAccounts.length} tài khoản
              </span>
            </div>

            {/* Tìm kiếm tài khoản */}
            <div className="relative mb-3">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={accountSearch}
                onChange={(e) => setAccountSearch(e.target.value)}
                placeholder="Tìm email hoặc họ tên..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50/60 py-2 pl-9 pr-3 text-sm outline-none transition focus:border-orange-400 focus:bg-white"
              />
            </div>

            {/* Bộ lọc loại người dùng */}
            <div className="mb-4 flex gap-1.5 overflow-x-auto pb-1">
              {[
                { id: 'ALL', label: 'Tất cả' },
                { id: 'BQL', label: 'Ban Quản Lý' },
                { id: 'ADMIN', label: 'Admin' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setRoleFilter(tab.id as any)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                    roleFilter === tab.id
                      ? 'bg-orange-500 font-semibold text-white'
                      : 'bg-slate-100 text-slate-900 hover:bg-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Danh sách cuộn các tài khoản */}
            <div className="flex max-h-[560px] flex-col gap-2 overflow-y-auto pr-1">
              {filteredAccounts.length === 0 ? (
                <div className="py-8 text-center text-sm text-slate-900">
                  Không tìm thấy tài khoản phù hợp
                </div>
              ) : (
                filteredAccounts.map((acc) => {
                  const isSelected = acc.id === selectedAccountId
                  const isBqlFull = !!acc.coToanQuyen
                  const isAdminOnly = !!acc.isAdmin && !isBqlFull

                  return (
                    <button
                      key={acc.id}
                      onClick={() => setSelectedAccountId(acc.id)}
                      className={`flex w-full items-start gap-3 rounded-2xl p-3 text-left transition ${
                        isSelected
                          ? 'border border-orange-200 bg-orange-50/80 shadow-sm'
                          : 'border border-transparent bg-slate-50/50 hover:bg-slate-100/70'
                      }`}
                    >
                      {/* Avatar / Initials */}
                      {acc.anhDaiDien ? (
                        <img
                          src={acc.anhDaiDien}
                          alt={acc.hoVaTen || acc.email}
                          className="size-10 shrink-0 rounded-xl object-cover shadow-sm"
                        />
                      ) : (
                        <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-orange-100 text-xs font-bold text-slate-900">
                          {getInitials(acc.hoVaTen)}
                        </div>
                      )}

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1">
                          <p className="truncate text-sm font-semibold text-slate-900">
                            {acc.hoVaTen || 'Chưa cập nhật tên'}
                          </p>
                          {isBqlFull ? (
                            <span className="shrink-0 rounded-md bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800">
                              Ban Quản Lý
                            </span>
                          ) : isAdminOnly ? (
                            <span className="shrink-0 rounded-md bg-orange-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-900">
                              Admin
                            </span>
                          ) : (
                            <span className="shrink-0 rounded-md bg-slate-200/70 px-1.5 py-0.5 text-[10px] font-medium text-slate-900">
                              {acc.tenPhanLoai || 'Người dùng'}
                            </span>
                          )}
                        </div>

                        <p className="truncate text-xs text-slate-900">{acc.email}</p>

                        <div className="mt-1.5 flex items-center justify-between text-[11px]">
                          <span className="font-medium text-slate-900">
                            {isBqlFull
                              ? 'Toàn quyền hệ thống'
                              : isAdminOnly
                              ? `Phân quyền tài khoản (${acc.soLuongQuyen})`
                              : `${acc.soLuongQuyen}/${allActionIds.length} quyền`}
                          </span>

                          {!acc.trangThaiHoatDong && (
                            <span className="font-medium text-rose-500">Đã khóa</span>
                          )}
                        </div>
                      </div>
                    </button>
                  )
                })
              )}
            </div>
          </div>
        </div>

        {/* === CỘT PHẢI: MA TRẬN PHÂN QUYỀN (8 cols) === */}
        <div className="flex flex-col gap-4 lg:col-span-8">
          {selectedAccount ? (
            <div className="rounded-3xl border border-orange-100/70 bg-white p-6 shadow-[0_8px_30px_rgba(242,106,61,0.06)]">
              {/* Header tài khoản được chọn */}
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-5">
                <div className="flex items-center gap-3">
                  {selectedAccount.anhDaiDien ? (
                    <img
                      src={selectedAccount.anhDaiDien}
                      alt={selectedAccount.hoVaTen || selectedAccount.email}
                      className="size-12 shrink-0 rounded-2xl object-cover shadow-sm"
                    />
                  ) : (
                    <div className="flex size-12 items-center justify-center rounded-2xl bg-orange-100 text-sm font-bold text-slate-900 shadow-inner">
                      {getInitials(selectedAccount.hoVaTen)}
                    </div>
                  )}
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-lg font-bold text-slate-900">
                        {selectedAccount.hoVaTen || 'Chưa cập nhật tên'}
                      </h2>
                      {selectedAccount.coToanQuyen && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                          <Sparkles className="size-3" /> Toàn quyền hệ thống
                        </span>
                      )}
                      {selectedAccount.isAdmin && !selectedAccount.coToanQuyen && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-orange-100 px-2.5 py-0.5 text-xs font-semibold text-slate-900">
                          <ShieldCheck className="size-3" /> Phân quyền tài khoản
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-900">
                      {selectedAccount.email} • Phân loại: <b>{selectedAccount.tenPhanLoai || 'Chưa gán'}</b>
                    </p>
                  </div>
                </div>

                {/* Thống kê số quyền đã chọn */}
                <div className="text-right">
                  <p className="text-xs text-slate-900">Số quyền đang chọn</p>
                  <p className="text-xl font-extrabold text-slate-900">
                    {selectedAccount.coToanQuyen ? allActionIds.length : selectedActionIds.length}
                    <span className="text-xs font-normal text-slate-900">/{allActionIds.length}</span>
                  </p>
                </div>
              </div>

              {/* Thông báo nếu là vai trò cố định (BQL toàn quyền / Admin phân quyền tài khoản) */}
              {selectedAccount.coToanQuyen ? (
                <div className="mt-5 flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 text-sm text-slate-900">
                  <ShieldCheck className="mt-0.5 size-5 shrink-0 text-emerald-600" />
                  <div>
                    <p className="font-semibold">Tài khoản Ban Quản Lý (Toàn quyền hệ thống)</p>
                    <p className="mt-0.5 text-xs text-slate-900">
                      Tài khoản Ban Quản Lý tự động sở hữu toàn bộ các quyền vận hành và quản lý trong hệ thống mà không cần cấp quyền thủ công.
                    </p>
                  </div>
                </div>
              ) : selectedAccount.isAdmin ? (
                <div className="mt-5 flex items-start gap-3 rounded-2xl border border-orange-200 bg-orange-50/70 p-4 text-sm text-slate-900">
                  <ShieldCheck className="mt-0.5 size-5 shrink-0 text-orange-600" />
                  <div>
                    <p className="font-semibold">Tài khoản Admin (Chỉ quản lý & phân quyền tài khoản)</p>
                    <p className="mt-0.5 text-xs text-slate-900">
                      Tài khoản Admin chỉ nắm nhóm quyền Quản lý tài khoản &amp; phân quyền chức năng, không can thiệp vào nghiệp vụ vận hành của Ban Quản Lý.
                    </p>
                  </div>
                </div>
              ) : (
                /* Thanh công cụ chọn nhanh (Chọn tất cả / Bỏ chọn / Tìm phân hệ) */
                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-slate-50/80 p-3">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={selectAll}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-900 shadow-sm transition hover:bg-slate-100"
                    >
                      <CheckSquare className="size-3.5 text-emerald-600" />
                      Chọn tất cả ({allActionIds.length})
                    </button>
                    <button
                      onClick={deselectAll}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-900 shadow-sm transition hover:bg-slate-100"
                    >
                      <Square className="size-3.5 text-slate-400" />
                      Bỏ chọn tất cả
                    </button>
                  </div>

                  <div className="relative min-w-[200px]">
                    <Search className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={moduleFilter}
                      onChange={(e) => setModuleFilter(e.target.value)}
                      placeholder="Lọc phân hệ..."
                      className="h-8 w-full rounded-lg border border-slate-200 bg-white pl-8 pr-3 text-xs outline-none focus:border-orange-400"
                    />
                  </div>
                </div>
              )}

              {/* Danh sách các phân hệ và quyền chi tiết */}
              {loadingAccountDetail ? (
                <div className="flex h-64 items-center justify-center">
                  <RefreshCw className="size-6 animate-spin text-orange-500" />
                </div>
              ) : (
                <div className="mt-5 space-y-4">
                  {filteredCatalog.map((module) => {
                    const IconComponent = MODULE_ICONS[module.maChucNang] || Shield
                    const moduleActionIds = module.hanhDongs.map((h) => h.id)
                    const checkedCount = moduleActionIds.filter((id) =>
                      selectedActionIds.includes(id)
                    ).length
                    const isAllModuleChecked =
                      moduleActionIds.length > 0 && checkedCount === moduleActionIds.length
                    const isPartiallyChecked =
                      checkedCount > 0 && checkedCount < moduleActionIds.length

                    // Tách CRUD và hành động đặc thù
                    const crudActions = module.hanhDongs.filter((h) => h.loaiHanhDong !== 'DAC_BIET')
                    const specialActions = module.hanhDongs.filter((h) => h.loaiHanhDong === 'DAC_BIET')

                    return (
                      <div
                        key={module.id}
                        className="rounded-2xl border border-slate-200/80 bg-white transition hover:border-orange-200"
                      >
                        {/* Tiêu đề Phân hệ */}
                        <div className="flex flex-wrap items-center justify-between gap-3 rounded-t-2xl bg-slate-50/70 px-4 py-3 border-b border-slate-100">
                          <div className="flex items-center gap-2.5">
                            <span className="flex size-8 items-center justify-center rounded-lg bg-orange-100/70 text-orange-600">
                              <IconComponent className="size-4" />
                            </span>
                            <div>
                              <h3 className="text-sm font-bold text-slate-900">{module.tenChucNang}</h3>
                              {module.moTa && (
                                <p className="mt-0.5 text-[11px] text-slate-900">{module.moTa}</p>
                              )}
                            </div>
                          </div>

                          {/* Checkbox chọn cả phân hệ */}
                          {!isFixedRole(selectedAccount) && (
                            <button
                              onClick={() => toggleModuleAll(module)}
                              className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                                isAllModuleChecked
                                  ? 'bg-orange-100 text-slate-900'
                                  : isPartiallyChecked
                                  ? 'bg-amber-50 text-slate-900'
                                  : 'bg-white text-slate-900 hover:bg-slate-100 border border-slate-200'
                              }`}
                            >
                              <input
                                type="checkbox"
                                readOnly
                                checked={isAllModuleChecked}
                                ref={(el) => {
                                  if (el) el.indeterminate = isPartiallyChecked
                                }}
                                className="pointer-events-none size-3.5 rounded border-slate-300 text-orange-600 focus:ring-orange-500"
                              />
                              <span>
                                {isAllModuleChecked
                                  ? 'Đã chọn đủ'
                                  : isPartiallyChecked
                                  ? `${checkedCount}/${moduleActionIds.length}`
                                  : 'Chọn tất cả'}
                              </span>
                            </button>
                          )}
                        </div>

                        {/* Nội dung các hành động */}
                        <div className="p-4 space-y-3">
                          {/* 1. Nhóm CRUD cơ bản */}
                          {crudActions.length > 0 && (
                            <div>
                              <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-900">
                                Thao tác cơ bản
                              </p>
                              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                                {crudActions.map((action) => {
                                  const isChecked =
                                    Boolean(selectedAccount.coToanQuyen) || selectedActionIds.includes(action.id)

                                  return (
                                    <label
                                      key={action.id}
                                      onClick={() => toggleAction(action.id)}
                                      className={`flex cursor-pointer items-center gap-2.5 rounded-xl border p-2.5 text-xs font-medium transition select-none ${
                                        isChecked
                                          ? 'border-orange-200 bg-orange-50/50 text-slate-900 font-semibold'
                                          : 'border-slate-100 bg-slate-50/40 text-slate-900 hover:bg-slate-50 hover:border-slate-200'
                                      } ${isFixedRole(selectedAccount) ? 'cursor-default opacity-80' : ''}`}
                                    >
                                      <input
                                        type="checkbox"
                                        checked={isChecked}
                                        disabled={isFixedRole(selectedAccount)}
                                        onChange={() => {}}
                                        className="size-4 rounded border-slate-300 text-orange-600 focus:ring-orange-500"
                                      />
                                      <span className="truncate">{action.tenHanhDong}</span>
                                    </label>
                                  )
                                })}
                              </div>
                            </div>
                          )}

                          {/* 2. Nhóm Hành động đặc thù (nếu có) */}
                          {specialActions.length > 0 && (
                            <div className="pt-2 border-t border-dashed border-slate-100">
                              <div className="mb-2 flex items-center gap-1.5">
                                <Sparkles className="size-3 text-amber-500" />
                                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-900">
                                  Hành động nghiệp vụ đặc thù
                                </p>
                              </div>
                              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                {specialActions.map((action) => {
                                  const isChecked =
                                    Boolean(selectedAccount.coToanQuyen) || selectedActionIds.includes(action.id)

                                  return (
                                    <label
                                      key={action.id}
                                      onClick={() => toggleAction(action.id)}
                                      className={`flex cursor-pointer items-center justify-between rounded-xl border p-3 text-xs transition select-none ${
                                        isChecked
                                          ? 'border-orange-200 bg-orange-50/40 text-slate-900 font-semibold'
                                          : 'border-slate-100 bg-slate-50/40 text-slate-900 hover:bg-slate-50 hover:border-slate-200'
                                      } ${isFixedRole(selectedAccount) ? 'cursor-default opacity-80' : ''}`}
                                    >
                                      <div className="flex items-center gap-2.5 min-w-0">
                                        <input
                                          type="checkbox"
                                          checked={isChecked}
                                          disabled={isFixedRole(selectedAccount)}
                                          onChange={() => {}}
                                          className="size-4 rounded border-slate-300 text-orange-600 focus:ring-orange-500"
                                        />
                                        <div className="min-w-0">
                                          <p className="truncate font-semibold">{action.tenHanhDong}</p>
                                        </div>
                                      </div>

                                      <span
                                        className={`shrink-0 rounded-md px-2 py-0.5 text-[10px] font-bold ${
                                          isChecked
                                            ? 'bg-orange-100 text-slate-900'
                                            : 'bg-slate-200/60 text-slate-900'
                                        }`}
                                      >
                                        Đặc thù
                                      </span>
                                    </label>
                                  )
                                })}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          ) : (
            <div className="flex h-96 flex-col items-center justify-center rounded-3xl border border-dashed border-slate-200 bg-white p-8 text-center text-slate-400">
              <ShieldAlert className="size-12 text-slate-300 mb-3" />
              <p className="text-base font-semibold text-slate-900">Chưa chọn tài khoản nào</p>
              <p className="text-xs text-slate-900 mt-1">
                Vui lòng nhấp chọn một tài khoản ở danh sách bên trái để cấu hình phân quyền.
              </p>
            </div>
          )}
        </div>
      </div>

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  )
}
