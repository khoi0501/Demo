import { useState, useEffect, useCallback } from 'react';
import {
  BarChart3,
  TrendingUp,
  DollarSign,
  Building2,
  Users,
  Zap,
  Droplets,
  FileText,
  AlertCircle,
  CheckCircle2,
  Printer,
  Download,
  RefreshCw,
  Car,
  Home,
  UserCheck,
  AlertTriangle,
  FileCheck2,
  Calendar,
  CalendarDays,
  ShieldAlert,
} from 'lucide-react';
import { fetchThongKeTongQuan, fetchThongTinToaNha } from '../services/api';
import { notify } from '../utils/alert';
import { can } from '../utils/permissionHelper';
import * as XLSX from 'xlsx';

export default function ThongKeManagement() {
  const currentYear = new Date().getFullYear();
  const [nam, setNam] = useState<number>(currentYear);
  const [thang, setThang] = useState<number>(0); // 0: Cả năm, 1..12: Tháng cụ thể
  const [idToaNha, setIdToaNha] = useState<string>('');
  const [dsToaNha, setDsToaNha] = useState<any[]>([]);
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'taiChinh' | 'canHo' | 'dienNuoc' | 'vanHanh'>('taiChinh');

  // Load danh sách tòa nhà
  useEffect(() => {
    fetchThongTinToaNha()
      .then((res: any) => {
        if (res.success) {
          const list = Array.isArray(res.data) ? res.data : (res.data ? [res.data] : []);
          setDsToaNha(list);
        }
      })
      .catch(() => setDsToaNha([]));
  }, []);

  // Fetch dữ liệu thống kê
  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetchThongKeTongQuan(nam, thang, idToaNha ? Number(idToaNha) : undefined);
      if (res.success) {
        setData(res.data);
      } else {
        notify(res.message || 'Lỗi khi tải dữ liệu thống kê', 'error');
      }
    } catch (e: any) {
      notify(e.message || 'Lỗi kết nối máy chủ', 'error');
    } finally {
      setLoading(false);
    }
  }, [nam, thang, idToaNha]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const formatVND = (v?: number) =>
    new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(v || 0);

  const formatNumber = (v?: number) =>
    new Intl.NumberFormat('vi-VN').format(v || 0);

  // Xuất file báo cáo Excel (.xlsx) chuẩn hóa giao diện và bảng biểu
  const handleExportExcel = () => {
    if (!data) {
      notify('Chưa có dữ liệu thống kê để xuất báo cáo', 'error');
      return;
    }

    const tc = data.taiChinh || {};
    const ch = data.canHoCuDan || {};
    const dn = data.dienNuoc || {};
    const vh = data.hopDongVanHanh || {};

    const kyBaoCaoStr = thang > 0 ? `Tháng ${thang} năm ${nam}` : `Cả năm ${nam}`;
    const toaNhaChon = dsToaNha.find(t => String(t.id) === String(idToaNha));
    const tenToaNhaHienThi = toaNhaChon ? toaNhaChon.tenToaNha : 'Toàn bộ chung cư';
    const ngayXuat = new Date().toLocaleDateString('vi-VN');

    // === SHEET 1: TỔNG QUAN & TÀI CHÍNH ===
    const sheet1Data: any[][] = [
      ['BAN QUẢN LÝ TÒA NHÀ SKYLINE RESIDENCE'],
      ['BÁO CÁO TỔNG HỢP VẬN HÀNH & TÀI CHÍNH'],
      [`Kỳ báo cáo: ${kyBaoCaoStr}`, '', `Khu vực: ${tenToaNhaHienThi}`, '', `Ngày xuất báo cáo: ${ngayXuat}`],
      [],
      ['1. CHỈ SỐ TÀI CHÍNH & THU PHÍ TRỌNG YẾU'],
      ['STT', 'Chỉ tiêu tài chính', 'Số tiền (VNĐ)', 'Tỷ lệ thu hồi', 'Ghi chú nghiệp vụ'],
      [1, 'Tổng số tiền phải thu trong kỳ', tc.tongPhaiThu || 0, '100.0%', 'Tổng nghĩa vụ tài chính cần thu của các căn hộ'],
      [2, 'Tổng doanh thu thực tế đã thu', tc.tongDaThu || 0, `${tc.tyLeThuPhi || 0}%`, 'Đã thu và nộp thành công vào tài khoản quỹ'],
      [3, 'Tổng số tiền còn nợ đọng', tc.tongConNo || 0, `${tc.tongPhaiThu ? ((tc.tongConNo / tc.tongPhaiThu) * 100).toFixed(1) : '0.0'}%`, 'Các khoản nợ quá hạn cần tiếp tục đôn đốc'],
      [],
      ['2. HIỆN TRẠNG CĂN HỘ & CƯ DÂN'],
      ['STT', 'Hạng mục quản lý', 'Số lượng', 'Đơn vị tính', 'Đánh giá / Tỷ trọng'],
      [1, 'Tổng số căn hộ toàn tòa', ch.tongSoCanHo || 0, 'Căn', 'Quy mô thiết kế'],
      [2, 'Căn hộ có người ở (Đang ở)', (ch.soCanHoDangO || 0) + (ch.soCanHoChoThue || 0), 'Căn', `Tỷ lệ lấp đầy đạt ${ch.tyLeLapDay || 0}%`],
      [3, 'Căn hộ cư dân chính chủ ở', ch.soCanHoDangO || 0, 'Căn', 'Chủ hộ sinh sống thực tế'],
      [4, 'Căn hộ đang cho thuê', ch.soCanHoChoThue || 0, 'Căn', 'Người thuê cư trú'],
      [5, 'Căn hộ hiện đang còn trống', ch.soCanHoTrong || 0, 'Căn', `${(100 - (ch.tyLeLapDay || 0)).toFixed(1)}% chưa khai thác`],
      [6, 'Tổng cư dân đang sinh sống', ch.tongSoCuDan || 0, 'Người', 'Đã đăng ký tạm trú / thường trú'],
      [],
      ['3. HỢP ĐỒNG & GIÁ TRỊ GIAO DỊCH CĂN HỘ'],
      ['STT', 'Chỉ tiêu hợp đồng', 'Số lượng / Giá trị', 'Đơn vị', 'Ghi chú'],
      [1, 'Hợp đồng đang có hiệu lực', vh.hopDongHieuLuc || 0, 'Hợp đồng', 'Gồm hợp đồng mua bán & thuê'],
      [2, 'Hợp đồng mua bán căn hộ', vh.hopDongMuaBan || 0, 'Hợp đồng', 'Căn hộ đã bán quyền sở hữu'],
      [3, 'Tổng giá trị giao dịch bán căn hộ', vh.tongGiaTriMuaBan || 0, 'VNĐ', 'Tổng doanh số mua bán căn hộ'],
      [4, 'Hợp đồng cho thuê căn hộ', vh.hopDongThue || 0, 'Hợp đồng', 'Hợp đồng thuê đang chạy'],
      [5, 'Doanh thu cho thuê căn hộ định kỳ', vh.tongGiaTriThueThang || 0, 'VNĐ/tháng', 'Tiền thuê thu định kỳ hàng tháng'],
      [6, 'Tổng tiền đặt cọc Ban Quản Lý giữ', vh.tongTienDatCocGiu || 0, 'VNĐ', 'Bảo đảm nghĩa vụ hợp đồng thuê'],
      [7, 'Hợp đồng sắp hết hạn (trong 20 ngày)', vh.hopDongSapHetHan || 0, 'Hợp đồng', 'Cần liên hệ gia hạn hoặc đối soát'],
      [],
      ['4. NĂNG LƯỢNG TIÊU THỤ & DỊCH VỤ VẬN HÀNH'],
      ['STT', 'Hạng mục dịch vụ', 'Số lượng / Sản lượng', 'Đơn vị', 'Tình trạng'],
      [1, 'Tổng điện năng tiêu thụ', dn.tongDien || 0, 'kWh', 'Theo chỉ số đồng hồ điện'],
      [2, 'Tổng nước sinh hoạt tiêu thụ', dn.tongNuoc || 0, 'm³', 'Theo chỉ số đồng hồ nước'],
      [3, 'Tổng phương tiện gửi xe đăng ký', vh.soPhuongTien || 0, 'Xe', 'Phương tiện hoạt động trong bãi'],
      [4, 'Tỷ lệ giải quyết phản ánh cư dân', `${vh.tyLeXuLyPhanAnh || 0}%`, '% hoàn tất', `Đã xử lý ${vh.soPhanAnhDaXuLy || 0}/${vh.soPhanAnh || 0} phản ánh`],
    ];

    const ws1 = XLSX.utils.aoa_to_sheet(sheet1Data);
    ws1['!cols'] = [
      { wch: 6 },
      { wch: 38 },
      { wch: 26 },
      { wch: 18 },
      { wch: 45 },
    ];

    // === SHEET 2: CHI TIẾT DOANH THU 12 THÁNG ===
    const sheet2Data: any[][] = [
      [`BẢNG CHI TIẾT DOANH THU THU PHÍ 12 THÁNG - NĂM ${nam}`],
      [`Khu vực: ${tenToaNhaHienThi} - Ngày lập: ${ngayXuat}`],
      [],
      ['Tháng', 'Phải thu (VNĐ)', 'Đã thu thực tế (VNĐ)', 'Còn nợ đọng (VNĐ)', 'Tỷ lệ thu (%)', 'Đánh giá tiến độ'],
    ];

    let tongPhaiThuNam = 0;
    let tongDaThuNam = 0;
    let tongConNoNam = 0;

    (tc.doanhThu12Thang || []).forEach((m: any) => {
      tongPhaiThuNam += Number(m.phaiThu) || 0;
      tongDaThuNam += Number(m.daThu) || 0;
      tongConNoNam += Number(m.conNo) || 0;
      const tyLe = m.phaiThu > 0 ? ((m.daThu / m.phaiThu) * 100).toFixed(1) : '0.0';
      const danhGia = m.conNo === 0 && m.phaiThu > 0
        ? 'Hoàn thành 100%'
        : m.daThu > 0
        ? 'Đang thu hồi'
        : (m.phaiThu > 0 ? 'Chưa thu' : 'Không có phí');

      sheet2Data.push([
        `Tháng ${m.thang.replace('T', '')}`,
        m.phaiThu || 0,
        m.daThu || 0,
        m.conNo || 0,
        `${tyLe}%`,
        danhGia,
      ]);
    });

    const tyLeNam = tongPhaiThuNam > 0 ? ((tongDaThuNam / tongPhaiThuNam) * 100).toFixed(1) : '0.0';
    sheet2Data.push([]);
    sheet2Data.push([
      'TỔNG CỘNG NĂM',
      tongPhaiThuNam,
      tongDaThuNam,
      tongConNoNam,
      `${tyLeNam}%`,
      'Tổng lũy kế cả năm',
    ]);

    const ws2 = XLSX.utils.aoa_to_sheet(sheet2Data);
    ws2['!cols'] = [
      { wch: 14 },
      { wch: 22 },
      { wch: 22 },
      { wch: 22 },
      { wch: 16 },
      { wch: 22 },
    ];

    // === SHEET 3: CHI TIẾT ĐIỆN & NƯỚC 12 THÁNG ===
    const sheet3Data: any[][] = [
      [`BẢNG CHI TIẾT SẢN LƯỢNG TIÊU THỤ ĐIỆN & NƯỚC 12 THÁNG - NĂM ${nam}`],
      [`Khu vực: ${tenToaNhaHienThi} - Ngày lập: ${ngayXuat}`],
      [],
      ['Kỳ tiêu thụ', 'Điện năng tiêu thụ (kWh)', 'Nước sinh hoạt (m³)', 'Ghi chú theo dõi'],
    ];

    let tongDienNam = 0;
    let tongNuocNam = 0;

    (dn.dienNuoc12Thang || []).forEach((m: any) => {
      tongDienNam += Number(m.dien) || 0;
      tongNuocNam += Number(m.nuoc) || 0;
      sheet3Data.push([
        `Tháng ${m.thang.replace('T', '')}`,
        m.dien || 0,
        m.nuoc || 0,
        m.dien > 0 || m.nuoc > 0 ? 'Đã ghi nhận chỉ số' : 'Chưa nhập chỉ số',
      ]);
    });

    sheet3Data.push([]);
    sheet3Data.push([
      'TỔNG SẢN LƯỢNG NĂM',
      tongDienNam,
      tongNuocNam,
      'Tổng sản lượng lũy kế cả năm',
    ]);

    const ws3 = XLSX.utils.aoa_to_sheet(sheet3Data);
    ws3['!cols'] = [
      { wch: 16 },
      { wch: 26 },
      { wch: 24 },
      { wch: 30 },
    ];

    // Tạo Workbook và lưu file .xlsx
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws1, 'Tổng quan & Tài chính');
    XLSX.utils.book_append_sheet(wb, ws2, 'Doanh thu 12 tháng');
    XLSX.utils.book_append_sheet(wb, ws3, 'Điện & Nước');

    const fileName = `BaoCao_ThongKe_Skyline_${nam}${thang > 0 ? `_Thang${thang}` : ''}.xlsx`;
    XLSX.writeFile(wb, fileName);
    notify(`Đã xuất báo cáo Excel (.xlsx) chuẩn hóa thành công!`, 'success');
  };

  const handlePrint = () => {
    window.print();
  };

  const tc = data?.taiChinh || {};
  const ch = data?.canHoCuDan || {};
  const dn = data?.dienNuoc || {};
  const vh = data?.hopDongVanHanh || {};

  // Tìm giá trị max để vẽ biểu đồ cột tỷ lệ
  const maxDoanhThu = Math.max(
    ...(tc.doanhThu12Thang || []).map((m: any) => Math.max(m.phaiThu, m.daThu)),
    1000000
  );

  const maxDienNuoc = Math.max(
    ...(dn.dienNuoc12Thang || []).map((m: any) => Math.max(m.dien, m.nuoc)),
    100
  );

  // Danh sách năm động: Lấy từ CSDL (nếu có) hoặc tự sinh dải năm từ (currentYear + 5) xuống (currentYear - 3)
  const availableYears: number[] = (data?.danhSachNam && Array.isArray(data.danhSachNam) && data.danhSachNam.length > 0)
    ? data.danhSachNam
    : Array.from({ length: 9 }, (_, i) => currentYear + 5 - i); // Ví dụ: 2031, 2030, 2029, 2028, 2027, 2026...

  if (!can('THONG_KE.XEM')) {
    return (
      <div className="flex h-96 flex-col items-center justify-center rounded-3xl border border-dashed border-rose-200 bg-white p-8 text-center text-slate-500">
        <ShieldAlert className="size-12 text-rose-400 mb-3" />
        <p className="text-base font-semibold text-slate-800">Bạn không có quyền truy cập</p>
        <p className="text-xs text-slate-400 mt-1">
          Tài khoản của bạn chưa được cấp quyền xem Thống kê & Báo cáo (THONG_KE.XEM). Vui lòng liên hệ Quản trị viên.
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="space-y-6 no-print">
        {/* ==================== PHẦN HEADER & BỘ LỌC RESPONSIVE ==================== */}
      <div className="flex flex-col gap-4 rounded-3xl border border-orange-100/80 bg-white p-4 sm:p-6 shadow-sm md:flex-row md:items-center md:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <div className="flex size-11 items-center justify-center rounded-2xl bg-gradient-to-tr from-orange-600 to-amber-500 text-white shadow-md shadow-orange-200">
              <BarChart3 className="size-6" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
                Thống kê & Báo cáo
              </h1>
              <p className="text-xs sm:text-sm text-slate-500">
                Báo cáo tổng hợp số liệu tài chính, vận hành, cư dân & kỹ thuật toàn chung cư
              </p>
            </div>
          </div>
        </div>

        {/* Thanh công cụ lọc & nút thao tác */}
        <div className="flex flex-wrap items-center gap-2.5 sm:justify-end">
          {/* 1. THANH LỌC THÁNG */}
          <div className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-1.5 text-xs text-slate-700 shadow-2xs">
            <CalendarDays className="size-3.5 text-orange-600" />
            <span className="text-slate-400 font-medium">Tháng:</span>
            <select
              value={thang}
              onChange={e => setThang(Number(e.target.value))}
              className="bg-transparent font-semibold text-slate-800 focus:outline-hidden cursor-pointer"
            >
              <option value={0}>Cả năm (12 tháng)</option>
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(m => (
                <option key={m} value={m}>
                  Tháng {m}
                </option>
              ))}
            </select>
          </div>

          {/* 2. THANH LỌC NĂM */}
          <div className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-1.5 text-xs text-slate-700 shadow-2xs">
            <Calendar className="size-3.5 text-orange-600" />
            <span className="text-slate-400 font-medium">Năm:</span>
            <select
              value={nam}
              onChange={e => setNam(Number(e.target.value))}
              className="bg-transparent font-semibold text-slate-800 focus:outline-hidden cursor-pointer"
            >
              {availableYears.map((y: number) => (
                <option key={y} value={y}>
                  Năm {y} {y === currentYear ? '(Hiện tại)' : ''}
                </option>
              ))}
            </select>
          </div>

          {/* 3. LỌC KHU VỰC / TÒA NHÀ */}
          <div className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-1.5 text-xs text-slate-700 shadow-2xs">
            <Building2 className="size-3.5 text-slate-400" />
            <span className="text-slate-400 font-medium">Khu vực:</span>
            <select
              value={idToaNha}
              onChange={e => setIdToaNha(e.target.value)}
              className="bg-transparent font-semibold text-slate-800 focus:outline-hidden cursor-pointer"
            >
              <option value="">Tất cả tòa nhà</option>
              {dsToaNha.map(t => (
                <option key={t.id} value={t.id}>
                  {t.tenToaNha}
                </option>
              ))}
            </select>
          </div>

          {/* Nút Làm mới */}
          <button
            type="button"
            onClick={loadData}
            title="Làm mới số liệu"
            className="flex size-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 transition shadow-2xs cursor-pointer"
          >
            <RefreshCw className={`size-4 ${loading ? 'animate-spin text-orange-500' : ''}`} />
          </button>

          {/* Nút Xuất Báo Cáo Excel */}
          {can('THONG_KE.XUAT') && (
            <button
              type="button"
              onClick={handleExportExcel}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-700 shadow-2xs hover:bg-emerald-100 transition cursor-pointer"
            >
              <Download className="size-3.5" />
              <span className="hidden sm:inline">Xuất file Excel (.xlsx)</span>
              <span className="sm:hidden">Xuất Excel</span>
            </button>
          )}

          {/* Nút In báo cáo A4 */}
          {can('THONG_KE.IN') && (
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 rounded-xl bg-orange-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-orange-700 transition cursor-pointer"
            >
              <Printer className="size-3.5" />
              <span className="hidden sm:inline">In báo cáo A4</span>
              <span className="sm:hidden">In A4</span>
            </button>
          )}
        </div>
      </div>

      {/* ==================== THANH CHỌN NHANH 12 THÁNG (QUICK MONTH PILL BAR) ==================== */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar rounded-2xl border border-slate-200/90 bg-white p-2 shadow-2xs">
        <span className="text-xs font-semibold text-slate-400 px-2 whitespace-nowrap flex items-center gap-1">
          <CalendarDays className="size-3.5 text-orange-500" />
          Kỳ báo cáo:
        </span>
        <button
          type="button"
          onClick={() => setThang(0)}
          className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
            thang === 0
              ? 'bg-orange-600 text-white shadow-xs font-bold'
              : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
          }`}
        >
          Cả năm {nam}
        </button>
        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(m => (
          <button
            key={m}
            type="button"
            onClick={() => setThang(m)}
            className={`px-2.5 py-1.5 rounded-xl text-xs font-medium transition cursor-pointer whitespace-nowrap ${
              thang === m
                ? 'bg-orange-600 text-white font-bold shadow-xs ring-2 ring-orange-200'
                : 'bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            Tháng {m}
          </button>
        ))}
      </div>

      {/* ==================== 4 TABS CHUYÊN SÂU RESPONSIVE ==================== */}
      <div className="flex border-b border-slate-200 overflow-x-auto no-scrollbar gap-2 sm:gap-4 text-sm font-semibold">
        <button
          onClick={() => setActiveTab('taiChinh')}
          className={`pb-3 pt-1 px-3 border-b-2 transition whitespace-nowrap flex items-center gap-2 cursor-pointer ${
            activeTab === 'taiChinh'
              ? 'border-orange-500 text-orange-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <DollarSign className="size-4" />
          <span>Tài chính & Thu phí</span>
        </button>

        <button
          onClick={() => setActiveTab('canHo')}
          className={`pb-3 pt-1 px-3 border-b-2 transition whitespace-nowrap flex items-center gap-2 cursor-pointer ${
            activeTab === 'canHo'
              ? 'border-orange-500 text-orange-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Building2 className="size-4" />
          <span>Căn hộ & Cư dân</span>
        </button>

        <button
          onClick={() => setActiveTab('dienNuoc')}
          className={`pb-3 pt-1 px-3 border-b-2 transition whitespace-nowrap flex items-center gap-2 cursor-pointer ${
            activeTab === 'dienNuoc'
              ? 'border-orange-500 text-orange-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Zap className="size-4" />
          <span>Điện & Nước</span>
        </button>

        <button
          onClick={() => setActiveTab('vanHanh')}
          className={`pb-3 pt-1 px-3 border-b-2 transition whitespace-nowrap flex items-center gap-2 cursor-pointer ${
            activeTab === 'vanHanh'
              ? 'border-orange-500 text-orange-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <FileCheck2 className="size-4" />
          <span>Hợp đồng & Vận hành</span>
        </button>
      </div>

      {/* ==================== NỘI DUNG TAB 1: TÀI CHÍNH & THU PHÍ ==================== */}
      {activeTab === 'taiChinh' && (
        <div className="space-y-6">
          {/* 4 Thẻ KPI Tài chính */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Đã thực thu</span>
                <div className="flex size-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                  <CheckCircle2 className="size-4" />
                </div>
              </div>
              <p className="mt-3 text-2xl font-bold tracking-tight text-emerald-600">{formatVND(tc.tongDaThu)}</p>
              <p className="mt-1 text-xs text-slate-400">
                Đã thanh toán: <b>{tc.soHoaDonDaThanhToan || 0}</b> hóa đơn {thang > 0 ? `(T${thang})` : `(Cả năm)`}
              </p>
            </div>

            <div className="rounded-2xl border border-blue-100 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Tổng phải thu</span>
                <div className="flex size-8 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                  <DollarSign className="size-4" />
                </div>
              </div>
              <p className="mt-3 text-2xl font-bold tracking-tight text-slate-900">{formatVND(tc.tongPhaiThu)}</p>
              <p className="mt-1 text-xs text-slate-400">
                {thang > 0 ? `Phát sinh trong Tháng ${thang}/${nam}` : `Tổng phát sinh trong năm ${nam}`}
              </p>
            </div>

            <div className="rounded-2xl border border-rose-100 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Còn nợ đọng</span>
                <div className="flex size-8 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
                  <AlertCircle className="size-4" />
                </div>
              </div>
              <p className="mt-3 text-2xl font-bold tracking-tight text-rose-600">{formatVND(tc.tongConNo)}</p>
              <p className="mt-1 text-xs text-slate-400">
                Chưa nộp: <b>{tc.soHoaDonChuaThanhToan || 0}</b> hóa đơn {thang > 0 ? `(T${thang})` : `(Cả năm)`}
              </p>
            </div>

            <div className="rounded-2xl border border-orange-100 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Tỷ lệ thu phí</span>
                <div className="flex size-8 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
                  <TrendingUp className="size-4" />
                </div>
              </div>
              <p className="mt-3 text-2xl font-bold tracking-tight text-orange-600">{tc.tyLeThuPhi || 0}%</p>
              <div className="mt-2 h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-orange-500 to-emerald-500 transition-all duration-500"
                  style={{ width: `${Math.min(100, tc.tyLeThuPhi || 0)}%` }}
                />
              </div>
            </div>
          </div>

          {/* Biểu đồ doanh thu 12 tháng & Cơ cấu nguồn thu */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            {/* Biểu đồ cột 12 tháng */}
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-2">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-6">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-slate-900">Tiến độ thu phí qua 12 tháng ({nam})</h3>
                    {thang > 0 ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-orange-50 px-2.5 py-0.5 text-[11px] font-semibold text-orange-700 border border-orange-200">
                        Đang chọn: Tháng {thang}/{nam}
                        <button
                          type="button"
                          onClick={() => setThang(0)}
                          className="ml-1 text-orange-500 hover:text-orange-800 font-bold cursor-pointer"
                          title="Bỏ lọc tháng (Xem cả năm)"
                        >
                          ✕
                        </button>
                      </span>
                    ) : (
                      <span className="inline-flex items-center rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-500">
                        Cả năm {nam}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">
                    So sánh số tiền phải thu và thực thu (Nhấp vào cột tháng để lọc nhanh)
                  </p>
                </div>
                <div className="flex items-center gap-4 text-xs font-medium">
                  <div className="flex items-center gap-1.5 text-slate-600">
                    <span className="size-3 rounded-sm bg-blue-200" /> Phải thu
                  </div>
                  <div className="flex items-center gap-1.5 text-slate-600">
                    <span className="size-3 rounded-sm bg-orange-500" /> Thực thu
                  </div>
                </div>
              </div>

              {/* Khung vẽ biểu đồ cột tỷ lệ */}
              <div className="flex h-64 items-end gap-2 sm:gap-4 pt-6 border-b border-slate-100 overflow-x-auto pb-2">
                {(tc.doanhThu12Thang || []).map((m: any) => {
                  const hPhaiThu = m.phaiThu > 0 ? Math.max(Math.min(100, Math.round((m.phaiThu / maxDoanhThu) * 100)), 6) : 0;
                  const hDaThu = m.daThu > 0 ? Math.max(Math.min(100, Math.round((m.daThu / maxDoanhThu) * 100)), 6) : 0;
                  const isSelected = thang === m.thangSo;

                  return (
                    <div
                      key={m.thang}
                      onClick={() => setThang(thang === m.thangSo ? 0 : m.thangSo)}
                      title={`Bấm để ${isSelected ? 'xem toàn năm' : `lọc riêng Tháng ${m.thangSo}`}`}
                      className={`flex flex-1 min-w-[28px] flex-col items-center gap-1.5 group relative cursor-pointer p-1 rounded-xl transition ${
                        isSelected
                          ? 'bg-orange-50/90 ring-2 ring-orange-500 shadow-xs'
                          : 'hover:bg-slate-50'
                      }`}
                    >
                      {/* Tooltip hover */}
                      <div className="absolute -top-14 z-20 hidden rounded-xl bg-slate-900 px-2.5 py-1.5 text-[11px] text-white shadow-xl group-hover:block whitespace-nowrap pointer-events-none">
                        <div className="font-bold text-orange-400 border-b border-slate-700 pb-0.5 mb-0.5">
                          Tháng {m.thangSo}/{nam} {isSelected ? '(Đang chọn)' : ''}
                        </div>
                        <div>Thực thu: <b className="text-emerald-400">{formatVND(m.daThu)}</b></div>
                        <div>Phải thu: <b className="text-slate-300">{formatVND(m.phaiThu)}</b></div>
                        <div className="text-[10px] text-slate-400 mt-0.5 italic">
                          Bấm để {isSelected ? 'xem cả năm' : 'lọc tháng này'}
                        </div>
                      </div>

                      <div className="flex h-44 w-full items-end justify-center gap-1">
                        {/* Cột phải thu */}
                        <div
                          className="w-1/2 rounded-t-sm bg-blue-100 group-hover:bg-blue-200 transition"
                          style={{ height: `${hPhaiThu}%` }}
                        />
                        {/* Cột thực thu */}
                        <div
                          className={`w-1/2 rounded-t-sm transition ${
                            isSelected ? 'bg-orange-600 shadow-xs' : 'bg-orange-500 group-hover:bg-orange-600'
                          }`}
                          style={{ height: `${hDaThu}%` }}
                        />
                      </div>
                      <span className={`text-[11px] ${isSelected ? 'font-bold text-orange-600' : 'font-semibold text-slate-500'}`}>
                        {m.thang}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Cơ cấu nguồn thu theo loại phí */}
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <h3 className="text-base font-bold text-slate-900">Cơ cấu nguồn thu</h3>
                  {thang > 0 && (
                    <span className="text-[11px] font-semibold text-orange-600 bg-orange-50 px-2 py-0.5 rounded-md border border-orange-200">
                      T{thang}/{nam}
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-400 mb-5">
                  {thang > 0 ? `Phân bổ nguồn thu trong Tháng ${thang}/${nam}` : `Phân bổ nguồn thu từng danh mục cả năm ${nam}`}
                </p>

                <div className="space-y-4">
                  {(tc.coCauNguonThu || []).length === 0 ? (
                    <p className="text-xs text-slate-400 italic py-6 text-center">Chưa có dữ liệu nguồn thu</p>
                  ) : (
                    (tc.coCauNguonThu || []).map((c: any) => (
                      <div key={c.tenPhi}>
                        <div className="flex items-center justify-between text-xs font-semibold text-slate-700 mb-1">
                          <span className="truncate pr-2">{c.tenPhi}</span>
                          <span className="shrink-0 text-slate-900">{formatVND(c.soTien)} ({c.tyLe}%)</span>
                        </div>
                        <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-orange-500"
                            style={{ width: `${Math.min(100, c.tyLe)}%` }}
                          />
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Top căn hộ nợ phí */}
              {(tc.topCanHoNoPhi || []).length > 0 && (
                <div className="mt-6 pt-4 border-t border-slate-100">
                  <h4 className="text-xs font-bold uppercase tracking-wider mb-2 flex items-center justify-between text-rose-600">
                    <span className="flex items-center gap-1.5"><AlertTriangle className="size-3.5" /> Top căn hộ nợ phí</span>
                    {thang > 0 && <span className="text-[10px] font-normal text-slate-400">Tháng {thang}/{nam}</span>}
                  </h4>
                  <div className="space-y-1.5">
                    {tc.topCanHoNoPhi.map((item: any) => (
                      <div key={item.idCanHo} className="flex items-center justify-between text-xs bg-rose-50/50 p-2 rounded-xl">
                        <span className="font-bold text-slate-800">Căn {item.maCanHo}</span>
                        <span className="text-rose-600 font-semibold">{formatVND(item.soTienNo)} ({item.soThangNo} tháng)</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ==================== NỘI DUNG TAB 2: CĂN HỘ & CƯ DÂN ==================== */}
      {activeTab === 'canHo' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 uppercase">Tổng số căn hộ</span>
                <div className="flex size-8 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                  <Home className="size-4" />
                </div>
              </div>
              <p className="mt-3 text-2xl font-bold tracking-tight text-slate-900">{formatNumber(ch.tongSoCanHo)} căn</p>
              <p className="mt-1 text-xs text-slate-400">Tỷ lệ lấp đầy: <b className="text-emerald-600">{ch.tyLeLapDay || 0}%</b></p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 uppercase">Căn hộ có người ở</span>
                <div className="flex size-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                  <UserCheck className="size-4" />
                </div>
              </div>
              <p className="mt-3 text-2xl font-bold tracking-tight text-emerald-600">
                {formatNumber(ch.soCanHoCoNguoiO ?? ((ch.soCanHoDangO || 0) + (ch.soCanHoChoThue || 0)))} căn
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Chủ hộ: <b>{ch.soCanHoDangO || 0}</b> · Thuê: <b>{ch.soCanHoChoThue || 0}</b> · Trống: <b>{ch.soCanHoTrong || 0}</b> phòng
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 uppercase">Tổng cư dân đang ở</span>
                <div className="flex size-8 items-center justify-center rounded-xl bg-purple-50 text-purple-600">
                  <Users className="size-4" />
                </div>
              </div>
              <p className="mt-3 text-2xl font-bold tracking-tight text-purple-600">{formatNumber(ch.tongSoCuDan)} người</p>
              <p className="mt-1 text-xs text-slate-400">Nam: <b>{ch.soNam || 0}</b> · Nữ: <b>{ch.soNu || 0}</b></p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 uppercase">Cơ cấu cư dân</span>
                <div className="flex size-8 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
                  <Users className="size-4" />
                </div>
              </div>
              <p className="mt-3 text-2xl font-bold tracking-tight text-slate-800">{ch.soChuHo || 0} chủ hộ</p>
              <p className="mt-1 text-xs text-slate-400">Thuê: <b>{ch.soNguoiThue || 0}</b> · Thành viên: <b>{ch.soThanhVien || 0}</b></p>
            </div>
          </div>

          {/* Biến động cư dân trong năm */}
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-6">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-bold text-slate-900">Biến động cư dân ({nam})</h3>
                  {thang > 0 ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 px-2.5 py-0.5 text-[11px] font-semibold text-orange-700 border border-orange-200">
                      <span>Tháng {thang}/{nam}: <b>+{ch.soCuDanChuyenDenTrongKy || 0}</b> đến · <b>-{ch.soCuDanChuyenDiTrongKy || 0}</b> đi</span>
                      <button
                        type="button"
                        onClick={() => setThang(0)}
                        className="ml-1 text-orange-500 hover:text-orange-800 font-bold cursor-pointer"
                        title="Xem lại cả năm"
                      >
                        ✕
                      </button>
                    </span>
                  ) : (
                    <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-medium text-slate-600">
                      Cả năm {nam}: +{ch.soCuDanChuyenDenTrongKy || 0} đến · -{ch.soCuDanChuyenDiTrongKy || 0} đi
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-400 mt-0.5">Số lượt cư dân chuyển đến và chuyển đi theo từng tháng (Nhấp cột để lọc nhanh)</p>
              </div>
              <div className="flex items-center gap-4 text-xs font-medium">
                <div className="flex items-center gap-1.5 text-slate-600">
                  <span className="size-3 rounded-sm bg-emerald-500" /> Chuyển đến
                </div>
                <div className="flex items-center gap-1.5 text-slate-600">
                  <span className="size-3 rounded-sm bg-rose-400" /> Chuyển đi
                </div>
              </div>
            </div>

            <div className="flex h-56 items-end gap-2 sm:gap-4 pt-6 border-b border-slate-100 overflow-x-auto pb-2">
              {(ch.bienDongCuDan || []).map((m: any) => {
                const hDen = m.den > 0 ? Math.max(Math.min(100, m.den * 25), 8) : 0;
                const hDi = m.di > 0 ? Math.max(Math.min(100, m.di * 25), 8) : 0;
                const isSelected = thang === m.thangSo;

                return (
                  <div
                    key={m.thang}
                    onClick={() => setThang(thang === m.thangSo ? 0 : m.thangSo)}
                    title={`Bấm để ${isSelected ? 'xem cả năm' : `lọc Tháng ${m.thangSo}`}`}
                    className={`flex flex-1 min-w-[28px] flex-col items-center gap-1.5 cursor-pointer p-1 rounded-xl transition ${
                      isSelected ? 'bg-orange-50 ring-2 ring-orange-500 shadow-xs' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex h-40 w-full items-end justify-center gap-1">
                      <div
                        className="w-1/2 rounded-t-sm bg-emerald-500 transition"
                        style={{ height: `${hDen}%` }}
                        title={`Tháng ${m.thangSo}: Đến ${m.den} người`}
                      />
                      <div
                        className="w-1/2 rounded-t-sm bg-rose-400 transition"
                        style={{ height: `${hDi}%` }}
                        title={`Tháng ${m.thangSo}: Đi ${m.di} người`}
                      />
                    </div>
                    <span className={`text-[11px] ${isSelected ? 'font-bold text-orange-600' : 'font-semibold text-slate-500'}`}>
                      {m.thang}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ==================== NỘI DUNG TAB 3: ĐIỆN & NƯỚC ==================== */}
      {activeTab === 'dienNuoc' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="rounded-2xl border border-amber-100 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 uppercase">Tổng điện tiêu thụ</span>
                <div className="flex size-8 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                  <Zap className="size-4" />
                </div>
              </div>
              <p className="mt-3 text-2xl font-bold tracking-tight text-amber-600">{formatNumber(dn.tongDien)} kWh</p>
              <p className="mt-1 text-xs text-slate-400">Toàn chung cư trong {thang > 0 ? `Tháng ${thang}/${nam}` : `năm ${nam}`}</p>
            </div>

            <div className="rounded-2xl border border-blue-100 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 uppercase">Tổng nước tiêu thụ</span>
                <div className="flex size-8 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                  <Droplets className="size-4" />
                </div>
              </div>
              <p className="mt-3 text-2xl font-bold tracking-tight text-blue-600">{formatNumber(dn.tongNuoc)} m³</p>
              <p className="mt-1 text-xs text-slate-400">Toàn chung cư trong {thang > 0 ? `Tháng ${thang}/${nam}` : `năm ${nam}`}</p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 uppercase">Mức dùng trung bình</span>
                <div className="flex size-8 items-center justify-center rounded-xl bg-slate-50 text-slate-600">
                  <BarChart3 className="size-4" />
                </div>
              </div>
              <p className="mt-3 text-2xl font-bold tracking-tight text-slate-900">
                {ch.soCanHoDangO > 0 ? Math.round(dn.tongNuoc / ch.soCanHoDangO) : 0} m³/căn
              </p>
              <p className="mt-1 text-xs text-slate-400">Tính trên các căn hộ đang sinh sống</p>
            </div>
          </div>

          {/* Biểu đồ tiêu thụ điện nước & Top dùng nhiều */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-2">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-6">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-slate-900">Lượng tiêu thụ điện & nước qua 12 tháng</h3>
                    {thang > 0 && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-orange-50 px-2.5 py-0.5 text-[11px] font-semibold text-orange-700 border border-orange-200">
                        Tháng {thang}/{nam}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">Đơn vị: kWh (Điện) và m³ (Nước)</p>
                </div>
                <div className="flex items-center gap-4 text-xs font-medium">
                  <div className="flex items-center gap-1.5 text-slate-600">
                    <span className="size-3 rounded-sm bg-amber-500" /> Điện
                  </div>
                  <div className="flex items-center gap-1.5 text-slate-600">
                    <span className="size-3 rounded-sm bg-blue-500" /> Nước
                  </div>
                </div>
              </div>

              <div className="flex h-60 items-end gap-2 sm:gap-4 pt-6 border-b border-slate-100 overflow-x-auto pb-2">
                {(dn.dienNuoc12Thang || []).map((m: any) => {
                  const hDien = m.dien > 0 ? Math.max(Math.min(100, Math.round((m.dien / maxDienNuoc) * 100)), 6) : 0;
                  const hNuoc = m.nuoc > 0 ? Math.max(Math.min(100, Math.round((m.nuoc / maxDienNuoc) * 100)), 6) : 0;
                  const isSelected = thang === m.thangSo;

                  return (
                    <div
                      key={m.thang}
                      onClick={() => setThang(thang === m.thangSo ? 0 : m.thangSo)}
                      title={`Bấm để ${isSelected ? 'xem cả năm' : `lọc Tháng ${m.thangSo}`}`}
                      className={`flex flex-1 min-w-[28px] flex-col items-center gap-1.5 cursor-pointer p-1 rounded-xl transition ${
                        isSelected ? 'bg-orange-50 ring-2 ring-orange-500 shadow-xs' : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex h-40 w-full items-end justify-center gap-1">
                        <div
                          className="w-1/2 rounded-t-sm bg-amber-500 transition"
                          style={{ height: `${hDien}%` }}
                          title={`Điện: ${m.dien} kWh`}
                        />
                        <div
                          className="w-1/2 rounded-t-sm bg-blue-500 transition"
                          style={{ height: `${hNuoc}%` }}
                          title={`Nước: ${m.nuoc} m³`}
                        />
                      </div>
                      <span className={`text-[11px] ${isSelected ? 'font-bold text-orange-600' : 'font-semibold text-slate-500'}`}>
                        {m.thang}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Top căn hộ tiêu thụ nước */}
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
              <div className="flex items-center justify-between mb-1">
                <h3 className="text-base font-bold text-slate-900">Top tiêu thụ nước nhiều nhất</h3>
                {thang > 0 && (
                  <span className="text-[11px] font-semibold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md border border-blue-200">
                    T{thang}/{nam}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400 mb-4">
                {thang > 0 ? `Theo dõi rò rỉ hoặc quá tải trong Tháng ${thang}/${nam}` : `Theo dõi rò rỉ hoặc quá tải cả năm ${nam}`}
              </p>

              <div className="space-y-3">
                {(dn.topTieuThuNuoc || []).length === 0 ? (
                  <p className="text-xs text-slate-400 italic py-6 text-center">Chưa có chỉ số trong năm này</p>
                ) : (
                  (dn.topTieuThuNuoc || []).map((item: any, idx: number) => (
                    <div key={item.idCanHo} className="flex items-center justify-between p-3 rounded-2xl border border-slate-100 bg-slate-50/50">
                      <div className="flex items-center gap-3">
                        <span className="flex size-6 items-center justify-center rounded-full bg-blue-100 text-blue-700 font-bold text-xs">
                          {idx + 1}
                        </span>
                        <span className="font-bold text-slate-800 text-sm">Căn {item.maCanHo}</span>
                      </div>
                      <span className="font-bold text-blue-600 text-sm">{formatNumber(item.soLuong)} m³</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== NỘI DUNG TAB 4: HỢP ĐỒNG & VẬN HÀNH ==================== */}
      {activeTab === 'vanHanh' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 uppercase">Hợp đồng hiệu lực</span>
                <div className="flex size-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                  <FileText className="size-4" />
                </div>
              </div>
              <p className="mt-3 text-2xl font-bold tracking-tight text-emerald-600">{vh.hopDongHieuLuc || 0} HĐ</p>
              <p className="mt-1 text-xs text-slate-400">Mua bán: <b className="text-purple-600">{vh.hopDongMuaBan || 0}</b> • Thuê: <b className="text-blue-600">{vh.hopDongThue || 0}</b></p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 uppercase">Tiền bán căn hộ</span>
                <div className="flex size-8 items-center justify-center rounded-xl bg-purple-50 text-purple-600">
                  <Building2 className="size-4" />
                </div>
              </div>
              <p className="mt-3 text-2xl font-bold tracking-tight text-purple-600">{formatVND(vh.tongGiaTriMuaBan)}</p>
              <p className="mt-1 text-xs text-slate-400">Đã bán: <b>{vh.hopDongMuaBan || 0}</b> căn hộ</p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 uppercase">Tiền thuê hàng tháng</span>
                <div className="flex size-8 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                  <DollarSign className="size-4" />
                </div>
              </div>
              <p className="mt-3 text-2xl font-bold tracking-tight text-slate-900">{formatVND(vh.tongGiaTriThueThang)}</p>
              <p className="mt-1 text-xs text-slate-400">Tiền cọc đang giữ: <b>{formatVND(vh.tongTienDatCocGiu)}</b></p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 uppercase">Tỷ lệ xử lý phản ánh</span>
                <div className="flex size-8 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
                  <CheckCircle2 className="size-4" />
                </div>
              </div>
              <p className="mt-3 text-2xl font-bold tracking-tight text-rose-600">{vh.tyLeXuLyPhanAnh || 100}%</p>
              <p className="mt-1 text-xs text-slate-400">Đã xong: <b>{vh.phanAnhDaXuLy || 0}</b> / {vh.tongPhanAnh || 0} vụ</p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 uppercase">Phương tiện gửi xe</span>
                <div className="flex size-8 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                  <Car className="size-4" />
                </div>
              </div>
              <p className="mt-3 text-2xl font-bold tracking-tight text-slate-900">{vh.tongXe || 0} xe</p>
              <p className="mt-1 text-xs text-slate-400">Đang đăng ký hoạt động trong bãi</p>
            </div>
          </div>

          {/* Khối chi tiết 2 cột: Cơ cấu giá trị hợp đồng & Phân bổ phản ánh */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Cột 1: Cơ cấu giá trị hợp đồng & tiền cọc */}
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs flex flex-col justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900 mb-1">Cơ cấu giá trị hợp đồng & doanh thu</h3>
                <p className="text-xs text-slate-400 mb-5">Tổng hợp giá trị hợp đồng mua bán, doanh thu thuê và tiền đặt cọc</p>

                <div className="space-y-3.5">
                  <div className="flex items-center justify-between p-3.5 rounded-2xl border border-purple-100 bg-purple-50/40">
                    <div className="flex items-center gap-3">
                      <span className="flex size-10 items-center justify-center rounded-xl bg-purple-100 text-purple-700">
                        <Building2 className="size-5" />
                      </span>
                      <div>
                        <p className="font-semibold text-slate-800 text-sm">Hợp đồng mua bán căn hộ</p>
                        <p className="text-xs text-slate-500">Đã ký bán: <b>{vh.hopDongMuaBan || 0}</b> căn hộ</p>
                      </div>
                    </div>
                    <span className="font-bold text-purple-700 text-base">{formatVND(vh.tongGiaTriMuaBan)}</span>
                  </div>

                  <div className="flex items-center justify-between p-3.5 rounded-2xl border border-blue-100 bg-blue-50/40">
                    <div className="flex items-center gap-3">
                      <span className="flex size-10 items-center justify-center rounded-xl bg-blue-100 text-blue-700">
                        <DollarSign className="size-5" />
                      </span>
                      <div>
                        <p className="font-semibold text-slate-800 text-sm">Doanh thu cho thuê định kỳ</p>
                        <p className="text-xs text-slate-500">Đang thuê: <b>{vh.hopDongThue || 0}</b> căn hộ</p>
                      </div>
                    </div>
                    <span className="font-bold text-blue-700 text-base">{formatVND(vh.tongGiaTriThueThang)}/tháng</span>
                  </div>

                  <div className="flex items-center justify-between p-3.5 rounded-2xl border border-amber-100 bg-amber-50/40">
                    <div className="flex items-center gap-3">
                      <span className="flex size-10 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                        <FileCheck2 className="size-5" />
                      </span>
                      <div>
                        <p className="font-semibold text-slate-800 text-sm">Quỹ tiền cọc đang giữ</p>
                        <p className="text-xs text-slate-500">Đảm bảo từ {vh.hopDongHieuLuc || 0} hợp đồng hiệu lực</p>
                      </div>
                    </div>
                    <span className="font-bold text-amber-700 text-base">{formatVND(vh.tongTienDatCocGiu)}</span>
                  </div>
                </div>
              </div>

              {vh.hopDongSapHetHan > 0 && (
                <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50/60 p-3 text-xs text-amber-800 flex items-center justify-between">
                  <span>⚠️ Có <b>{vh.hopDongSapHetHan}</b> hợp đồng sắp hết hạn trong 20 ngày tới.</span>
                  <span className="font-semibold underline cursor-pointer">Kiểm tra ngay</span>
                </div>
              )}
            </div>

            {/* Cột 2: Phân bổ phản ánh theo danh mục */}
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs flex flex-col justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900 mb-1">Phân bổ phản ánh của cư dân</h3>
                <p className="text-xs text-slate-400 mb-5">Theo dõi các nhóm vấn đề được cư dân phản ánh nhiều nhất</p>

                {(vh.phanBoPhanAnh || []).length === 0 ? (
                  <p className="text-xs text-slate-400 italic py-10 text-center">Không có phản ánh nào trong kỳ này</p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {(vh.phanBoPhanAnh || []).map((item: any) => (
                      <div key={item.tenLoai} className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
                        <p className="text-xs font-bold text-slate-500 uppercase">{item.tenLoai}</p>
                        <p className="mt-2 text-xl font-bold text-slate-900">{item.soLuong} vụ việc</p>
                        <p className="mt-1 text-xs text-slate-400">Chiếm <b>{item.tyLe}%</b> tổng phản ánh</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="mt-4 rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs text-slate-600 flex items-center justify-between">
                <span>Tỷ lệ hoàn thành xử lý phản ánh:</span>
                <span className="font-bold text-purple-700 text-sm">{vh.tyLeXuLyPhanAnh || 100}%</span>
              </div>
            </div>
          </div>
        </div>
      )}
      </div>

      {/* ==================== PHẦN IN ẤN BÁO CÁO A4 (CHỈ HIỆN KHI BẤM IN - MỰC ĐEN TRẮNG CHUẨN) ==================== */}
      <div id="print-a4-report" className="hidden print:block text-black text-[13px]">
        {/* Tiêu đề chính */}
        <div className="text-center mb-6 border-b border-black pb-4">
          <h1 className="text-[18px] font-bold uppercase tracking-tight text-black">
            BÁO CÁO TỔNG HỢP HOẠT ĐỘNG VẬN HÀNH VÀ TÀI CHÍNH
          </h1>
          <p className="text-[12px] italic text-black mt-1">
            Kỳ báo cáo: <b>{thang > 0 ? `Tháng ${thang} năm ${nam}` : `Cả năm ${nam}`}</b> • Khu vực: <b>{dsToaNha.find(t => String(t.id) === String(idToaNha))?.tenToaNha || 'Toàn bộ chung cư'}</b> • Ngày lập: {new Date().toLocaleDateString('vi-VN')}
          </p>
        </div>

        <div className="space-y-4 text-[12px]">
          {/* Phần I: TÀI CHÍNH */}
          <div>
            <h2 className="font-bold text-[13px] uppercase text-black mb-1.5 border-b border-black pb-1">
              I. CHỈ SỐ TÀI CHÍNH & THU PHÍ
            </h2>
            <table className="w-full border-collapse border border-black text-[12px]">
              <tbody>
                <tr className="border-b border-black">
                  <td className="p-2 font-semibold w-1/3 border-r border-black">Tổng số tiền thực thu:</td>
                  <td className="p-2 font-bold border-r border-black">{formatVND(tc.tongDaThu)}</td>
                  <td className="p-2 font-semibold w-1/4 border-r border-black">Tổng tiền phải thu:</td>
                  <td className="p-2 font-bold">{formatVND(tc.tongPhaiThu)}</td>
                </tr>
                <tr>
                  <td className="p-2 font-semibold border-r border-black">Tổng nợ đọng chưa thu:</td>
                  <td className="p-2 font-bold border-r border-black">{formatVND(tc.tongConNo)}</td>
                  <td className="p-2 font-semibold border-r border-black">Tỷ lệ thu phí thành công:</td>
                  <td className="p-2 font-bold">{tc.tyLeThuPhi || 0}%</td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Phần II: CĂN HỘ & CƯ DÂN */}
          <div>
            <h2 className="font-bold text-[13px] uppercase text-black mb-1.5 border-b border-black pb-1">
              II. HIỆN TRẠNG CĂN HỘ VÀ CƯ DÂN
            </h2>
            <table className="w-full border-collapse border border-black text-[12px]">
              <tbody>
                <tr className="border-b border-black">
                  <td className="p-2 font-semibold w-1/3 border-r border-black">Tổng số căn hộ toàn tòa:</td>
                  <td className="p-2 font-bold border-r border-black">{ch.tongSoCanHo || 0} căn</td>
                  <td className="p-2 font-semibold w-1/4 border-r border-black">Tỷ lệ lấp đầy:</td>
                  <td className="p-2 font-bold">{ch.tyLeLapDay || 0}%</td>
                </tr>
                <tr className="border-b border-black">
                  <td className="p-2 font-semibold border-r border-black">Phân loại sử dụng căn hộ:</td>
                  <td className="p-2 border-r border-black" colSpan={3}>
                    Chủ hộ ở: <b>{ch.soCanHoDangO || 0}</b> căn · Cho thuê: <b>{ch.soCanHoChoThue || 0}</b> căn · Còn trống: <b>{ch.soCanHoTrong || 0}</b> căn
                  </td>
                </tr>
                <tr>
                  <td className="p-2 font-semibold border-r border-black">Tổng số cư dân đăng ký:</td>
                  <td className="p-2 font-bold border-r border-black">{ch.tongSoCuDan || 0} người</td>
                  <td className="p-2 font-semibold border-r border-black">Cơ cấu giới tính:</td>
                  <td className="p-2">Nam: <b>{ch.soNam || 0}</b> · Nữ: <b>{ch.soNu || 0}</b></td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Phần III: HỢP ĐỒNG & KỸ THUẬT VẬN HÀNH */}
          <div>
            <h2 className="font-bold text-[13px] uppercase text-black mb-1.5 border-b border-black pb-1">
              III. HỢP ĐỒNG & KỸ THUẬT VẬN HÀNH
            </h2>
            <table className="w-full border-collapse border border-black text-[12px]">
              <tbody>
                <tr className="border-b border-black">
                  <td className="p-2 font-semibold w-1/3 border-r border-black">Hợp đồng đang có hiệu lực:</td>
                  <td className="p-2 font-bold border-r border-black">{vh.hopDongHieuLuc || 0} HĐ (Mua bán: {vh.hopDongMuaBan || 0}, Thuê: {vh.hopDongThue || 0})</td>
                  <td className="p-2 font-semibold w-1/4 border-r border-black">Sắp hết hạn (20 ngày):</td>
                  <td className="p-2 font-bold">{vh.hopDongSapHetHan || 0} HĐ</td>
                </tr>
                <tr className="border-b border-black">
                  <td className="p-2 font-semibold border-r border-black">Tổng giá trị bán căn hộ:</td>
                  <td className="p-2 font-bold border-r border-black">{formatVND(vh.tongGiaTriMuaBan)}</td>
                  <td className="p-2 font-semibold border-r border-black">Tiền thuê định kỳ:</td>
                  <td className="p-2 font-bold">{formatVND(vh.tongGiaTriThueThang)}/tháng</td>
                </tr>
                <tr className="border-b border-black">
                  <td className="p-2 font-semibold border-r border-black">Tiền cọc Ban Quản Lý giữ:</td>
                  <td className="p-2 font-bold border-r border-black">{formatVND(vh.tongTienDatCocGiu)}</td>
                  <td className="p-2 font-semibold border-r border-black">Phương tiện gửi xe:</td>
                  <td className="p-2 font-bold">{vh.soPhuongTien || 0} xe</td>
                </tr>
                <tr>
                  <td className="p-2 font-semibold border-r border-black">Tiêu thụ Điện / Nước:</td>
                  <td className="p-2 border-r border-black">Điện: <b>{formatNumber(dn.tongDien)} kWh</b> · Nước: <b>{formatNumber(dn.tongNuoc)} m³</b></td>
                  <td className="p-2 font-semibold border-r border-black">Xử lý phản ánh cư dân:</td>
                  <td className="p-2 font-bold">{vh.tyLeXuLyPhanAnh || 100}% hoàn thành</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Chữ ký hai bên */}
        <div className="mt-8 grid grid-cols-2 text-center text-[12px] pt-4">
          <div>
            <p className="font-bold uppercase text-black">NGƯỜI LẬP BÁO CÁO</p>
            <p className="italic text-[11px] text-black mt-0.5">(Ký và ghi rõ họ tên)</p>
          </div>
          <div>
            <p className="font-bold uppercase text-black">TRƯỞNG BAN QUẢN LÝ</p>
            <p className="italic text-[11px] text-black mt-0.5">(Ký tên và đóng dấu)</p>
          </div>
        </div>

        {/* Style in ấn: xóa header/footer mặc định của trình duyệt và áp font Times New Roman chuẩn */}
        <style>{`
          @media print {
            @page {
              size: A4 portrait;
              margin: 0; /* ẨN HOÀN TOÀN HEADER & FOOTER CỦA TRÌNH DUYỆT (ngày giờ, localhost:5173, số trang) */
            }
            html, body {
              margin: 0 !important;
              padding: 0 !important;
              background: #ffffff !important;
              height: auto !important;
              min-height: auto !important;
              overflow: visible !important;
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
            }
            /* Ẩn hoàn toàn tất cả sidebar, header, navbar và nội dung web màn hình */
            header, aside, nav, footer, .no-print, .no-print * {
              display: none !important;
            }
            /* Tránh các thẻ cha min-h-screen kéo dài sinh trang thứ 2 */
            #root, main, div[class*="min-h-screen"] {
              margin: 0 !important;
              padding: 0 !important;
              height: auto !important;
              min-height: auto !important;
              background: transparent !important;
            }
            #print-a4-report {
              display: block !important;
              position: static !important;
              width: 210mm !important;
              max-width: 210mm !important;
              min-height: 297mm !important;
              max-height: 297mm !important;
              box-sizing: border-box !important;
              padding: 14mm 18mm !important;
              margin: 0 auto !important;
              background: #ffffff !important;
              font-family: "Times New Roman", Times, serif !important;
              font-size: 13px !important;
              line-height: 1.4 !important;
              page-break-before: avoid !important;
              break-before: avoid !important;
              page-break-after: avoid !important;
              break-after: avoid !important;
              page-break-inside: avoid !important;
              break-inside: avoid !important;
            }
            #print-a4-report, #print-a4-report * {
              color: #000000 !important;
              -webkit-text-fill-color: #000000 !important;
            }
          }
        `}</style>
      </div>
    </>
  );
}
