import { lazy, Suspense, useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  Bell, Car, X, Pin, Plus, Menu,
  Sparkles, Eye, LogOut, ChevronDown, User,
  FileText, Download, Trash2, ImagePlus,
  MapPin, Calendar, Clock, Wrench, ShieldAlert,
  Volume2, HelpCircle, CheckCircle2,
  XCircle, Maximize2, ChevronLeft, ChevronRight,
  Home, CheckCheck, Inbox, ShieldCheck, QrCode, Copy, Check,
  Megaphone, AlertTriangle, Info, CalendarCheck,
  Building2, CreditCard, MessageSquare, Headset,
  Send, Type, LayoutList, Phone, Flag, Users, ClipboardList,
  FileUp, FileCheck, FileCheck2, Printer, Motorbike, Bike, Zap
} from 'lucide-react';
import LoginButton from './ui/LoginButton';
import ResidenceShowcase from './home/ResidenceShowcase';
import Footer from './layout/Footer';
import { getOverdueDays } from '../HoaDonReceiptModal';
import type { HopDongData } from '../HopDongA4View';

const KhaoSatCuDan = lazy(() => import('../KhaoSatCuDan'));
const CongDongPage = lazy(() => import('./CongDongPage'));
const HoaDonReceiptModal = lazy(() => import('../HoaDonReceiptModal'));
const HopDongA4View = lazy(() => import('../HopDongA4View'));
import { confirmDialog, notify } from '../../utils/alert';
import {
  formatMoney, navItems, type PageKey, type Toast
} from '../../data/mockResidentData';
import {
  parkingService,
  type LoaiPhuongTien,
  type KhuVucGuiXe,
  type DonDangKyGuiXe,
  type PhuongTien as PhuongTienItem,
} from '../../services/parkingService';
import { getHangXeByLoai } from '../../data/hangXeHelper';
import {
  fetchMyTickets,
  createTicketApi,
  cancelTicketApi,
  fetchTicketCategories,
  fetchTicketDetail,
} from '../../services/residentApi';
import {
  canCancelTicket,
  getStatusLabel,
  formatDateTime,
  type Ticket as TicketItem,
} from '../../types/ticket';
import {
  API_BASE_URL,
  fetchThongBaoCuDan,
  fetchChiTietThongBaoCuDan,
  danhDauTatCaThongBaoDaDocApi,
  fetchThongTinCaNhan,
  fetchHoaDonCuDan,
  fetchChiTietHoaDonCuDan,
  fetchHopDongCuaToi,
} from '../../services/api';
import FilePreviewModal from '../FilePreviewModal';

/* ---------- Types & constants ---------- */

const tone: Record<string, string> = {
  green: 'bg-emerald-50 text-emerald-700',
  amber: 'bg-amber-50 text-amber-700',
  red: 'bg-red-50 text-red-700',
  slate: 'bg-slate-100 text-slate-600',
  orange: 'bg-orange-50 text-orange-700',
  blue: 'bg-blue-50 text-blue-700'
};

/** Lấy chữ cái đầu của tên đệm và tên (VD: "Nguyễn Văn A" -> "VA") */
function getInitials(fullName: string): string {
  if (!fullName) return '?';
  const parts = fullName.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  const middle = parts[parts.length - 2]?.[0] ?? '';
  const last = parts[parts.length - 1]?.[0] ?? '';
  return (middle + last).toUpperCase();
}

/** Các trang chỉ dùng được khi đã đăng nhập (trang chủ là công khai) */
const TRANG_CAN_DANG_NHAP: PageKey[] = ['notices', 'tickets', 'bills', 'survey', 'community', 'parking', 'profile'];

/* ---------- Shared components ---------- */

function Badge({ children, t = 'slate' }: { children: React.ReactNode; t?: string }) {
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${tone[t] ?? tone.slate}`}>{children}</span>;
}

function Drawer({ title, children, close, wide = false }: { title: string; children: React.ReactNode; close: () => void; wide?: boolean }) {
  return (
    <div className="fixed inset-0 z-[60] bg-slate-900/40 backdrop-blur-xs transition-opacity" onClick={close}>
      <aside
        onClick={e => e.stopPropagation()}
        className={`absolute right-0 top-0 flex h-full w-full flex-col bg-white shadow-2xl transition-transform ${wide ? 'sm:max-w-2xl' : 'sm:max-w-xl'}`}
      >
        <div className="flex items-center justify-between border-b border-slate-100 p-5">
          <h2 className="text-lg font-semibold text-slate-800 line-clamp-1">{title}</h2>
          <button
            onClick={close}
            aria-label="Đóng"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition"
          >
            <X className="size-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-5 sm:p-6">{children}</div>
      </aside>
    </div>
  );
}

function ToastView({ toast, close }: { toast: Toast | null; close: () => void }) {
  useEffect(() => {
    if (!toast) return;
    // Hiển thị bằng SweetAlert2 thay cho toast tự vẽ
    notify(toast.message, toast.type).then(() => close());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [toast]);

  return null;
}

const Btn = ({
  children, onClick, outline = false, disabled = false, className = ''
}: {
  children: React.ReactNode; onClick?: () => void; outline?: boolean; disabled?: boolean; className?: string
}) => (
  <motion.button
    whileTap={{ scale: 0.97 }}
    disabled={disabled}
    onClick={onClick}
    className={`rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
      outline
        ? 'border bg-white text-slate-700 hover:bg-slate-50'
        : 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-sm hover:shadow-md'
    } disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
  >
    {children}
  </motion.button>
);

/** Avatar / nút đăng nhập, dựa vào localStorage */
function UserAvatar({ onLoginClick }: { onLoginClick: () => void }) {
  const avatar = localStorage.getItem('anhDaiDien');
  const name = localStorage.getItem('hoVaTen');
  const isLoggedIn = !!localStorage.getItem('token');

  if (!isLoggedIn) {
    return (
      <LoginButton
        label="Đăng nhập"
        onClick={onLoginClick}
        className="!h-10 !w-auto !px-5 !text-sm"
      />
    );
  }

  return (
    <>
      {avatar ? (
        <img src={avatar} alt={name || 'Cư dân'} className="size-9 rounded-full border border-slate-200 object-cover" />
      ) : (
        <span className="flex size-9 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-blue-700">{getInitials(name || '')}</span>
      )}
      <div className="hidden text-left sm:block whitespace-nowrap">
        <p className="text-sm font-semibold whitespace-nowrap">{name || 'Cư dân'}</p>
        <p className="text-xs text-slate-500 whitespace-nowrap">Cư dân</p>
      </div>
    </>
  );
}

/* ---------- Thông tin cá nhân (dữ liệu thật từ backend) ---------- */

type CanHoCuaToi = {
  idCanHo: number;
  maCanHo: string;
  soTang: number;
  dienTich: number | null;
  loaiQuanHe?: number;
  tenLoaiQuanHe: string;
  laNguoiDaiDien: boolean;
  ngayChuyenDen: string | null;
};

type ThongTinCaNhan = {
  id: number;
  hoVaTen: string;
  soDienThoai: string | null;
  anhDaiDien: string | null;
  gioiTinh: number | null;
  ngaySinh: string | null;
  soCccd: string | null;
  diaChi: string | null;
  queQuan: string | null;
  quocTich: string | null;
  trangThai: string | null;
  danhSachCanHo: CanHoCuaToi[];
};

const formatNgay = (d?: string | null) => {
  if (!d) return '—';
  const [y, m, day] = d.split('T')[0].split('-');
  return `${day}/${m}/${y}`;
};
const tenGioiTinh = (g?: number | null) => (g === 1 ? 'Nam' : g === 0 ? 'Nữ' : '—');

function useThongTinCaNhan() {
  const [data, setData] = useState<ThongTinCaNhan | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!localStorage.getItem('token')) return;
    let huy = false;
    setLoading(true);
    fetchThongTinCaNhan()
      .then(res => {
        if (huy) return;
        if (res.success) setData(res.data);
        else setError(res.message || 'Không tải được thông tin');
      })
      .catch(e => { if (!huy) setError(e?.message || 'Không tải được thông tin'); })
      .finally(() => { if (!huy) setLoading(false); });
    return () => { huy = true; };
  }, []);

  return { data, loading, error };
}

/* ---------- Pages ---------- */

function HomePage({ go }: { go: (p: PageKey) => void }) {
  const { data: thongTin, loading: loadingThongTin } = useThongTinCaNhan();
  const canHoDangO = thongTin?.danhSachCanHo ?? [];
  const isLoggedInUser = Boolean(localStorage.getItem('token'));
  const isAdminUser = localStorage.getItem('isAdmin') === 'true';
  const chuaGanCanHo = isLoggedInUser && !isAdminUser && !loadingThongTin && thongTin != null && canHoDangO.length === 0;

  // BƯỚC 1: Lấy ngày tháng thực tế
  const ngayHomNay = new Date().toLocaleDateString('vi-VN', {
    weekday: 'long',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });
  // Viết hoa chữ cái đầu của thứ
  const ngayFormatted = ngayHomNay.charAt(0).toUpperCase() + ngayHomNay.slice(1);

  // BƯỚC 2: Hàm lời chào
  const layLoiChao = () => {
    const name = localStorage.getItem('hoVaTen');
    return name ? `Xin chào, ${name}` : 'Xin chào, Quý khách';
  };

  return (
    <div className="flex flex-col gap-10">
      {/* Khối Hero chào mừng cư dân */}
      <section className="relative overflow-hidden rounded-3xl border border-blue-100/90 bg-white p-6 sm:p-8 lg:p-10 shadow-sm shadow-blue-500/5">
        {/* Vạch nhấn xanh dương góc trên bên trái */}
        <div className="absolute top-6 left-0 h-10 w-1.5 rounded-r-full bg-blue-600" />

        <div className="relative z-10 max-w-xl">
          <p className="text-sm font-semibold text-blue-600">{ngayFormatted}</p>
          <h1 className="mt-2 text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-slate-900">{layLoiChao()}</h1>
          <p className="mt-2.5 text-sm sm:text-base leading-relaxed text-slate-500">
            Chào mừng bạn trở lại Skyline Residence. Mọi điều bạn cần cho cuộc sống tại tòa nhà đều ở ngay đây.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-4">
            <button
              onClick={() => go('profile')}
              className="inline-flex items-center gap-2 rounded-full bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-blue-200 transition hover:bg-blue-700 active:scale-95"
            >
              <span className="flex size-4 items-center justify-center rounded-full bg-white text-blue-600">
                <ChevronRight className="size-3 stroke-[3]" />
              </span>
              <span>Xem thông tin của tôi</span>
            </button>
            {canHoDangO.length > 0 && (
              <span className="flex flex-wrap items-center gap-x-2 text-sm font-medium text-slate-500">
                {canHoDangO.map((c, i) => (
                  <span key={c.idCanHo}>
                    {i > 0 && <span className="mr-2 text-slate-300">·</span>}
                    {c.maCanHo} · Tầng {c.soTang}
                    {c.dienTich != null && ` · ${c.dienTich} m²`}
                  </span>
                ))}
              </span>
            )}
          </div>
          {chuaGanCanHo && (
            <div className="mt-5 flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs text-amber-800">
              <AlertTriangle className="size-4 shrink-0 text-amber-600 mt-0.5" />
              <p className="leading-relaxed">
                Tài khoản của bạn chưa được liên kết với căn hộ nào. Các chức năng <b>Hóa đơn</b>, <b>Hợp đồng</b> và <b>Đăng ký gửi xe</b> sẽ hoạt động sau khi Ban Quản Lý xếp căn hộ cho bạn.
              </p>
            </div>
          )}
        </div>
      </section>

      <ResidenceShowcase go={go} />
    </div>
  );
}

/* ---------- Thông báo (dữ liệu thật từ backend) ---------- */

type NoticeItem = {
  id: number;
  tieuDe: string;
  tomTat: string;
  mucDoUuTien: number;
  ghimThongBao: boolean;
  ngayDang: string;
  tenLoai: string | null;
  maMauLoai: string | null;
  daDoc: boolean;
  soTep: number;
};

const noticeType = (n: NoticeItem) => n.tenLoai || 'Khác';
const noticeDate = (d?: string | null) => (d ? new Date(d).toLocaleDateString('vi-VN') : '');
const noticeFileSize = (bytes?: number | null) => {
  if (bytes === null || bytes === undefined) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
};
const noticePriorityBadge = (v: number) =>
  v === 2 ? <Badge t="red">Khẩn</Badge> : v === 1 ? <Badge t="amber">Quan trọng</Badge> : null;

function NoticesPage({ notices, loading, loggedIn, openDetail, markAll }: {
  notices: NoticeItem[];
  loading: boolean;
  loggedIn: boolean;
  openDetail: (id: number) => void;
  markAll: () => void;
}) {
  const unread = notices.filter(n => !n.daDoc).length;
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-bold">Thông báo</h1>
          <p className="mt-1 text-sm text-slate-500">Cập nhật mới nhất từ Ban quản lý</p>
        </div>
        <button className="text-sm text-blue-600 disabled:opacity-40" disabled={!unread} onClick={markAll}>
          Đánh dấu tất cả đã đọc
        </button>
      </div>

      {!loggedIn ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-slate-500">Vui lòng đăng nhập để xem thông báo.</div>
      ) : loading && notices.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-slate-500">Đang tải thông báo...</div>
      ) : notices.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-slate-500">Chưa có thông báo nào.</div>
      ) : (
        notices.map(n => (
          <button
            key={n.id}
            onClick={() => openDetail(n.id)}
            className="rounded-xl border border-slate-200 bg-white p-4 text-left shadow-sm"
          >
            <div className="flex gap-3">
              <span className={`mt-2 size-2 shrink-0 rounded-full ${n.daDoc ? 'bg-slate-300' : 'bg-amber-500'}`} />
              <div className="flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <b>{n.tieuDe}</b>
                  {n.ghimThongBao && <Pin className="size-4 text-blue-600" />}
                  {!n.daDoc && <Badge t="blue">Mới</Badge>}
                  {noticePriorityBadge(n.mucDoUuTien)}
                </div>
                <p className="mt-1 line-clamp-2 whitespace-pre-line text-sm text-slate-500">{n.tomTat}</p>
                <p className="mt-2 text-xs text-slate-400">
                  {noticeDate(n.ngayDang)} · {noticeType(n)}{n.soTep > 0 ? ` · ${n.soTep} tệp` : ''}
                </p>
              </div>
            </div>
          </button>
        ))
      )}
    </div>
  );
}

/* ---------- Phản ánh & Hỗ trợ ---------- */

const defaultCategories = ['Cơ sở vật chất', 'An ninh trật tự', 'Vệ sinh môi trường', 'Tiếng ồn', 'Khác'];

function getTicketCategoryIcon(cat: string) {
  const c = (cat || '').toLowerCase();
  if (c.includes('vật chất') || c.includes('hạ tầng') || c.includes('sửa chữa') || c.includes('điện') || c.includes('nước') || c.includes('thang máy')) {
    return <Wrench className="size-4.5 text-blue-600" />;
  }
  if (c.includes('an ninh') || c.includes('trật tự') || c.includes('bảo vệ') || c.includes('mất trộm')) {
    return <ShieldAlert className="size-4.5 text-rose-600" />;
  }
  if (c.includes('vệ sinh') || c.includes('môi trường') || c.includes('rác') || c.includes('mùi')) {
    return <Sparkles className="size-4.5 text-emerald-600" />;
  }
  if (c.includes('tiếng ồn') || c.includes('âm thanh') || c.includes('ồn ào')) {
    return <Volume2 className="size-4.5 text-amber-600" />;
  }
  return <HelpCircle className="size-4.5 text-indigo-600" />;
}

function renderStatusBadge2026(status: number) {
  switch (status) {
    case 0:
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700 border border-blue-200/80 shadow-2xs">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500"></span>
          </span>
          Mới tiếp nhận
        </span>
      );
    case 1:
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 border border-indigo-200/80 shadow-2xs">
          <Inbox className="size-3.5 text-indigo-600" />
          Đã tiếp nhận
        </span>
      );
    case 2:
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800 border border-amber-200/80 shadow-2xs">
          <Wrench className="size-3.5 text-amber-600 animate-pulse" />
          Đang xử lý
        </span>
      );
    case 3:
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 border border-emerald-200/80 shadow-2xs">
          <CheckCircle2 className="size-3.5 text-emerald-600" />
          Đã hoàn thành
        </span>
      );
    case 4:
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600 border border-slate-200 shadow-2xs">
          <XCircle className="size-3.5 text-slate-500" />
          Đã hủy
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
          {getStatusLabel(status)}
        </span>
      );
  }
}

