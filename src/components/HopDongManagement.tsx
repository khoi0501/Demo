import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  FileText,
  Search,
  Plus,
  CheckCircle,
  Clock,
  Printer,
  Edit2,
  Trash2,
  X,
  FileCheck2,
  RefreshCw,
  FileX,
  AlertTriangle,
  Loader2,
  ShieldAlert,
} from 'lucide-react';
import { can } from '../utils/permissionHelper';
import {
  fetchDanhSachHopDong,
  createHopDongApi,
  updateHopDongApi,
  deleteHopDongApi,
  adminXacNhanHopDongApi,
  fetchDanhSachCanHoMasterList,
  fetchDanhSachNguoiDung,
  fetchCuDanTheoCanHo,
} from '../services/api';
import HopDongA4View, { type HopDongData } from './HopDongA4View';
import { notify, confirmDialog } from '../utils/alert';

const DIEU_KHOAN_MAU_THUE = `Điều 1. Mục đích sử dụng căn hộ
Bên thuê sử dụng căn hộ đúng mục đích để ở, không được tự ý sang nhượng hoặc cho bên thứ ba thuê lại khi chưa có sự đồng ý của Bên cho thuê.
Điều 2. Thanh toán chi phí sinh hoạt
Bên thuê tự chi trả các chi phí điện, nước, internet và phí quản lý vận hành phát sinh trong quá trình sử dụng.
Điều 3. Trả lại căn hộ và hoàn trả tiền đặt cọc
Khi hết hạn hợp đồng, Bên thuê bàn giao lại căn hộ nguyên trạng kỹ thuật. Bên cho thuê hoàn trả tiền đặt cọc sau khi đối soát xong các chi phí.`;

const DIEU_KHOAN_MAU_MUA_BAN = `Điều 1. Nghiệm thu và bàn giao căn hộ
Bên Bán có trách nhiệm bàn giao căn hộ và trang thiết bị gắn liền đúng tiến độ và tiêu chuẩn kỹ thuật thiết kế. Hai bên tiến hành ký Biên bản bàn giao thực tế.
Điều 2. Trách nhiệm bảo hành nhà ở
Bên Bán cam kết bảo hành kết cấu nhà ở trong thời hạn 60 tháng kể từ ngày hoàn thành xây dựng và nghiệm thu đưa vào sử dụng theo Luật Nhà ở.
Điều 3. Cấp Giấy chứng nhận quyền sở hữu (Sổ hồng)
Bên Bán có nghĩa vụ nộp hồ sơ xin cấp Giấy chứng nhận quyền sở hữu nhà ở cho Bên Mua trong vòng 50 ngày kể từ ngày Bên Mua hoàn tất nghĩa vụ thanh toán.`;

export interface HopDongPrefillData {
  idCanHo: number;
  maCanHo?: string;
  idNguoiDung: number;
  hoVaTen?: string;
  soDienThoai?: string;
  loaiHopDong: number; // 0: Mua ban, 1: Thue
}

interface HopDongManagementProps {
  initialPrefill?: HopDongPrefillData | null;
  onClearPrefill?: () => void;
}

