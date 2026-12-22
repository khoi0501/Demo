import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Car,
  Search,
  Plus,
  Filter,
  CheckCircle2,
  XCircle,
  Clock,
  Warehouse,
  Bike,
  Edit2,
  Trash2,
  AlertCircle,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import {
  parkingService,
  type LoaiPhuongTien,
  type KhuVucGuiXe,
  type DonDangKyGuiXe,
  type PhuongTien,
} from '../services/parkingService';
import { fetchDanhSachCanHoMasterList, fetchCuDanTheoCanHo, fetchThongTinToaNha, API_BASE_URL } from '../services/api';
import { notify, confirmDialog } from '../utils/alert';
import { can } from '../utils/permissionHelper';
import { getHangXeByLoai } from '../data/hangXeHelper';
import FilePreviewModal from './FilePreviewModal';

const formatMoney = (amount: number | null | undefined) => {
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount || 0);
};

export default function ParkingManagement() {
  const [activeTab, setActiveTab] = useState<'don' | 'xe' | 'khuvuc_loai'>('don');

  // ==========================================
  // DỮ LIỆU DÙNG CHUNG
  // ==========================================
  const [loaiXeList, setLoaiXeList] = useState<LoaiPhuongTien[]>([]);
  const [khuVucList, setKhuVucList] = useState<KhuVucGuiXe[]>([]);
  const [canHoList, setCanHoList] = useState<{ id: number; maCanHo: string; idToaNha?: number }[]>([]);
  const [toaNhaId, setToaNhaId] = useState<number | null>(null);

  // Load danh mục chung
  const loadCommonData = useCallback(async () => {
    try {
      const [resLoai, resKhuVuc, resCanHo, resToaNha] = await Promise.all([
        parkingService.getLoaiPhuongTienQuanLy(),
        parkingService.getKhuVucQuanLy(),
        fetchDanhSachCanHoMasterList().catch(() => ({ data: [] })),
        fetchThongTinToaNha().catch(() => null),
      ]);

      if (resLoai.success && Array.isArray(resLoai.data)) setLoaiXeList(resLoai.data);
      if (resKhuVuc.success && Array.isArray(resKhuVuc.data)) setKhuVucList(resKhuVuc.data);
      if (resCanHo?.data?.items && Array.isArray(resCanHo.data.items)) {
        setCanHoList(resCanHo.data.items);
      } else if (Array.isArray(resCanHo?.data)) {
        setCanHoList(resCanHo.data);
      } else {
        setCanHoList([]);
      }
      if (resToaNha?.data?.data?.id) setToaNhaId(resToaNha.data.data.id);
    } catch (e) {
      console.error('Lỗi nạp dữ liệu chung:', e);
    }
  }, []);

  useEffect(() => {
    loadCommonData();
  }, [loadCommonData]);

  // ==========================================
  // TAB 1: DUYỆT ĐƠN ĐĂNG KÝ
  // ==========================================
  const [donList, setDonList] = useState<DonDangKyGuiXe[]>([]);
  const [totalDon, setTotalDon] = useState(0);
  const [pageDon, setPageDon] = useState(1);
  const [filterTrangThaiDon, setFilterTrangThaiDon] = useState<string>('');
  const [keywordDon, setKeywordDon] = useState('');
  const [loadingDon, setLoadingDon] = useState(false);

  // Modal duyệt đơn
  const [selectedDonDuyet, setSelectedDonDuyet] = useState<DonDangKyGuiXe | null>(null);
  const [selectedKhuVucDuyet, setSelectedKhuVucDuyet] = useState<number | ''>('');

  // Modal từ chối đơn
  const [selectedDonTuChoi, setSelectedDonTuChoi] = useState<DonDangKyGuiXe | null>(null);
  const [lyDoTuChoi, setLyDoTuChoi] = useState('');

  // Modal preview ảnh xe / minh chứng (tránh mở tab mới)
  const [previewFile, setPreviewFile] = useState<{ url: string; title: string } | null>(null);

  const loadDonDangKy = useCallback(async () => {
    setLoadingDon(true);
    try {
      const res = await parkingService.getDanhSachDonAdmin({
        pageNumber: pageDon,
        pageSize: 10,
        trangThai: filterTrangThaiDon !== '' ? Number(filterTrangThaiDon) : undefined,
        keyword: keywordDon.trim() || undefined,
      });
      if (res.success && res.data) {
        setDonList(Array.isArray(res.data.items) ? res.data.items : []);
        setTotalDon(res.data.totalRecords ?? 0);
      } else {
        setDonList([]);
        setTotalDon(0);
      }
    } catch {
      notify('Lỗi nạp danh sách đơn đăng ký', 'error');
      setDonList([]);
      setTotalDon(0);
    } finally {
      setLoadingDon(false);
    }
  }, [pageDon, filterTrangThaiDon, keywordDon]);

  useEffect(() => {
    if (activeTab === 'don') {
      loadDonDangKy();
    }
  }, [activeTab, loadDonDangKy]);

  const handleOpenDuyet = (don: DonDangKyGuiXe) => {
    setSelectedDonDuyet(don);
    // Ưu tiên pre-select khu vực cư dân đã chọn trong đơn, nếu không có thì tìm khu vực còn chỗ phù hợp
    if (don.idKhuVuc) {
      setSelectedKhuVucDuyet(don.idKhuVuc);
    } else {
      const phuHop = khuVucList.find(
        k => (k.idLoaiPhuongTien === null || k.idLoaiPhuongTien === don.idLoaiPhuongTien) && k.soChoTrong > 0 && k.trangThaiHoatDong
      );
      setSelectedKhuVucDuyet(phuHop ? phuHop.id : '');
    }
  };

  const handleXacNhanDuyet = async () => {
    if (!selectedDonDuyet || !selectedKhuVucDuyet) {
      notify('Vui lòng chọn khu vực gửi xe', 'error');
      return;
    }
    const res = await parkingService.duyetDon(selectedDonDuyet.id, Number(selectedKhuVucDuyet));
    if (res.success) {
      notify('Duyệt đơn đăng ký gửi xe thành công', 'success');
      setSelectedDonDuyet(null);
      loadDonDangKy();
      loadCommonData();
    } else {
      notify(res.message || 'Lỗi khi duyệt đơn', 'error');
    }
  };

  const handleXacNhanTuChoi = async () => {
    if (!selectedDonTuChoi) return;
    if (!lyDoTuChoi.trim()) {
      notify('Vui lòng nhập lý do từ chối', 'error');
      return;
    }
    const res = await parkingService.tuChoiDon(selectedDonTuChoi.id, lyDoTuChoi.trim());
    if (res.success) {
      notify('Đã từ chối đơn đăng ký gửi xe', 'success');
      setSelectedDonTuChoi(null);
      setLyDoTuChoi('');
      loadDonDangKy();
    } else {
      notify(res.message || 'Lỗi khi từ chối đơn', 'error');
    }
  };

  // ==========================================
  // TAB 2: QUẢN LÝ PHƯƠNG TIỆN
  // ==========================================
  const [xeList, setXeList] = useState<PhuongTien[]>([]);
  const [totalXe, setTotalXe] = useState(0);
  const [pageXe, setPageXe] = useState(1);
  const [filterCanHoXe, setFilterCanHoXe] = useState<string>('');
  const [filterLoaiXe, setFilterLoaiXe] = useState<string>('');
  const [keywordXe, setKeywordXe] = useState('');
  const [loadingXe, setLoadingXe] = useState(false);

  // Modal đăng ký giúp cư dân
  const [openModalDangKyGiup, setOpenModalDangKyGiup] = useState(false);
  const [formCanHo, setFormCanHo] = useState<number | ''>('');
  const [cuDanCanHoList, setCuDanCanHoList] = useState<{ id: number; hoVaTen: string }[]>([]);
  const [formCuDan, setFormCuDan] = useState<number | ''>('');
  const [formLoaiXe, setFormLoaiXe] = useState<number | ''>('');
  const [formKhuVuc, setFormKhuVuc] = useState<number | ''>('');
  const [formBienSo, setFormBienSo] = useState('');
  const [formHangXe, setFormHangXe] = useState('');
  const [formMauXe, setFormMauXe] = useState('');
  const [formAnhXe, setFormAnhXe] = useState<File | null>(null);

  // Modal sửa xe
  const [selectedXeSua, setSelectedXeSua] = useState<PhuongTien | null>(null);
  const [editBienSo, setEditBienSo] = useState('');
  const [editLoaiXe, setEditLoaiXe] = useState<number>(0);
  const [editKhuVuc, setEditKhuVuc] = useState<number | ''>('');
  const [editHangXe, setEditHangXe] = useState('');
  const [editMauXe, setEditMauXe] = useState('');

  // Danh sách hãng xe tương ứng với loại xe trong form Đăng ký giúp và form Sửa xe
  const selectedLoaiXeForm = useMemo(() => loaiXeList.find(l => l.id === formLoaiXe), [loaiXeList, formLoaiXe]);
  const hangXeFormOptions = useMemo(() => getHangXeByLoai(selectedLoaiXeForm?.tenLoai), [selectedLoaiXeForm]);

  const selectedLoaiXeEdit = useMemo(() => loaiXeList.find(l => l.id === editLoaiXe), [loaiXeList, editLoaiXe]);
  const hangXeEditOptions = useMemo(() => getHangXeByLoai(selectedLoaiXeEdit?.tenLoai), [selectedLoaiXeEdit]);

  // Modal Xoá xe kèm chọn khu vực hoàn trả chỗ (nếu xe cũ thiếu khu vực)
  const [selectedXeXoa, setSelectedXeXoa] = useState<PhuongTien | null>(null);
  const [selectedKhuVucGiamCho, setSelectedKhuVucGiamCho] = useState<number | ''>('');

  const loadDanhSachXe = useCallback(async () => {
    setLoadingXe(true);
    try {
      const res = await parkingService.getDanhSachPhuongTienAdmin({
        pageNumber: pageXe,
        pageSize: 10,
        idCanHo: filterCanHoXe ? Number(filterCanHoXe) : undefined,
        idLoaiPhuongTien: filterLoaiXe ? Number(filterLoaiXe) : undefined,
        keyword: keywordXe.trim() || undefined,
      });
      if (res.success && res.data) {
        setXeList(Array.isArray(res.data.items) ? res.data.items : []);
        setTotalXe(res.data.totalRecords ?? 0);
      } else {
        setXeList([]);
        setTotalXe(0);
      }
    } catch {
      notify('Lỗi nạp danh sách phương tiện', 'error');
      setXeList([]);
      setTotalXe(0);
    } finally {
      setLoadingXe(false);
    }
  }, [pageXe, filterCanHoXe, filterLoaiXe, keywordXe]);

  useEffect(() => {
    if (activeTab === 'xe') {
      loadDanhSachXe();
    }
  }, [activeTab, loadDanhSachXe]);

  // Khi chọn căn hộ trong modal Đăng ký giúp, nạp danh sách cư dân của căn hộ đó
  useEffect(() => {
    if (!formCanHo) {
      setCuDanCanHoList([]);
      setFormCuDan('');
      return;
    }
    fetchCuDanTheoCanHo(Number(formCanHo))
      .then(res => {
        if (res?.data && Array.isArray(res.data)) {
          const list = res.data.map((c: { idNguoiDung: number; hoVaTen: string }) => ({
            id: c.idNguoiDung,
            hoVaTen: c.hoVaTen,
          }));
          setCuDanCanHoList(list);
        } else {
          setCuDanCanHoList([]);
        }
      })
      .catch(() => setCuDanCanHoList([]));
  }, [formCanHo]);

  const handleDangKyGiup = async () => {
    if (!formCanHo || !formLoaiXe || !formKhuVuc || !formBienSo.trim()) {
      notify('Vui lòng điền đầy đủ các thông tin bắt buộc (*)', 'error');
      return;
    }

    const fd = new FormData();
    fd.append('idCanHo', String(formCanHo));
    if (formCuDan) fd.append('idNguoiDung', String(formCuDan));
    fd.append('idLoaiPhuongTien', String(formLoaiXe));
    fd.append('idKhuVuc', String(formKhuVuc));
    fd.append('bienSo', formBienSo.trim().toUpperCase());
    if (formHangXe.trim()) fd.append('hangXe', formHangXe.trim());
    if (formMauXe.trim()) fd.append('mauXe', formMauXe.trim());
    if (formAnhXe) fd.append('anhXe', formAnhXe);

    const res = await parkingService.dangKyGiup(fd);
    if (res.success) {
      notify('Đăng ký phương tiện giúp cư dân thành công', 'success');
      setOpenModalDangKyGiup(false);
      setFormCanHo('');
      setFormCuDan('');
      setFormLoaiXe('');
      setFormKhuVuc('');
      setFormBienSo('');
      setFormHangXe('');
      setFormMauXe('');
      setFormAnhXe(null);
      loadDanhSachXe();
      loadCommonData();
    } else {
      notify(res.message || 'Lỗi khi đăng ký phương tiện', 'error');
    }
  };

  const handleOpenSuaXe = (xe: PhuongTien) => {
    setSelectedXeSua(xe);
    setEditBienSo(xe.bienSo);
    setEditLoaiXe(xe.idLoaiPhuongTien);
    setEditKhuVuc(xe.idKhuVuc ?? '');
    setEditHangXe(xe.hangXe || '');
    setEditMauXe(xe.mauXe || '');
  };

  const handleLuuSuaXe = async () => {
    if (!selectedXeSua) return;
    if (!editBienSo.trim()) {
      notify('Biển số xe không được để trống', 'error');
      return;
    }

    if (!editKhuVuc) {
      notify('Vui lòng chọn khu vực gửi xe cho phương tiện', 'error');
      return;
    }

    const res = await parkingService.capNhatPhuongTien(selectedXeSua.id, {
      bienSo: editBienSo.trim().toUpperCase(),
      idLoaiPhuongTien: editLoaiXe,
      hangXe: editHangXe.trim(),
      mauXe: editMauXe.trim(),
      trangThai: 1,
      idKhuVuc: Number(editKhuVuc),
    });

    if (res.success) {
      notify('Cập nhật thông tin phương tiện thành công', 'success');
      setSelectedXeSua(null);
      loadDanhSachXe();
      loadCommonData();
    } else {
      notify(res.message || 'Lỗi khi cập nhật xe', 'error');
    }
  };

  const handleXacNhanXoaXe = async () => {
    if (!selectedXeXoa) return;
    const xe = selectedXeXoa;
    // Nếu xe có IdKhuVuc thì hệ thống tự xử lý ở backend, không cần truyền
    // Nếu xe cũ không có IdKhuVuc thì dùng khu vực admin chọn thủ công
    const khuvucId = xe.idKhuVuc ? undefined : (selectedKhuVucGiamCho ? Number(selectedKhuVucGiamCho) : undefined);

    const res = await parkingService.xoaPhuongTien(xe.id, khuvucId);
    if (res.success) {
      notify('Đã xóa phương tiện thành công', 'success');
      setSelectedXeXoa(null);
      setSelectedKhuVucGiamCho('');
      loadDanhSachXe();
      loadCommonData();
    } else {
      notify(res.message || 'Lỗi xử lý', 'error');
    }
  };

  // ==========================================
  // TAB 3: KHU VỰC GỬI XE & LOẠI PHƯƠNG TIỆN
  // ==========================================
  // Khu vực
  const [openModalKhuVuc, setOpenModalKhuVuc] = useState(false);
  const [editKhuVucId, setEditKhuVucId] = useState<number | null>(null);
  const [kvTen, setKvTen] = useState('');
  const [kvLoaiXe, setKvLoaiXe] = useState<number | ''>('');
  const [kvSucChua, setKvSucChua] = useState<number>(50);
  const [kvSoChoDaDung, setKvSoChoDaDung] = useState<number>(0);
  const [kvHoatDong, setKvHoatDong] = useState(true);

  // Loại xe
  const [openModalLoaiXe, setOpenModalLoaiXe] = useState(false);
  const [editLoaiXeId, setEditLoaiXeId] = useState<number | null>(null);
  const [lxTen, setLxTen] = useState('');
  const [lxPhi, setLxPhi] = useState<number>(100000);
  const [lxHoatDong, setLxHoatDong] = useState(true);

  const handleOpenThemKhuVuc = () => {
    setEditKhuVucId(null);
    setKvTen('');
    setKvLoaiXe('');
    setKvSucChua(50);
    setKvSoChoDaDung(0);
    setKvHoatDong(true);
    setOpenModalKhuVuc(true);
  };

  const handleOpenSuaKhuVuc = (k: KhuVucGuiXe) => {
    setEditKhuVucId(k.id);
    setKvTen(k.tenKhuVuc);
    setKvLoaiXe(k.idLoaiPhuongTien ?? '');
    setKvSucChua(k.sucChua);
    setKvSoChoDaDung(k.soChoDaDung);
    setKvHoatDong(k.trangThaiHoatDong);
    setOpenModalKhuVuc(true);
  };

  const handleSaveKhuVuc = async () => {
    if (!kvTen.trim()) {
      notify('Tên khu vực không được để trống', 'error');
      return;
    }
    if (kvSucChua < kvSoChoDaDung) {
      notify('Sức chứa không được nhỏ hơn số chỗ đã dùng', 'error');
      return;
    }

    if (editKhuVucId) {
      const res = await parkingService.capNhatKhuVuc(editKhuVucId, {
        tenKhuVuc: kvTen.trim(),
        idLoaiPhuongTien: kvLoaiXe ? Number(kvLoaiXe) : null,
        sucChua: kvSucChua,
        soChoDaDung: kvSoChoDaDung,
        trangThaiHoatDong: kvHoatDong,
      });
      if (res.success) {
        notify('Cập nhật khu vực gửi xe thành công', 'success');
        setOpenModalKhuVuc(false);
        loadCommonData();
      } else {
        notify(res.message || 'Lỗi cập nhật khu vực', 'error');
      }
    } else {
      if (!toaNhaId) {
        notify('Chưa xác định được toà nhà hệ thống', 'error');
        return;
      }
      const res = await parkingService.taoKhuVuc({
        idToaNha: toaNhaId,
        tenKhuVuc: kvTen.trim(),
        idLoaiPhuongTien: kvLoaiXe ? Number(kvLoaiXe) : null,
        sucChua: kvSucChua,
        soChoDaDung: kvSoChoDaDung,
        trangThaiHoatDong: kvHoatDong,
      });
      if (res.success) {
        notify('Thêm khu vực gửi xe thành công', 'success');
        setOpenModalKhuVuc(false);
        loadCommonData();
      } else {
        notify(res.message || 'Lỗi thêm khu vực', 'error');
      }
    }
  };

  const handleXoaKhuVuc = async (k: KhuVucGuiXe) => {
    if (k.soChoDaDung > 0) {
      notify(`Không thể xóa khu vực đang có ${k.soChoDaDung} phương tiện sử dụng!`, 'error');
      return;
    }
    const ok = await confirmDialog({
      title: 'Xóa khu vực gửi xe?',
      html: `Bạn có chắc muốn xóa <b>${k.tenKhuVuc}</b>?`,
      confirmText: 'Xóa ngay',
      danger: true,
    });
    if (!ok) return;

    const res = await parkingService.xoaKhuVuc(k.id);
    if (res.success) {
      notify('Xóa khu vực gửi xe thành công', 'success');
      loadCommonData();
    } else {
      notify(res.message || 'Lỗi xóa khu vực', 'error');
    }
  };

  // Loại xe
  const handleOpenThemLoaiXe = () => {
    setEditLoaiXeId(null);
    setLxTen('');
    setLxPhi(100000);
    setLxHoatDong(true);
    setOpenModalLoaiXe(true);
  };

  const handleOpenSuaLoaiXe = (l: LoaiPhuongTien) => {
    setEditLoaiXeId(l.id);
    setLxTen(l.tenLoai);
    setLxPhi(l.phiHangThang);
    setLxHoatDong(l.trangThaiHoatDong);
    setOpenModalLoaiXe(true);
  };

  const handleSaveLoaiXe = async () => {
    if (!lxTen.trim()) {
      notify('Tên loại phương tiện không được để trống', 'error');
      return;
    }
    if (editLoaiXeId) {
      const res = await parkingService.capNhatLoaiPhuongTien(editLoaiXeId, {
        tenLoai: lxTen.trim(),
        phiHangThang: Number(lxPhi),
        trangThaiHoatDong: lxHoatDong,
      });
      if (res.success) {
        notify('Cập nhật loại phương tiện thành công', 'success');
        setOpenModalLoaiXe(false);
        loadCommonData();
      } else {
        notify(res.message || 'Lỗi cập nhật', 'error');
      }
    } else {
      const res = await parkingService.taoLoaiPhuongTien({
        tenLoai: lxTen.trim(),
        phiHangThang: Number(lxPhi),
        trangThaiHoatDong: lxHoatDong,
      });
      if (res.success) {
        notify('Thêm loại phương tiện thành công', 'success');
        setOpenModalLoaiXe(false);
        loadCommonData();
      } else {
        notify(res.message || 'Lỗi thêm mới', 'error');
      }
    }
  };

  const handleXoaLoaiXe = async (l: LoaiPhuongTien) => {
    const ok = await confirmDialog({
      title: 'Xóa loại phương tiện?',
      html: `Bạn có chắc muốn xóa loại xe <b>${l.tenLoai}</b>?`,
      confirmText: 'Xóa',
      danger: true,
    });
    if (!ok) return;

    const res = await parkingService.xoaLoaiPhuongTien(l.id);
    if (res.success) {
      notify('Xóa loại phương tiện thành công', 'success');
      loadCommonData();
    } else {
      notify(res.message || 'Không thể xóa loại phương tiện này', 'error');
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {/* HEADER */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Quản lý phương tiện & Gửi xe</h1>
          <p className="mt-1 text-sm text-slate-500">
            Xét duyệt đơn đăng ký xe, quản lý danh sách phương tiện cư dân và cấu hình bãi đỗ xe
          </p>
        </div>

        {activeTab === 'xe' && (
          <button
            onClick={() => setOpenModalDangKyGiup(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-orange-600"
          >
            <Plus className="size-4" /> Đăng ký giúp cư dân
          </button>
        )}
      </div>

      {/* TABS */}
      <div className="flex border-b border-slate-200">
        <button
          onClick={() => setActiveTab('don')}
          className={`flex items-center gap-2 border-b-2 px-5 py-3 text-sm font-medium transition ${
            activeTab === 'don'
              ? 'border-orange-500 text-orange-600'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          <Clock className="size-4" />
          Duyệt đơn đăng ký
        </button>

        <button
          onClick={() => setActiveTab('xe')}
          className={`flex items-center gap-2 border-b-2 px-5 py-3 text-sm font-medium transition ${
            activeTab === 'xe'
              ? 'border-orange-500 text-orange-600'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          <Car className="size-4" />
          Danh sách phương tiện
        </button>

        <button
          onClick={() => setActiveTab('khuvuc_loai')}
          className={`flex items-center gap-2 border-b-2 px-5 py-3 text-sm font-medium transition ${
            activeTab === 'khuvuc_loai'
              ? 'border-orange-500 text-orange-600'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          <Warehouse className="size-4" />
          Khu vực gửi xe & Loại xe
        </button>
      </div>

      {/* ========================================================================= */}
      {/* TAB 1: DUYỆT ĐƠN ĐĂNG KÝ */}
      {/* ========================================================================= */}
      {activeTab === 'don' && (
        <div className="flex flex-col gap-4">
          {/* Bộ lọc */}
          <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-orange-100 bg-white p-4 shadow-sm">
            <div className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Tìm biển số, tên cư dân, căn hộ..."
                value={keywordDon}
                onChange={e => setKeywordDon(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && loadDonDangKy()}
                className="h-10 w-full rounded-xl border border-orange-100 bg-slate-50 pl-9 pr-4 text-sm outline-none focus:border-orange-400 focus:bg-white"
              />
            </div>

            <div className="flex items-center gap-2">
              <Filter className="size-4 text-slate-400" />
              <select
                value={filterTrangThaiDon}
                onChange={e => {
                  setFilterTrangThaiDon(e.target.value);
                  setPageDon(1);
                }}
                className="h-10 rounded-xl border border-orange-100 bg-slate-50 px-3 text-sm outline-none focus:border-orange-400 focus:bg-white"
              >
                <option value="">Tất cả trạng thái</option>
                <option value="0">Chờ duyệt</option>
                <option value="1">Đã duyệt</option>
                <option value="2">Từ chối</option>
                <option value="3">Đã hủy</option>
              </select>
            </div>

            <button
              onClick={() => {
                setPageDon(1);
                loadDonDangKy();
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-orange-500 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-orange-600"
            >
              Tìm kiếm
            </button>
          </div>

          {/* Bảng đơn */}
          <div className="overflow-hidden rounded-2xl border border-orange-100 bg-white shadow-sm">
            {loadingDon ? (
              <div className="flex h-64 items-center justify-center">
                <div className="h-8 w-8 animate-spin rounded-full border-4 border-orange-400 border-t-transparent" />
              </div>
            ) : donList.length === 0 ? (
              <div className="flex h-64 flex-col items-center justify-center gap-2 text-slate-400">
                <AlertCircle className="size-10 text-slate-300" />
                <p className="text-sm font-medium">Không tìm thấy đơn đăng ký nào</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-slate-600">
                  <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500 border-b">
                    <tr>
                      <th className="px-4 py-3">Căn hộ & Cư dân</th>
                      <th className="px-4 py-3">Phương tiện</th>
                      <th className="px-4 py-3">Loại xe & Phí</th>
                      <th className="px-4 py-3">Ảnh & Minh chứng</th>
                      <th className="px-4 py-3">Ngày gửi</th>
                      <th className="px-4 py-3">Trạng thái</th>
                      <th className="px-4 py-3 text-right">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(Array.isArray(donList) ? donList : []).map(don => {
                      const badgeMap: Record<number, { text: string; bg: string }> = {
                        0: { text: 'Chờ duyệt', bg: 'bg-amber-50 text-amber-700 border-amber-200' },
                        1: { text: 'Đã duyệt', bg: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
                        2: { text: 'Từ chối', bg: 'bg-red-50 text-red-700 border-red-200' },
                        3: { text: 'Đã hủy', bg: 'bg-slate-100 text-slate-600 border-slate-200' },
                      };
                      const b = badgeMap[don.trangThai] || badgeMap[0];

                      return (
                        <tr key={don.id} className="hover:bg-orange-50/30 transition">
                          <td className="px-4 py-3">
                            <div className="font-semibold text-slate-900">Căn hộ {don.maCanHo}</div>
                            <div className="text-xs text-slate-500">{don.hoVaTenNguoiDung} {don.soDienThoaiNguoiDung ? `· ${don.soDienThoaiNguoiDung}` : ''}</div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="font-bold text-slate-800">{don.bienSo}</div>
                            <div className="text-xs text-slate-500">{don.hangXe || '---'} {don.mauXe ? `· ${don.mauXe}` : ''}</div>
                            {don.tenKhuVuc && (
                              <div className="text-xs text-blue-600 mt-0.5">{don.tenKhuVuc}</div>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <div className="font-medium text-slate-700">{don.tenLoaiPhuongTien}</div>
                            <div className="text-xs text-slate-500">{formatMoney(don.phiHangThang)}/tháng</div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex flex-col gap-1.5">
                              {don.anhXe && (
                                <button
                                  type="button"
                                  onClick={() => setPreviewFile({ url: don.anhXe!, title: `Ảnh xe - ${don.bienSo} (Căn hộ ${don.maCanHo})` })}
                                  className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline cursor-pointer"
                                >
                                  <ExternalLink className="size-3.5" /> Xem ảnh xe
                                </button>
                              )}
                              {don.tepMinhChung ? (
                                <button
                                  type="button"
                                  onClick={() => setPreviewFile({ url: don.tepMinhChung!, title: `Minh chứng - ${don.bienSo} (Căn hộ ${don.maCanHo})` })}
                                  className="inline-flex items-center gap-1 text-xs font-medium text-orange-600 hover:underline cursor-pointer"
                                >
                                  <ExternalLink className="size-3.5" /> Minh chứng
                                </button>
                              ) : !don.anhXe && (
                                <span className="text-xs text-slate-400">Không có</span>
                              )}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-500">
                            {new Date(don.ngayYeuCau).toLocaleDateString('vi-VN')}
                          </td>
                          <td className="px-4 py-3">
                            <span className={`inline-flex items-center rounded-lg border px-2.5 py-1 text-xs font-semibold ${b.bg}`}>
                              {b.text}
                            </span>
                            {don.trangThai === 2 && don.lyDoTuChoi && (
                              <div className="mt-1 text-xs text-red-500 max-w-[200px] truncate" title={don.lyDoTuChoi}>
                                Lý do: {don.lyDoTuChoi}
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-3 text-right">
                            {don.trangThai === 0 ? (
                              <div className="flex items-center justify-end gap-1.5">
                                {can('PHUONG_TIEN.DUYET_DON') && (
                                  <button
                                    onClick={() => handleOpenDuyet(don)}
                                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700"
                                  >
                                    <CheckCircle2 className="size-3.5" /> Duyệt
                                  </button>
                                )}
                                {can('PHUONG_TIEN.TU_CHOI_DON') && (
                                  <button
                                    onClick={() => {
                                      setSelectedDonTuChoi(don);
                                      setLyDoTuChoi('');
                                    }}
                                    className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50"
                                  >
                                    <XCircle className="size-3.5" /> Từ chối
                                  </button>
                                )}
                              </div>
                            ) : (
                              <span className="text-xs text-slate-400">
                                {don.tenNguoiXuLy ? `Bởi: ${don.tenNguoiXuLy}` : '---'}
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {/* Phân trang */}
            {totalDon > 10 && (
              <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3 text-xs text-slate-500">
                <span>Tổng {totalDon} đơn</span>
                <div className="flex items-center gap-1">
                  <button
                    disabled={pageDon <= 1}
                    onClick={() => setPageDon(p => Math.max(1, p - 1))}
                    className="rounded-lg border p-1 hover:bg-slate-50 disabled:opacity-40"
                  >
                    <ChevronLeft className="size-4" />
                  </button>
                  <span className="px-2">Trang {pageDon} / {Math.ceil(totalDon / 10)}</span>
                  <button
                    disabled={pageDon >= Math.ceil(totalDon / 10)}
                    onClick={() => setPageDon(p => p + 1)}
                    className="rounded-lg border p-1 hover:bg-slate-50 disabled:opacity-40"
                  >
                    <ChevronRight className="size-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 2: QUẢN LÝ PHƯƠNG TIỆN */}
      {/* ========================================================================= */}
      {activeTab === 'xe' && (
        <div className="flex flex-col gap-4">
          {/* Bộ lọc xe */}
          <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-orange-100 bg-white p-4 shadow-sm">
            <div className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Tìm biển số, tên chủ xe, căn hộ..."
                value={keywordXe}
                onChange={e => setKeywordXe(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && loadDanhSachXe()}
                className="h-10 w-full rounded-xl border border-orange-100 bg-slate-50 pl-9 pr-4 text-sm outline-none focus:border-orange-400 focus:bg-white"
              />
            </div>

            <select
              value={filterCanHoXe}
              onChange={e => {
                setFilterCanHoXe(e.target.value);
                setPageXe(1);
              }}
              className="h-10 rounded-xl border border-orange-100 bg-slate-50 px-3 text-sm outline-none focus:border-orange-400 focus:bg-white"
            >
              <option value="">Tất cả căn hộ</option>
              {(Array.isArray(canHoList) ? canHoList : []).map(c => (
                <option key={c.id} value={c.id}>Căn hộ {c.maCanHo}</option>
              ))}
            </select>

            <select
              value={filterLoaiXe}
              onChange={e => {
                setFilterLoaiXe(e.target.value);
                setPageXe(1);
              }}
              className="h-10 rounded-xl border border-orange-100 bg-slate-50 px-3 text-sm outline-none focus:border-orange-400 focus:bg-white"
            >
              <option value="">Tất cả loại xe</option>
              {(Array.isArray(loaiXeList) ? loaiXeList : []).map(l => (
                <option key={l.id} value={l.id}>{l.tenLoai}</option>
              ))}
            </select>

            <button
              onClick={() => {
                setPageXe(1);
                loadDanhSachXe();
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-orange-500 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-orange-600"
            >
              Tìm kiếm
            </button>
          </div>

          {/* Bảng phương tiện */}
          <div className="overflow-hidden rounded-2xl border border-orange-100 bg-white shadow-sm">
            {loadingXe ? (
              <div className="flex h-64 items-center justify-center">
                <div className="h-8 w-8 animate-spin rounded-full border-4 border-orange-400 border-t-transparent" />
              </div>
            ) : xeList.length === 0 ? (
              <div className="flex h-64 flex-col items-center justify-center gap-2 text-slate-400">
                <Car className="size-10 text-slate-300" />
                <p className="text-sm font-medium">Không tìm thấy phương tiện nào</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-slate-600">
                  <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500 border-b">
                    <tr>
                      <th className="px-4 py-3">Phương tiện</th>
                      <th className="px-4 py-3">Loại xe & Phí</th>
                      <th className="px-4 py-3">Căn hộ & Chủ xe</th>
                      <th className="px-4 py-3">Ảnh xe</th>
                      <th className="px-4 py-3">Ngày ĐK</th>
                      <th className="px-4 py-3">Trạng thái</th>
                      <th className="px-4 py-3 text-right">Hành động</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(Array.isArray(xeList) ? xeList : []).map(xe => (
                      <tr key={xe.id} className="hover:bg-orange-50/30 transition">
                        <td className="px-4 py-3">
                          <div className="font-bold text-slate-900">{xe.bienSo}</div>
                          <div className="text-xs text-slate-500">
                            {xe.hangXe || '---'} {xe.mauXe ? `· Màu ${xe.mauXe}` : ''}
                          </div>
                          {xe.tenKhuVuc && (
                            <div className="text-xs text-blue-600 mt-0.5">{xe.tenKhuVuc}</div>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-semibold text-slate-800">{xe.tenLoaiPhuongTien}</div>
                          <div className="text-xs text-slate-500">{formatMoney(xe.phiHangThang)}/tháng</div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-semibold text-slate-800">Căn hộ {xe.maCanHo}</div>
                          <div className="text-xs text-slate-500">
                            {xe.hoVaTenChuXe || 'Chưa gán chủ xe'} {xe.soDienThoaiChuXe ? `· ${xe.soDienThoaiChuXe}` : ''}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          {xe.anhXe ? (
                            <button
                              type="button"
                              onClick={() => setPreviewFile({ url: xe.anhXe!, title: `Ảnh xe - ${xe.bienSo} (Căn hộ ${xe.maCanHo})` })}
                              className="group block cursor-pointer"
                              title="Bấm để xem ảnh lớn"
                            >
                              <img
                                src={xe.anhXe.startsWith('http') ? xe.anhXe : `${API_BASE_URL}${xe.anhXe}`}
                                alt={xe.bienSo}
                                className="h-10 w-14 rounded-lg object-cover border group-hover:opacity-80 transition"
                              />
                            </button>
                          ) : (
                            <span className="text-xs text-slate-400">Không có</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-500">
                          {new Date(xe.ngayDangKy).toLocaleDateString('vi-VN')}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex items-center rounded-lg border px-2.5 py-1 text-xs font-semibold ${
                              xe.trangThai === 1
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-slate-100 text-slate-600 border-slate-200'
                            }`}
                          >
                            {xe.tenTrangThai}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {can('PHUONG_TIEN.SUA') && (
                              <button
                                onClick={() => handleOpenSuaXe(xe)}
                                title="Sửa thông tin"
                                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                              >
                                <Edit2 className="size-4" />
                              </button>
                            )}
                            {can('PHUONG_TIEN.XOA') && (
                              <button
                                onClick={() => {
                                  setSelectedXeXoa(xe);
                                  setSelectedKhuVucGiamCho('');
                                }}
                                title="Xóa phương tiện"
                                className="rounded-lg p-1.5 text-red-500 hover:bg-red-50 hover:text-red-700"
                              >
                                <Trash2 className="size-4" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Phân trang */}
            {totalXe > 10 && (
              <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3 text-xs text-slate-500">
                <span>Tổng {totalXe} phương tiện</span>
                <div className="flex items-center gap-1">
                  <button
                    disabled={pageXe <= 1}
                    onClick={() => setPageXe(p => Math.max(1, p - 1))}
                    className="rounded-lg border p-1 hover:bg-slate-50 disabled:opacity-40"
                  >
                    <ChevronLeft className="size-4" />
                  </button>
                  <span className="px-2">Trang {pageXe} / {Math.ceil(totalXe / 10)}</span>
                  <button
                    disabled={pageXe >= Math.ceil(totalXe / 10)}
                    onClick={() => setPageXe(p => p + 1)}
                    className="rounded-lg border p-1 hover:bg-slate-50 disabled:opacity-40"
                  >
                    <ChevronRight className="size-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 3: KHU VỰC GỬI XE & LOẠI PHƯƠNG TIỆN */}
      {/* ========================================================================= */}
      {activeTab === 'khuvuc_loai' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* CỘT 1: KHU VỰC GỬI XE */}
          <div className="flex flex-col gap-4 rounded-2xl border border-orange-100 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Khu vực gửi xe</h2>
                <p className="text-xs text-slate-500">Sức chứa và tình trạng chỗ đỗ xe tại các khu vực</p>
              </div>
              {can('PHUONG_TIEN.THEM') && (
                <button
                  onClick={handleOpenThemKhuVuc}
                  className="inline-flex items-center gap-1 rounded-xl bg-orange-500 px-3 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-orange-600"
                >
                  <Plus className="size-3.5" /> Thêm khu vực
                </button>
              )}
            </div>

            <div className="flex flex-col gap-3">
              {(Array.isArray(khuVucList) ? khuVucList : []).map(kv => {
                const percent = Math.min(100, Math.round((kv.soChoDaDung / kv.sucChua) * 100));
                return (
                  <div key={kv.id} className="rounded-xl border border-slate-100 bg-slate-50/50 p-4 transition hover:border-orange-200 hover:bg-orange-50/20">
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-900">{kv.tenKhuVuc}</span>
                          <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700">
                            {kv.tenToaNha}
                          </span>
                          {!kv.trangThaiHoatDong && (
                            <span className="rounded bg-red-100 px-1.5 py-0.5 text-[10px] font-semibold text-red-600">
                              Tạm khóa
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-xs text-slate-500">
                          Áp dụng: <span className="font-medium text-slate-700">{kv.tenLoaiPhuongTien}</span>
                        </p>
                      </div>

                      <div className="flex items-center gap-1">
                        {can('PHUONG_TIEN.SUA') && (
                          <button
                            onClick={() => handleOpenSuaKhuVuc(kv)}
                            title="Sửa khu vực"
                            className="rounded-lg p-1 text-slate-500 hover:bg-white hover:text-slate-800"
                          >
                            <Edit2 className="size-3.5" />
                          </button>
                        )}
                        {can('PHUONG_TIEN.XOA') && (
                          <button
                            onClick={() => handleXoaKhuVuc(kv)}
                            title="Xóa khu vực"
                            className="rounded-lg p-1 text-red-500 hover:bg-white hover:text-red-700"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Progress bar */}
                    <div className="mt-3">
                      <div className="flex justify-between text-xs font-medium text-slate-600 mb-1">
                        <span>Đã đỗ: <b>{kv.soChoDaDung}</b> / {kv.sucChua} chỗ</span>
                        <span className={kv.soChoTrong === 0 ? 'text-red-600 font-bold' : 'text-emerald-600 font-semibold'}>
                          {kv.soChoTrong === 0 ? 'Hết chỗ' : `Còn ${kv.soChoTrong} chỗ`} ({percent}%)
                        </span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-slate-200 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${
                            percent >= 90 ? 'bg-red-500' : percent >= 70 ? 'bg-amber-500' : 'bg-emerald-500'
                          }`}
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* CỘT 2: LOẠI PHƯƠNG TIỆN */}
          <div className="flex flex-col gap-4 rounded-2xl border border-orange-100 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Loại phương tiện & Mức phí</h2>
                <p className="text-xs text-slate-500">Cấu hình loại xe và định mức thu phí giữ xe hàng tháng</p>
              </div>
              {can('PHUONG_TIEN.THEM') && (
                <button
                  onClick={handleOpenThemLoaiXe}
                  className="inline-flex items-center gap-1 rounded-xl bg-orange-500 px-3 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-orange-600"
                >
                  <Plus className="size-3.5" /> Thêm loại xe
                </button>
              )}
            </div>

            <div className="flex flex-col gap-3">
              {(Array.isArray(loaiXeList) ? loaiXeList : []).map(l => (
                <div key={l.id} className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/50 p-4 transition hover:border-orange-200 hover:bg-orange-50/20">
                  <div className="flex items-center gap-3">
                    <div className="flex size-10 items-center justify-center rounded-xl bg-orange-100 text-orange-600">
                      {l.tenLoai.toLowerCase().includes('đạp') ? <Bike className="size-5" /> : <Car className="size-5" />}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900">{l.tenLoai}</span>
                        {!l.trangThaiHoatDong && (
                          <span className="rounded bg-red-100 px-1.5 py-0.5 text-[10px] font-semibold text-red-600">
                            Ngừng áp dụng
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500">
                        {l.soLuongXe ?? 0} xe đang sử dụng
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <div className="font-bold text-slate-900">{formatMoney(l.phiHangThang)}</div>
                      <div className="text-[11px] text-slate-400">/ tháng</div>
                    </div>
                    <div className="flex items-center gap-1">
                      {can('PHUONG_TIEN.SUA') && (
                        <button
                          onClick={() => handleOpenSuaLoaiXe(l)}
                          title="Sửa loại xe"
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-white hover:text-slate-800"
                        >
                          <Edit2 className="size-3.5" />
                        </button>
                      )}
                      {can('PHUONG_TIEN.XOA') && (
                        <button
                          onClick={() => handleXoaLoaiXe(l)}
                          title="Xóa loại xe"
                          className="rounded-lg p-1.5 text-red-500 hover:bg-white hover:text-red-700"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL DUYỆT ĐƠN */}
      {/* ========================================================================= */}
      {selectedDonDuyet && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-bold text-slate-900">Phê duyệt đơn đăng ký xe</h3>
            <p className="mt-1 text-xs text-slate-500">
              Chọn khu vực gửi xe cho phương tiện <b>{selectedDonDuyet.bienSo}</b> (Căn hộ {selectedDonDuyet.maCanHo})
            </p>

            <div className="mt-4 flex flex-col gap-3">
              <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600 space-y-1">
                <p>Loại xe: <b>{selectedDonDuyet.tenLoaiPhuongTien}</b></p>
                <p>Chủ xe: <b>{selectedDonDuyet.hoVaTenNguoiDung}</b></p>
                <p>Biển số: <b className="text-slate-900">{selectedDonDuyet.bienSo}</b></p>
                {selectedDonDuyet.hangXe && (
                  <p>Hãng xe: <b>{selectedDonDuyet.hangXe}</b> {selectedDonDuyet.mauXe ? `· Màu ${selectedDonDuyet.mauXe}` : ''}</p>
                )}
                {(selectedDonDuyet.anhXe || selectedDonDuyet.tepMinhChung) && (
                  <div className="flex items-center gap-3 pt-2 border-t border-slate-200 mt-2">
                    {selectedDonDuyet.anhXe && (
                      <button
                        type="button"
                        onClick={() => setPreviewFile({ url: selectedDonDuyet.anhXe!, title: `Ảnh xe - ${selectedDonDuyet.bienSo} (Căn hộ ${selectedDonDuyet.maCanHo})` })}
                        className="text-blue-600 hover:underline inline-flex items-center gap-1 font-medium cursor-pointer"
                      >
                        <ExternalLink className="size-3" /> Xem ảnh xe
                      </button>
                    )}
                    {selectedDonDuyet.tepMinhChung && (
                      <button
                        type="button"
                        onClick={() => setPreviewFile({ url: selectedDonDuyet.tepMinhChung!, title: `Minh chứng - ${selectedDonDuyet.bienSo} (Căn hộ ${selectedDonDuyet.maCanHo})` })}
                        className="text-orange-600 hover:underline inline-flex items-center gap-1 font-medium cursor-pointer"
                      >
                        <ExternalLink className="size-3" /> Xem minh chứng
                      </button>
                    )}
                  </div>
                )}
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700">Khu vực gửi xe bố trí *</label>
                <select
                  value={selectedKhuVucDuyet}
                  onChange={e => setSelectedKhuVucDuyet(e.target.value ? Number(e.target.value) : '')}
                  className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-orange-400"
                >
                  <option value="">-- Chọn khu vực gửi xe --</option>
                  {(Array.isArray(khuVucList) ? khuVucList : []).map(k => {
                    const conCho = k.soChoTrong > 0;
                    return (
                      <option key={k.id} value={k.id} disabled={!conCho || !k.trangThaiHoatDong}>
                        {k.tenKhuVuc} ({k.tenToaNha}) - Còn {k.soChoTrong}/{k.sucChua} chỗ {!conCho ? '[HẾT CHỖ]' : ''}
                      </option>
                    );
                  })}
                </select>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                onClick={() => setSelectedDonDuyet(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
              >
                Hủy
              </button>
              <button
                onClick={handleXacNhanDuyet}
                className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700"
              >
                Xác nhận duyệt
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL TỪ CHỐI ĐƠN */}
      {/* ========================================================================= */}
      {selectedDonTuChoi && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-bold text-slate-900">Từ chối đơn đăng ký xe</h3>
            <p className="mt-1 text-xs text-slate-500">
              Vui lòng nêu rõ lý do từ chối để cư dân nắm được thông tin
            </p>

            <div className="mt-4">
              <label className="text-xs font-semibold text-slate-700">Lý do từ chối *</label>
              <textarea
                rows={3}
                value={lyDoTuChoi}
                onChange={e => setLyDoTuChoi(e.target.value)}
                placeholder="Ví dụ: Giấy tờ không hợp lệ, xe không đúng quy chuẩn..."
                className="mt-1.5 w-full rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-red-400"
              />
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                onClick={() => setSelectedDonTuChoi(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
              >
                Hủy
              </button>
              <button
                onClick={handleXacNhanTuChoi}
                className="rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-red-700"
              >
                Xác nhận từ chối
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL ĐĂNG KÝ GIÚP CƯ DÂN */}
      {/* ========================================================================= */}
      {openModalDangKyGiup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-bold text-slate-900">Đăng ký phương tiện giúp cư dân</h3>
            <p className="mt-1 text-xs text-slate-500">
              Dành cho cư dân chưa có tài khoản hoặc cần đăng ký trực tiếp tại quầy lễ tân
            </p>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {/* Chọn căn hộ */}
              <div className="sm:col-span-1">
                <label className="text-xs font-semibold text-slate-700">Căn hộ *</label>
                <select
                  value={formCanHo}
                  onChange={e => setFormCanHo(e.target.value ? Number(e.target.value) : '')}
                  className="mt-1 h-9 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-orange-400"
                >
                  <option value="">-- Chọn căn hộ --</option>
                  {(Array.isArray(canHoList) ? canHoList : []).map(c => (
                    <option key={c.id} value={c.id}>Căn hộ {c.maCanHo}</option>
                  ))}
                </select>
              </div>

              {/* Chọn người dùng (tùy chọn) */}
              <div className="sm:col-span-1">
                <label className="text-xs font-semibold text-slate-700">Chủ xe (Cư dân)</label>
                <select
                  value={formCuDan}
                  onChange={e => setFormCuDan(e.target.value ? Number(e.target.value) : '')}
                  disabled={!formCanHo}
                  className="mt-1 h-9 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-orange-400 disabled:bg-slate-100"
                >
                  <option value="">-- Chọn chủ xe (tuỳ chọn) --</option>
                  {(Array.isArray(cuDanCanHoList) ? cuDanCanHoList : []).map(u => (
                    <option key={u.id} value={u.id}>{u.hoVaTen}</option>
                  ))}
                </select>
              </div>

              {/* Loại xe */}
              <div className="sm:col-span-1">
                <label className="text-xs font-semibold text-slate-700">Loại phương tiện *</label>
                <select
                  value={formLoaiXe}
                  onChange={e => setFormLoaiXe(e.target.value ? Number(e.target.value) : '')}
                  className="mt-1 h-9 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-orange-400"
                >
                  <option value="">-- Chọn loại xe --</option>
                  {(Array.isArray(loaiXeList) ? loaiXeList : []).map(l => (
                    <option key={l.id} value={l.id}>{l.tenLoai} ({formatMoney(l.phiHangThang)}/tháng)</option>
                  ))}
                </select>
              </div>

              {/* Khu vực gửi xe */}
              <div className="sm:col-span-1">
                <label className="text-xs font-semibold text-slate-700">Khu vực bố trí *</label>
                <select
                  value={formKhuVuc}
                  onChange={e => setFormKhuVuc(e.target.value ? Number(e.target.value) : '')}
                  className="mt-1 h-9 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-orange-400"
                >
                  <option value="">-- Chọn khu vực --</option>
                  {(Array.isArray(khuVucList) ? khuVucList : []).map(k => {
                    const conCho = k.soChoTrong > 0;
                    return (
                      <option key={k.id} value={k.id} disabled={!conCho}>
                        {k.tenKhuVuc} (Còn {k.soChoTrong}/{k.sucChua})
                      </option>
                    );
                  })}
                </select>
              </div>

              {/* Biển số xe */}
              <div className="sm:col-span-2">
                <label className="text-xs font-semibold text-slate-700">Biển số xe *</label>
                <input
                  type="text"
                  placeholder="Ví dụ: 59A1-123.45"
                  value={formBienSo}
                  onChange={e => setFormBienSo(e.target.value)}
                  className="mt-1 h-9 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-orange-400 uppercase font-semibold"
                />
              </div>

              {/* Hãng xe */}
              <div className="sm:col-span-1">
                <label className="text-xs font-semibold text-slate-700">Hãng xe</label>
                <select
                  value={formHangXe}
                  onChange={e => setFormHangXe(e.target.value)}
                  className="mt-1 h-9 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-orange-400 bg-white"
                >
                  <option value="">-- Chọn hãng xe --</option>
                  {formHangXe && !hangXeFormOptions.includes(formHangXe) && (
                    <option value={formHangXe}>{formHangXe}</option>
                  )}
                  {hangXeFormOptions.map(h => (
                    <option key={h} value={h}>{h}</option>
                  ))}
                </select>
              </div>

              {/* Màu xe */}
              <div className="sm:col-span-1">
                <label className="text-xs font-semibold text-slate-700">Màu xe</label>
                <input
                  type="text"
                  placeholder="Ví dụ: Trắng, Đen, Đỏ..."
                  value={formMauXe}
                  onChange={e => setFormMauXe(e.target.value)}
                  className="mt-1 h-9 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-orange-400"
                />
              </div>

              {/* Ảnh xe */}
              <div className="sm:col-span-2">
                <label className="text-xs font-semibold text-slate-700">Ảnh phương tiện (tuỳ chọn)</label>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={e => setFormAnhXe(e.target.files?.[0] || null)}
                  className="mt-1 w-full text-xs text-slate-500 file:mr-2 file:rounded-lg file:border-0 file:bg-orange-50 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-orange-700 hover:file:bg-orange-100"
                />
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                onClick={() => setOpenModalDangKyGiup(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
              >
                Hủy
              </button>
              <button
                onClick={handleDangKyGiup}
                className="rounded-xl bg-orange-500 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-orange-600"
              >
                Tạo phương tiện
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL SỬA PHƯƠNG TIỆN */}
      {/* ========================================================================= */}
      {selectedXeSua && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-bold text-slate-900">Sửa thông tin phương tiện</h3>
            <p className="mt-1 text-xs text-slate-500">Căn hộ {selectedXeSua.maCanHo}</p>

            <div className="mt-4 flex flex-col gap-3">
              <div>
                <label className="text-xs font-semibold text-slate-700">Biển số xe *</label>
                <input
                  type="text"
                  value={editBienSo}
                  onChange={e => setEditBienSo(e.target.value)}
                  className="mt-1 h-9 w-full rounded-xl border border-slate-200 px-3 text-sm font-semibold uppercase outline-none focus:border-orange-400"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700">Loại phương tiện *</label>
                <select
                  value={editLoaiXe}
                  onChange={e => setEditLoaiXe(Number(e.target.value))}
                  className="mt-1 h-9 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-orange-400"
                >
                  {(Array.isArray(loaiXeList) ? loaiXeList : []).map(l => (
                    <option key={l.id} value={l.id}>{l.tenLoai}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="text-xs font-semibold text-slate-700">Hãng xe</label>
                  <select
                    value={editHangXe}
                    onChange={e => setEditHangXe(e.target.value)}
                    className="mt-1 h-9 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-orange-400 bg-white"
                  >
                    <option value="">-- Chọn hãng xe --</option>
                    {editHangXe && !hangXeEditOptions.includes(editHangXe) && (
                      <option value={editHangXe}>{editHangXe}</option>
                    )}
                    {hangXeEditOptions.map(h => (
                      <option key={h} value={h}>{h}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700">Màu xe</label>
                  <input
                    type="text"
                    value={editMauXe}
                    onChange={e => setEditMauXe(e.target.value)}
                    className="mt-1 h-9 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-orange-400"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700">
                  Khu vực gửi xe *
                </label>
                <select
                  value={editKhuVuc}
                  onChange={e => setEditKhuVuc(e.target.value ? Number(e.target.value) : '')}
                  className="mt-1 h-9 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-orange-400 bg-white"
                >
                  <option value="">-- Chọn khu vực --</option>
                  {(Array.isArray(khuVucList) ? khuVucList : []).map(k => {
                    const isCurrentKhuVuc = selectedXeSua?.idKhuVuc === k.id;
                    const conCho = isCurrentKhuVuc ? true : k.soChoTrong > 0;
                    return (
                      <option key={k.id} value={k.id} disabled={!conCho && !isCurrentKhuVuc}>
                        {k.tenKhuVuc} ({k.tenToaNha}) - Còn {k.soChoTrong}/{k.sucChua} chỗ {!conCho && !isCurrentKhuVuc ? '[HẾT CHỖ]' : ''}
                      </option>
                    );
                  })}
                </select>
                {!editKhuVuc && (
                  <p className="mt-1 text-[11px] text-amber-600">Vui lòng chọn khu vực đỗ xe cho phương tiện.</p>
                )}
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                onClick={() => setSelectedXeSua(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
              >
                Hủy
              </button>
              <button
                onClick={handleLuuSuaXe}
                className="rounded-xl bg-orange-500 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-orange-600"
              >
                Lưu thay đổi
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL XÁC NHẬN XOÁ XE */}
      {/* ========================================================================= */}
      {selectedXeXoa && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-bold text-slate-900">
              Xóa phương tiện
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Phương tiện: <b>{selectedXeXoa.bienSo}</b> (Căn hộ {selectedXeXoa.maCanHo})
            </p>

            <div className="mt-4 flex flex-col gap-3">
              {selectedXeXoa.idKhuVuc ? (
                <div className="rounded-xl bg-emerald-50 p-3 text-xs text-emerald-800">
                  ✅ Hệ thống sẽ tự động hoàn trả <b>1 chỗ đỗ</b> cho khu vực <b>{selectedXeXoa.tenKhuVuc || `ID ${selectedXeXoa.idKhuVuc}`}</b> khi xác nhận.
                </div>
              ) : (
                <>
                  <div className="rounded-xl bg-amber-50 p-3 text-xs text-amber-800">
                    <AlertCircle className="mb-1 inline size-4 text-amber-600 mr-1" />
                    Hệ thống không lưu cố định vị trí từng xe. Nếu bạn muốn giải phóng 1 chỗ gửi xe trong bãi đỗ, vui lòng chọn khu vực cần hoàn trả chỗ bên dưới.
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-700">Khu vực giảm số chỗ đã dùng</label>
                    <select
                      value={selectedKhuVucGiamCho}
                      onChange={e => setSelectedKhuVucGiamCho(e.target.value ? Number(e.target.value) : '')}
                      className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-orange-400"
                    >
                      <option value="">-- Không giảm chỗ (bỏ qua) --</option>
                      {(Array.isArray(khuVucList) ? khuVucList : []).map(k => (
                        <option key={k.id} value={k.id}>
                          {k.tenKhuVuc} (Đã dùng: {k.soChoDaDung}/{k.sucChua})
                        </option>
                      ))}
                    </select>
                  </div>
                </>
              )}
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                onClick={() => setSelectedXeXoa(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
              >
                Hủy
              </button>
              <button
                onClick={handleXacNhanXoaXe}
                className="rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-red-700"
              >
                Xác nhận xóa
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL THÊM / SỬA KHU VỰC GỬI XE */}
      {/* ========================================================================= */}
      {openModalKhuVuc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-bold text-slate-900">
              {editKhuVucId ? 'Sửa khu vực gửi xe' : 'Thêm khu vực gửi xe mới'}
            </h3>

            <div className="mt-4 flex flex-col gap-3">
              <div>
                <label className="text-xs font-semibold text-slate-700">Tên khu vực *</label>
                <input
                  type="text"
                  placeholder="Ví dụ: Bãi xe tầng hầm B1, Khu xe máy A..."
                  value={kvTen}
                  onChange={e => setKvTen(e.target.value)}
                  className="mt-1 h-9 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-orange-400"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700">Loại phương tiện áp dụng</label>
                <select
                  value={kvLoaiXe}
                  onChange={e => setKvLoaiXe(e.target.value ? Number(e.target.value) : '')}
                  className="mt-1 h-9 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-orange-400"
                >
                  <option value="">-- Tất cả các loại xe --</option>
                  {(Array.isArray(loaiXeList) ? loaiXeList : []).map(l => (
                    <option key={l.id} value={l.id}>{l.tenLoai}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="text-xs font-semibold text-slate-700">Sức chứa (tổng chỗ) *</label>
                  <input
                    type="number"
                    min={1}
                    value={kvSucChua}
                    onChange={e => setKvSucChua(Number(e.target.value))}
                    className="mt-1 h-9 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-orange-400"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700">Số chỗ đã dùng</label>
                  <input
                    type="number"
                    min={0}
                    value={kvSoChoDaDung}
                    onChange={e => setKvSoChoDaDung(Number(e.target.value))}
                    className="mt-1 h-9 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-orange-400"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="kvHoatDongCheck"
                  checked={kvHoatDong}
                  onChange={e => setKvHoatDong(e.target.checked)}
                  className="rounded text-orange-500 focus:ring-orange-400"
                />
                <label htmlFor="kvHoatDongCheck" className="text-xs font-medium text-slate-700">
                  Đang hoạt động (cho phép cư dân đăng ký vào khu vực này)
                </label>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                onClick={() => setOpenModalKhuVuc(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
              >
                Hủy
              </button>
              <button
                onClick={handleSaveKhuVuc}
                className="rounded-xl bg-orange-500 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-orange-600"
              >
                {editKhuVucId ? 'Lưu thay đổi' : 'Thêm khu vực'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL THÊM / SỬA LOẠI XE */}
      {/* ========================================================================= */}
      {openModalLoaiXe && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-bold text-slate-900">
              {editLoaiXeId ? 'Sửa loại phương tiện' : 'Thêm loại phương tiện'}
            </h3>

            <div className="mt-4 flex flex-col gap-3">
              <div>
                <label className="text-xs font-semibold text-slate-700">Tên loại xe *</label>
                <input
                  type="text"
                  placeholder="Ví dụ: Xe đạp điện, Xe bán tải..."
                  value={lxTen}
                  onChange={e => setLxTen(e.target.value)}
                  className="mt-1 h-9 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-orange-400"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700">Phí giữ xe hàng tháng (VNĐ) *</label>
                <input
                  type="number"
                  step={10000}
                  value={lxPhi}
                  onChange={e => setLxPhi(Number(e.target.value))}
                  className="mt-1 h-9 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-orange-400"
                />
              </div>

              <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="lxHoatDongCheck"
                  checked={lxHoatDong}
                  onChange={e => setLxHoatDong(e.target.checked)}
                  className="rounded text-orange-500 focus:ring-orange-400"
                />
                <label htmlFor="lxHoatDongCheck" className="text-xs font-medium text-slate-700">
                  Đang áp dụng
                </label>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                onClick={() => setOpenModalLoaiXe(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
              >
                Hủy
              </button>
              <button
                onClick={handleSaveLoaiXe}
                className="rounded-xl bg-orange-500 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-orange-600"
              >
                {editLoaiXeId ? 'Lưu thay đổi' : 'Thêm loại xe'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL XEM TRƯỚC ẢNH XE / MINH CHỨNG TRỰC TIẾP (KHÔNG MỞ TAB MỚI) */}
      <FilePreviewModal
        isOpen={!!previewFile}
        onClose={() => setPreviewFile(null)}
        fileUrl={previewFile?.url}
        title={previewFile?.title}
      />
    </div>
  );
}