function TicketsPage({ toast }: { toast: (t: Toast) => void }) {
  const [tab, setTab] = useState<'all' | 'active' | 'done'>('all');
  const [myTickets, setMyTickets] = useState<TicketItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerMode, setDrawerMode] = useState<'create' | 'view'>('create');
  const [selectedTicket, setSelectedTicket] = useState<TicketItem | null>(null);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [selectedImages, setSelectedImages] = useState<File[]>([]);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);
  const [categories, setCategories] = useState<string[]>(defaultCategories);
  const [submitting, setSubmitting] = useState(false);
  const [contentInput, setContentInput] = useState('');
  const [titleInput, setTitleInput] = useState('');
  const [locationInput, setLocationInput] = useState('');
  const [categoryError, setCategoryError] = useState('');
  const [titleError, setTitleError] = useState('');
  const [locationError, setLocationError] = useState('');
  const [contentError, setContentError] = useState('');
  const [imagesError, setImagesError] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [categoryOpen, setCategoryOpen] = useState(false);
  const categoryDropdownRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const MAX_IMAGES = 5;
  const imagesFull = selectedImages.length >= MAX_IMAGES;

  const showToast = (message: string, type: 'success' | 'error') => toast({ message, type });

  const loadCategories = useCallback(async () => {
    try {
      const res = await fetchTicketCategories();
      if (res.success && res.data.length) setCategories([...res.data]);
    } catch {
      setCategories(defaultCategories);
    }
  }, []);

  const loadMyTickets = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetchMyTickets('all', 1, 50);
      setMyTickets(res.items);
    } catch {
      toast({ message: 'Lỗi khi tải dữ liệu', type: 'error' });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadCategories();
    loadMyTickets();
  }, [loadCategories, loadMyTickets]);

  // Phím tắt bàn phím chuyển ảnh / đóng Lightbox
  useEffect(() => {
    if (lightboxIndex === null || !selectedTicket || !selectedTicket.images.length) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxIndex(null);
      } else if (e.key === 'ArrowLeft') {
        setLightboxIndex(prev => (prev !== null && prev > 0 ? prev - 1 : selectedTicket.images.length - 1));
      } else if (e.key === 'ArrowRight') {
        setLightboxIndex(prev => (prev !== null && prev < selectedTicket.images.length - 1 ? prev + 1 : 0));
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [lightboxIndex, selectedTicket]);

  // Đóng dropdown loại phản ánh khi bấm ra ngoài
  useEffect(() => {
    if (!categoryOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (categoryDropdownRef.current && !categoryDropdownRef.current.contains(e.target as Node)) {
        setCategoryOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [categoryOpen]);

  const clearCreateErrors = () => {
    setCategoryError('');
    setTitleError('');
    setLocationError('');
    setContentError('');
    setImagesError('');
  };

  const resetFiles = () => {
    imagePreviews.forEach(url => URL.revokeObjectURL(url));
    setSelectedImages([]);
    setImagePreviews([]);
    setContentInput('');
    setTitleInput('');
    setLocationInput('');
    setIsDragging(false);
    setSelectedCategory('');
    setCategoryOpen(false);
    clearCreateErrors();
  };

  const openCreateDrawer = () => {
    resetFiles();
    setSelectedCategory('');
    setCategoryOpen(false);
    setSelectedTicket(null);
    setDrawerMode('create');
    setDrawerOpen(true);
  };

  const triggerFileInput = () => {
    if (!imagesFull && fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const handleFilesDrop = (files: FileList | null) => {
    if (!files || imagesFull) return;
    const fileArray = Array.from(files);
    const validFiles = fileArray.filter(f => f.type.startsWith('image/'));
    const remaining = MAX_IMAGES - selectedImages.length;
    const toAdd = validFiles.slice(0, remaining);
    if (toAdd.length > 0) {
      setSelectedImages(prev => [...prev, ...toAdd]);
      setImagePreviews(prev => [...prev, ...toAdd.map(f => URL.createObjectURL(f))]);
      setImagesError('');
    }
    if (validFiles.length < fileArray.length) {
      showToast('Chỉ nhận tệp hình ảnh (JPG, PNG, WEBP...)', 'error');
    } else if (toAdd.length < validFiles.length) {
      showToast(`Chỉ được tải lên tối đa ${MAX_IMAGES} ảnh`, 'error');
    }
  };

  const openViewDrawer = async (ticket: TicketItem) => {
    setSelectedTicket(ticket);
    setDrawerMode('view');
    setDrawerOpen(true);
    setLightboxIndex(null);
    try {
      const detail = await fetchTicketDetail(ticket.id);
      if (detail) {
        setSelectedTicket(detail);
      }
    } catch {
      // nếu lỗi mạng, tiếp tục dùng ticket ban đầu
    }
  };

  const closeDrawer = () => {
    setDrawerOpen(false);
    setSelectedTicket(null);
    setLightboxIndex(null);
    setSelectedCategory('');
    setCategoryOpen(false);
    resetFiles();
  };

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    const validFiles = files.filter(f => f.type.startsWith('image/'));
    const remaining = MAX_IMAGES - selectedImages.length;
    const toAdd = validFiles.slice(0, remaining);
    if (toAdd.length > 0) {
      setSelectedImages(prev => [...prev, ...toAdd]);
      setImagePreviews(prev => [...prev, ...toAdd.map(f => URL.createObjectURL(f))]);
      setImagesError('');
    }
    if (validFiles.length < files.length) {
      showToast('Chỉ nhận tệp hình ảnh (JPG, PNG, WEBP...)', 'error');
    } else if (toAdd.length < validFiles.length) {
      showToast(`Chỉ được tải lên tối đa ${MAX_IMAGES} ảnh`, 'error');
    }
    e.target.value = '';
  };

  const removeImage = (index: number) => {
    URL.revokeObjectURL(imagePreviews[index]);
    const nextImages = selectedImages.filter((_, i) => i !== index);
    setSelectedImages(nextImages);
    setImagePreviews(prev => prev.filter((_, i) => i !== index));
    if (nextImages.length > 0) {
      setImagesError('');
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    let hasError = false;
    const missingFields: string[] = [];

    if (!selectedCategory) {
      setCategoryError('Vui lòng chọn loại phản ánh');
      missingFields.push('Loại phản ánh');
      hasError = true;
    } else {
      setCategoryError('');
    }

    if (!titleInput.trim()) {
      setTitleError('Vui lòng nhập tiêu đề phản ánh');
      missingFields.push('Tiêu đề');
      hasError = true;
    } else {
      setTitleError('');
    }

    if (!locationInput.trim()) {
      setLocationError('Vui lòng nhập vị trí sự cố');
      missingFields.push('Vị trí');
      hasError = true;
    } else {
      setLocationError('');
    }

    if (!contentInput.trim()) {
      setContentError('Vui lòng nhập nội dung chi tiết');
      missingFields.push('Nội dung');
      hasError = true;
    } else {
      setContentError('');
    }

    if (selectedImages.length === 0) {
      setImagesError('Vui lòng chọn ít nhất 1 hình ảnh minh chứng');
      missingFields.push('Hình ảnh');
      hasError = true;
    } else {
      setImagesError('');
    }

    if (hasError) {
      if (missingFields.length === 1) {
        showToast(`Vui lòng bổ sung: ${missingFields[0]}`, 'error');
      } else {
        showToast('Vui lòng điền và chọn đầy đủ tất cả các trường bắt buộc (*)', 'error');
      }
      return;
    }

    try {
      setSubmitting(true);
      const res = await createTicketApi({
        category: selectedCategory,
        title: titleInput.trim(),
        content: contentInput.trim(),
        location: locationInput.trim(),
        images: selectedImages,
        attachments: [],
      });
      if (res.success) {
        showToast('Tạo phản ánh thành công!', 'success');
        closeDrawer();
        loadMyTickets();
      } else {
        showToast(res.message || 'Tạo thất bại', 'error');
      }
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Lỗi kết nối server', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelTicket = async (ticketId: string) => {
    const ok = await confirmDialog({
      title: 'Hủy phản ánh?',
      html: 'Bạn có chắc chắn muốn hủy phản ánh này?',
      confirmText: 'Hủy phản ánh',
      cancelText: 'Không',
      icon: 'warning',
      danger: true,
    });
    if (!ok) return;
    try {
      const res = await cancelTicketApi(ticketId);
      if (res.success) {
        showToast('Đã hủy phản ánh', 'success');
        loadMyTickets();
      } else {
        showToast(res.message, 'error');
      }
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Lỗi khi hủy', 'error');
    }
  };

  const visibleTickets = myTickets.filter(
    t => tab === 'all' || (tab === 'active' && t.status < 3) || (tab === 'done' && t.status >= 3)
  );

  const formatTicketTime = (dateStr?: string) => {
    if (!dateStr) return '';
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      const hh = String(d.getHours()).padStart(2, '0');
      const mm = String(d.getMinutes()).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      const MM = String(d.getMonth() + 1).padStart(2, '0');
      const yyyy = d.getFullYear();
      return `${hh}:${mm} ${dd}/${MM}/${yyyy}`;
    } catch {
      return dateStr;
    }
  };

  const formatTicketCodeNumber = (code: string | undefined, index: number) => {
    if (code) {
      const match = code.match(/\d+$/);
      if (match) {
        return match[0].slice(-3).padStart(3, '0');
      }
    }
    return String(index + 1).padStart(3, '0');
  };

  const getTicketStatusBadgeStyle = (status: number) => {
    switch (status) {
      case 3: // Hoàn thành
        return 'bg-emerald-50 text-emerald-600 border border-emerald-100';
      case 2: // Đang xử lý
        return 'bg-amber-50 text-amber-600 border border-amber-100';
      case 1: // Tiếp nhận
        return 'bg-blue-50 text-blue-600 border border-blue-100';
      case 0: // Mới
        return 'bg-sky-50 text-sky-600 border border-sky-100';
      case 4: // Đã hủy
        return 'bg-slate-100 text-slate-500 border border-slate-200';
      default:
        return 'bg-slate-100 text-slate-600';
    }
  };

  return (
    <div className="relative flex flex-col">
      {/* 1. Header Area */}
      <div className="relative z-10 mb-6 sm:mb-8 pt-1">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4 sm:gap-5">
            {/* Hộp icon tai nghe nền xanh nhạt góc bo tròn */}
            <div className="flex size-14 sm:size-16 shrink-0 items-center justify-center rounded-2xl bg-blue-100/70 border border-blue-200/50 text-blue-600 shadow-2xs">
              <Headset className="size-8 sm:size-9" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-[28px] font-extrabold tracking-tight text-slate-900">
                Phản ánh & Hỗ trợ
              </h1>
              <p className="mt-1 text-sm font-medium text-slate-500">
                Gửi và theo dõi các yêu cầu xử lý sự cố
              </p>
            </div>
          </div>

          <button
            onClick={openCreateDrawer}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm sm:text-base font-semibold text-white shadow-sm transition hover:bg-blue-700 hover:shadow active:scale-95 shrink-0 self-start sm:self-center"
          >
            <Plus className="size-4" strokeWidth={2.5} /> Tạo phản ánh mới
          </button>
        </div>
      </div>

      {/* 2. Thanh tab lọc trạng thái */}
      <div className="relative z-10 flex items-center border-b border-slate-200/80 mb-6">
        {(['all', 'active', 'done'] as const).map(t => {
          const isActive = tab === t;
          const label = t === 'all' ? 'Tất cả' : t === 'active' ? 'Đang xử lý' : 'Đã hoàn thành';
          return (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`relative px-6 py-2.5 text-sm font-semibold transition-all ${
                isActive
                  ? 'rounded-2xl bg-[#e2ecfe] text-blue-600'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {label}
              {isActive && (
                <span className="absolute -bottom-[1px] left-1/2 h-[2.5px] w-8 -translate-x-1/2 rounded-full bg-blue-600" />
              )}
            </button>
          );
        })}
      </div>

      {/* 3. Danh sách thẻ phản ánh */}
      {loading ? (
        <div className="flex h-64 items-center justify-center">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-blue-500 border-t-transparent" />
        </div>
      ) : visibleTickets.length === 0 ? (
        <div className="rounded-3xl border border-slate-100 bg-white p-12 text-center text-slate-500 shadow-xs">
          <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 mb-3">
            <Headset className="size-7" />
          </div>
          <p className="text-lg font-bold text-slate-800">Chưa có phản ánh nào</p>
          <p className="mt-1 text-sm text-slate-400">Bấm "Tạo phản ánh mới" để gửi yêu cầu xử lý sự cố</p>
        </div>
      ) : (
        <div className="space-y-4">
          {visibleTickets.map((t, idx) => {
            const codeNumber = formatTicketCodeNumber(t.code, idx);
            return (
              <div
                key={t.id}
                className="group flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-3xl border border-slate-100 bg-white p-5 shadow-xs hover:shadow-md transition-all"
              >
                {/* Bên trái: Mã tròn + Thông tin tiêu đề, phân loại, vị trí, thời gian */}
                <div className="flex items-center gap-4 sm:gap-5 min-w-0 flex-1">
                  {/* Số thứ tự / mã tròn màu xanh nhạt */}
                  <div className="flex size-14 shrink-0 items-center justify-center rounded-full bg-[#ebf3fe] text-base font-extrabold text-blue-600">
                    {codeNumber}
                  </div>

                  {/* Chi tiết nội dung */}
                  <div className="min-w-0 flex-1">
                    <h3
                      onClick={() => openViewDrawer(t)}
                      className="truncate text-base sm:text-lg font-bold text-slate-900 hover:text-blue-600 transition-colors cursor-pointer"
                    >
                      {t.title}
                    </h3>
                    <p className="mt-0.5 truncate text-xs sm:text-sm text-slate-500 font-normal">
                      {t.category} : {t.location}
                    </p>
                    <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-400 font-normal">
                      <Clock className="size-3.5 text-slate-400 shrink-0" />
                      <span>Tạo: {formatTicketTime(t.createdAt)}</span>
                    </div>
                  </div>
                </div>

                {/* Bên phải: Trạng thái + Gạch đứng + Nút Xem */}
                <div className="flex items-center justify-end gap-3 sm:gap-4 shrink-0 self-end sm:self-center">
                  <span className={`inline-flex items-center rounded-full px-3.5 py-1 text-xs sm:text-sm font-semibold ${getTicketStatusBadgeStyle(t.status)}`}>
                    {getStatusLabel(t.status)}
                  </span>

                  <div className="h-5 w-px bg-slate-200" />

                  <button
                    type="button"
                    onClick={() => openViewDrawer(t)}
                    className="rounded-lg p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                    title="Xem chi tiết"
                  >
                    <Eye className="size-5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* MODAL TẠO PHẢN ÁNH MỚI - Chuẩn thiết kế media_1795318584747_f1402799.jpg */}
      {drawerOpen && drawerMode === 'create' && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center p-3 sm:p-5 bg-slate-900/40 backdrop-blur-xs overflow-y-auto"
          onClick={closeDrawer}
        >
          <div
            onClick={e => e.stopPropagation()}
            className="relative w-full max-w-2xl rounded-3xl bg-white p-6 sm:p-8 shadow-2xl my-auto animate-in fade-in zoom-in-95 duration-150 max-h-[95vh] overflow-y-auto"
          >
            {/* Header: Icon squircle + Tiêu đề + Phụ đề + Nút X tròn */}
            <div className="flex items-start justify-between gap-4 pb-5 border-b border-slate-100">
              <div className="flex items-center gap-3.5">
                <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-blue-50 border border-blue-100/80 text-blue-600 shadow-2xs">
                  <ImagePlus className="size-6" />
                </div>
                <div>
                  <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
                    Tạo phản ánh mới
                  </h2>
                  <p className="mt-0.5 text-xs sm:text-sm text-slate-500 font-normal">
                    Vui lòng cung cấp thông tin chi tiết để chúng tôi hỗ trợ bạn nhanh chóng.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={closeDrawer}
                aria-label="Đóng"
                className="flex size-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-400 hover:bg-slate-200 hover:text-slate-600 transition"
              >
                <X className="size-4.5" />
              </button>
            </div>

            {/* Form body */}
            <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-4">
              {/* 1. Loại phản ánh - Dropdown mở trọn vẹn 100% chiều rộng trường */}
              <div className="relative" ref={categoryDropdownRef}>
                <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                  Loại phản ánh <span className="text-red-500">*</span>
                </label>

                {/* Khung bấm chọn hiển thị toàn bộ chiều rộng trường */}
                <button
                  type="button"
                  onClick={() => setCategoryOpen(!categoryOpen)}
                  className={`relative flex w-full items-center justify-between rounded-xl border bg-white py-2.5 pl-2.5 pr-3.5 text-sm transition-all cursor-pointer ${
                    categoryError
                      ? 'border-red-500 ring-2 ring-red-100'
                      : categoryOpen
                        ? 'border-blue-500 ring-2 ring-blue-100 shadow-sm'
                        : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                      <LayoutList className="size-4.5" />
                    </span>
                    <span className={`truncate text-sm ${selectedCategory ? 'font-medium text-slate-900' : 'text-slate-400'}`}>
                      {selectedCategory || '-- Chọn loại --'}
                    </span>
                  </div>

                  <ChevronDown className={`size-4 text-slate-400 transition-transform duration-200 shrink-0 ${categoryOpen ? 'rotate-180 text-blue-600' : ''}`} />
                </button>

                {categoryError && (
                  <p className="text-xs font-semibold text-red-600 mt-1 flex items-center gap-1">
                    <AlertTriangle className="size-3.5" /> {categoryError}
                  </p>
                )}

                {/* Hidden input gửi dữ liệu khi submit form */}
                <input type="hidden" name="category" value={selectedCategory} />

                {/* Menu danh sách mở rộng toàn bộ 100% chiều rộng trường */}
                {categoryOpen && (
                  <div className="absolute left-0 right-0 top-full z-50 mt-1.5 max-h-60 overflow-y-auto rounded-2xl border border-slate-100 bg-white p-1.5 shadow-xl animate-in fade-in zoom-in-95 duration-100">
                    {categories.map(c => {
                      const isSelected = selectedCategory === c;
                      return (
                        <button
                          key={c}
                          type="button"
                          onClick={() => {
                            setSelectedCategory(c);
                            setCategoryOpen(false);
                            if (categoryError) setCategoryError('');
                          }}
                          className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm transition text-left cursor-pointer ${
                            isSelected
                              ? 'bg-blue-50 font-semibold text-blue-600'
                              : 'text-slate-700 hover:bg-slate-50 hover:text-slate-900'
                          }`}
                        >
                          <span>{c}</span>
                          {isSelected && <Check className="size-4 text-blue-600 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* 2. Hàng Tiêu đề & Vị trí */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Tiêu đề */}
                <div>
                  <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                    Tiêu đề <span className="text-red-500">*</span>
                  </label>
                  <div className={`relative flex items-center rounded-xl border ${
                    titleError
                      ? 'border-red-500 ring-2 ring-red-100'
                      : 'border-slate-200 hover:border-slate-300 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100'
                  } bg-white transition-all`}>
                    <div className="pl-2.5 pr-2 flex items-center">
                      <span className="flex size-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                        <Type className="size-4.5" />
                      </span>
                    </div>
                    <input
                      name="title"
                      value={titleInput}
                      onChange={e => {
                        setTitleInput(e.target.value);
                        if (titleError) setTitleError('');
                      }}
                      placeholder="Tóm tắt vấn đề một cách ngắn gọn"
                      className="w-full bg-transparent py-2.5 pr-3 text-sm font-normal text-slate-800 placeholder:text-slate-400 outline-none"
                    />
                  </div>
                  {titleError && (
                    <p className="text-xs font-semibold text-red-600 mt-1 flex items-center gap-1">
                      <AlertTriangle className="size-3.5" /> {titleError}
                    </p>
                  )}
                </div>

                {/* Vị trí */}
                <div>
                  <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                    Vị trí <span className="text-red-500">*</span>
                  </label>
                  <div className={`relative flex items-center rounded-xl border ${
                    locationError
                      ? 'border-red-500 ring-2 ring-red-100'
                      : 'border-slate-200 hover:border-slate-300 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100'
                  } bg-white transition-all`}>
                    <div className="pl-2.5 pr-2 flex items-center">
                      <span className="flex size-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                        <MapPin className="size-4.5" />
                      </span>
                    </div>
                    <input
                      name="location"
                      value={locationInput}
                      onChange={e => {
                        setLocationInput(e.target.value);
                        if (locationError) setLocationError('');
                      }}
                      placeholder="VD: Hành lang tầng 5, tòa A"
                      className="w-full bg-transparent py-2.5 pr-9 text-sm font-normal text-slate-800 placeholder:text-slate-400 outline-none"
                    />
                    <ChevronDown className="pointer-events-none absolute right-3.5 size-4 text-slate-400" />
                  </div>
                  {locationError && (
                    <p className="text-xs font-semibold text-red-600 mt-1 flex items-center gap-1">
                      <AlertTriangle className="size-3.5" /> {locationError}
                    </p>
                  )}
                </div>
              </div>

              {/* 3. Nội dung */}
              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                  Nội dung <span className="text-red-500">*</span>
                </label>
                <div className={`relative rounded-xl border ${
                  contentError
                    ? 'border-red-500 ring-2 ring-red-100'
                    : 'border-slate-200 hover:border-slate-300 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100'
                } bg-white p-3 transition-all`}>
                  <div className="flex items-start gap-2.5">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600 mt-0.5">
                      <MessageSquare className="size-4.5" />
                    </span>
                    <textarea
                      name="content"
                      value={contentInput}
                      onChange={e => {
                        setContentInput(e.target.value.slice(0, 1000));
                        if (contentError) setContentError('');
                      }}
                      placeholder="Mô tả chi tiết sự cố, hiện trạng, thời gian xảy ra..."
                      className="min-h-24 w-full resize-none bg-transparent pt-1 text-sm font-normal text-slate-800 placeholder:text-slate-400 outline-none"
                    />
                  </div>
                  <div className="flex justify-end pt-1">
                    <span className="text-xs text-slate-400 font-mono">{contentInput.length}/1000</span>
                  </div>
                </div>
                {contentError && (
                  <p className="text-xs font-semibold text-red-600 mt-1 flex items-center gap-1">
                    <AlertTriangle className="size-3.5" /> {contentError}
                  </p>
                )}
              </div>

              {/* 4. Hình ảnh (0/5) */}
              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                  Hình ảnh <span className="text-red-500">*</span>{' '}
                  <span className="font-normal text-slate-400">
                    ({selectedImages.length}/{MAX_IMAGES})
                  </span>
                </label>

                <div
                  onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={(e) => { e.preventDefault(); setIsDragging(false); handleFilesDrop(e.dataTransfer.files); }}
                  className={`relative rounded-2xl border-2 border-dashed p-5 sm:p-6 transition-all ${
                    imagesError
                      ? 'border-red-400 bg-red-50/20'
                      : isDragging
                        ? 'border-blue-500 bg-blue-50/50'
                        : 'border-blue-200 bg-white hover:border-blue-300'
                  }`}
                >
                  {/* Icon tải ảnh trung tâm + chữ gợi ý */}
                  <div className="flex flex-col items-center text-center">
                    <div
                      onClick={triggerFileInput}
                      className="flex size-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 cursor-pointer hover:bg-blue-100/80 transition shadow-2xs"
                    >
                      <ImagePlus className="size-7" />
                    </div>

                    <div className="mt-3">
                      <button
                        type="button"
                        onClick={triggerFileInput}
                        disabled={imagesFull}
                        className="text-sm font-semibold text-blue-600 hover:text-blue-700 hover:underline cursor-pointer disabled:cursor-not-allowed"
                      >
                        {imagesFull ? 'Đã đủ 5 ảnh' : 'Bấm để chọn ảnh'}
                      </button>
                      <span className="text-sm text-slate-600"> hoặc kéo thả vào đây</span>
                    </div>

                    <p className="mt-1 text-xs text-slate-400">
                      JPG, PNG, WEBP · tối đa {MAX_IMAGES} ảnh · mỗi ảnh ≤ 5MB
                    </p>
                  </div>

                  {/* 5 ô thumbnail slot */}
                  <div className="mt-5 grid grid-cols-3 gap-2 sm:grid-cols-5 sm:gap-3">
                    {Array.from({ length: MAX_IMAGES }).map((_, i) => {
                      const hasImage = i < imagePreviews.length;
                      if (hasImage) {
                        return (
                          <div
                            key={i}
                            className="relative aspect-square rounded-xl border border-slate-200 overflow-hidden shadow-2xs group bg-slate-50"
                          >
                            <img
                              src={imagePreviews[i]}
                              alt={`Ảnh ${i + 1}`}
                              className="h-full w-full object-cover"
                            />
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                removeImage(i);
                              }}
                              className="absolute top-1 right-1 flex size-5 items-center justify-center rounded-full bg-red-500 text-white shadow-sm hover:bg-red-600 transition"
                              aria-label="Xóa ảnh"
                            >
                              <X className="size-3 stroke-[3]" />
                            </button>
                          </div>
                        );
                      }
                      return (
                        <button
                          key={i}
                          type="button"
                          onClick={triggerFileInput}
                          disabled={imagesFull}
                          className="aspect-square rounded-xl border border-dashed border-slate-200 bg-slate-50/50 hover:bg-blue-50/40 hover:border-blue-300 flex items-center justify-center text-slate-300 hover:text-blue-500 transition cursor-pointer disabled:cursor-not-allowed"
                          title="Thêm ảnh"
                        >
                          <Plus className="size-5" />
                        </button>
                      );
                    })}
                  </div>

                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    accept="image/*"
                    onChange={handleImageSelect}
                    disabled={imagesFull}
                    className="sr-only"
                  />
                </div>
                {imagesError && (
                  <p className="text-xs font-semibold text-red-600 mt-1 flex items-center gap-1">
                    <AlertTriangle className="size-3.5" /> {imagesError}
                  </p>
                )}
              </div>

              {/* 5. Khối lưu ý thông tin */}
              <div className="flex items-center gap-2.5 rounded-xl bg-blue-50/70 border border-blue-100/80 px-4 py-3 text-xs sm:text-sm text-blue-700">
                <Info className="size-4.5 shrink-0 text-blue-600" />
                <p>
                  Phản ánh của bạn sẽ được gửi đến Ban quản lý. Chúng tôi sẽ xử lý và phản hồi trong thời gian sớm nhất.
                </p>
              </div>

              {/* 6. Nút hành động */}
              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={closeDrawer}
                  className="rounded-xl border border-slate-200 bg-white px-6 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors shadow-2xs"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 active:scale-95 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Send className="size-4" />
                  {submitting ? 'Đang gửi...' : 'Gửi phản ánh'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {drawerOpen && drawerMode === 'view' && selectedTicket && (
        <Drawer title={selectedTicket.title} close={closeDrawer} wide>
          <div className="flex flex-col gap-5 text-sm pb-16 sm:pb-8">
            {/* 1. Header meta bar: Code + Status Badge */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2">
                {selectedTicket.code ? (
                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-mono font-semibold text-slate-700 border border-slate-200/70">
                    <span className="text-slate-400">#</span>
                    {selectedTicket.code}
                  </span>
                ) : (
                  <span className="text-xs text-slate-400">Phản ánh cư dân</span>
                )}
              </div>
              <div>{renderStatusBadge2026(selectedTicket.status)}</div>
            </div>

            {/* 2. Process Stepper Progress Bar (Tiến độ xử lý 2026) */}
            {selectedTicket.status !== 4 ? (
              <div className="rounded-2xl border border-slate-100 bg-gradient-to-b from-slate-50/70 to-white p-4 sm:p-4.5 shadow-2xs">
                <div className="flex items-center justify-between mb-2.5">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Tiến độ xử lý sự cố
                  </span>
                  <span className="text-xs font-semibold text-slate-600">
                    {selectedTicket.status === 3
                      ? '✓ Hoàn thành'
                      : selectedTicket.status === 2
                      ? 'Đang thực hiện'
                      : selectedTicket.status === 1
                      ? 'Đã tiếp nhận'
                      : 'Đang chờ tiếp nhận'}
                  </span>
                </div>
                <div className="relative flex items-center justify-between pt-2 pb-1 px-3 sm:px-6">
                  {/* Track line nền */}
                  <div className="absolute left-6 right-6 top-[18px] h-1 -translate-y-1/2 bg-slate-100" />
                  {/* Track line active */}
                  <div
                    className="absolute left-6 top-[18px] h-1 -translate-y-1/2 bg-gradient-to-r from-blue-500 to-emerald-500 transition-all duration-500"
                    style={{
                      width:
                        selectedTicket.status >= 3
                          ? 'calc(100% - 48px)'
                          : selectedTicket.status === 2
                          ? 'calc(66.6% - 32px)'
                          : selectedTicket.status === 1
                          ? 'calc(33.3% - 16px)'
                          : '0%',
                    }}
                  />

                  {[
                    { step: 0, label: 'Gửi yêu cầu' },
                    { step: 1, label: 'Tiếp nhận' },
                    { step: 2, label: 'Xử lý sự cố' },
                    { step: 3, label: 'Hoàn thành' },
                  ].map((s, idx) => {
                    const isDone = selectedTicket.status > s.step || selectedTicket.status === 3;
                    const isCurrent = selectedTicket.status === s.step && selectedTicket.status !== 3;

                    return (
                      <div key={s.step} className="relative z-10 flex flex-col items-center">
                        <div
                          className={`flex size-8 items-center justify-center rounded-full text-xs font-semibold transition-all shadow-xs ${
                            isDone
                              ? 'bg-emerald-500 text-white shadow-emerald-200'
                              : isCurrent
                              ? 'bg-blue-600 text-white ring-4 ring-blue-100 shadow-blue-200'
                              : 'bg-white text-slate-400 border-2 border-slate-200'
                          }`}
                        >
                          {isDone ? <CheckCheck className="size-4" /> : idx + 1}
                        </div>
                        <span
                          className={`mt-1.5 text-center text-[11px] font-medium leading-tight whitespace-nowrap ${
                            isCurrent
                              ? 'font-bold text-blue-600'
                              : isDone
                              ? 'text-slate-700 font-medium'
                              : 'text-slate-400'
                          }`}
                        >
                          {s.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-3 rounded-2xl border border-rose-100 bg-rose-50/50 p-4 text-rose-800">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-rose-100 text-rose-600">
                  <XCircle className="size-5" />
                </div>
                <div className="text-xs leading-relaxed">
                  <p className="font-semibold text-sm text-rose-900">Phản ánh này đã được hủy</p>
                  <p className="text-rose-700 mt-0.5">Yêu cầu đã được đóng và không tiếp tục xử lý.</p>
                </div>
              </div>
            )}

            {/* 3. Bento Grid - Thông tin vị trí, danh mục, thời gian */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Loại phản ánh */}
              <div className="flex items-start gap-3 rounded-2xl border border-slate-100 bg-slate-50/60 p-3.5 transition hover:bg-slate-50">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 border border-blue-100/60 shadow-2xs">
                  {getTicketCategoryIcon(selectedTicket.category || '')}
                </div>
                <div className="min-w-0 flex-1">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Loại phản ánh</span>
                  <p className="mt-0.5 truncate font-semibold text-slate-800 text-sm">{selectedTicket.category || '—'}</p>
                </div>
              </div>

              {/* Vị trí */}
              <div className="flex items-start gap-3 rounded-2xl border border-slate-100 bg-slate-50/60 p-3.5 transition hover:bg-slate-50">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600 border border-rose-100/60 shadow-2xs">
                  <MapPin className="size-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Vị trí</span>
                  <p className="mt-0.5 font-semibold text-slate-800 text-sm leading-snug" title={selectedTicket.location}>
                    {selectedTicket.location || '—'}
                  </p>
                </div>
              </div>

              {/* Ngày tạo */}
              <div className="flex items-start gap-3 rounded-2xl border border-slate-100 bg-slate-50/60 p-3.5 transition hover:bg-slate-50">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100/60 shadow-2xs">
                  <Clock className="size-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Thời gian tạo</span>
                  <p className="mt-0.5 font-semibold text-slate-800 text-sm">{formatDateTime(selectedTicket.createdAt)}</p>
                </div>
              </div>

              {/* Căn hộ / Thời gian cập nhật */}
              <div className="flex items-start gap-3 rounded-2xl border border-slate-100 bg-slate-50/60 p-3.5 transition hover:bg-slate-50">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-100/60 shadow-2xs">
                  {selectedTicket.residentApartment ? <Home className="size-4" /> : <Calendar className="size-4" />}
                </div>
                <div className="min-w-0 flex-1">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    {selectedTicket.residentApartment ? 'Căn hộ phản ánh' : 'Cập nhật lần cuối'}
                  </span>
                  <p className="mt-0.5 font-semibold text-slate-800 text-sm truncate">
                    {selectedTicket.residentApartment ? `Căn hộ ${selectedTicket.residentApartment}` : formatDateTime(selectedTicket.updatedAt || selectedTicket.createdAt)}
                  </p>
                </div>
              </div>
            </div>

            {/* 4. Nội dung phản ánh */}
            {selectedTicket.content && (
              <div className="rounded-2xl border border-slate-200/80 bg-slate-50/40 p-4 sm:p-5">
                <div className="flex items-center gap-2 mb-2.5 text-slate-500">
                  <FileText className="size-4 text-slate-400" />
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Nội dung chi tiết
                  </span>
                </div>
                <p className="whitespace-pre-wrap text-[14.5px] leading-relaxed text-slate-800 font-normal select-text">
                  {selectedTicket.content}
                </p>
              </div>
            )}

            {/* 5. Hình ảnh đính kèm (Interactive Gallery) */}
            {selectedTicket.images && selectedTicket.images.length > 0 && (
              <div className="flex flex-col gap-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Sparkles className="size-4 text-blue-500" />
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Hình ảnh đính kèm
                    </span>
                  </div>
                  <span className="text-xs font-medium text-slate-500 bg-slate-100 px-2.5 py-0.5 rounded-full">
                    {selectedTicket.images.length} ảnh
                  </span>
                </div>

                <div
                  className={`grid gap-3 ${
                    selectedTicket.images.length === 1
                      ? 'grid-cols-1'
                      : selectedTicket.images.length === 2
                      ? 'grid-cols-2'
                      : 'grid-cols-2 sm:grid-cols-3'
                  }`}
                >
                  {selectedTicket.images.map((img, idx) => (
                    <div
                      key={img.id || idx}
                      onClick={() => setLightboxIndex(idx)}
                      className="group relative cursor-pointer overflow-hidden rounded-2xl border border-slate-200/80 bg-slate-100 shadow-2xs transition hover:shadow-md"
                    >
                      <img
                        src={img.url}
                        alt={img.name || `Hình ảnh ${idx + 1}`}
                        className={`w-full object-cover transition duration-300 group-hover:scale-105 ${
                          selectedTicket.images.length === 1 ? 'max-h-72 min-h-48' : 'aspect-square'
                        }`}
                      />
                      <div className="absolute inset-0 bg-slate-900/0 transition-colors group-hover:bg-slate-900/30 flex items-center justify-center">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-xs font-semibold text-slate-700 opacity-0 backdrop-blur-xs transition group-hover:opacity-100 shadow-md">
                          <Maximize2 className="size-3.5" /> Phóng to
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 6. Lịch sử & Phản hồi từ BQL (nếu có statusHistory) */}
            {selectedTicket.statusHistory && selectedTicket.statusHistory.length > 0 && (
              <div className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 sm:p-5">
                <div className="flex items-center gap-2 mb-3.5">
                  <ShieldCheck className="size-4 text-emerald-600" />
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Lịch sử xử lý từ Ban Quản Lý
                  </span>
                </div>
                <div className="space-y-3.5">
                  {selectedTicket.statusHistory.map((h, i) => (
                    <div key={i} className="relative flex gap-3 pb-3 last:pb-0 border-b last:border-0 border-slate-200/60">
                      <div className="flex size-7 shrink-0 items-center justify-center rounded-full bg-blue-100 text-blue-700 font-bold text-xs mt-0.5 shadow-2xs">
                        {i + 1}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-slate-800">{getStatusLabel(h.status)}</span>
                          <span className="text-[11px] text-slate-400 font-medium">{formatDateTime(h.date)}</span>
                        </div>
                        {h.person && <p className="text-xs text-slate-500 mt-0.5">Người xử lý: <span className="font-medium text-slate-700">{h.person}</span></p>}
                        {h.note && (
                          <div className="mt-2 rounded-xl bg-white border border-slate-200/80 p-3 text-xs text-slate-700 leading-relaxed shadow-2xs">
                            <span className="font-semibold text-slate-500 block mb-0.5 text-[11px] uppercase tracking-wider">Ghi chú phản hồi:</span>
                            "{h.note}"
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 7. Footer Action bar */}
            <div className="flex items-center justify-between gap-3 pt-3 border-t border-slate-100">
              {canCancelTicket(selectedTicket.status) ? (
                <button
                  type="button"
                  onClick={() => {
                    handleCancelTicket(selectedTicket.id);
                    closeDrawer();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-white px-4 py-2.5 text-xs font-semibold text-red-600 shadow-2xs transition hover:bg-red-50 hover:border-red-300"
                >
                  <Trash2 className="size-3.5" /> Hủy phản ánh
                </button>
              ) : <div />}

              <button
                type="button"
                onClick={closeDrawer}
                className="inline-flex items-center justify-center rounded-xl bg-slate-900 px-6 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-slate-800"
              >
                Đóng
              </button>
            </div>
          </div>
        </Drawer>
      )}

      {/* Lightbox Modal phóng to ảnh */}
      {lightboxIndex !== null && selectedTicket && selectedTicket.images && selectedTicket.images[lightboxIndex] && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 backdrop-blur-md p-4"
          onClick={() => setLightboxIndex(null)}
        >
          <div className="relative max-h-full max-w-4xl w-full flex flex-col items-center justify-center" onClick={e => e.stopPropagation()}>
            <div className="absolute -top-12 left-0 right-0 flex items-center justify-between px-2 text-white/90">
              <span className="text-sm font-semibold tracking-wide">
                Ảnh {lightboxIndex + 1} / {selectedTicket.images.length}
              </span>
              <button
                type="button"
                onClick={() => setLightboxIndex(null)}
                className="rounded-full bg-white/10 p-2 text-white hover:bg-white/25 transition backdrop-blur-xs"
                title="Đóng (Esc)"
              >
                <X className="size-5" />
              </button>
            </div>

            <img
              src={selectedTicket.images[lightboxIndex].url}
              alt="Hình ảnh phóng to"
              className="max-h-[80vh] w-auto max-w-full rounded-2xl object-contain shadow-2xl ring-1 ring-white/10"
            />

            {selectedTicket.images.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setLightboxIndex(prev => (prev !== null && prev > 0 ? prev - 1 : selectedTicket.images.length - 1));
                  }}
                  className="absolute left-2 sm:-left-14 top-1/2 -translate-y-1/2 rounded-full bg-white/20 hover:bg-white/40 p-3 text-white backdrop-blur-md transition shadow-lg"
                  title="Ảnh trước (Mũi tên trái)"
                >
                  <ChevronLeft className="size-6" />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setLightboxIndex(prev => (prev !== null && prev < selectedTicket.images.length - 1 ? prev + 1 : 0));
                  }}
                  className="absolute right-2 sm:-right-14 top-1/2 -translate-y-1/2 rounded-full bg-white/20 hover:bg-white/40 p-3 text-white backdrop-blur-md transition shadow-lg"
                  title="Ảnh kế tiếp (Mũi tên phải)"
                >
                  <ChevronRight className="size-6" />
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function buildTransferMemo(chiTiet: any, hoVaTen?: string) {
  const cleanStr = (s: string) =>
    s
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D')
      .replace(/[^a-zA-Z0-9\s]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .toUpperCase();

  const canHo = cleanStr(chiTiet.maCanHo || '').replace(/\s+/g, '');

  // Rút gọn tên: lấy tối đa 2 từ cuối (tên + đệm cuối)
  const tenNguoiRaw = hoVaTen ? cleanStr(hoVaTen) : '';
  const tenNguoi = tenNguoiRaw.split(' ').slice(-2).join(' '); // VD: "NGUYEN PHUOC THINH" → "PHUOC THINH"

  // Lấy danh sách tên loại phí duy nhất (loại bỏ trùng khi có nhiều xe)
  const uniqueTenPhis = Array.from(
    new Set((chiTiet.chiTiet || []).map((ct: any) => cleanStr(ct.tenPhi || '')).filter(Boolean))
  ) as string[];

  let loaiPhiStr = '';
  if (uniqueTenPhis.length === 1) {
    // Chỉ có 1 loại phí (dù có nhiều xe / nhiều dòng) -> Lấy đúng tên loại phí đó
    loaiPhiStr = uniqueTenPhis[0].split(' ').slice(0, 3).join(' ');
  } else if (uniqueTenPhis.length > 1) {
    // Nếu có cả điện & nước -> DIEN NUOC; nếu có phí gửi xe -> ưu tiên PHI GUI XE
    const hasDien = uniqueTenPhis.some(p => p.includes('DIEN'));
    const hasNuoc = uniqueTenPhis.some(p => p.includes('NUOC'));
    const phiGuiXe = uniqueTenPhis.find(p => p.includes('GUI XE') || p.includes('XE'));
    if (hasDien && hasNuoc) {
      loaiPhiStr = 'DIEN NUOC';
    } else if (phiGuiXe) {
      loaiPhiStr = phiGuiXe.split(' ').slice(0, 3).join(' ');
    } else {
      loaiPhiStr = uniqueTenPhis[0].split(' ').slice(0, 3).join(' ');
    }
  } else {
    loaiPhiStr = 'PHI GUI XE';
  }

  const thangNam = `T${chiTiet.thang}.${chiTiet.nam}`;

  // Thứ tự: Căn hộ + 2 chữ cuối tên + Loại phí (tối đa 3 từ) + Tháng.Năm
  // Ghép từng phần, đảm bảo thangNam luôn hiện đủ trong 40 ký tự
  const prefix = [canHo, tenNguoi, loaiPhiStr].filter(Boolean).join(' ');
  const suffix = thangNam;
  const full = `${prefix} ${suffix}`.trim();
  // Nếu vượt 40: cắt prefix để suffix luôn còn chỗ
  if (full.length <= 40) return full;
  const maxPrefix = 40 - suffix.length - 1;
  return `${prefix.substring(0, maxPrefix).trimEnd()} ${suffix}`;
}

function BillsPage() {
  const { data: profile } = useThongTinCaNhan();
  const isThanhVien = (profile?.danhSachCanHo || []).length > 0 && !(profile?.danhSachCanHo || []).some(
    c => c.loaiQuanHe === 0 || c.loaiQuanHe === 1 || c.tenLoaiQuanHe === 'Chủ hộ' || c.tenLoaiQuanHe === 'Người thuê' || c.laNguoiDaiDien
  );

  const now = new Date();
  const [thang, setThang] = useState(now.getMonth() + 1);
  const [nam, setNam] = useState(now.getFullYear());
  const [danhSach, setDanhSach] = useState<any[]>([]);
  const [overdueAll, setOverdueAll] = useState<any[]>([]);
  const [showOverdueModal, setShowOverdueModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [chiTiet, setChiTiet] = useState<any | null>(null);
  const [loadingChiTiet, setLoadingChiTiet] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const handleCopy = (text: string, field: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const statusColor = (s: number) => {
    if (s === 3) return 'green';
    if (s === 4) return 'red';
    if (s === 1) return 'blue';
    return 'slate';
  };

  const fmtDate = (s?: string) => {
    if (!s) return '—';
    const d = new Date(s);
    return `${String(d.getDate()).padStart(2,'0')}/${String(d.getMonth()+1).padStart(2,'0')}/${d.getFullYear()}`;
  };

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [res, allRes] = await Promise.all([
        fetchHoaDonCuDan(thang, nam),
        fetchHoaDonCuDan(),
      ]);
      setDanhSach(res.data ?? []);
      const allItems: any[] = allRes.data ?? [];
      const overdueItems = allItems
        .filter(b => getOverdueDays(b.hanThanhToan, b.trangThai, b.conLai) > 0 || b.trangThai === 4)
        .sort((a, b) => getOverdueDays(b.hanThanhToan, b.trangThai, b.conLai) - getOverdueDays(a.hanThanhToan, a.trangThai, a.conLai));
      setOverdueAll(overdueItems);
    } catch {
      setDanhSach([]);
      setOverdueAll([]);
    } finally {
      setLoading(false);
    }
  }, [thang, nam]);

  useEffect(() => { load(); }, [load]);

  const xemChiTiet = async (id: number) => {
    setLoadingChiTiet(true);
    try {
      const res = await fetchChiTietHoaDonCuDan(id);
      setChiTiet(res.data);
    } catch {
      /* ignore */
    } finally {
      setLoadingChiTiet(false);
    }
  };

  // Nếu chỉ là Thành viên thì không hiển thị các đơn thanh toán của căn hộ
  const danhSachHienThi = isThanhVien ? [] : danhSach;

  const tongTien = danhSachHienThi.reduce((s, b) => s + b.tongTien, 0);
  const daThu = danhSachHienThi.reduce((s, b) => s + b.soTienDaTra, 0);
  const conLai = tongTien - daThu;
  const tongQuaHan = overdueAll.reduce((s, b) => s + (b.conLai ?? 0), 0);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-5 no-print">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Hóa đơn & Thanh toán</h1>
          <p className="mt-1 text-sm text-slate-500">Xem các hóa đơn phí dịch vụ của căn hộ</p>
        </div>
        {/* Filter */}
        <div className="flex items-center gap-2">
          <select
            className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm"
            value={thang}
            onChange={e => setThang(Number(e.target.value))}
          >
            {Array.from({length:12},(_,i)=>i+1).map(m=>(
              <option key={m} value={m}>Tháng {m}</option>
            ))}
          </select>
          <select
            className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm"
            value={nam}
            onChange={e => setNam(Number(e.target.value))}
          >
            {[2024,2025,2026,2027].map(y=>(
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Stats */}
      {danhSachHienThi.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="rounded-xl bg-slate-50 p-4 text-center">
            <p className="text-xs text-slate-500 mb-1">Tổng phát sinh</p>
            <p className="text-lg font-bold text-slate-900">{formatMoney(tongTien)}</p>
          </div>
          <div className="rounded-xl bg-emerald-50 p-4 text-center">
            <p className="text-xs text-slate-500 mb-1">Đã thanh toán</p>
            <p className="text-lg font-bold text-emerald-700">{formatMoney(daThu)}</p>
          </div>
          <div className="rounded-xl bg-amber-50 p-4 text-center">
            <p className="text-xs text-slate-500 mb-1">Còn lại</p>
            <p className="text-lg font-bold text-amber-700">{formatMoney(conLai)}</p>
          </div>
        </div>
      )}

      {/* Nhắc nhở thanh toán khi có hóa đơn quá hạn */}
      {!isThanhVien && overdueAll.length > 0 && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50/90 p-4 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-rose-600 text-white">
                <AlertTriangle className="size-4.5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-rose-900">
                  Nhắc nhở thanh toán: Bạn có {overdueAll.length} hóa đơn đã quá hạn!
                </p>
                <p className="mt-0.5 text-xs text-rose-700">
                  Tổng tiền còn nợ quá hạn: <b>{formatMoney(tongQuaHan)}</b> · Vui lòng kiểm tra và thanh toán sớm để tránh ảnh hưởng đến dịch vụ căn hộ.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowOverdueModal(true)}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-rose-700 active:scale-95 cursor-pointer"
            >
              <Eye className="size-4 shrink-0" />
              Xem hóa đơn hết hạn ({overdueAll.length})
            </button>
          </div>
        </div>
      )}

      {/* List */}
      {loading ? (
        <div className="flex justify-center py-10 text-slate-400 text-sm">Đang tải...</div>
      ) : danhSachHienThi.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-slate-500 shadow-xs">
          <p className="text-4xl mb-3">📋</p>
          <p className="font-semibold text-slate-800 text-base">Không có đơn thanh toán nào</p>
          {profile && (profile.danhSachCanHo || []).length === 0 ? (
            <p className="mt-2 text-xs text-amber-700 max-w-md mx-auto leading-relaxed">
              Tài khoản của bạn hiện chưa được gắn vào căn hộ nào. Vui lòng liên hệ Ban Quản Lý để cập nhật thông tin căn hộ.
            </p>
          ) : isThanhVien ? (
            <p className="mt-2 text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
              Tài khoản của bạn là <b>Thành viên</b> trong căn hộ. Các đơn thanh toán và nghĩa vụ tài chính do <b>Chủ hộ</b> hoặc <b>Người đại diện</b> căn hộ quản lý.
            </p>
          ) : (
            <p className="mt-1 text-xs text-slate-400">Không có hóa đơn phát sinh trong tháng {thang}/{nam}</p>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {danhSachHienThi.map(b => {
            const overdueDays = getOverdueDays(b.hanThanhToan, b.trangThai, b.conLai);
            const isQuaHan = b.trangThai === 4 || overdueDays > 0;
            return (
            <div
              key={b.id}
              className={`rounded-xl border p-4 shadow-sm ${
                isQuaHan ? 'border-rose-300 bg-rose-50/40' : 'bg-white'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <h3 className="font-semibold text-slate-900">{b.soHoaDon}</h3>
                    <Badge t={isQuaHan ? 'red' : statusColor(b.trangThai)}>
                      {isQuaHan ? 'Quá hạn' : b.tenTrangThai}
                    </Badge>
                  </div>
                  <p className="text-sm text-slate-500">
                    Căn hộ <b>{b.maCanHo}</b> · Tháng {b.thang}/{b.nam}
                    {b.hanThanhToan && (
                      <span className={isQuaHan ? 'text-rose-600 font-semibold' : ''}>
                        {` · Hạn: ${fmtDate(b.hanThanhToan)}`}
                      </span>
                    )}
                  </p>
                  {b.conLai > 0 && (
                    <p className={`text-xs mt-1 font-medium ${isQuaHan ? 'text-rose-700' : 'text-amber-600'}`}>
                      Còn cần thanh toán: {formatMoney(b.conLai)}
                    </p>
                  )}
                  {isQuaHan && b.conLai > 0 && (
                    <p className="mt-1.5 inline-flex items-center gap-1.5 rounded-lg bg-rose-100/80 px-2.5 py-1 text-xs font-semibold text-rose-800">
                      <AlertTriangle className="size-3.5 shrink-0 text-rose-600" />
                      {overdueDays > 0
                        ? `Đã quá hạn ${overdueDays} ngày — Vui lòng thanh toán sớm để tránh gián đoạn dịch vụ`
                        : 'Hóa đơn đã quá hạn — Vui lòng thanh toán sớm'}
                    </p>
                  )}
                </div>
                <div className="flex sm:block items-center justify-between gap-3 sm:text-right shrink-0 border-t sm:border-t-0 border-slate-100 pt-2.5 sm:pt-0">
                  <p className="text-lg sm:text-xl font-bold text-slate-900">{formatMoney(b.tongTien)}</p>
                  <button
                    onClick={() => xemChiTiet(b.id)}
                    className={`sm:mt-2 text-xs font-semibold underline underline-offset-2 cursor-pointer ${
                      isQuaHan ? 'text-rose-600 hover:text-rose-700' : 'text-orange-500 hover:text-orange-600'
                    }`}
                  >
                    {isQuaHan ? 'Thanh toán ngay →' : 'Xem chi tiết →'}
                  </button>
                </div>
              </div>
            </div>
            );
          })}
        </div>
      )}
      </div>

      {/* Modal danh sách hóa đơn quá hạn xếp dọc */}
      {showOverdueModal && !isThanhVien && overdueAll.length > 0 && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-3 sm:p-4 no-print"
          onClick={() => setShowOverdueModal(false)}
        >
          <div
            className="flex max-h-[85vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 border-b border-rose-100 bg-rose-50/70 px-5 py-4">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-rose-600 text-white">
                  <AlertTriangle className="size-4.5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm sm:text-base font-bold text-slate-900 truncate">
                    Hóa đơn đã quá hạn ({overdueAll.length})
                  </h3>
                  <p className="text-xs text-rose-700">
                    Tổng tiền còn nợ quá hạn: <b>{formatMoney(tongQuaHan)}</b>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowOverdueModal(false)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-white transition shrink-0"
                aria-label="Đóng"
              >
                <X className="size-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-slate-100 px-4 sm:px-5">
              {overdueAll.map((ob) => {
                const days = getOverdueDays(ob.hanThanhToan, ob.trangThai, ob.conLai);
                return (
                  <div
                    key={ob.id}
                    className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-sm font-bold text-slate-900">{ob.soHoaDon}</span>
                        <Badge t="red">Quá hạn{days > 0 ? ` · trễ ${days} ngày` : ''}</Badge>
                      </div>
                      <p className="text-xs text-slate-500">
                        Căn hộ <b>{ob.maCanHo}</b> · Kỳ tháng {ob.thang}/{ob.nam}
                        {ob.hanThanhToan && (
                          <span className="text-rose-600 font-medium"> · Hạn: {fmtDate(ob.hanThanhToan)}</span>
                        )}
                      </p>
                    </div>
                    <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                      <span className="text-sm sm:text-base font-bold text-rose-700 tabular-nums">
                        {formatMoney(ob.conLai)}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setShowOverdueModal(false);
                          xemChiTiet(ob.id);
                        }}
                        className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 transition cursor-pointer"
                      >
                        Thanh toán ngay →
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-end border-t border-slate-100 bg-slate-50 px-5 py-3">
              <button
                type="button"
                onClick={() => setShowOverdueModal(false)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 transition cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal chi tiết đồng bộ giao diện biên lai với Admin */}
      {(chiTiet || loadingChiTiet) && (
        <Suspense fallback={null}>
          <HoaDonReceiptModal
            hd={chiTiet}
            loading={loadingChiTiet}
            onClose={() => setChiTiet(null)}
            extraContent={
              chiTiet && chiTiet.conLai > 0 ? (() => {
                const currentUserName = localStorage.getItem('hoVaTen') || '';
                const noiDungCK = buildTransferMemo(chiTiet, currentUserName);
                return (
                  <div className="rounded-2xl border border-blue-200 bg-gradient-to-br from-blue-50/70 via-sky-50/40 to-white p-4 sm:p-5 shadow-sm">
                    <div className="flex items-center gap-2 mb-3.5">
                      <div className="flex size-8 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm">
                        <QrCode className="size-4" />
                      </div>
                    <div>
                      <h4 className="font-bold text-slate-800 text-sm">Thanh toán chuyển khoản qua VietQR</h4>
                      <p className="text-xs text-slate-500">Mở ứng dụng ngân hàng hoặc ví điện tử bất kỳ để quét mã</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
                    {/* Ảnh VietQR */}
                    <div className="flex flex-col items-center justify-center p-3 rounded-2xl bg-white border border-slate-200 shadow-sm">
                      <img
                        src={`https://img.vietqr.io/image/vietcombank-9775818849-compact2.png?amount=${Math.round(chiTiet.conLai)}&addInfo=${encodeURIComponent(noiDungCK)}&accountName=PHAM%20NGOC%20ANH%20KHOI`}
                        alt="VietQR Payment"
                        className="w-full max-w-[230px] rounded-xl"
                        loading="lazy"
                      />
                      <p className="text-[11px] text-slate-500 mt-2 text-center font-medium">
                        📱 Quét mã để tự điền số tiền &amp; nội dung
                      </p>
                    </div>

                    {/* Thông tin chuyển khoản chi tiết */}
                    <div className="flex flex-col gap-2 text-xs">
                      <div className="flex items-center justify-between p-2.5 rounded-xl bg-white border border-slate-100 shadow-2xs">
                        <span className="text-slate-500">Ngân hàng:</span>
                        <span className="font-bold text-emerald-700">Vietcombank (VCB)</span>
                      </div>

                      <div className="flex items-center justify-between p-2.5 rounded-xl bg-white border border-slate-100 shadow-2xs">
                        <span className="text-slate-500">Số tài khoản:</span>
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono font-bold text-slate-900 text-sm">9775818849</span>
                          <button
                            type="button"
                            onClick={() => handleCopy('9775818849', 'stk')}
                            className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[11px] text-blue-600 hover:bg-blue-50 rounded transition"
                            title="Sao chép số tài khoản"
                          >
                            {copiedField === 'stk' ? (
                              <span className="text-emerald-600 font-semibold flex items-center gap-0.5"><Check className="size-3" /> Đã chép</span>
                            ) : (
                              <Copy className="size-3" />
                            )}
                          </button>
                        </div>
                      </div>

                      <div className="flex items-center justify-between p-2.5 rounded-xl bg-white border border-slate-100 shadow-2xs">
                        <span className="text-slate-500">Chủ tài khoản:</span>
                        <span className="font-bold text-slate-800">PHẠM NGỌC ANH KHÔI</span>
                      </div>

                      <div className="flex items-center justify-between p-2.5 rounded-xl bg-white border border-slate-100 shadow-2xs">
                        <span className="text-slate-500">Số tiền:</span>
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-blue-700 text-sm">{formatMoney(chiTiet.conLai)}</span>
                          <button
                            type="button"
                            onClick={() => handleCopy(String(Math.round(chiTiet.conLai)), 'tien')}
                            className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[11px] text-blue-600 hover:bg-blue-50 rounded transition"
                            title="Sao chép số tiền"
                          >
                            {copiedField === 'tien' ? (
                              <span className="text-emerald-600 font-semibold flex items-center gap-0.5"><Check className="size-3" /> Đã chép</span>
                            ) : (
                              <Copy className="size-3" />
                            )}
                          </button>
                        </div>
                      </div>

                      <div className="flex items-center justify-between p-2.5 rounded-xl bg-blue-100/70 border border-blue-200 shadow-2xs">
                        <span className="text-blue-900 font-semibold shrink-0">Nội dung CK:</span>
                        <div className="flex items-center gap-1.5 overflow-hidden">
                          <span className="font-mono font-bold text-blue-900 text-xs truncate" title={noiDungCK}>{noiDungCK}</span>
                          <button
                            type="button"
                            onClick={() => handleCopy(noiDungCK, 'noidung')}
                            className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[11px] text-blue-700 hover:bg-blue-200 rounded transition shrink-0"
                            title="Sao chép nội dung chuyển khoản"
                          >
                            {copiedField === 'noidung' ? (
                              <span className="text-emerald-700 font-semibold flex items-center gap-0.5"><Check className="size-3" /> Đã chép</span>
                            ) : (
                              <Copy className="size-3" />
                            )}
                          </button>
                        </div>
                      </div>

                      <p className="text-[11px] text-slate-500 mt-1 italic leading-relaxed">
                        💡 Nội dung chuyển khoản tự động gồm: <b>Căn hộ</b>, <b>Tên cư dân</b>, <b>Loại phí</b> và <b>Tháng/Năm</b> để BQL đối soát gạch nợ chính xác.
                      </p>
                    </div>
                  </div>
                </div>
              );
            })() : null
          }
          />
        </Suspense>
      )}
    </div>
  );
}

function getVehicleIcon(tenLoai?: string) {
  const lower = (tenLoai || '').toLowerCase().trim();
  if (lower.includes('ô tô') || lower.includes('oto') || lower.includes('hơi') || lower.includes('car')) return Car;
  if (lower.includes('máy') || lower.includes('may') || lower.includes('motor') || lower.includes('moto')) return Motorbike;
  if (lower.includes('đạp') || lower.includes('dap') || lower.includes('bicycle')) return Bike;
  if (lower.includes('điện') || lower.includes('dien')) return Zap;
  return Car;
}

function ParkingPage({ toast }: { toast: (t: Toast) => void }) {
  const [tab, setTab] = useState<'Xe của tôi' | 'Đơn đăng ký'>('Xe của tôi');
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Dữ liệu API
  const [xeList, setXeList] = useState<PhuongTienItem[]>([]);
  const [donList, setDonList] = useState<DonDangKyGuiXe[]>([]);
  const [loaiXeList, setLoaiXeList] = useState<LoaiPhuongTien[]>([]);
  const [khuVucList, setKhuVucList] = useState<KhuVucGuiXe[]>([]);

  // Lấy danh sách căn hộ của cư dân
  const { data: profile } = useThongTinCaNhan();
  const danhSachCanHo = profile?.danhSachCanHo || [];

  // Form đăng ký
  const [idCanHo, setIdCanHo] = useState<number | ''>('');
  const [idLoaiXe, setIdLoaiXe] = useState<number | ''>('');
  const [plate, setPlate] = useState('');
  const [brand, setBrand] = useState('');
  const [color, setColor] = useState('');
  const [tepMinhChung, setTepMinhChung] = useState<File | null>(null);
  const [anhXe, setAnhXe] = useState<File | null>(null);
  const [selectedKhuVuc, setSelectedKhuVuc] = useState<number | ''>('');
  const [khuVucError, setKhuVucError] = useState('');
  const [plateError, setPlateError] = useState('');
  const [canHoError, setCanHoError] = useState('');
  const [loaiXeError, setLoaiXeError] = useState('');
  const [brandError, setBrandError] = useState('');
  const [colorError, setColorError] = useState('');
  const [anhXeError, setAnhXeError] = useState('');
  const [tepMinhChungError, setTepMinhChungError] = useState('');
  const [previewFile, setPreviewFile] = useState<{ url: string; title: string } | null>(null);

  // Tự động chọn căn hộ đầu tiên khi nạp xong profile
  useEffect(() => {
    if (danhSachCanHo.length > 0 && !idCanHo) {
      setIdCanHo(danhSachCanHo[0].idCanHo);
    }
  }, [danhSachCanHo, idCanHo]);

  // Load danh sách phương tiện, đơn và danh mục loại xe
  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [resXe, resDon, resLoai] = await Promise.all([
        parkingService.getPhuongTienCuaToi(),
        parkingService.getDonCuaToi(),
        parkingService.getLoaiPhuongTien(),
      ]);
      if (resXe.success && resXe.data) setXeList(resXe.data);
      if (resDon.success && resDon.data) setDonList(resDon.data);
      if (resLoai.success && resLoai.data) {
        setLoaiXeList(resLoai.data);
        if (resLoai.data.length > 0 && !idLoaiXe) {
          setIdLoaiXe(resLoai.data[0].id);
        }
      }
    } catch {
      toast({ message: 'Lỗi nạp dữ liệu phương tiện', type: 'error' });
    } finally {
      setLoading(false);
    }
  }, [toast, idLoaiXe]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Khi chọn hoặc đổi loại xe, nạp các khu vực gửi xe còn chỗ tương ứng
  useEffect(() => {
    if (idLoaiXe) {
      parkingService.getKhuVucConCho(Number(idLoaiXe)).then(res => {
        if (res.success && res.data) {
          setKhuVucList(res.data);
          // Tự động chọn nếu chỉ có duy nhất 1 khu vực còn chỗ
          if (res.data.length === 1 && res.data[0].soChoTrong > 0) {
            setSelectedKhuVuc(res.data[0].id);
            setKhuVucError('');
          }
        }
      });
    } else {
      parkingService.getKhuVucConCho().then(res => {
        if (res.success && res.data) {
          setKhuVucList(res.data);
          if (res.data.length === 1 && res.data[0].soChoTrong > 0) {
            setSelectedKhuVuc(res.data[0].id);
            setKhuVucError('');
          }
        }
      });
    }
    // Khi đổi loại xe, reset khu vực và hãng xe đã chọn
    setSelectedKhuVuc('');
    setKhuVucError('');
    setBrand('');
  }, [idLoaiXe]);

  // Lấy thông tin loại xe đang chọn và danh sách hãng xe tương ứng
  const selectedLoaiXe = useMemo(() => loaiXeList.find(l => l.id === idLoaiXe), [loaiXeList, idLoaiXe]);
  const hangXeOptions = useMemo(() => getHangXeByLoai(selectedLoaiXe?.tenLoai), [selectedLoaiXe]);

  // Thống kê tổng quan
  const activeVehicles = useMemo(() => xeList.filter(x => x.trangThai === 1), [xeList]);
  const pendingRequests = useMemo(() => donList.filter(d => d.trangThai === 0), [donList]);
  const totalMonthlyFee = useMemo(() => xeList.reduce((acc, cur) => acc + (cur.phiHangThang || 0), 0), [xeList]);

  const clearFormErrors = () => {
    setCanHoError('');
    setLoaiXeError('');
    setKhuVucError('');
    setPlateError('');
    setBrandError('');
    setColorError('');
    setAnhXeError('');
    setTepMinhChungError('');
  };

  const submit = async () => {
    let hasError = false;
    const missingFields: string[] = [];

    if (!idCanHo) {
      setCanHoError('Vui lòng chọn căn hộ cư trú');
      missingFields.push('Căn hộ cư trú');
      hasError = true;
    } else {
      setCanHoError('');
    }

    if (!idLoaiXe) {
      setLoaiXeError('Vui lòng chọn loại phương tiện');
      missingFields.push('Loại phương tiện');
      hasError = true;
    } else {
      setLoaiXeError('');
    }

    if (!selectedKhuVuc) {
      setKhuVucError('Vui lòng chọn khu vực gửi xe');
      missingFields.push('Khu vực gửi xe');
      hasError = true;
    } else {
      setKhuVucError('');
    }

    if (!plate.trim()) {
      setPlateError('Vui lòng nhập biển số xe');
      missingFields.push('Biển số xe');
      hasError = true;
    } else {
      setPlateError('');
    }

    if (!brand.trim()) {
      setBrandError('Vui lòng chọn hoặc nhập hãng xe');
      missingFields.push('Hãng xe');
      hasError = true;
    } else {
      setBrandError('');
    }

    if (!color.trim()) {
      setColorError('Vui lòng nhập màu sắc xe');
      missingFields.push('Màu sắc xe');
      hasError = true;
    } else {
      setColorError('');
    }

    if (!anhXe) {
      setAnhXeError('Vui lòng tải lên ảnh xe thực tế');
      missingFields.push('Ảnh xe thực tế');
      hasError = true;
    } else {
      setAnhXeError('');
    }

    if (!tepMinhChung) {
      setTepMinhChungError('Vui lòng tải lên giấy tờ minh chứng (Cà vẹt hoặc PDF)');
      missingFields.push('Giấy tờ minh chứng');
      hasError = true;
    } else {
      setTepMinhChungError('');
    }

    if (hasError) {
      if (missingFields.length === 1) {
        toast({ message: `Vui lòng bổ sung: ${missingFields[0]}`, type: 'error' });
      } else {
        toast({ message: 'Vui lòng điền và chọn đầy đủ tất cả các trường bắt buộc (*)', type: 'error' });
      }
      return;
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('idCanHo', String(idCanHo));
      fd.append('idLoaiPhuongTien', String(idLoaiXe));
      fd.append('idKhuVuc', String(selectedKhuVuc));
      fd.append('bienSo', plate.trim().toUpperCase());
      fd.append('hangXe', brand.trim());
      fd.append('mauXe', color.trim());
      fd.append('anhXe', anhXe!);
      fd.append('tepMinhChung', tepMinhChung!);

      const res = await parkingService.guiDonDangKy(fd);
      if (res.success) {
        toast({ message: 'Đã gửi đơn, vui lòng chờ Ban quản lý xét duyệt', type: 'success' });
        setOpen(false);
        setPlate('');
        setBrand('');
        setColor('');
        setAnhXe(null);
        setTepMinhChung(null);
        setSelectedKhuVuc('');
        clearFormErrors();
        setTab('Đơn đăng ký');
        loadData();
      } else {
        toast({ message: res.message || 'Lỗi khi gửi đơn', type: 'error' });
      }
    } catch {
      toast({ message: 'Lỗi kết nối máy chủ', type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleHuyDon = async (id: number) => {
    const ok = await confirmDialog({
      title: 'Hủy đơn đăng ký gửi xe?',
      html: 'Bạn có chắc chắn muốn hủy đơn đăng ký gửi xe này?',
      confirmText: 'Hủy đơn',
      danger: true,
    });
    if (!ok) return;

    const res = await parkingService.huyDon(id);
    if (res.success) {
      toast({ message: 'Đã hủy đơn đăng ký gửi xe thành công', type: 'success' });
      loadData();
    } else {
      toast({ message: res.message || 'Lỗi khi hủy đơn', type: 'error' });
    }
  };

  return (
    <div className="flex flex-col gap-6 sm:gap-8 pb-12">
      {/* 1. HEADER SECTION ĐỒNG BỘ 100% VỚI CÁC TRANG KHÁC */}
      <div className="relative z-10 pt-1">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4 sm:gap-5">
            <div className="flex size-14 sm:size-16 shrink-0 items-center justify-center rounded-2xl bg-blue-100/70 border border-blue-200/50 text-blue-600 shadow-2xs">
              <Car className="size-8 sm:size-9" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-[28px] font-extrabold tracking-tight text-slate-900">
                Phương tiện & Gửi xe
              </h1>
              <p className="mt-1 text-sm font-medium text-slate-500">
                Quản lý danh sách phương tiện và đăng ký chỗ đỗ xe tại toà nhà
              </p>
            </div>
          </div>

          <button
            onClick={() => {
              if (danhSachCanHo.length === 0) {
                toast({ message: 'Tài khoản của bạn chưa được gắn vào căn hộ nào để đăng ký gửi xe', type: 'error' });
                return;
              }
              clearFormErrors();
              setOpen(true);
            }}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm sm:text-base font-semibold text-white shadow-sm transition hover:bg-blue-700 hover:shadow active:scale-95 shrink-0 self-center cursor-pointer"
          >
            <Plus className="size-4" strokeWidth={2.5} />
            <span>Đăng ký gửi xe</span>
          </button>
        </div>
      </div>

      {profile && danhSachCanHo.length === 0 && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs text-amber-800">
          <AlertTriangle className="size-4 shrink-0 text-amber-600 mt-0.5" />
          <p>
            Bạn chưa được gắn vào căn hộ nào nên chưa thể đăng ký gửi xe. Vui lòng liên hệ Ban Quản Lý để cập nhật căn hộ cư trú.
          </p>
        </div>
      )}

      {/* 2. BENTO STATS OVERVIEW - THỐNG KÊ NHANH 2026 */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 sm:gap-4">
        {/* Metric 1 */}
        <div className="flex items-center gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-xs transition hover:shadow-md hover:border-blue-200">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 border border-blue-100">
            <Car className="size-6" />
          </div>
          <div>
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Phương tiện đang đỗ</span>
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span className="text-2xl font-black text-slate-900">{activeVehicles.length}</span>
              <span className="text-xs text-slate-500 font-medium">phương tiện</span>
            </div>
            <p className="text-[11px] text-emerald-600 font-medium mt-0.5 flex items-center gap-1">
              <span className="size-1.5 rounded-full bg-emerald-500 inline-block" /> Đang hiệu lực
            </p>
          </div>
        </div>

        {/* Metric 2 */}
        <div className="flex items-center gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-xs transition hover:shadow-md hover:border-amber-200">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-amber-50 text-amber-600 border border-amber-100">
            <Clock className="size-6" />
          </div>
          <div>
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Đơn chờ phê duyệt</span>
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span className="text-2xl font-black text-slate-900">{pendingRequests.length}</span>
              <span className="text-xs text-slate-500 font-medium">yêu cầu</span>
            </div>
            <p className="text-[11px] text-amber-600 font-medium mt-0.5">
              {pendingRequests.length > 0 ? 'Ban Quản lý đang tiếp nhận' : 'Không có đơn chờ'}
            </p>
          </div>
        </div>

        {/* Metric 3 */}
        <div className="flex items-center gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-xs transition hover:shadow-md hover:border-emerald-200">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 border border-emerald-100">
            <CreditCard className="size-6" />
          </div>
          <div>
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Phí gửi xe dự tính</span>
            <div className="flex items-baseline gap-1 mt-0.5">
              <span className="text-2xl font-black text-blue-600">{formatMoney(totalMonthlyFee)}</span>
              <span className="text-xs text-slate-400">/tháng</span>
            </div>
            <p className="text-[11px] text-slate-500 font-medium mt-0.5">
              Tổng cộng các xe
            </p>
          </div>
        </div>
      </div>

      {/* 3. SEGMENTED TABS & ACTIONS */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 pb-4">
        {/* Pill segmented control */}
        <div className="inline-flex rounded-2xl bg-slate-100/90 p-1.5 border border-slate-200/60">
          <button
            onClick={() => setTab('Xe của tôi')}
            className={`flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition-all cursor-pointer ${
              tab === 'Xe của tôi'
                ? 'bg-white text-blue-600 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Car className="size-4" />
            <span>Xe của tôi</span>
            <span className={`inline-flex items-center justify-center rounded-full px-2 py-0.5 text-xs ${
              tab === 'Xe của tôi' ? 'bg-blue-50 text-blue-700' : 'bg-slate-200/80 text-slate-600'
            }`}>
              {xeList.length}
            </span>
          </button>

          <button
            onClick={() => setTab('Đơn đăng ký')}
            className={`flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition-all cursor-pointer ${
              tab === 'Đơn đăng ký'
                ? 'bg-white text-blue-600 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <FileText className="size-4" />
            <span>Đơn đăng ký</span>
            <span className={`inline-flex items-center justify-center rounded-full px-2 py-0.5 text-xs ${
              tab === 'Đơn đăng ký' ? 'bg-blue-50 text-blue-700' : 'bg-slate-200/80 text-slate-600'
            }`}>
              {donList.length}
            </span>
            {pendingRequests.length > 0 && (
              <span className="relative flex size-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full size-2 bg-amber-500"></span>
              </span>
            )}
          </button>
        </div>
      </div>

      {/* 4. MAIN CONTENT AREA */}
      {loading ? (
        <div className="flex h-56 flex-col items-center justify-center gap-3 rounded-3xl border border-slate-100 bg-white/60 p-8">
          <div className="size-9 animate-spin rounded-full border-3 border-blue-600 border-t-transparent" />
          <p className="text-xs font-medium text-slate-500">Đang đồng bộ dữ liệu phương tiện...</p>
        </div>
      ) : tab === 'Xe của tôi' ? (
        xeList.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-slate-200 bg-white/70 p-12 text-center">
            <div className="flex size-16 items-center justify-center rounded-3xl bg-blue-50 text-blue-500 mb-3.5">
              <Car className="size-8 stroke-[1.5]" />
            </div>
            <h3 className="text-base font-bold text-slate-800">Bạn chưa có phương tiện nào được kích hoạt</h3>
            <p className="mt-1 max-w-sm text-xs text-slate-500">
              Cư dân có thể đăng ký chỗ đỗ xe trực tuyến để được cấp thẻ đỗ xe điện tử tại toà nhà Skyline Residence.
            </p>
            <button
              onClick={() => setOpen(true)}
              className="mt-5 inline-flex items-center gap-2 rounded-2xl bg-blue-600 px-5 py-2.5 text-xs font-bold text-white shadow-md shadow-blue-500/20 hover:bg-blue-700 active:scale-95 transition cursor-pointer"
            >
              <Plus className="size-4" />
              <span>Đăng ký gửi xe ngay</span>
            </button>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {xeList.map(v => {
              const VehicleIcon = getVehicleIcon(v.tenLoaiPhuongTien);
              return (
                <div
                  key={v.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs hover:border-slate-300 hover:shadow-md transition"
                >
                  {/* 1. Top bar: Phân loại xe tương ứng với icon + Trạng thái */}
                  <div className="flex items-center justify-between">
                    <div className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-black border border-slate-200/80">
                      <VehicleIcon className="size-3.5 text-slate-700" />
                      <span>{v.tenLoaiPhuongTien}</span>
                    </div>

                    {v.trangThai === 1 ? (
                      <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800 border border-emerald-200/80">
                        <span className="size-1.5 rounded-full bg-emerald-600 inline-block" />
                        <span>Đang sử dụng</span>
                      </div>
                    ) : (
                      <Badge t="slate">{v.tenTrangThai}</Badge>
                    )}
                  </div>

                  {/* 2. Phần giữa: Biển số xe mockup gọn đẹp + Ảnh phương tiện */}
                  <div className="mt-3 flex items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      {/* Mockup biển số gọn gàng, chữ đen chuẩn */}
                      <div className="inline-flex items-center gap-2 rounded-lg border-[1.5px] border-slate-800 bg-white px-3 py-1 shadow-2xs select-all">
                        <span className="size-1 rounded-full bg-slate-400" />
                        <span className="font-mono text-base sm:text-lg font-black tracking-wider text-black">
                          {v.bienSo}
                        </span>
                        <span className="size-1 rounded-full bg-slate-400" />
                      </div>

                      <p className="mt-1 text-xs text-slate-600 truncate">
                        {v.hangXe ? v.hangXe : ''} {v.mauXe ? `· Màu ${v.mauXe}` : ''}
                      </p>
                    </div>

                    {/* Ảnh xe thu nhỏ gọn gàng */}
                    {v.anhXe ? (
                      <div
                        onClick={() => setPreviewFile({ url: v.anhXe!, title: `Ảnh xe - ${v.bienSo}` })}
                        className="group/photo relative size-14 sm:size-16 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-50 cursor-pointer shadow-2xs hover:opacity-85 transition"
                        title="Bấm để xem ảnh lớn"
                      >
                        <img
                          src={v.anhXe.startsWith('http') ? v.anhXe : `${API_BASE_URL}${v.anhXe}`}
                          alt={v.bienSo}
                          className="h-full w-full object-cover transition-transform duration-200 group-hover/photo:scale-105"
                        />
                      </div>
                    ) : null}
                  </div>

                  {/* 3. Lưới thông số gọn gàng, icon trung tính, font chữ 1 màu đen */}
                  <div className="mt-3.5 grid grid-cols-2 gap-2 rounded-xl bg-slate-50/90 border border-slate-100 p-2.5 text-xs text-black">
                    <div className="flex items-start gap-1.5 min-w-0">
                      <Building2 className="size-3.5 text-slate-500 shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <span className="text-[11px] text-slate-500 block">Căn hộ</span>
                        <b className="text-black font-semibold truncate block">{v.maCanHo}</b>
                      </div>
                    </div>

                    <div className="flex items-start gap-1.5 min-w-0">
                      <MapPin className="size-3.5 text-slate-500 shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <span className="text-[11px] text-slate-500 block">Khu vực đỗ xe</span>
                        <b className="text-black font-semibold truncate block">{v.tenKhuVuc || 'Theo bố trí BQL'}</b>
                      </div>
                    </div>

                    <div className="flex items-start gap-1.5 min-w-0">
                      <CreditCard className="size-3.5 text-slate-500 shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <span className="text-[11px] text-slate-500 block">Phí gửi xe</span>
                        <b className="text-black font-semibold">{formatMoney(v.phiHangThang)}</b>
                        <span className="text-[11px] text-slate-500">/tháng</span>
                      </div>
                    </div>

                    <div className="flex items-start gap-1.5 min-w-0">
                      <Calendar className="size-4 text-slate-500 shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <span className="text-[11px] text-slate-500 block">Ngày đăng ký</span>
                        <b className="text-black font-semibold">
                          {v.ngayDangKy ? new Date(v.ngayDangKy).toLocaleDateString('vi-VN') : 'Đang hiệu lực'}
                        </b>
                      </div>
                    </div>
                  </div>

                  {/* 4. Footer xem ảnh xe nếu có */}
                  {v.anhXe && (
                    <div className="mt-3 flex items-center justify-end border-t border-slate-100 pt-2 text-xs">
                      <button
                        type="button"
                        onClick={() => setPreviewFile({ url: v.anhXe!, title: `Ảnh xe - ${v.bienSo}` })}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-black hover:text-slate-600 transition cursor-pointer"
                      >
                        <Eye className="size-3 text-slate-600" />
                        <span>Xem ảnh xe</span>
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )
      ) : (
        /* TAB ĐƠN ĐĂNG KÝ */
        donList.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-slate-200 bg-white/70 p-12 text-center">
            <div className="flex size-16 items-center justify-center rounded-3xl bg-blue-50 text-blue-500 mb-3.5">
              <FileText className="size-8 stroke-[1.5]" />
            </div>
            <h3 className="text-base font-bold text-slate-800">Chưa có đơn đăng ký gửi xe nào</h3>
            <p className="mt-1 max-w-sm text-xs text-slate-500">
              Mọi yêu cầu đăng ký thêm phương tiện hoặc chuyển đổi chỗ đỗ sẽ được hiển thị và theo dõi tiến độ tại đây.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {donList.map(d => {
              const DonVehicleIcon = getVehicleIcon(d.tenLoaiPhuongTien);
              // 0: Chờ duyệt, 1: Đã duyệt, 2: Từ chối, 3: Đã hủy
              const isPending = d.trangThai === 0;
              const isApproved = d.trangThai === 1;
              const isRejected = d.trangThai === 2;

              const borderAccent = isPending
                ? 'border-l-4 border-l-amber-500'
                : isApproved
                  ? 'border-l-4 border-l-emerald-500'
                  : isRejected
                    ? 'border-l-4 border-l-rose-500'
                    : 'border-l-4 border-l-slate-400';

              return (
                <div
                  key={d.id}
                  className={`relative flex flex-col justify-between rounded-3xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-xs transition-all duration-200 hover:shadow-md ${borderAccent}`}
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      {/* Biển số + Căn hộ */}
                      <div className="flex flex-wrap items-center gap-2.5">
                        <div className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1 font-mono text-sm font-bold text-white shadow-2xs">
                          {d.bienSo}
                        </div>
                        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                          <Building2 className="size-3 text-slate-500" /> Căn hộ {d.maCanHo}
                        </span>
                      </div>

                      {/* Chi tiết loại xe, hãng & phí */}
                      <p className="mt-2.5 text-xs text-slate-600 flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span className="font-semibold text-slate-800 inline-flex items-center gap-1">
                          <DonVehicleIcon className="size-3 text-slate-600" />
                          {d.tenLoaiPhuongTien}
                        </span>
                        {d.hangXe && <span>· Hãng {d.hangXe}</span>}
                        {d.mauXe && <span>· Màu {d.mauXe}</span>}
                        <span>· Phí dự kiến: <b className="text-black font-bold">{formatMoney(d.phiHangThang)}/tháng</b></span>
                      </p>

                      {d.tenKhuVuc && (
                        <p className="mt-1 text-xs text-slate-400 flex items-center gap-1">
                          <MapPin className="size-3.5 text-slate-400" />
                          <span>Khu vực đăng ký: <b className="text-slate-700">{d.tenKhuVuc}</b></span>
                        </p>
                      )}
                    </div>

                    {/* Trạng thái đơn */}
                    <div className="shrink-0 self-start">
                      {isPending && (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-700 border border-amber-200">
                          <Clock className="size-3.5" />
                          <span>Đang chờ duyệt</span>
                        </span>
                      )}
                      {isApproved && (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 border border-emerald-200">
                          <CheckCircle2 className="size-3.5" />
                          <span>Đã phê duyệt</span>
                        </span>
                      )}
                      {isRejected && (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-3 py-1 text-xs font-bold text-rose-700 border border-rose-200">
                          <XCircle className="size-3.5" />
                          <span>Bị từ chối</span>
                        </span>
                      )}
                      {!isPending && !isApproved && !isRejected && (
                        <Badge t="slate">{d.tenTrangThai}</Badge>
                      )}
                    </div>
                  </div>

                  {/* Lý do từ chối nếu có */}
                  {isRejected && d.lyDoTuChoi && (
                    <div className="mt-3.5 flex items-start gap-2.5 rounded-2xl bg-rose-50 border border-rose-100 p-3 text-xs text-rose-800">
                      <AlertTriangle className="size-4 shrink-0 text-rose-500 mt-0.5" />
                      <div>
                        <b className="font-semibold">Lý do từ chối:</b> {d.lyDoTuChoi}
                      </div>
                    </div>
                  )}

                  {/* Footer thông tin ngày và các nút thao tác */}
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 text-xs text-slate-400">
                    <div className="flex items-center gap-3">
                      <span>Ngày gửi: <b className="text-slate-600">{new Date(d.ngayYeuCau).toLocaleDateString('vi-VN')}</b></span>
                      {d.ngayXuLy && (
                        <span>· Ngày xử lý: <b className="text-slate-600">{new Date(d.ngayXuLy).toLocaleDateString('vi-VN')}</b></span>
                      )}
                    </div>

                    <div className="flex items-center gap-3">
                      {d.anhXe && (
                        <button
                          type="button"
                          onClick={() => setPreviewFile({ url: d.anhXe!, title: `Ảnh phương tiện - ${d.bienSo}` })}
                          className="inline-flex items-center gap-1 font-semibold text-blue-600 hover:text-blue-700 transition cursor-pointer"
                        >
                          <Eye className="size-3.5" />
                          <span>Xem ảnh xe</span>
                        </button>
                      )}

                      {d.tepMinhChung && (
                        <button
                          type="button"
                          onClick={() => setPreviewFile({ url: d.tepMinhChung!, title: `Minh chứng - ${d.bienSo}` })}
                          className="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:text-indigo-700 transition cursor-pointer"
                        >
                          <FileText className="size-3.5" />
                          <span>Xem minh chứng</span>
                        </button>
                      )}

                      {isPending && (
                        <button
                          type="button"
                          onClick={() => handleHuyDon(d.id)}
                          className="inline-flex items-center gap-1 rounded-xl bg-rose-50 px-3 py-1 font-semibold text-rose-600 hover:bg-rose-100 transition cursor-pointer"
                        >
                          <Trash2 className="size-3.5" />
                          <span>Hủy đơn</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )
      )}

      {/* 5. MODAL ĐĂNG KÝ GỬI XE - CĂN GIỮA MÀN HÌNH */}
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-900/40 backdrop-blur-xs transition-opacity"
          onClick={() => {
            clearFormErrors();
            setOpen(false);
          }}
        >
          <div
            onClick={e => e.stopPropagation()}
            className="relative flex flex-col w-full max-w-xl max-h-[90vh] rounded-3xl bg-white shadow-2xl border border-slate-100 overflow-hidden"
          >
            {/* Header Modal */}
            <div className="flex items-center justify-between border-b border-slate-100 px-5 sm:px-6 py-4 shrink-0 bg-white">
              <h2 className="text-lg font-bold text-slate-900">
                Đăng ký gửi xe
              </h2>
              <button
                onClick={() => {
                  clearFormErrors();
                  setOpen(false);
                }}
                className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition cursor-pointer"
                aria-label="Đóng"
              >
                <X className="size-5" />
              </button>
            </div>

            {/* Nội dung form cuộn ở giữa */}
            <div className="flex-1 overflow-y-auto p-5 sm:p-6 flex flex-col gap-4 text-slate-800">
              {/* Bước 1: Căn hộ & Loại phương tiện */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="flex flex-col gap-1.5 text-xs font-bold text-slate-700">
                    <span className="flex items-center gap-1">
                      <Building2 className="size-3.5 text-blue-600" />
                      Căn hộ cư trú <span className="text-red-500">*</span>
                    </span>
                    <select
                      value={idCanHo}
                      onChange={e => {
                        setIdCanHo(e.target.value ? Number(e.target.value) : '');
                        if (canHoError) setCanHoError('');
                      }}
                      className={`rounded-2xl border ${
                        canHoError ? 'border-red-500 bg-red-50/20' : 'border-slate-200 bg-white'
                      } p-3 text-xs font-semibold outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition`}
                    >
                      <option value="">-- Chọn căn hộ của bạn --</option>
                      {danhSachCanHo.map(c => (
                        <option key={c.idCanHo} value={c.idCanHo}>
                          Căn hộ {c.maCanHo} (Tầng {c.soTang})
                        </option>
                      ))}
                    </select>
                  </label>
                  {canHoError && (
                    <p className="text-xs font-semibold text-red-600 flex items-center gap-1">
                      <AlertTriangle className="size-3.5" /> {canHoError}
                    </p>
                  )}
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="flex flex-col gap-1.5 text-xs font-bold text-slate-700">
                    <span className="flex items-center gap-1">
                      <Car className="size-3.5 text-indigo-600" />
                      Loại phương tiện <span className="text-red-500">*</span>
                    </span>
                    <select
                      value={idLoaiXe}
                      onChange={e => {
                        setIdLoaiXe(e.target.value ? Number(e.target.value) : '');
                        if (loaiXeError) setLoaiXeError('');
                      }}
                      className={`rounded-2xl border ${
                        loaiXeError ? 'border-red-500 bg-red-50/20' : 'border-slate-200 bg-white'
                      } p-3 text-xs font-semibold outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition`}
                    >
                      <option value="">-- Chọn loại phương tiện --</option>
                      {loaiXeList.map(l => (
                        <option key={l.id} value={l.id}>
                          {l.tenLoai} — {formatMoney(l.phiHangThang)}/tháng
                        </option>
                      ))}
                    </select>
                  </label>
                  {loaiXeError && (
                    <p className="text-xs font-semibold text-red-600 flex items-center gap-1">
                      <AlertTriangle className="size-3.5" /> {loaiXeError}
                    </p>
                  )}
                </div>
              </div>

              {/* Bước 2: Tình trạng chỗ đỗ xe tại các khu vực */}
              <div className="flex flex-col gap-2.5 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                    <MapPin className="size-3.5 text-blue-600" />
                    Chọn khu vực gửi xe: <span className="text-red-500">*</span>
                  </span>
                  <span className="text-[11px] text-slate-400">Thời gian thực</span>
                </div>

                {khuVucList.length === 0 ? (
                  <div className="rounded-xl bg-white p-4 text-center text-xs text-slate-400 border border-dashed border-slate-200">
                    Không có dữ liệu khu vực cho loại xe này
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-2.5">
                    {khuVucList.map(kv => {
                      const hetCho = kv.soChoTrong <= 0 || !kv.trangThaiHoatDong;
                      const isSelected = selectedKhuVuc === kv.id;
                      const percent = Math.min(100, Math.round((kv.soChoDaDung / kv.sucChua) * 100));

                      return (
                        <button
                          key={kv.id}
                          type="button"
                          disabled={hetCho}
                          onClick={() => {
                            if (!hetCho) {
                              setSelectedKhuVuc(kv.id);
                              setKhuVucError('');
                            }
                          }}
                          className={`w-full rounded-2xl border p-3 text-xs text-left transition-all cursor-pointer ${
                            hetCho
                              ? 'opacity-50 cursor-not-allowed bg-slate-100 border-slate-200'
                              : isSelected
                                ? 'border-blue-500 bg-blue-50/70 ring-2 ring-blue-400/40 shadow-xs'
                                : 'border-slate-200 bg-white hover:border-blue-300 hover:shadow-2xs'
                          }`}
                        >
                          <div className="flex items-center justify-between font-semibold">
                            <span className="flex items-center gap-2">
                              {isSelected && !hetCho && (
                                <span className="inline-flex size-4.5 items-center justify-center rounded-full bg-blue-600 text-white text-[10px] font-bold">
                                  ✓
                                </span>
                              )}
                              <span className="text-slate-800">{kv.tenKhuVuc}</span>
                              <span className="text-slate-400 text-[11px]">({kv.tenToaNha})</span>
                            </span>

                            <span className={hetCho ? 'font-bold text-red-600' : isSelected ? 'font-bold text-blue-600' : 'font-bold text-emerald-600'}>
                              {hetCho ? 'Đã hết chỗ' : `Còn ${kv.soChoTrong}/${kv.sucChua} chỗ`}
                            </span>
                          </div>

                          {/* Thanh dung lượng trực quan */}
                          <div className="mt-2 h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-300 ${
                                percent >= 90 ? 'bg-red-500' : percent >= 70 ? 'bg-amber-500' : 'bg-emerald-500'
                              }`}
                              style={{ width: `${percent}%` }}
                            />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
                {khuVucError && (
                  <p className="text-xs font-semibold text-red-600 mt-1 flex items-center gap-1">
                    <AlertTriangle className="size-3.5" /> {khuVucError}
                  </p>
                )}
              </div>

              {/* Bước 3: Biển số xe với Live Plate Mockup Preview */}
              <div className="flex flex-col gap-1.5">
                <label className="flex flex-col gap-1.5 text-xs font-bold text-slate-700">
                  <span className="flex items-center gap-1">
                    Biển số xe <span className="text-red-500">*</span>
                  </span>
                  <input
                    value={plate}
                    onChange={e => {
                      setPlate(e.target.value.toUpperCase());
                      if (plateError) setPlateError('');
                    }}
                    className={`rounded-2xl border ${
                      plateError ? 'border-red-500 bg-red-50/20' : 'border-slate-200 bg-white'
                    } p-3 font-mono font-bold uppercase text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 tracking-wider transition`}
                    placeholder="Ví dụ: 59A-123.45"
                  />
                </label>
                {plateError && (
                  <p className="text-xs font-semibold text-red-600 flex items-center gap-1">
                    <AlertTriangle className="size-3.5" /> {plateError}
                  </p>
                )}

                {/* Preview trực quan biển số */}
                {plate.trim() && (
                  <div className="flex items-center gap-3 rounded-2xl bg-slate-100/70 p-3 text-xs">
                    <span className="text-slate-500 font-medium">Bản xem trước biển số:</span>
                    <div className="inline-flex items-center gap-2 rounded-xl border-2 border-slate-800 bg-white px-3 py-1 shadow-xs">
                      <span className="size-1 rounded-full bg-slate-400" />
                      <span className="font-mono text-sm font-black tracking-widest text-slate-900">
                        {plate.trim().toUpperCase()}
                      </span>
                      <span className="size-1 rounded-full bg-slate-400" />
                    </div>
                  </div>
                )}
              </div>

              {/* Bước 4: Hãng xe & Màu xe */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <label className="flex flex-col gap-1.5 text-xs font-bold text-slate-700">
                    <span className="flex items-center gap-1">
                      Hãng xe <span className="text-red-500">*</span>
                    </span>
                    <select
                      value={brand}
                      onChange={e => {
                        setBrand(e.target.value);
                        if (brandError) setBrandError('');
                      }}
                      className={`rounded-2xl border ${
                        brandError ? 'border-red-500 bg-red-50/20' : 'border-slate-200 bg-white'
                      } p-3 text-xs font-semibold outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition`}
                    >
                      <option value="">-- Chọn hãng xe --</option>
                      {brand && !hangXeOptions.includes(brand) && (
                        <option value={brand}>{brand}</option>
                      )}
                      {hangXeOptions.map(h => (
                        <option key={h} value={h}>{h}</option>
                      ))}
                    </select>
                  </label>
                  {brandError && (
                    <p className="text-xs font-semibold text-red-600 flex items-center gap-1">
                      <AlertTriangle className="size-3.5" /> {brandError}
                    </p>
                  )}
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="flex flex-col gap-1.5 text-xs font-bold text-slate-700">
                    <span className="flex items-center gap-1">
                      Màu sắc xe <span className="text-red-500">*</span>
                    </span>
                    <input
                      value={color}
                      onChange={e => {
                        setColor(e.target.value);
                        if (colorError) setColorError('');
                      }}
                      className={`rounded-2xl border ${
                        colorError ? 'border-red-500 bg-red-50/20' : 'border-slate-200 bg-white'
                      } p-3 text-xs font-semibold outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition`}
                      placeholder="Trắng, Đen, Đỏ..."
                    />
                  </label>
                  {colorError && (
                    <p className="text-xs font-semibold text-red-600 flex items-center gap-1">
                      <AlertTriangle className="size-3.5" /> {colorError}
                    </p>
                  )}
                </div>
              </div>

              {/* Bước 5: Upload Ảnh xe & Giấy tờ minh chứng */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Ảnh xe thực tế */}
                <div className="flex flex-col gap-1.5 text-xs font-bold text-slate-700">
                  <span className="flex items-center gap-1">
                    <ImagePlus className="size-3.5 text-blue-600" />
                    Ảnh xe thực tế <span className="text-red-500">*</span>
                  </span>
                  <label className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed ${
                    anhXeError ? 'border-red-400 bg-red-50/20' : 'border-slate-200 bg-slate-50/50'
                  } p-4 text-center cursor-pointer hover:border-blue-400 hover:bg-blue-50/20 transition`}>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={e => {
                        const file = e.target.files?.[0] || null;
                        setAnhXe(file);
                        if (file && anhXeError) setAnhXeError('');
                      }}
                      className="hidden"
                    />
                    {anhXe ? (
                      <div className="flex flex-col items-center">
                        <div className="size-12 rounded-xl overflow-hidden border border-slate-200 mb-1.5 shadow-2xs">
                          <img
                            src={URL.createObjectURL(anhXe)}
                            alt="preview"
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <span className="text-[11px] font-semibold text-slate-700 truncate max-w-[150px]">
                          {anhXe.name}
                        </span>
                        <span className="text-[10px] text-blue-600 mt-0.5">Bấm để đổi ảnh</span>
                      </div>
                    ) : (
                      <>
                        <FileUp className="size-6 text-slate-400 mb-1" />
                        <span className="text-xs font-semibold text-slate-600">Tải ảnh xe lên</span>
                        <span className="text-[10px] text-slate-400 mt-0.5">PNG, JPG, WEBP (Tối đa 5MB)</span>
                      </>
                    )}
                  </label>
                  {anhXeError && (
                    <p className="text-xs font-semibold text-red-600 flex items-center gap-1 mt-0.5">
                      <AlertTriangle className="size-3.5" /> {anhXeError}
                    </p>
                  )}
                </div>

                {/* Giấy tờ minh chứng */}
                <div className="flex flex-col gap-1.5 text-xs font-bold text-slate-700">
                  <span className="flex items-center gap-1">
                    <FileText className="size-3.5 text-indigo-600" />
                    Giấy tờ minh chứng (Cà vẹt, PDF...) <span className="text-red-500">*</span>
                  </span>
                  <label className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed ${
                    tepMinhChungError ? 'border-red-400 bg-red-50/20' : 'border-slate-200 bg-slate-50/50'
                  } p-4 text-center cursor-pointer hover:border-blue-400 hover:bg-blue-50/20 transition`}>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,.pdf"
                      onChange={e => {
                        const file = e.target.files?.[0] || null;
                        setTepMinhChung(file);
                        if (file && tepMinhChungError) setTepMinhChungError('');
                      }}
                      className="hidden"
                    />
                    {tepMinhChung ? (
                      <div className="flex flex-col items-center">
                        <FileCheck className="size-8 text-emerald-600 mb-1" />
                        <span className="text-[11px] font-semibold text-slate-700 truncate max-w-[150px]">
                          {tepMinhChung.name}
                        </span>
                        <span className="text-[10px] text-blue-600 mt-0.5">Bấm để đổi tệp</span>
                      </div>
                    ) : (
                      <>
                        <FileUp className="size-6 text-slate-400 mb-1" />
                        <span className="text-xs font-semibold text-slate-600">Tải tài liệu lên</span>
                        <span className="text-[10px] text-slate-400 mt-0.5">Ảnh cà vẹt hoặc file PDF</span>
                      </>
                    )}
                  </label>
                  {tepMinhChungError && (
                    <p className="text-xs font-semibold text-red-600 flex items-center gap-1 mt-0.5">
                      <AlertTriangle className="size-3.5" /> {tepMinhChungError}
                    </p>
                  )}
                </div>
              </div>

              {/* Actions Footer */}
              <div className="mt-2 flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
                <Btn
                  outline
                  onClick={() => {
                    clearFormErrors();
                    setOpen(false);
                  }}
                  className="!rounded-2xl !px-5 !py-2.5 !text-xs font-bold"
                >
                  Hủy bỏ
                </Btn>

                <Btn
                  disabled={submitting}
                  onClick={submit}
                  className="!rounded-2xl !px-6 !py-2.5 !text-xs font-bold inline-flex items-center gap-2"
                >
                  {submitting ? (
                    <>
                      <div className="size-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                      <span>Đang gửi đơn...</span>
                    </>
                  ) : (
                    <>
                      <Check className="size-4" />
                      <span>Gửi đơn đăng ký</span>
                    </>
                  )}
                </Btn>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal preview ảnh xe / minh chứng trực tiếp */}
      <FilePreviewModal
        isOpen={!!previewFile}
        onClose={() => setPreviewFile(null)}
        fileUrl={previewFile?.url}
        title={previewFile?.title}
      />
    </div>
  );
}

function ProfilePage() {
  const isLoggedIn = !!localStorage.getItem('token');
  const { data, loading, error } = useThongTinCaNhan();
  const [danhSachHopDong, setDanhSachHopDong] = useState<HopDongData[]>([]);
  const [loadingHopDong, setLoadingHopDong] = useState(false);
  const [hopDongXemKy, setHopDongXemKy] = useState<HopDongData | null>(null);

  useEffect(() => {
    if (!isLoggedIn) return;
    setLoadingHopDong(true);
    fetchHopDongCuaToi()
      .then(res => {
        if (res.success && res.data) {
          setDanhSachHopDong(res.data);
        }
      })
      .catch(() => {})
      .finally(() => setLoadingHopDong(false));
  }, [isLoggedIn]);

  if (!isLoggedIn) {
    return (
      <div className="rounded-3xl border border-slate-100 bg-white p-12 text-center text-slate-500 shadow-xs">
        <User className="mx-auto size-12 text-slate-300 mb-3" />
        <p className="text-lg font-bold text-slate-800">Vui lòng đăng nhập</p>
        <p className="mt-1 text-sm text-slate-400">Đăng nhập để xem và quản lý thông tin cá nhân của bạn</p>
      </div>
    );
  }
  if (loading && !data) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-blue-500 border-t-transparent" />
      </div>
    );
  }
  if (error || !data) {
    return (
      <div className="rounded-3xl border border-red-100 bg-white p-8 text-center text-red-500 shadow-xs">
        {error || 'Không có dữ liệu'}
      </div>
    );
  }

  const canHo = data.danhSachCanHo;
  const anh = data.anhDaiDien
    ? (data.anhDaiDien.startsWith('http') ? data.anhDaiDien : `${API_BASE_URL}${data.anhDaiDien}`)
    : '';

  const tenPhanLoai = localStorage.getItem('tenPhanLoai');
  const isAdmin = localStorage.getItem('isAdmin') === 'true';
  const isCuDan = !isAdmin || tenPhanLoai?.toLowerCase().includes('cư dân') || (canHo && canHo.length > 0);
  const vaiTroHienThi = isCuDan ? 'Cư dân' : (tenPhanLoai || 'Cư dân');

  // 8 mục thông tin cá nhân - Sử dụng ĐỒNG BỘ 1 MÀU XANH DƯƠNG THEO YÊU CẦU CỦA NGƯỜI DÙNG
  const personalInfoRows = [
    [
      { label: 'Họ và tên', value: data.hoVaTen || '—', icon: User },
      { label: 'Ngày sinh', value: formatNgay(data.ngaySinh), icon: Calendar },
    ],
    [
      { label: 'Giới tính', value: tenGioiTinh(data.gioiTinh), icon: Users },
      { label: 'Số CCCD', value: data.soCccd || '—', icon: CreditCard },
    ],
    [
      { label: 'Quê quán', value: data.queQuan || '—', icon: MapPin },
      { label: 'Quốc tịch', value: data.quocTich || '—', icon: Flag },
    ],
    [
      { label: 'Địa chỉ', value: data.diaChi || '—', icon: Home },
      { label: 'Số điện thoại', value: data.soDienThoai || '—', icon: Phone },
    ],
  ];

  return (
    <div className="flex flex-col gap-6 max-w-6xl mx-auto">
      {/* 1. KHỐI HERO HỒ SƠ CƯ DÂN TRÊN CÙNG - Chuẩn media_1795319572442_4c9b959d.jpg */}
      <div className="relative overflow-hidden rounded-3xl border border-slate-100 bg-white p-6 sm:p-8 shadow-xs">
        {/* Thông tin cư dân bên trái */}
        <div className="relative z-10 flex flex-col sm:flex-row items-start sm:items-center gap-5 sm:gap-7">
          {/* Avatar lớn */}
          <div className="relative shrink-0">
            {anh ? (
              <img
                src={anh}
                alt={data.hoVaTen}
                className="size-24 sm:size-28 rounded-full border-4 border-white shadow-md object-cover ring-1 ring-slate-100"
              />
            ) : (
              <span className="flex size-24 sm:size-28 items-center justify-center rounded-full bg-blue-100 text-3xl font-extrabold text-blue-700 border-4 border-white shadow-md ring-1 ring-slate-100">
                {getInitials(data.hoVaTen)}
              </span>
            )}
          </div>

          {/* Vai trò, Tên & Trạng thái cư trú */}
          <div className="min-w-0 flex-1">
            {/* 1. Vai trò (đặt ở trên, chữ xám tự nhiên như cũ, không đóng khung màu) */}
            <p className="text-xs sm:text-sm font-medium text-slate-500">
              {vaiTroHienThi}
            </p>

            {/* 2. Tên cư dân (ở giữa) - Bỏ truncate, dùng leading-normal và padding dưới để không bị che khuất dấu chấm (dấu nặng) */}
            <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold leading-normal text-slate-900 pb-0.5 break-words">
              {data.hoVaTen}
            </h1>

            {/* 3. Trạng thái cư trú (đặt ở dưới) */}
            <div className="mt-1.5 flex items-center">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-600 border border-emerald-200/60">
                <span className="size-1.5 rounded-full bg-emerald-500" />
                {data.trangThai || 'Đang cư trú'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 2. KHỐI THÔNG TIN CÁ NHÂN (Sử dụng 1 màu xanh đồng bộ cho tất cả các icon theo yêu cầu) */}
      <section className="rounded-3xl border border-slate-100 bg-white p-6 sm:p-8 shadow-xs">
        {/* Tiêu đề mục */}
        <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
          <span className="flex size-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
            <User className="size-5" />
          </span>
          <h2 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900">
            Thông tin cá nhân
          </h2>
        </div>

        {/* Bảng 8 trường thông tin trong 4 hàng (Mỗi icon đều dùng 1 màu xanh đồng bộ) */}
        <div className="divide-y divide-slate-100">
          {personalInfoRows.map((row, rowIdx) => (
            <div key={rowIdx} className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-4">
              {row.map((item, colIdx) => {
                const IconComponent = item.icon;
                return (
                  <div key={colIdx} className="flex items-center gap-3.5 min-w-0">
                    {/* Icon đồng bộ 1 màu xanh dương bg-blue-50 text-blue-600 */}
                    <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 shadow-2xs">
                      <IconComponent className="size-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs text-slate-400 font-normal">{item.label}</p>
                      <p className="mt-0.5 truncate text-sm sm:text-base font-bold text-slate-900">
                        {item.value}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          ))}
        </div>

        {/* Thanh ghi chú liên hệ ban quản lý */}
        <div className="mt-4 flex items-center justify-between gap-3 rounded-2xl bg-[#f4f8fe] border border-blue-100/70 p-3.5 sm:p-4 text-xs sm:text-sm text-slate-600">
          <div className="flex items-center gap-2.5">
            <Info className="size-4.5 shrink-0 text-blue-600" />
            <span className="font-medium text-slate-600">Cần thay đổi thông tin, vui lòng liên hệ Ban quản lý.</span>
          </div>
          <Headset className="size-5 text-blue-300 hidden sm:block shrink-0" />
        </div>
      </section>

      {/* 3. KHỐI CĂN HỘ CỦA TÔI */}
      <section className="rounded-3xl border border-slate-100 bg-white p-6 sm:p-8 shadow-xs">
        <div className="flex items-center gap-3 pb-5">
          <span className="flex size-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
            <Building2 className="size-5" />
          </span>
          <h2 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900">
            Căn hộ của tôi
          </h2>
        </div>

        {canHo.length === 0 ? (
          <div className="rounded-2xl border border-slate-100 bg-white p-8 text-center text-slate-400">
            <Building2 className="mx-auto size-10 text-slate-300 mb-2" />
            <p className="font-medium text-slate-600">Bạn chưa được gán căn hộ nào.</p>
            <p className="mt-1 text-xs text-slate-400">Vui lòng liên hệ Ban quản lý tòa nhà để cập nhật thông tin căn hộ.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {canHo.map(a => (
              <div
                key={a.idCanHo}
                className="relative overflow-hidden rounded-2xl border border-blue-100/90 bg-gradient-to-r from-blue-50/50 via-white to-blue-50/30 p-4 sm:p-5 shadow-2xs transition hover:shadow-sm"
              >
                {/* Đồ họa trang trí sofa / phòng khách bên phải */}
                <div className="pointer-events-none absolute right-14 top-0 bottom-0 hidden md:flex items-center justify-end opacity-25 select-none">
                  <svg className="h-16 w-36" viewBox="0 0 140 60" fill="none">
                    <rect x="25" y="8" width="90" height="26" rx="8" fill="#93c5fd" />
                    <rect x="15" y="24" width="110" height="24" rx="8" fill="#60a5fa" />
                    <rect x="10" y="20" width="16" height="26" rx="5" fill="#3b82f6" />
                    <rect x="114" y="20" width="16" height="26" rx="5" fill="#3b82f6" />
                    <rect x="22" y="48" width="6" height="8" rx="2" fill="#94a3b8" />
                    <rect x="112" y="48" width="6" height="8" rx="2" fill="#94a3b8" />
                  </svg>
                </div>

                <div className="relative z-10 flex items-center justify-between gap-4">
                  {/* Bên trái: Icon tòa nhà + Thông tin căn hộ */}
                  <div className="flex items-center gap-3.5 sm:gap-4 min-w-0 flex-1">
                    <div className="flex size-13 sm:size-14 shrink-0 items-center justify-center rounded-2xl bg-blue-100/70 border border-blue-200/60 text-blue-600 shadow-2xs">
                      <Building2 className="size-6 sm:size-7" />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 text-base sm:text-lg font-bold text-slate-900">
                        <span>{a.maCanHo}</span>
                        <span className="text-slate-300">·</span>
                        <span>Tầng {a.soTang}</span>
                        {a.dienTich != null && (
                          <>
                            <span className="text-slate-300">·</span>
                            <span>{a.dienTich} m²</span>
                          </>
                        )}
                        <span className="text-slate-300">·</span>
                        <span className="text-blue-600 font-semibold">{a.tenLoaiQuanHe}</span>
                      </div>

                      <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 font-normal">
                        <span className="flex items-center gap-1.5">
                          <Calendar className="size-3.5 text-slate-400" />
                          Ngày chuyển đến: {formatNgay(a.ngayChuyenDen)}
                        </span>
                        {a.laNguoiDaiDien && (
                          <span className="flex items-center gap-1.5 text-blue-600 font-medium">
                            <CheckCircle2 className="size-3.5 text-blue-500" />
                            Người đại diện nhận hóa đơn
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 4. KHỐI HỢP ĐỒNG CỦA TÔI */}
      <section className="rounded-3xl border border-slate-100 bg-white p-6 sm:p-8 shadow-xs">
        <div className="flex items-center justify-between pb-5 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <span className="flex size-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <FileCheck2 className="size-5" />
            </span>
            <div>
              <h2 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900">
                Hợp đồng của tôi
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Xem hợp đồng thuê/mua bán căn hộ, xác nhận chữ ký điện tử và in ấn văn bản A4.
              </p>
            </div>
          </div>
          {danhSachHopDong.length > 0 && (
            <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
              {danhSachHopDong.length} hợp đồng
            </span>
          )}
        </div>

        {loadingHopDong ? (
          <div className="py-12 text-center text-slate-400">
            <div className="inline-block size-6 animate-spin rounded-full border-2 border-blue-600 border-t-transparent mb-2" />
            <p className="text-sm">Đang tải thông tin hợp đồng...</p>
          </div>
        ) : danhSachHopDong.length === 0 ? (
          <div className="rounded-2xl border border-slate-100 bg-white p-8 text-center text-slate-400 mt-4">
            <FileText className="mx-auto size-10 text-slate-300 mb-2 stroke-[1.2]" />
            <p className="font-medium text-slate-600">Chưa có hợp đồng nào</p>
            <p className="mt-1 text-xs text-slate-400">Khi Ban quản lý khởi tạo hợp đồng cho căn hộ của bạn, hợp đồng sẽ xuất hiện tại đây.</p>
          </div>
        ) : (
          <div className="mt-4 space-y-3.5">
            {danhSachHopDong.map(hd => {
              const isChoKy = hd.trangThai === 0;
              const daKy = hd.trangThai === 1;
              const isThue = hd.loaiHopDong === 1;
              const isDaThanhLy = hd.trangThai === 2;
              const isDaHuy = hd.trangThai === 3;
              const isDaHetHan = hd.trangThai === 1 && Boolean(hd.daHetHan);
              const isSapHetHan = hd.trangThai === 1 && Boolean(hd.sapHetHan);

              return (
                <div
                  key={hd.id}
                  className={`rounded-2xl border p-4 sm:p-5 transition ${
                    isDaThanhLy || isDaHuy
                      ? 'border-slate-200 bg-slate-50/40 shadow-2xs'
                      : isDaHetHan
                        ? 'border-rose-200 bg-gradient-to-r from-rose-50/40 via-white to-rose-50/20 shadow-xs'
                        : isSapHetHan
                          ? 'border-amber-200 bg-gradient-to-r from-amber-50/40 via-white to-amber-50/20 shadow-xs'
                          : isChoKy
                            ? 'border-amber-200 bg-gradient-to-r from-amber-50/40 via-white to-amber-50/20 shadow-xs'
                            : 'border-slate-200 bg-white hover:border-blue-200 shadow-2xs'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    {/* Cột thông tin hợp đồng */}
                    <div className="flex items-start gap-3.5 min-w-0 flex-1">
                      <div className={`flex size-12 shrink-0 items-center justify-center rounded-2xl ${
                        isDaThanhLy || isDaHuy
                          ? 'bg-slate-100 text-slate-500 border border-slate-200'
                          : isDaHetHan
                            ? 'bg-rose-50 text-rose-600 border border-rose-200'
                            : isSapHetHan
                              ? 'bg-amber-50 text-amber-600 border border-amber-200'
                              : daKy
                                ? 'bg-emerald-50 text-emerald-600 border border-emerald-200'
                                : 'bg-amber-50 text-amber-600 border border-amber-200'
                      }`}>
                        <FileText className="size-6" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-bold text-slate-500">{hd.maHopDong}</span>
                          <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                            isThue ? 'bg-blue-50 text-blue-700' : 'bg-purple-50 text-purple-700'
                          }`}>
                            {isThue ? 'Hợp đồng thuê' : 'Hợp đồng mua bán'}
                          </span>

                          {/* Huy hiệu trạng thái */}
                          {isDaThanhLy ? (
                            <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold bg-slate-100 text-slate-600 ring-1 ring-slate-200">
                              Đã thanh lý
                            </span>
                          ) : isDaHuy ? (
                            <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold bg-slate-100 text-slate-600 ring-1 ring-slate-200">
                              Đã hủy
                            </span>
                          ) : isDaHetHan ? (
                            <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold bg-rose-50 text-rose-700 ring-1 ring-rose-200">
                              <AlertTriangle className="size-3" /> Đã hết hạn
                            </span>
                          ) : isSapHetHan ? (
                            <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold bg-amber-50 text-amber-700 ring-1 ring-amber-200">
                              <Clock className="size-3" /> Sắp hết hạn (còn {hd.soNgayConLai} ngày)
                            </span>
                          ) : daKy ? (
                            <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200">
                              <CheckCircle2 className="size-3" /> Đang hiệu lực
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold bg-amber-50 text-amber-700 ring-1 ring-amber-200">
                              <AlertTriangle className="size-3" /> Chưa ký
                            </span>
                          )}
                        </div>

                        <h3 className="mt-1 text-base font-bold text-slate-900 leading-snug">
                          {hd.tieuDe}
                        </h3>

                        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                          <span>Căn hộ: <b className="text-slate-800">{hd.maCanHo}</b></span>
                          <span>•</span>
                          <span>Giá trị: <b className="text-slate-800">{formatMoney(hd.giaTri)}{isThue ? '/tháng' : ''}</b></span>
                          <span>•</span>
                          <span>Hiệu lực từ: <b className="text-slate-800">{formatNgay(hd.ngayHieuLuc)}</b></span>
                          {hd.ngayHetHan && (
                            <>
                              <span>•</span>
                              <span>Đến: <b className="text-slate-800">{formatNgay(hd.ngayHetHan)}</b></span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Nút thao tác */}
                    <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center gap-2 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                      {isChoKy ? (
                        <button
                          type="button"
                          onClick={() => setHopDongXemKy(hd)}
                          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-xs sm:text-sm font-semibold text-white shadow-xs hover:bg-blue-700 transition cursor-pointer"
                        >
                          <FileCheck2 className="size-4" /> Ký hợp đồng ngay
                        </button>
                      ) : isDaThanhLy || isDaHuy ? (
                        <button
                          type="button"
                          onClick={() => setHopDongXemKy(hd)}
                          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer shadow-2xs"
                        >
                          <Eye className="size-4 text-slate-500" /> Xem lại hợp đồng
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setHopDongXemKy(hd)}
                          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer shadow-2xs"
                        >
                          <Printer className="size-4 text-slate-500" /> Xem & In hợp đồng A4
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Modal Ký & Xem in Hợp đồng A4 của cư dân */}
      {hopDongXemKy && (
        <Suspense fallback={null}>
          <HopDongA4View
            hopDong={hopDongXemKy}
            isResidentMode={true}
            onClose={() => setHopDongXemKy(null)}
            onSuccess={updated => {
              setHopDongXemKy(updated);
              setDanhSachHopDong(prev => prev.map(x => x.id === updated.id ? updated : x));
            }}
          />
        </Suspense>
      )}
    </div>
  );
}

function BasicPage({ title }: { title: string }) {
  return <div><h1 className="text-2xl font-bold">{title}</h1><p className="mt-2 text-slate-500">Nội dung đang được cập nhật.</p></div>;
}

/* ---------- Notifications ---------- */

function NotificationPanel({ close, openDetail, notices, loading, loggedIn, onMarkAll }: {
  close: () => void;
  openDetail: (id: number) => void;
  notices: NoticeItem[];
  loading: boolean;
  loggedIn: boolean;
  onMarkAll: () => void;
}) {
  const [tab, setTab] = useState<'all' | 'unread'>('all');
  const [filter, setFilter] = useState('Tất cả');
  const [limit, setLimit] = useState(5);

  const unread = notices.filter(n => !n.daDoc);
  const types = ['Tất cả', ...Array.from(new Set(notices.map(noticeType)))];
  const filtered = notices.filter(
    n => (tab === 'all' || !n.daDoc) && (filter === 'Tất cả' || noticeType(n) === filter)
  );
  const items = filtered.slice(0, limit);

  return (
    <div className="fixed inset-0 z-40 bg-slate-900/30 sm:bg-transparent" onClick={close}>
      <section
        onClick={e => e.stopPropagation()}
        className="absolute bottom-0 right-0 flex h-[85vh] w-full flex-col rounded-t-2xl bg-white shadow-xl sm:bottom-auto sm:right-4 sm:top-16 sm:h-auto sm:max-h-[70vh] sm:w-[400px] sm:rounded-xl"
      >
        <div className="mx-auto mt-3 h-1.5 w-12 shrink-0 rounded-full bg-slate-300 sm:hidden" />
        <div className="flex shrink-0 items-center justify-between border-b p-4">
          <h2 className="text-lg font-bold">Thông báo</h2>
          <button onClick={onMarkAll} disabled={!unread.length} className="text-sm text-blue-600 disabled:opacity-40">Đánh dấu tất cả đã đọc</button>
        </div>
        <div className="flex shrink-0 border-b px-4">
          <button onClick={() => setTab('all')} className={`px-3 py-3 text-sm ${tab === 'all' ? 'border-b-2 border-blue-600 text-blue-700' : ''}`}>Tất cả</button>
          <button onClick={() => setTab('unread')} className={`px-3 py-3 text-sm ${tab === 'unread' ? 'border-b-2 border-blue-600 text-blue-700' : ''}`}>Chưa đọc ({unread.length})</button>
        </div>
        <div
          onWheel={e => { if (e.deltaY !== 0) e.currentTarget.scrollLeft += e.deltaY }}
          className="flex shrink-0 gap-2 overflow-x-auto px-4 pb-2 pt-3 [scrollbar-width:thin] [scrollbar-color:#cbd5e1_transparent]"
        >
          {types.map(t => (
            <button
              key={t}
              onClick={() => setFilter(t)}
              className={`shrink-0 whitespace-nowrap rounded-full border px-3 py-1.5 text-xs ${filter === t ? 'border-blue-600 bg-blue-50 text-blue-700' : 'border-slate-200 text-slate-600'}`}
            >
              {t}
            </button>
          ))}
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-4">
          {!loggedIn ? (
            <div className="py-10 text-center text-slate-500">Vui lòng đăng nhập để xem thông báo.</div>
          ) : loading && notices.length === 0 ? (
            <div className="py-10 text-center text-slate-500">Đang tải thông báo...</div>
          ) : items.length ? items.map(n => (
            <button
              key={n.id}
              onClick={() => openDetail(n.id)}
              className="mb-3 block w-full rounded-xl border border-slate-200 bg-white p-4 text-left shadow-sm"
            >
              <div className="flex gap-3">
                <span className={`mt-2 size-2 shrink-0 rounded-full ${n.daDoc ? 'bg-slate-300' : 'bg-amber-500'}`} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <b>{n.tieuDe}</b>
                    {n.ghimThongBao && <Pin className="size-4 text-blue-600" />}
                    {!n.daDoc && <Badge t="blue">Mới</Badge>}
                    {noticePriorityBadge(n.mucDoUuTien)}
                  </div>
                  <p className="mt-1 line-clamp-2 whitespace-pre-line text-sm text-slate-500">{n.tomTat}</p>
                  <p className="mt-2 text-xs text-slate-400">
                    {noticeDate(n.ngayDang)} · {noticeType(n)}{n.soTep > 0 ? ` · ${n.soTep} tệp` : ''}
                  </p>
                </div>
              </div>
            </button>
          )) : (
            <div className="py-10 text-center text-slate-500">Không có thông báo</div>
          )}
        </div>
        {filtered.length > items.length && (
          <div className="shrink-0 border-t p-4">
            <button onClick={() => setLimit(limit + 5)} className="w-full text-sm text-blue-600">Xem thêm ({items.length} / {filtered.length})</button>
          </div>
        )}
      </section>
    </div>
  );
}

function NotificationDetail({ id, close, onOpened }: { id: number; close: () => void; onOpened: (id: number) => void }) {
  const [item, setItem] = useState<any>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const res = await fetchChiTietThongBaoCuDan(id);
        if (cancelled) return;
        if (res.success) {
          setItem(res.data);
          onOpened(id);
        } else {
          setError(res.message || 'Không tải được thông báo');
        }
      } catch (e: any) {
        if (!cancelled) setError(e?.message || 'Không tải được thông báo');
      }
    };
    load();
    return () => { cancelled = true; };
  }, [id]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs transition-opacity"
      onClick={close}
    >
      <div
        onClick={e => e.stopPropagation()}
        className="relative flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl border border-slate-100"
      >
        {/* Nút đóng góc phải */}
        <button
          onClick={close}
          aria-label="Đóng"
          className="absolute top-4 right-4 z-20 flex size-9 items-center justify-center rounded-full bg-slate-100/80 text-slate-400 hover:bg-slate-200 hover:text-slate-700 transition"
        >
          <X className="size-4.5" />
        </button>

        {error ? (
          <div className="p-8 text-center text-sm text-red-600">{error}</div>
        ) : !item ? (
          <div className="flex items-center justify-center py-20 text-sm text-slate-400">
            Đang tải thông báo...
          </div>
        ) : (
          <div className="flex flex-col flex-1 overflow-hidden">
            {/* 1. HEADER: TIÊU ĐỀ + PHÂN LOẠI + LOA PHÁT THANH */}
            <div className="relative overflow-hidden shrink-0 bg-gradient-to-r from-blue-50/60 via-white to-sky-50/70 p-6 pb-6 border-b border-slate-100">
              {/* Ảnh mờ tòa nhà nền góc phải */}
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
                {/* Loa phát thanh 3D */}
                <div className="relative flex size-20 shrink-0 items-center justify-center rounded-3xl bg-gradient-to-br from-blue-100 via-sky-50 to-blue-200/50 p-2 shadow-inner border border-blue-200/60">
                  <Megaphone className="size-10 text-blue-600 -rotate-12 drop-shadow-md" />
                  <span className="absolute -top-1 -right-1 size-3 rounded-full bg-blue-400 opacity-60 animate-pulse" />
                  <span className="absolute top-1 -right-3 size-2 rounded-full bg-blue-300 opacity-80" />
                  <span className="absolute -bottom-1 -left-1.5 size-2 rounded-full bg-sky-400 opacity-70" />
                </div>

                <div className="flex-1 min-w-0">
                  <h2 className="text-lg sm:text-xl font-extrabold leading-snug text-slate-900">
                    {item.tieuDe}
                  </h2>
                  <div className="mt-3.5 flex flex-wrap items-center gap-2">
                    {item.mucDoUuTien === 2 ? (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-3.5 py-1 text-xs font-bold text-rose-700 ring-1 ring-rose-200">
                        <AlertTriangle className="size-3.5" /> Khẩn cấp
                      </span>
                    ) : item.mucDoUuTien === 1 ? (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3.5 py-1 text-xs font-bold text-amber-700 ring-1 ring-amber-200">
                        <AlertTriangle className="size-3.5" /> Quan trọng
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3.5 py-1 text-xs font-bold text-emerald-700 ring-1 ring-emerald-200">
                        <Info className="size-3.5" /> Bình thường
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3.5 py-1 text-xs font-bold text-blue-700 ring-1 ring-blue-200">
                      <Megaphone className="size-3.5" /> {item.tenLoai || 'Thông báo chung'}
                    </span>
                    {item.ghimThongBao && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-700 ring-1 ring-amber-200">
                        <Pin className="size-3.5" /> Đã ghim
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* 2. CÁC TRƯỜNG THÔNG TIN KHỚP FORM TẠO (CÓ Ô KẺ PHÂN BIỆT RÕ RÀNG) */}
            <div className="flex-1 overflow-y-auto p-6 space-y-5">
              {/* Bảng ô kẻ thông tin chung: Ngày thông báo / Ngày kết thúc / Người đăng */}
              <div className="grid grid-cols-1 divide-y sm:grid-cols-3 sm:divide-x sm:divide-y-0 divide-slate-100 rounded-2xl border border-slate-200 bg-slate-50/50 shadow-2xs overflow-hidden">
                {/* Ô 1: Ngày thông báo (Ngày đăng) */}
                <div className="flex items-center gap-3 p-3.5">
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 border border-blue-100 shadow-xs">
                    <Calendar className="size-4.5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Ngày thông báo</p>
                    <p className="font-bold text-slate-900 text-sm">{noticeDate(item.ngayDang) || '—'}</p>
                  </div>
                </div>

                {/* Ô 2: Ngày kết thúc / hết hạn */}
                <div className="flex items-center gap-3 p-3.5">
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 border border-blue-100 shadow-xs">
                    <CalendarCheck className="size-4.5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Ngày hết hạn</p>
                    <p className="font-bold text-slate-900 text-sm">
                      {item.ngayHetHan ? noticeDate(item.ngayHetHan) : 'Không giới hạn'}
                    </p>
                  </div>
                </div>

                {/* Ô 3: Người đăng */}
                <div className="flex items-center gap-3 p-3.5">
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 border border-blue-100 shadow-xs">
                    <User className="size-4.5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Người đăng</p>
                    <p className="font-bold text-slate-900 text-sm truncate">Ban Quản lý</p>
                  </div>
                </div>
              </div>

              {/* Ô kẻ riêng biệt cho trường: NỘI DUNG */}
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
                <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/80 px-4 py-3">
                  <div className="flex items-center gap-2">
                    <FileText className="size-4 text-blue-600" />
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                      Nội dung thông báo
                    </h3>
                  </div>
                  <span className="text-xs text-slate-400 font-medium">Toàn văn</span>
                </div>
                <div className="p-5 text-sm leading-relaxed text-slate-800 whitespace-pre-wrap selection:bg-blue-100">
                  {item.noiDung}
                </div>
              </div>

              {/* Ô kẻ riêng biệt cho trường: TỆP ĐÍNH KÈM (nếu có) */}
              {item.tepDinhKem?.length > 0 && (
                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
                  <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/80 px-4 py-3">
                    <div className="flex items-center gap-2">
                      <Download className="size-4 text-blue-600" />
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                        Tệp đính kèm ({item.tepDinhKem.length})
                      </h3>
                    </div>
                  </div>
                  <div className="p-4 flex flex-col gap-2.5">
                    {item.tepDinhKem.map((t: any) => (
                      <a
                        key={t.id}
                        href={t.duongDanTep.startsWith('http') ? t.duongDanTep : `${API_BASE_URL}/${t.duongDanTep.replace(/^\/+/, '')}`}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center gap-3 rounded-xl border border-slate-200/80 bg-slate-50/60 p-3 text-sm transition hover:border-blue-300 hover:bg-blue-50/40"
                      >
                        <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-blue-100 text-blue-600">
                          <FileText className="size-4.5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-semibold text-slate-800">{t.tenTep}</p>
                          <p className="text-xs text-slate-400">{noticeFileSize(t.dungLuong)}</p>
                        </div>
                        <span className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-2xs hover:border-blue-400 hover:text-blue-600">
                          <Download className="size-3.5" /> Tải về
                        </span>
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {/* Lời kết ký tên */}
              <div className="flex items-center justify-between px-1 text-xs text-slate-500 pt-1">
                <div className="flex items-center gap-2">
                  <div className="h-3.5 w-1 rounded-full bg-blue-600" />
                  <span className="font-bold text-slate-800 tracking-wider">BAN QUẢN LÝ SKYLINE RESIDENCE</span>
                </div>
                <span className="italic">Trân trọng thông báo!</span>
              </div>
            </div>

            {/* 3. FOOTER CÓ NÚT ĐÓNG XANH DƯƠNG NỔI BẬT */}
            <div className="flex items-center justify-end shrink-0 border-t border-slate-100 bg-slate-50/50 px-6 py-4">
              <button
                onClick={close}
                className="rounded-xl bg-blue-600 px-7 py-2.5 text-sm font-semibold text-white shadow-md shadow-blue-200 transition hover:bg-blue-700 active:scale-95"
              >
                Đóng
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------- Background Uốn Lượn 2 Màu (Dual Wave Canvas cho trang con) ---------- */

function SkylineWavyBackground() {
  return (
    <div className="pointer-events-none absolute inset-x-0 top-16 h-[320px] overflow-hidden select-none z-0">
      <svg
        className="absolute top-0 right-0 h-full w-full"
        viewBox="0 0 1440 320"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        preserveAspectRatio="none"
      >
        {/* Mảng uốn lượn bên trái phía sau icon tai nghe */}
        <path
          d="M -40 -10 
             C 40 30, 120 70, 110 140 
             C 95 190, 30 230, -40 260 Z"
          fill="#edf5fe"
        />

        {/* Lớp uốn lượn 1 bên phải (Màu xanh đậm hơn: #dce8fd) */}
        <path
          d="M 800 -10 
             C 880 50, 935 95, 1005 125 
             C 1110 165, 1260 185, 1480 170 
             L 1480 -10 Z"
          fill="#dce8fd"
        />

        {/* Lớp uốn lượn 2 bên phải (Màu xanh nhạt hơn: #edf4fe) */}
        <path
          d="M 990 -10 
             C 1060 55, 1120 105, 1195 130 
             C 1275 155, 1370 170, 1480 175 
             L 1480 -10 Z"
          fill="#edf4fe"
        />
      </svg>

      {/* Đồ họa tòa nhà Skyline nằm trong khối uốn lượn bên phải */}
      <div className="pointer-events-none absolute top-2 sm:top-3 right-2 sm:right-6 h-32 sm:h-36 w-48 sm:w-60 select-none opacity-60 z-0">
        <img
          src="/images/residence/skyline-hero.png"
          alt=""
          className="h-full w-full object-contain object-right-top"
        />
      </div>
    </div>
  );
}

/* ---------- Background Uốn Lượn Cho Trang Cộng Đồng (Không có hình tòa nhà) ---------- */

function CommunityWavyBackground() {
  return (
    <div className="pointer-events-none absolute inset-x-0 top-16 bottom-0 overflow-hidden select-none -z-0">
      {/* Vòm sóng uốn lượn bên trái theo đúng ảnh media_1795344637646_220b4711.jpg */}
      <svg
        className="absolute top-0 left-0 h-[650px] w-[500px]"
        viewBox="0 0 500 650"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Lớp sóng 1 (Màu xanh pastel mềm mại) */}
        <path
          d="M -50 0 
             C 120 40, 260 120, 220 280 
             C 180 430, 40 520, -50 600 Z"
          fill="#eaf2fe"
          opacity="0.8"
        />
        {/* Lớp sóng 2 (Màu xanh đậm hơn một chút, uốn lượn sâu hơn) */}
        <path
          d="M -50 40 
             C 80 80, 180 160, 140 290 
             C 110 400, 10 480, -50 540 Z"
          fill="#dbe9fd"
          opacity="0.6"
        />
      </svg>

      {/* Đường sóng uốn lượn chân trời ở đáy trang */}
      <svg
        className="absolute bottom-0 inset-x-0 h-44 w-full"
        viewBox="0 0 1440 180"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        preserveAspectRatio="none"
      >
        <path
          d="M 0 110 
             C 280 40, 620 140, 980 90 
             C 1200 60, 1360 85, 1440 95 
             L 1440 180 L 0 180 Z"
          fill="#ebf3fe"
          opacity="0.65"
        />
        <path
          d="M 0 135 
             C 320 80, 700 160, 1100 120 
             C 1280 100, 1380 115, 1440 125 
             L 1440 180 L 0 180 Z"
          fill="#f4f8fe"
        />
      </svg>
    </div>
  );
}

/* ---------- Main ---------- */

export default function ResidentPortal({ onLoginClick }: { onLoginClick: () => void }) {
  const [page, setPage] = useState<PageKey>('home');
  const [toast, setToast] = useState<Toast | null>(null);
  const [mobile, setMobile] = useState(false);
  const [notifications, setNotifications] = useState(false);
  const [detail, setDetail] = useState<number | null>(null);
  const [notices, setNotices] = useState<NoticeItem[]>([]);
  const [noticesLoading, setNoticesLoading] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);

  const isLoggedIn = !!localStorage.getItem('token');

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  /** Hiện thông báo yêu cầu đăng nhập; bấm "Đăng nhập" sẽ chuyển sang trang đăng nhập */
  const yeuCauDangNhap = async () => {
    setMobile(false);
    const ok = await confirmDialog({
      title: 'Bạn cần đăng nhập',
      html: 'Vui lòng đăng nhập để sử dụng chức năng này.',
      confirmText: 'Đăng nhập',
      cancelText: 'Để sau',
      icon: 'info',
    });
    if (ok) onLoginClick();
  };

  const go = (p: PageKey) => {
    if (!isLoggedIn && TRANG_CAN_DANG_NHAP.includes(p)) {
      yeuCauDangNhap();
      return;
    }
    setPage(p);
    setMobile(false);
  };
  const openDetail = (id: number) => { setDetail(id); setNotifications(false); };
  const closeNotifications = () => setNotifications(false);

  const unreadCount = notices.filter(n => !n.daDoc).length;

  const loadNotices = async () => {
    if (!isLoggedIn) { setNotices([]); return; }
    setNoticesLoading(true);
    try {
      const res = await fetchThongBaoCuDan(1, 100);
      if (res.success) setNotices(res.data.items);
    } catch {
      // Không báo lỗi liên tục khi chuông tự làm mới
    } finally {
      setNoticesLoading(false);
    }
  };

  // Tải khi vào trang và tự làm mới mỗi 60 giây để chuông cập nhật thông báo mới
  useEffect(() => {
    loadNotices();
    const timer = setInterval(loadNotices, 60000);
    return () => clearInterval(timer);
  }, [isLoggedIn]);

  const openNotifications = () => {
    if (!isLoggedIn) { yeuCauDangNhap(); return; }
    setNotifications(true);
    loadNotices();
  };

  const markAllRead = async () => {
    try {
      const res = await danhDauTatCaThongBaoDaDocApi();
      if (res.success) {
        setNotices(prev => prev.map(n => ({ ...n, daDoc: true })));
        setToast({ message: 'Đã đánh dấu tất cả đã đọc', type: 'success' });
      }
    } catch (e: any) {
      setToast({ message: e?.message || 'Không thực hiện được', type: 'error' });
    }
  };

  const handleOpened = (id: number) =>
    setNotices(prev => prev.map(n => (n.id === id ? { ...n, daDoc: true } : n)));

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('hoVaTen');
    localStorage.removeItem('anhDaiDien');
    localStorage.removeItem('isAdmin');
    setUserMenuOpen(false);
    window.location.reload();
  };

  const content =
    page === 'home' || (!isLoggedIn && TRANG_CAN_DANG_NHAP.includes(page)) ? <HomePage go={go} /> :
    page === 'notices' ? <NoticesPage notices={notices} loading={noticesLoading} loggedIn={isLoggedIn} openDetail={openDetail} markAll={markAllRead} /> :
    page === 'tickets' ? <TicketsPage toast={setToast} /> :
    page === 'bills' ? <BillsPage /> :
    page === 'survey' ? (
      <Suspense fallback={<div className="flex justify-center py-20"><div className="size-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" /></div>}>
        <KhaoSatCuDan />
      </Suspense>
    ) :
    page === 'community' ? (
      <Suspense fallback={<div className="flex justify-center py-20"><div className="size-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" /></div>}>
        <CongDongPage toast={setToast} />
      </Suspense>
    ) :
    page === 'parking' ? <ParkingPage toast={setToast} /> :
    page === 'profile' ? <ProfilePage /> :
    <BasicPage title={navItems.find(n => n.key === page)?.label || ''} />;

  const NAV_ITEMS = [
    { key: 'home', label: 'Trang chủ', icon: Home },
    { key: 'tickets', label: 'Phản ánh & Hỗ trợ', icon: Megaphone },
    { key: 'survey', label: 'Khảo sát', icon: ClipboardList },
    { key: 'community', label: 'Cộng đồng', icon: MessageSquare },
    { key: 'parking', label: 'Phương tiện & Gửi xe', icon: CreditCard },
    { key: 'bills', label: 'Hóa đơn & Thanh toán', icon: Building2 },
  ];

  return (
    <div className="relative flex min-h-screen flex-col bg-[#f4f7fe] text-slate-900 overflow-x-clip">
      {/* Nền uốn lượn cho trang Phản ánh & Hỗ trợ và Cộng đồng */}
      {page === 'tickets' && <SkylineWavyBackground />}
      {page === 'community' && <CommunityWavyBackground />}

      {/* HEADER NAVBAR ĐỒNG BỘ CHO TẤT CẢ CÁC TRANG - Chuẩn mẫu navbar trang chủ */}
      <header className="sticky top-0 z-30 border-b border-[#e2e8f9] bg-[#f4f7fe]">
        <div className="mx-auto flex h-16 max-w-[1440px] w-full items-center justify-between px-4 sm:px-6 lg:px-8">
          {/* Logo Skyline Residence */}
          <button onClick={() => go('home')} className="group flex items-center gap-2.5 mr-3 xl:mr-8 shrink-0">
            <Building2 className="size-7 text-blue-600 transition group-hover:scale-105 shrink-0" />
            <span className="text-lg font-extrabold tracking-tight text-slate-900 group-hover:text-blue-600 transition hidden sm:inline whitespace-nowrap">
              Skyline Residence
            </span>
          </button>

          {/* Menu điều hướng với icon + text */}
          <nav className="hidden h-full items-center gap-1 xl:gap-2 lg:flex whitespace-nowrap shrink-0">
            {NAV_ITEMS.map(n => {
              const Icon = n.icon;
              const isActive = page === n.key;

              return (
                <button
                  key={n.key}
                  onClick={() => go(n.key as PageKey)}
                  className={`relative flex items-center gap-1.5 px-3.5 py-1.5 text-xs xl:text-sm whitespace-nowrap shrink-0 transition rounded-full ${
                    isActive
                      ? 'font-semibold text-blue-600 bg-[#e6f0fe]'
                      : 'font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100/50'
                  }`}
                >
                  <Icon className={`size-4 shrink-0 ${isActive ? 'text-blue-600' : 'text-slate-500'}`} />
                  <span className="whitespace-nowrap">{n.label}</span>
                  {isActive && (
                    <span className="absolute -bottom-2.5 left-3 right-3 h-0.5 rounded-full bg-blue-600" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Nút mở Menu Mobile */}
          <button className="lg:hidden ml-auto mr-3 text-slate-600" onClick={() => setMobile(!mobile)} aria-label="Mở menu">
            {mobile ? <X className="size-6" /> : <Menu className="size-6" />}
          </button>

          {/* Hành động bên phải: Chuông thông báo + Divider + User Profile */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0 whitespace-nowrap">
            <button
              onClick={openNotifications}
              className="relative rounded-full p-2 text-slate-600 transition hover:bg-slate-100/70 hover:text-slate-900 shrink-0"
              aria-label="Thông báo"
            >
              <Bell className="size-5 shrink-0" />
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 flex size-4.5 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white ring-2 ring-white">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            <div className="hidden h-6 w-px bg-slate-300/80 sm:block mx-1 shrink-0" />

            {isLoggedIn ? (
              <div className="relative shrink-0" ref={userMenuRef}>
                <button
                  onClick={() => setUserMenuOpen(!userMenuOpen)}
                  className="flex items-center gap-2 rounded-2xl p-1 transition hover:bg-white/60 shrink-0 whitespace-nowrap"
                  aria-label="Tài khoản"
                  aria-expanded={userMenuOpen}
                >
                  <UserAvatar onLoginClick={onLoginClick} />
                  <ChevronDown className={`size-4 text-slate-400 transition-transform shrink-0 ${userMenuOpen ? 'rotate-180' : ''}`} />
                </button>

                {userMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.15 }}
                    className="absolute right-0 z-50 mt-2 w-52 rounded-2xl border border-slate-100 bg-white p-1.5 shadow-xl"
                  >
                    <button
                      onClick={() => {
                        setUserMenuOpen(false);
                        go('profile');
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 hover:text-blue-600"
                    >
                      <User className="size-4 text-slate-400" />
                      Thông tin của tôi
                    </button>
                    <div className="my-1 border-t border-slate-100" />
                    <button
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-red-600 transition hover:bg-red-50"
                    >
                      <LogOut className="size-4" />
                      Đăng xuất
                    </button>
                  </motion.div>
                )}
              </div>
            ) : (
              <UserAvatar onLoginClick={onLoginClick} />
            )}
          </div>
        </div>

        {/* Menu Mobile */}
        {mobile && (
          <div className="border-t border-slate-200 bg-white p-3 lg:hidden shadow-lg">
            <nav className="flex flex-col gap-1">
              {NAV_ITEMS.map(n => {
                const Icon = n.icon;
                const isActive = page === n.key;
                return (
                  <button
                    key={n.key}
                    onClick={() => {
                      go(n.key as PageKey);
                      setMobile(false);
                    }}
                    className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                      isActive
                        ? 'bg-blue-50 font-semibold text-blue-700'
                        : 'text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <Icon className={`size-4.5 ${isActive ? 'text-blue-600' : 'text-slate-400'}`} />
                    <span>{n.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>
        )}
      </header>

      <main className="relative mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8">
        <ToastView toast={toast} close={() => setToast(null)} />
        {content}
      </main>

      <Footer go={go} />

      {notifications && (
        <NotificationPanel
          close={closeNotifications}
          openDetail={openDetail}
          notices={notices}
          loading={noticesLoading}
          loggedIn={isLoggedIn}
          onMarkAll={markAllRead}
        />
      )}
      {detail !== null && <NotificationDetail id={detail} close={() => setDetail(null)} onOpened={handleOpened} />}
    </div>
  );
}