export default function HopDongManagement({ initialPrefill, onClearPrefill }: HopDongManagementProps = {}) {
  const [danhSach, setDanhSach] = useState<HopDongData[]>([]);
  const [loading, setLoading] = useState(false);
  const [keyword, setKeyword] = useState('');
  const [loaiHopDong, setLoaiHopDong] = useState<string>('');
  const [trangThai, setTrangThai] = useState<string>('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const pageSize = 15;

  // Modal / Drawer states
  const [hopDongXemIn, setHopDongXemIn] = useState<HopDongData | null>(null);
  const [openDrawer, setOpenDrawer] = useState(false);
  const [editingHopDong, setEditingHopDong] = useState<HopDongData | null>(null);

  // Form states
  const [dsCanHo, setDsCanHo] = useState<any[]>([]);
  const [dsNguoiDung, setDsNguoiDung] = useState<any[]>([]);
  const [dsCuDanCanHo, setDsCuDanCanHo] = useState<any[]>([]);
  const [loadingCuDan, setLoadingCuDan] = useState(false);

  // Danh sách người dùng hệ thống không nằm trong cư dân hiện tại của căn hộ
  const otherUsers = useMemo(() => {
    if (!Array.isArray(dsNguoiDung)) return [];
    const existingIds = new Set(dsCuDanCanHo.map(u => String(u.idNguoiDung)));
    return dsNguoiDung.filter(u => !existingIds.has(String(u.id)));
  }, [dsNguoiDung, dsCuDanCanHo]);
  const [formData, setFormData] = useState({
    idCanHo: '',
    idNguoiDung: '',
    loaiHopDong: 1, // 1: Thue, 0: Mua ban
    tieuDe: '',
    giaTri: '',
    tienDatCoc: '',
    chuKyThanhToan: 1,
    ngayHieuLuc: new Date().toISOString().split('T')[0],
    ngayHetHan: '',
    dieuKhoan: '',
    ghiChu: '',
    tuDongLienKetCuDan: true,
  });
  const [submitting, setSubmitting] = useState(false);

  // Fetch contracts
  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetchDanhSachHopDong(page, pageSize, keyword, loaiHopDong, trangThai);
      if (res.success) {
        setDanhSach(res.data || []);
        setTotal(res.total || 0);
      }
    } catch (e: any) {
      notify(e.message || 'Lỗi khi tải danh sách hợp đồng', 'error');
    } finally {
      setLoading(false);
    }
  }, [page, keyword, loaiHopDong, trangThai]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Load dropdowns for creation
  const loadDropdowns = async (prefillData?: HopDongPrefillData | null) => {
    try {
      const [resCanHo, resNguoiDung] = await Promise.all([
        fetchDanhSachCanHoMasterList(),
        fetchDanhSachNguoiDung(1, 300),
      ]);
      let canHoItems = Array.isArray(resCanHo?.data?.items)
        ? resCanHo.data.items
        : Array.isArray(resCanHo?.data)
          ? resCanHo.data
          : [];
      let nguoiDungItems = Array.isArray(resNguoiDung?.data?.items)
        ? resNguoiDung.data.items
        : Array.isArray(resNguoiDung?.data)
          ? resNguoiDung.data
          : [];

      if (prefillData) {
        if (!canHoItems.some((c: any) => c.id === prefillData.idCanHo)) {
          canHoItems = [
            { id: prefillData.idCanHo, maCanHo: prefillData.maCanHo || `Căn hộ #${prefillData.idCanHo}`, soTang: 1 },
            ...canHoItems,
          ];
        }
        if (!nguoiDungItems.some((u: any) => u.id === prefillData.idNguoiDung)) {
          nguoiDungItems = [
            {
              id: prefillData.idNguoiDung,
              hoVaTen: prefillData.hoVaTen || `Cư dân #${prefillData.idNguoiDung}`,
              soDienThoai: prefillData.soDienThoai || '',
            },
            ...nguoiDungItems,
          ];
        }
      }

      setDsCanHo(canHoItems);
      const sortedNguoiDung = [...nguoiDungItems].sort((a, b) =>
        (a.hoVaTen || '').localeCompare(b.hoVaTen || '', 'vi')
      );
      setDsNguoiDung(sortedNguoiDung);
    } catch {
      setDsCanHo([]);
      setDsNguoiDung([]);
    }
  };

  // Nạp danh sách cư dân đang ở của căn hộ đã chọn (sắp xếp A-Z theo họ tên tiếng Việt)
  const loadCuDanCuaCanHo = async (canHoId: string | number, preselectedUserId?: string | number) => {
    if (!canHoId) {
      setDsCuDanCanHo([]);
      return;
    }

    try {
      setLoadingCuDan(true);
      const res = await fetchCuDanTheoCanHo(Number(canHoId));
      let items: any[] = Array.isArray(res?.data) ? res.data : [];

      // Sắp xếp cư dân theo thứ tự bảng chữ cái tiếng Việt A-Z
      items.sort((a, b) => (a.hoVaTen || '').localeCompare(b.hoVaTen || '', 'vi'));

      // Nếu có preselectedUserId (từ initialPrefill hoặc edit) mà chưa có trong danh sách, giữ lại để không mất
      if (preselectedUserId && !items.some(u => String(u.idNguoiDung) === String(preselectedUserId))) {
        const found = dsNguoiDung.find(u => String(u.id) === String(preselectedUserId));
        if (found) {
          items.push({
            idNguoiDung: found.id,
            hoVaTen: found.hoVaTen,
            soDienThoai: found.soDienThoai,
            tenLoaiQuanHe: 'Cư dân',
            laNguoiDaiDien: false,
          });
          items.sort((a, b) => (a.hoVaTen || '').localeCompare(b.hoVaTen || '', 'vi'));
        }
      }

      setDsCuDanCanHo(items);

      // Tự động chọn người thuê/mua phù hợp:
      if (preselectedUserId && items.some(u => String(u.idNguoiDung) === String(preselectedUserId))) {
        setFormData(prev => ({ ...prev, idNguoiDung: String(preselectedUserId) }));
      } else if (items.length === 1) {
        setFormData(prev => ({ ...prev, idNguoiDung: String(items[0].idNguoiDung) }));
      } else {
        const daiDien = items.find(u => u.laNguoiDaiDien);
        if (daiDien) {
          setFormData(prev => ({ ...prev, idNguoiDung: String(daiDien.idNguoiDung) }));
        }
      }
    } catch {
      setDsCuDanCanHo([]);
    } finally {
      setLoadingCuDan(false);
    }
  };

  // Tự động mở form và điền sẵn dữ liệu nếu nhận initialPrefill từ trang khác
  useEffect(() => {
    if (initialPrefill) {
      if (!can('HOP_DONG.TAO')) {
        notify('Tài khoản của bạn không có quyền tạo hợp đồng mới (HOP_DONG.TAO)', 'error');
        onClearPrefill?.();
        return;
      }
      setEditingHopDong(null);
      setFormData({
        idCanHo: String(initialPrefill.idCanHo),
        idNguoiDung: String(initialPrefill.idNguoiDung),
        loaiHopDong: initialPrefill.loaiHopDong,
        tieuDe:
          initialPrefill.loaiHopDong === 0
            ? `HỢP ĐỒNG MUA BÁN CĂN HỘ ${initialPrefill.maCanHo || ''}`.trim()
            : `HỢP ĐỒNG THUÊ CĂN HỘ ${initialPrefill.maCanHo || ''}`.trim(),
        giaTri: '',
        tienDatCoc: '',
        chuKyThanhToan: 1,
        ngayHieuLuc: new Date().toISOString().split('T')[0],
        ngayHetHan: '',
        dieuKhoan: initialPrefill.loaiHopDong === 0 ? DIEU_KHOAN_MAU_MUA_BAN : DIEU_KHOAN_MAU_THUE,
        ghiChu: '',
        tuDongLienKetCuDan: true,
      });
      loadDropdowns(initialPrefill);
      loadCuDanCuaCanHo(initialPrefill.idCanHo, initialPrefill.idNguoiDung);
      setOpenDrawer(true);
      onClearPrefill?.();
    }
  }, [initialPrefill, onClearPrefill]);

  const getAutoContractTitle = (loaiHd: number, canHoId: string) => {
    const ch = dsCanHo.find(c => String(c.id) === String(canHoId));
    const maCH = ch ? ch.maCanHo : '';
    const prefix = loaiHd === 1 ? 'HỢP ĐỒNG THUÊ CĂN HỘ' : 'HỢP ĐỒNG MUA BÁN CĂN HỘ';
    return maCH ? `${prefix} ${maCH}` : prefix;
  };

  const handleOpenCreate = () => {
    setEditingHopDong(null);
    setDsCuDanCanHo([]);
    setFormData({
      idCanHo: '',
      idNguoiDung: '',
      loaiHopDong: 1,
      tieuDe: 'HỢP ĐỒNG THUÊ CĂN HỘ',
      giaTri: '',
      tienDatCoc: '',
      chuKyThanhToan: 1,
      ngayHieuLuc: new Date().toISOString().split('T')[0],
      ngayHetHan: '',
      dieuKhoan: DIEU_KHOAN_MAU_THUE,
      ghiChu: '',
      tuDongLienKetCuDan: true,
    });
    loadDropdowns();
    setOpenDrawer(true);
  };

  const handleOpenEdit = (h: HopDongData) => {
    setEditingHopDong(h);
    setFormData({
      idCanHo: String(h.idCanHo),
      idNguoiDung: String(h.idNguoiDung),
      loaiHopDong: h.loaiHopDong,
      tieuDe: h.tieuDe,
      giaTri: String(h.giaTri),
      tienDatCoc: h.tienDatCoc ? String(h.tienDatCoc) : '',
      chuKyThanhToan: h.chuKyThanhToan || 1,
      ngayHieuLuc: h.ngayHieuLuc?.split('T')[0] || '',
      ngayHetHan: h.ngayHetHan?.split('T')[0] || '',
      dieuKhoan: h.dieuKhoan || '',
      ghiChu: h.ghiChu || '',
      tuDongLienKetCuDan: false,
    });
    loadDropdowns();
    loadCuDanCuaCanHo(h.idCanHo, h.idNguoiDung);
    setOpenDrawer(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.idCanHo || !formData.idNguoiDung || !formData.ngayHieuLuc) {
      notify('Vui lòng điền đầy đủ các thông tin bắt buộc!', 'error');
      return;
    }

    try {
      setSubmitting(true);
      if (editingHopDong) {
        // Cập nhật
        const payload = {
          tieuDe: formData.tieuDe,
          giaTri: Number(formData.giaTri) || 0,
          tienDatCoc: formData.tienDatCoc ? Number(formData.tienDatCoc) : 0,
          chuKyThanhToan: Number(formData.chuKyThanhToan) || 1,
          ngayHieuLuc: formData.ngayHieuLuc,
          ngayHetHan: formData.ngayHetHan || null,
          dieuKhoan: formData.dieuKhoan,
          ghiChu: formData.ghiChu,
        };
        const res = await updateHopDongApi(editingHopDong.id, payload);
        if (res.success) {
          notify('Cập nhật hợp đồng thành công!', 'success');
          setOpenDrawer(false);
          loadData();
        } else {
          notify(res.message || 'Lỗi cập nhật', 'error');
        }
      } else {
        // Tạo mới
        const payload = {
          idCanHo: Number(formData.idCanHo),
          idNguoiDung: Number(formData.idNguoiDung),
          loaiHopDong: Number(formData.loaiHopDong),
          tieuDe: formData.tieuDe,
          giaTri: Number(formData.giaTri) || 0,
          tienDatCoc: formData.tienDatCoc ? Number(formData.tienDatCoc) : 0,
          chuKyThanhToan: Number(formData.chuKyThanhToan) || 1,
          ngayHieuLuc: formData.ngayHieuLuc,
          ngayHetHan: formData.ngayHetHan || null,
          dieuKhoan: formData.dieuKhoan,
          ghiChu: formData.ghiChu,
          tuDongLienKetCuDan: formData.tuDongLienKetCuDan,
        };
        const res = await createHopDongApi(payload);
        if (res.success) {
          notify('Tạo hợp đồng thành công!', 'success');
          setOpenDrawer(false);
          loadData();
        } else {
          notify(res.message || 'Lỗi tạo hợp đồng', 'error');
        }
      }
    } catch (e: any) {
      notify(e.message || 'Lỗi xử lý hợp đồng', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: number) => {
    const ok = await confirmDialog({
      title: 'Xóa hợp đồng này?',
      html: 'Bạn có chắc muốn xóa hợp đồng này không? Dữ liệu không thể phục hồi.',
      danger: true,
    });
    if (!ok) return;

    try {
      const res = await deleteHopDongApi(id);
      if (res.success) {
        notify('Đã xóa hợp đồng thành công!', 'success');
        loadData();
      } else {
        notify(res.message || 'Lỗi xóa hợp đồng', 'error');
      }
    } catch (e: any) {
      notify(e.message || 'Lỗi khi xóa', 'error');
    }
  };

  const handleAdminConfirmSigned = async (h: HopDongData) => {
    const ok = await confirmDialog({
      title: 'Xác nhận hợp đồng đã ký?',
      html: `Xác nhận cư dân <b>${h.hoVaTen}</b> đã ký bản giấy hợp đồng này và cập nhật trạng thái đã ký?`,
    });
    if (!ok) return;

    try {
      const res = await adminXacNhanHopDongApi(h.id, 'Admin xác nhận bản giấy đã ký');
      if (res.success) {
        notify('Hợp đồng đã được cập nhật trạng thái đã ký thành công!', 'success');
        loadData();
      } else {
        notify(res.message || 'Lỗi xác nhận', 'error');
      }
    } catch (e: any) {
      notify(e.message || 'Lỗi hệ thống', 'error');
    }
  };

  const handleThanhLyHopDong = async (h: HopDongData) => {
    if (h.loaiHopDong !== 1) {
      notify('Chỉ hợp đồng thuê căn hộ mới được phép thanh lý!', 'error');
      return;
    }
    const ok = await confirmDialog({
      title: 'Xác nhận thanh lý hợp đồng?',
      html: `Bạn có chắc chắn muốn <b>thanh lý</b> hợp đồng <b>${h.maHopDong}</b> của cư dân <b>${h.hoVaTen}</b> không?<br/><span class="text-xs text-slate-500">Hợp đồng sẽ chuyển sang trạng thái Đã thanh lý và chấm dứt hiệu lực pháp lý.</span>`,
    });
    if (!ok) return;

    try {
      const res = await updateHopDongApi(h.id, {
        trangThai: 2,
        ghiChu: `Thanh lý hợp đồng ngày ${new Date().toLocaleDateString('vi-VN')}`
      });
      if (res.success) {
        notify('Đã chuyển hợp đồng sang trạng thái Đã thanh lý!', 'success');
        loadData();
      } else {
        notify(res.message || 'Lỗi khi thanh lý hợp đồng', 'error');
      }
    } catch (e: any) {
      notify(e.message || 'Lỗi hệ thống', 'error');
    }
  };

  const formatVND = (v: number) => new Intl.NumberFormat('vi-VN').format(v) + 'đ';

  const formatDDMMYYYY = (dStr?: string | null) => {
    if (!dStr) return '';
    const cleanStr = dStr.split('T')[0].trim();
    if (cleanStr.includes('/')) return cleanStr;
    const parts = cleanStr.split('-');
    if (parts.length === 3 && parts[0].length === 4) {
      return `${parts[2].padStart(2, '0')}/${parts[1].padStart(2, '0')}/${parts[0]}`;
    }
    return cleanStr;
  };

  if (!can('HOP_DONG.XEM')) {
    return (
      <div className="flex h-96 flex-col items-center justify-center rounded-3xl border border-dashed border-rose-200 bg-white p-8 text-center text-slate-500">
        <ShieldAlert className="size-12 text-rose-400 mb-3" />
        <p className="text-base font-semibold text-slate-800">Bạn không có quyền truy cập</p>
        <p className="text-xs text-slate-400 mt-1">
          Tài khoản của bạn chưa được cấp quyền xem phân hệ Quản lý hợp đồng (HOP_DONG.XEM). Vui lòng liên hệ Quản trị viên.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Tiêu đề & Nút Tạo mới */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-2.5">
            <div className="flex size-10 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm">
              <FileCheck2 className="size-5" />
            </div>
            Quản lý hợp đồng
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Quản lý hợp đồng thuê và mua bán căn hộ, xác thực chữ ký điện tử & in ấn văn bản A4 chuẩn.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadData}
            title="Làm mới dữ liệu"
            className="flex size-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 transition shadow-xs cursor-pointer"
          >
            <RefreshCw className={`size-4 ${loading ? 'animate-spin text-blue-600' : ''}`} />
          </button>
          {can('HOP_DONG.TAO') && (
            <button
              type="button"
              onClick={handleOpenCreate}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 transition cursor-pointer"
            >
              <Plus className="size-4" /> Tạo hợp đồng mới
            </button>
          )}
        </div>
      </div>

      {/* Bộ lọc & Tìm kiếm */}
      <div className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:grid-cols-4">
        {/* Input Tìm kiếm */}
        <div className="relative sm:col-span-2">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={keyword}
            onChange={e => {
              setKeyword(e.target.value);
              setPage(1);
            }}
            placeholder="Tìm theo tên người thuê/mua, căn hộ, mã HĐ, SĐT, CCCD..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 pl-10 pr-4 text-sm text-slate-800 placeholder-slate-400 focus:border-blue-500 focus:bg-white focus:outline-hidden"
          />
        </div>

        {/* Lọc loại hợp đồng */}
        <div>
          <select
            value={loaiHopDong}
            onChange={e => {
              setLoaiHopDong(e.target.value);
              setPage(1);
            }}
            className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-700 focus:border-blue-500 focus:bg-white focus:outline-hidden cursor-pointer"
          >
            <option value="">Tất cả loại hợp đồng</option>
            <option value="1">Hợp đồng thuê căn hộ</option>
            <option value="0">Hợp đồng mua bán căn hộ</option>
          </select>
        </div>

        {/* Lọc trạng thái */}
        <div>
          <select
            value={trangThai}
            onChange={e => {
              setTrangThai(e.target.value);
              setPage(1);
            }}
            className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-700 focus:border-blue-500 focus:bg-white focus:outline-hidden cursor-pointer"
          >
            <option value="">Tất cả trạng thái</option>
            <option value="0">Chưa ký (Chờ ký)</option>
            <option value="1">Đang hiệu lực</option>
            <option value="5">Sắp hết hạn (trong 20 ngày)</option>
            <option value="4">Đã hết hạn</option>
            <option value="2">Đã thanh lý</option>
          </select>
        </div>
      </div>

      {/* Bảng danh sách hợp đồng */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-600">
            <thead className="border-b border-slate-200 bg-slate-50/75 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3.5">Mã hợp đồng</th>
                <th className="px-5 py-3.5">Loại hợp đồng</th>
                <th className="px-5 py-3.5">Căn hộ</th>
                <th className="px-5 py-3.5">Người thuê / mua</th>
                <th className="px-5 py-3.5 text-right">Giá trị</th>
                <th className="px-5 py-3.5">Thời hạn</th>
                <th className="px-5 py-3.5 text-center">Trạng thái</th>
                <th className="px-5 py-3.5 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">
                    <div className="inline-block size-6 animate-spin rounded-full border-2 border-blue-600 border-t-transparent mb-2" />
                    <p>Đang tải danh sách hợp đồng...</p>
                  </td>
                </tr>
              ) : danhSach.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">
                    <FileText className="mx-auto size-10 stroke-[1.2] text-slate-300 mb-2" />
                    <p className="font-medium text-slate-600">Chưa có hợp đồng nào</p>
                    <p className="text-xs text-slate-400 mt-0.5">Bấm nút "Tạo hợp đồng mới" để thêm hợp đồng đầu tiên.</p>
                  </td>
                </tr>
              ) : (
                danhSach.map(h => (
                  <tr key={h.id} className="hover:bg-slate-50/80 transition">
                    {/* Mã HĐ */}
                    <td className="px-5 py-4 font-mono font-semibold text-slate-900">
                      {h.maHopDong}
                    </td>

                    {/* Loại HĐ */}
                    <td className="px-5 py-4">
                      <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        h.loaiHopDong === 0
                          ? 'bg-purple-50 text-purple-700 ring-1 ring-purple-200'
                          : 'bg-blue-50 text-blue-700 ring-1 ring-blue-200'
                      }`}>
                        {h.loaiHopDong === 0 ? 'Mua bán' : 'Thuê'}
                      </span>
                    </td>

                    {/* Căn hộ */}
                    <td className="px-5 py-4">
                      <div className="font-semibold text-slate-900">{h.maCanHo}</div>
                      <div className="text-xs text-slate-400">Tầng {h.soTang} • {h.tenToaNha}</div>
                    </td>

                    {/* Người thuê/mua */}
                    <td className="px-5 py-4">
                      <div className="font-semibold text-slate-900">{h.hoVaTen}</div>
                      <div className="text-xs text-slate-400">
                        {h.soDienThoai ? `SĐT: ${h.soDienThoai}` : (h.soCccd ? `CCCD: ${h.soCccd}` : 'Chưa có SĐT')}
                      </div>
                    </td>

                    {/* Giá trị */}
                    <td className="px-5 py-4 text-right font-medium text-slate-900">
                      {formatVND(h.giaTri)}
                      {h.loaiHopDong === 1 && <span className="text-xs text-slate-400 font-normal">/tháng</span>}
                    </td>

                    {/* Thời hạn */}
                    <td className="px-5 py-4 text-xs">
                      <div>Từ: <span className="font-medium text-slate-700">{formatDDMMYYYY(h.ngayHieuLuc)}</span></div>
                      {h.loaiHopDong === 1 ? (
                        h.ngayHetHan ? (
                          <div>Đến: <span className="font-medium text-slate-700">{formatDDMMYYYY(h.ngayHetHan)}</span></div>
                        ) : (
                          <div className="text-slate-400 italic">Chưa xác định</div>
                        )
                      ) : (
                        <div className="text-emerald-700 font-medium">Sở hữu lâu dài</div>
                      )}
                    </td>

                    {/* Trạng thái */}
                    <td className="px-5 py-4 text-center">
                      <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
                        h.trangThai === 2
                          ? 'bg-slate-100 text-slate-600 ring-1 ring-slate-200'
                          : (h.trangThai === 1
                            ? (h.daHetHan
                              ? 'bg-rose-50 text-rose-700 ring-1 ring-rose-200'
                              : (h.sapHetHan
                                ? 'bg-amber-50 text-amber-700 ring-1 ring-amber-200'
                                : 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'))
                            : 'bg-amber-50 text-amber-700 ring-1 ring-amber-200')
                      }`}>
                        {h.trangThai === 2 && <FileX className="size-3" />}
                        {h.trangThai === 1 && !h.daHetHan && !h.sapHetHan && <CheckCircle className="size-3" />}
                        {h.trangThai === 1 && (h.daHetHan || h.sapHetHan) && <AlertTriangle className="size-3" />}
                        {h.trangThai === 0 && <Clock className="size-3" />}
                        {h.tenTrangThai}
                      </span>
                    </td>

                    {/* Thao tác */}
                    <td className="px-5 py-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {/* Nút Xem / In A4 */}
                        <button
                          type="button"
                          onClick={() => setHopDongXemIn(h)}
                          title="Xem & In hợp đồng A4"
                          className="flex size-8 items-center justify-center rounded-lg border border-slate-200 text-blue-600 hover:bg-blue-50 transition cursor-pointer"
                        >
                          <Printer className="size-4" />
                        </button>

                        {/* Admin xác nhận đã ký tay nếu trạng thái là Chưa ký */}
                        {h.trangThai === 0 && can('HOP_DONG.XAC_NHAN_KY') && (
                          <button
                            type="button"
                            onClick={() => handleAdminConfirmSigned(h)}
                            title="Xác nhận cư dân đã ký bản giấy"
                            className="flex size-8 items-center justify-center rounded-lg border border-emerald-200 text-emerald-600 hover:bg-emerald-50 transition cursor-pointer"
                          >
                            <CheckCircle className="size-4" />
                          </button>
                        )}

                        {/* Nút Sửa: Chỉ sửa khi hợp đồng nháp chưa ký */}
                        {h.trangThai === 0 && can('HOP_DONG.SUA') && (
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(h)}
                            title="Chỉnh sửa thông tin hợp đồng nháp"
                            className="flex size-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 transition cursor-pointer"
                          >
                            <Edit2 className="size-4" />
                          </button>
                        )}

                        {/* Nút Thanh lý hợp đồng: Chỉ hiện khi Đã ký và là Hợp đồng Thuê (loaiHopDong === 1) */}
                        {h.trangThai === 1 && h.loaiHopDong === 1 && can('HOP_DONG.THANH_LY') && (
                          <button
                            type="button"
                            onClick={() => handleThanhLyHopDong(h)}
                            title="Thanh lý hợp đồng (Chấm dứt hiệu lực)"
                            className="flex size-8 items-center justify-center rounded-lg border border-amber-200 text-amber-600 hover:bg-amber-50 transition cursor-pointer"
                          >
                            <FileX className="size-4" />
                          </button>
                        )}

                        {/* Nút Xóa: Chỉ cho phép xóa hợp đồng nháp chưa ký */}
                        {h.trangThai === 0 && can('HOP_DONG.XOA') && (
                          <button
                            type="button"
                            onClick={() => handleDelete(h.id)}
                            title="Xóa hợp đồng nháp"
                            className="flex size-8 items-center justify-center rounded-lg border border-slate-200 text-rose-500 hover:bg-rose-50 transition cursor-pointer"
                          >
                            <Trash2 className="size-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between border-t border-slate-200 px-5 py-3 text-xs text-slate-500">
          <span>Tổng cộng: <b className="text-slate-800">{total}</b> hợp đồng</span>
          <span>Trang {page}</span>
        </div>
      </div>

      {/* Drawer Tạo / Sửa hợp đồng */}
      {openDrawer && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-xs transition-opacity" onClick={() => setOpenDrawer(false)}>
          <aside
            onClick={e => e.stopPropagation()}
            className="flex h-full w-full max-w-xl flex-col bg-white shadow-2xl transition-transform animate-in slide-in-from-right duration-200"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-100 p-5">
              <h2 className="text-lg font-bold text-slate-800">
                {editingHopDong ? 'Chỉnh sửa hợp đồng' : 'Tạo hợp đồng mới'}
              </h2>
              <button
                onClick={() => setOpenDrawer(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition"
              >
                <X className="size-5" />
              </button>
            </div>

            {/* Form body */}
            <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-4 text-sm text-slate-700">
              {/* Chọn loại hợp đồng */}
              <div>
                <label className="block font-semibold text-slate-800 mb-1.5">
                  Loại hợp đồng <span className="text-red-500">*</span>
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className={`flex items-center justify-center gap-2 rounded-xl border p-3 font-semibold cursor-pointer transition ${formData.loaiHopDong === 1 ? 'border-blue-600 bg-blue-50 text-blue-700' : 'border-slate-200 hover:bg-slate-50'}`}>
                    <input
                      type="radio"
                      name="loaiHopDong"
                      value={1}
                      checked={formData.loaiHopDong === 1}
                      onChange={() => {
                        const newLoai = 1;
                        const shouldUpdateTitle = !formData.tieuDe || formData.tieuDe.startsWith('HỢP ĐỒNG');
                        const shouldUpdateClause = !formData.dieuKhoan || formData.dieuKhoan === DIEU_KHOAN_MAU_MUA_BAN;
                        setFormData({
                          ...formData,
                          loaiHopDong: newLoai,
                          tieuDe: shouldUpdateTitle ? getAutoContractTitle(newLoai, formData.idCanHo) : formData.tieuDe,
                          dieuKhoan: shouldUpdateClause ? DIEU_KHOAN_MAU_THUE : formData.dieuKhoan,
                        });
                      }}
                      className="hidden"
                    />
                    Hợp đồng thuê căn hộ
                  </label>
                  <label className={`flex items-center justify-center gap-2 rounded-xl border p-3 font-semibold cursor-pointer transition ${formData.loaiHopDong === 0 ? 'border-blue-600 bg-blue-50 text-blue-700' : 'border-slate-200 hover:bg-slate-50'}`}>
                    <input
                      type="radio"
                      name="loaiHopDong"
                      value={0}
                      checked={formData.loaiHopDong === 0}
                      onChange={() => {
                        const newLoai = 0;
                        const shouldUpdateTitle = !formData.tieuDe || formData.tieuDe.startsWith('HỢP ĐỒNG');
                        const shouldUpdateClause = !formData.dieuKhoan || formData.dieuKhoan === DIEU_KHOAN_MAU_THUE;
                        setFormData({
                          ...formData,
                          loaiHopDong: newLoai,
                          tieuDe: shouldUpdateTitle ? getAutoContractTitle(newLoai, formData.idCanHo) : formData.tieuDe,
                          dieuKhoan: shouldUpdateClause ? DIEU_KHOAN_MAU_MUA_BAN : formData.dieuKhoan,
                        });
                      }}
                      className="hidden"
                    />
                    Hợp đồng mua bán căn hộ
                  </label>
                </div>
              </div>

              {/* Chọn Căn hộ */}
              <div>
                <label className="block font-semibold text-slate-800 mb-1">
                  Căn hộ <span className="text-red-500">*</span>
                </label>
                <select
                  disabled={!!editingHopDong}
                  value={formData.idCanHo}
                  onChange={e => {
                    const newCanHoId = e.target.value;
                    const shouldUpdate = !formData.tieuDe || formData.tieuDe.startsWith('HỢP ĐỒNG');
                    setFormData({
                      ...formData,
                      idCanHo: newCanHoId,
                      idNguoiDung: '',
                      tieuDe: shouldUpdate ? getAutoContractTitle(formData.loaiHopDong, newCanHoId) : formData.tieuDe,
                    });
                    if (newCanHoId) {
                      loadCuDanCuaCanHo(newCanHoId);
                    } else {
                      setDsCuDanCanHo([]);
                    }
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-white p-2.5 text-sm text-slate-800 focus:border-blue-500 focus:outline-hidden disabled:bg-slate-100 cursor-pointer"
                  required
                >
                  <option value="">-- Chọn căn hộ --</option>
                  {Array.isArray(dsCanHo) && dsCanHo.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.maCanHo} - Tầng {c.soTang} ({c.tenToaNha || 'Tòa nhà'})
                    </option>
                  ))}
                </select>
              </div>

              {/* Chọn Người dùng */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block font-semibold text-slate-800">
                    {formData.loaiHopDong === 1 ? 'Người thuê căn hộ (Bên B)' : 'Người mua căn hộ / Chủ hộ mới (Bên B)'} <span className="text-red-500">*</span>
                  </label>
                  {formData.idCanHo && !loadingCuDan && dsCuDanCanHo.length > 0 && (
                    <span className="text-xs text-slate-500">
                      Cư dân hiện tại: <b className="text-blue-600">{dsCuDanCanHo.length}</b> người
                    </span>
                  )}
                </div>

                {!formData.idCanHo ? (
                  <select
                    disabled
                    value=""
                    className="w-full rounded-xl border border-slate-200 bg-slate-100 p-2.5 text-sm text-slate-400 cursor-not-allowed"
                  >
                    <option value="">-- Vui lòng chọn căn hộ trước --</option>
                  </select>
                ) : loadingCuDan ? (
                  <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-sm text-slate-500">
                    <Loader2 className="size-4 animate-spin text-blue-600" />
                    <span>Đang nạp danh sách người dùng...</span>
                  </div>
                ) : (
                  <select
                    disabled={!!editingHopDong}
                    value={formData.idNguoiDung}
                    onChange={e => setFormData({ ...formData, idNguoiDung: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white p-2.5 text-sm text-slate-800 focus:border-blue-500 focus:outline-hidden disabled:bg-slate-100 cursor-pointer"
                    required
                  >
                    <option value="">-- Chọn người {formData.loaiHopDong === 1 ? 'thuê' : 'mua'} căn hộ --</option>
                    {dsCuDanCanHo.length > 0 && (
                      <optgroup label="Cư dân đang ở tại căn hộ này">
                        {dsCuDanCanHo.map(u => {
                          const roleText = formData.loaiHopDong === 1
                            ? 'Người thuê'
                            : (u.tenLoaiQuanHe === 'Người thuê' ? 'Bên mua (Chuyển thành Chủ hộ)' : 'Bên mua / Chủ hộ');
                          return (
                            <option key={u.idNguoiDung} value={u.idNguoiDung}>
                              {u.hoVaTen} {u.soDienThoai ? `- ${u.soDienThoai}` : ''} ({roleText}{u.laNguoiDaiDien ? ' - Đại diện' : ''})
                            </option>
                          );
                        })}
                      </optgroup>
                    )}
                    {otherUsers.length > 0 && (
                      <optgroup label={dsCuDanCanHo.length > 0 ? "Người dùng khác trong hệ thống (Người mua/thuê mới)" : "Danh sách người dùng hệ thống"}>
                        {otherUsers.map(u => (
                          <option key={u.id} value={u.id}>
                            {u.hoVaTen} {u.soDienThoai ? `- ${u.soDienThoai}` : ''} ({formData.loaiHopDong === 1 ? 'Khách thuê mới' : 'Khách mua mới'})
                          </option>
                        ))}
                      </optgroup>
                    )}
                  </select>
                )}

                {/* Chú thích thông minh theo loại hợp đồng */}
                {formData.loaiHopDong === 0 && (
                  <p className="mt-1.5 text-xs text-blue-600 bg-blue-50/80 p-2 rounded-lg border border-blue-100 flex items-center gap-1.5">
                    <CheckCircle className="size-3.5 shrink-0" />
                    <span>Sau khi tạo hợp đồng mua bán, hệ thống sẽ tự động cập nhật vai trò của cư dân này thành <b>Chủ hộ (Chủ sở hữu căn hộ)</b>.</span>
                  </p>
                )}
              </div>

              {/* Tiêu đề */}
              <div>
                <label className="block font-semibold text-slate-800 mb-1">
                  Tiêu đề hợp đồng (tùy chọn)
                </label>
                <input
                  type="text"
                  value={formData.tieuDe}
                  onChange={e => setFormData({ ...formData, tieuDe: e.target.value })}
                  placeholder={formData.loaiHopDong === 1 ? 'VD: HỢP ĐỒNG THUÊ CĂN HỘ A-1201' : 'VD: HỢP ĐỒNG MUA BÁN CĂN HỘ A-1201'}
                  className="w-full rounded-xl border border-slate-200 p-2.5 text-sm text-slate-800 focus:border-blue-500 focus:outline-hidden"
                />
              </div>

              {/* Giá trị & Tiền đặt cọc */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-800 mb-1">
                    {formData.loaiHopDong === 1 ? 'Giá thuê (VNĐ/tháng)' : 'Giá bán (VNĐ)'} <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    value={formData.giaTri}
                    onChange={e => setFormData({ ...formData, giaTri: e.target.value })}
                    placeholder="VD: 15000000"
                    className="w-full rounded-xl border border-slate-200 p-2.5 text-sm text-slate-800 focus:border-blue-500 focus:outline-hidden"
                    required
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-800 mb-1">
                    Tiền đặt cọc (VNĐ)
                  </label>
                  <input
                    type="number"
                    value={formData.tienDatCoc}
                    onChange={e => setFormData({ ...formData, tienDatCoc: e.target.value })}
                    placeholder="VD: 30000000"
                    className="w-full rounded-xl border border-slate-200 p-2.5 text-sm text-slate-800 focus:border-blue-500 focus:outline-hidden"
                  />
                </div>
              </div>

              {/* Ngày hiệu lực & Ngày hết hạn */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-800 mb-1">
                    Ngày hiệu lực <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date"
                    value={formData.ngayHieuLuc}
                    onChange={e => setFormData({ ...formData, ngayHieuLuc: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 p-2.5 text-sm text-slate-800 focus:border-blue-500 focus:outline-hidden"
                    required
                  />
                </div>
                {formData.loaiHopDong === 1 ? (
                  <div>
                    <label className="block font-semibold text-slate-800 mb-1">
                      Ngày hết hạn thuê <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="date"
                      value={formData.ngayHetHan}
                      onChange={e => setFormData({ ...formData, ngayHetHan: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 p-2.5 text-sm text-slate-800 focus:border-blue-500 focus:outline-hidden"
                      required={formData.loaiHopDong === 1}
                    />
                  </div>
                ) : (
                  <div>
                    <label className="block font-semibold text-slate-800 mb-1">
                      Thời hạn sở hữu
                    </label>
                    <div className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-sm text-emerald-700 font-medium flex items-center h-[42px]">
                      Sở hữu lâu dài (Vĩnh viễn)
                    </div>
                  </div>
                )}
              </div>

              {/* Chu kỳ thanh toán */}
              {formData.loaiHopDong === 1 && (
                <div>
                  <label className="block font-semibold text-slate-800 mb-1">
                    Kỳ hạn thanh toán
                  </label>
                  <select
                    value={formData.chuKyThanhToan}
                    onChange={e => setFormData({ ...formData, chuKyThanhToan: Number(e.target.value) })}
                    className="w-full rounded-xl border border-slate-200 p-2.5 text-sm text-slate-800 focus:border-blue-500 focus:outline-hidden"
                  >
                    <option value={1}>1 tháng / lần</option>
                    <option value={3}>3 tháng / lần</option>
                    <option value={6}>6 tháng / lần</option>
                    <option value={12}>12 tháng / lần</option>
                  </select>
                </div>
              )}

              {/* Tự động liên kết cư dân vào căn hộ */}
              {!editingHopDong && (
                <div className="rounded-xl bg-blue-50 p-3 text-xs text-blue-900 border border-blue-200">
                  <label className="flex items-center gap-2 cursor-pointer font-semibold">
                    <input
                      type="checkbox"
                      checked={formData.tuDongLienKetCuDan}
                      onChange={e => setFormData({ ...formData, tuDongLienKetCuDan: e.target.checked })}
                      className="size-4 rounded text-blue-600 focus:ring-blue-500 cursor-pointer"
                    />
                    Tự động thêm cư dân vào căn hộ (Cư dân theo căn hộ)
                  </label>
                  <p className="mt-1 text-slate-600">
                    Nếu bật, hệ thống sẽ tự động tạo liên kết cư dân vào căn hộ với vai trò {formData.loaiHopDong === 1 ? 'Người thuê' : 'Chủ hộ'}.
                  </p>
                </div>
              )}

              {/* Điều khoản khác */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block font-semibold text-slate-800">
                    Điều khoản thỏa thuận thêm
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setFormData({
                        ...formData,
                        dieuKhoan: formData.loaiHopDong === 1 ? DIEU_KHOAN_MAU_THUE : DIEU_KHOAN_MAU_MUA_BAN,
                      });
                      notify(`Đã nạp mẫu điều khoản ${formData.loaiHopDong === 1 ? 'thuê' : 'mua bán'} chuẩn!`, 'success');
                    }}
                    className="text-xs text-blue-600 hover:text-blue-700 font-medium hover:underline cursor-pointer"
                  >
                    + Nạp mẫu điều khoản {formData.loaiHopDong === 1 ? 'thuê' : 'mua bán'}
                  </button>
                </div>
                <textarea
                  rows={4}
                  value={formData.dieuKhoan}
                  onChange={e => setFormData({ ...formData, dieuKhoan: e.target.value })}
                  placeholder="Nhập các thỏa thuận riêng hoặc bấm 'Nạp mẫu điều khoản' ở trên..."
                  className="w-full rounded-xl border border-slate-200 p-2.5 text-xs text-slate-800 focus:border-blue-500 focus:outline-hidden leading-relaxed"
                />
              </div>

              {/* Ghi chú */}
              <div>
                <label className="block font-semibold text-slate-800 mb-1">
                  Ghi chú nội bộ
                </label>
                <input
                  type="text"
                  value={formData.ghiChu}
                  onChange={e => setFormData({ ...formData, ghiChu: e.target.value })}
                  placeholder="Ghi chú nội bộ dành cho ban quản lý..."
                  className="w-full rounded-xl border border-slate-200 p-2.5 text-sm text-slate-800 focus:border-blue-500 focus:outline-hidden"
                />
              </div>

              {/* Submit buttons */}
              <div className="pt-4 flex items-center justify-end gap-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setOpenDrawer(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 transition"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={submitting || (editingHopDong ? !can('HOP_DONG.SUA') : !can('HOP_DONG.TAO'))}
                  className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 disabled:opacity-50 transition"
                >
                  {submitting ? 'Đang lưu...' : (editingHopDong ? 'Lưu thay đổi' : 'Tạo hợp đồng')}
                </button>
              </div>
            </form>
          </aside>
        </div>
      )}

      {/* Modal Xem & In hợp đồng A4 */}
      {hopDongXemIn && (
        <HopDongA4View
          hopDong={hopDongXemIn}
          isResidentMode={false}
          onClose={() => setHopDongXemIn(null)}
          onSuccess={updated => {
            setHopDongXemIn(updated);
            loadData();
          }}
        />
      )}
    </div>
  );
}
