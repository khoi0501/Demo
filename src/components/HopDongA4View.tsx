import { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Printer,
  CheckCircle,
  X,
  FileCheck2,
  AlertCircle,
  Save,
  RotateCcw,
  FileX
} from 'lucide-react';
import { SignaturePad, type SignaturePadHandle } from './SignaturePad';
import { cuDanKyHopDongApi, adminXacNhanHopDongApi } from '../services/api';
import { notify } from '../utils/alert';

export interface HopDongData {
  id: number;
  maHopDong: string;
  idCanHo: number;
  maCanHo: string;
  soTang: number;
  dienTich?: number | null;
  tenToaNha: string;
  phongNgu?: number | null;
  nhaVeSinh?: number | null;
  idNguoiDung: number;
  hoVaTen: string;
  soDienThoai?: string | null;
  soCccd?: string | null;
  diaChi?: string | null;
  queQuan?: string | null;
  ngaySinh?: string | null;
  gioiTinh?: number | null;
  idCanHoCuDan?: number | null;
  loaiHopDong: number; // 0: Mua ban, 1: Thue
  tenLoaiHopDong: string;
  tieuDe: string;
  giaTri: number;
  tienDatCoc?: number | null;
  chuKyThanhToan: number;
  ngayHieuLuc: string;
  ngayHetHan?: string | null;
  trangThai: number; // 0: Chua ky, 1: Da ky, 2: Da thanh ly, 3: Cho ky gia han
  tenTrangThai: string;
  daHetHan?: boolean;
  sapHetHan?: boolean;
  soNgayConLai?: number | null;
  ngayKy?: string | null;
  chuKyAnh?: string | null;
  chuKySoRsa?: string | null;
  hashHopDong?: string | null;
  maXacThuc?: string | null;
  dieuKhoan?: string | null;
  ghiChu?: string | null;
  ngayTao: string;
}

interface HopDongA4ViewProps {
  hopDong: HopDongData;
  isResidentMode?: boolean; // true nếu cư dân xem/ký, false nếu admin xem/in
  onClose: () => void;
  onSuccess?: (updated: HopDongData) => void;
}

export default function HopDongA4View({
  hopDong: initialHopDong,
  isResidentMode = false,
  onClose,
  onSuccess,
}: HopDongA4ViewProps) {
  const [hopDong, setHopDong] = useState<HopDongData>(initialHopDong);
  const [saving, setSaving] = useState(false);
  const signaturePadRef = useRef<SignaturePadHandle | null>(null);

  const isChoKy = hopDong.trangThai === 0;
  const daKy = hopDong.trangThai === 1;
  const isDaThanhLy = hopDong.trangThai === 2;
  const isDaHuy = hopDong.trangThai === 3;
  const isHopDongThue = hopDong.loaiHopDong === 1;

  const formatVND = (v: number) => {
    return new Intl.NumberFormat('vi-VN').format(v) + ' VNĐ';
  };

  const formatDate = (dStr?: string | null) => {
    if (!dStr) return '...';
    try {
      const d = new Date(dStr);
      if (isNaN(d.getTime())) return dStr;
      return `ngày ${d.getDate()} tháng ${d.getMonth() + 1} năm ${d.getFullYear()}`;
    } catch {
      return dStr;
    }
  };

  const formatDDMMYYYY = (dStr?: string | null) => {
    if (!dStr) return '..............................';
    const cleanStr = dStr.split('T')[0].trim();
    if (cleanStr.includes('/')) return cleanStr;
    const parts = cleanStr.split('-');
    if (parts.length === 3 && parts[0].length === 4) {
      return `${parts[2].padStart(2, '0')}/${parts[1].padStart(2, '0')}/${parts[0]}`;
    }
    try {
      const d = new Date(dStr);
      if (!isNaN(d.getTime())) {
        const day = String(d.getDate()).padStart(2, '0');
        const month = String(d.getMonth() + 1).padStart(2, '0');
        const year = d.getFullYear();
        return `${day}/${month}/${year}`;
      }
    } catch {
      // ignore
    }
    return cleanStr;
  };

  const handlePrint = () => {
    window.print();
  };

  // Cư dân ấn "Lưu" (Ký điện tử RSA + ảnh chữ ký)
  const handleCuDanKy = async () => {
    if (!signaturePadRef.current) return;
    if (signaturePadRef.current.isEmpty()) {
      await notify('Vui lòng vẽ chữ ký của bạn vào khung trước khi lưu!', 'error');
      return;
    }

    const dataUrl = signaturePadRef.current.getDataUrl();
    try {
      setSaving(true);
      const res = await cuDanKyHopDongApi(hopDong.id, dataUrl);
      if (res.success && res.data) {
        setHopDong(res.data);
        onSuccess?.(res.data);
        await notify('Ký và xác nhận hợp đồng thành công! Chữ ký điện tử đã được xác thực hợp lệ.', 'success');
      } else {
        await notify(res.message || 'Lỗi khi lưu chữ ký hợp đồng', 'error');
      }
    } catch (e: any) {
      await notify(e.message || 'Lỗi hệ thống khi ký hợp đồng', 'error');
    } finally {
      setSaving(false);
    }
  };

  // Admin cập nhật trạng thái "Đã lưu / Đã ký" sau khi cho cư dân ký tay
  const handleAdminXacNhanDaKy = async () => {
    try {
      setSaving(true);
      const res = await adminXacNhanHopDongApi(hopDong.id, 'Admin xác nhận hợp đồng bản giấy đã được ký');
      if (res.success && res.data) {
        setHopDong(res.data);
        onSuccess?.(res.data);
        await notify('Đã cập nhật trạng thái hợp đồng: Đã lưu (Đã ký)!', 'success');
      } else {
        await notify(res.message || 'Lỗi khi cập nhật trạng thái', 'error');
      }
    } catch (e: any) {
      await notify(e.message || 'Lỗi hệ thống khi cập nhật', 'error');
    } finally {
      setSaving(false);
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-[100] flex flex-col bg-slate-900/70 backdrop-blur-xs overflow-y-auto hopdong-modal-wrapper">
      {/* Thanh công cụ phía trên (Không in ra) */}
      <div className="no-print sticky top-0 z-50 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-3.5 sm:px-6 py-3 shadow-md">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
            <FileCheck2 className="size-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm sm:text-base font-bold text-slate-800 leading-tight truncate">
              {hopDong.tieuDe}
            </h2>
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 mt-0.5 text-xs text-slate-500">
              <span className="font-mono font-medium text-slate-700">Mã: {hopDong.maHopDong}</span>
              <span>•</span>
              <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold ${
                isDaThanhLy || isDaHuy
                  ? 'bg-slate-100 text-slate-600 ring-1 ring-slate-200'
                  : (daKy
                    ? (hopDong.daHetHan
                      ? 'bg-rose-50 text-rose-700 ring-1 ring-rose-200'
                      : (hopDong.sapHetHan
                        ? 'bg-amber-50 text-amber-700 ring-1 ring-amber-200'
                        : 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'))
                    : 'bg-amber-50 text-amber-700 ring-1 ring-amber-200')
              }`}>
                {isDaThanhLy || isDaHuy ? <FileX className="size-3" /> : (daKy ? <CheckCircle className="size-3" /> : <AlertCircle className="size-3" />)}
                {hopDong.tenTrangThai}
              </span>
              <span className="hidden sm:inline-flex items-center text-xs text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md font-normal">
                Hợp đồng 2 trang A4
              </span>
            </div>
          </div>
        </div>

        {/* Nút hành động */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {/* Nút In: sáng khi đã lưu/đã ký hoặc admin in bản trống */}
          <button
            type="button"
            onClick={handlePrint}
            title={!isChoKy ? 'In hợp đồng A4' : 'In mẫu hợp đồng (chưa có chữ ký)'}
            className={`inline-flex items-center gap-1.5 sm:gap-2 rounded-xl px-3 sm:px-4 py-2 text-xs sm:text-sm font-semibold shadow-xs transition cursor-pointer ${
              !isChoKy
                ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Printer className="size-4 shrink-0" />
            <span className="hidden sm:inline">{!isChoKy ? 'In hợp đồng A4 (2 trang)' : 'In mẫu hợp đồng (Bản trống)'}</span>
            <span className="sm:hidden">{!isChoKy ? 'In hợp đồng' : 'In bản trống'}</span>
          </button>

          {/* Admin: Nút cập nhật trạng thái đã ký (cho bản giấy) - Chỉ hiện khi đang chờ ký */}
          {!isResidentMode && isChoKy && (
            <button
              type="button"
              onClick={handleAdminXacNhanDaKy}
              disabled={saving}
              className="inline-flex items-center gap-1.5 sm:gap-2 rounded-xl bg-blue-600 px-3 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-white shadow-xs hover:bg-blue-700 disabled:opacity-50 transition cursor-pointer"
            >
              <CheckCircle className="size-4 shrink-0" />
              {saving ? 'Đang lưu...' : 'Xác nhận đã ký giấy'}
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            className="flex size-9 items-center justify-center rounded-xl border border-slate-200 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition"
          >
            <X className="size-5" />
          </button>
        </div>
      </div>

      {/* Banner cảnh báo nếu hợp đồng đã thanh lý hoặc đã hủy */}
      {(isDaThanhLy || isDaHuy) && (
        <div className="no-print w-full max-w-[820px] mx-auto mt-4 px-2 sm:px-0">
          <div className="rounded-2xl border border-rose-300 bg-rose-50 p-3.5 sm:p-4 text-rose-800 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start sm:items-center gap-2.5">
              <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-rose-600 text-white font-bold text-xs">!</span>
              <div>
                <p className="font-bold text-sm">HỢP ĐỒNG {isDaThanhLy ? 'ĐÃ ĐƯỢC THANH LÝ' : 'ĐÃ BỊ HỦY'}</p>
                <p className="text-xs text-rose-600">Hợp đồng này đã chấm dứt hiệu lực pháp lý và chỉ dùng cho mục đích tra cứu lịch sử.</p>
              </div>
            </div>
            <span className="self-start sm:self-auto shrink-0 rounded-xl bg-rose-200/60 px-3 py-1 text-xs font-bold text-rose-800 border border-rose-300">
              {isDaThanhLy ? 'ĐÃ THANH LÝ' : 'ĐÃ HỦY'}
            </span>
          </div>
        </div>
      )}

      {/* Vùng xem & in Hợp đồng chuẩn 2 trang A4 (Mặt trước - Mặt sau) */}
      <div className="hopdong-print-container flex-1 py-4 sm:py-8 px-2 sm:px-4 flex flex-col items-center">
        {/* ===================== TRANG 1: THÔNG TIN HỢP ĐỒNG (MẶT TRƯỚC) ===================== */}
        <div
          id="hopdong-page-1"
          className="a4-page w-full max-w-[820px] bg-white shadow-2xl rounded-sm p-5 sm:p-8 md:p-12 print:p-12 text-slate-900 border border-slate-200 text-[13px] leading-relaxed relative flex flex-col justify-between overflow-hidden min-h-0 sm:min-h-[1120px] print:min-h-[1120px]"
          style={{ fontFamily: '"Times New Roman", Times, serif', fontSize: '13px' }}
        >
          {/* Con dấu chìm ĐÃ THANH LÝ / ĐÃ HỦY (Trang 1) */}
          {(isDaThanhLy || isDaHuy) && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center z-20 opacity-15 select-none">
              <span className="rotate-[-35deg] text-6xl sm:text-7xl font-black uppercase tracking-widest text-rose-700 border-8 border-rose-700 px-8 py-3 rounded-2xl">
                {isDaThanhLy ? 'ĐÃ THANH LÝ' : 'ĐÃ HỦY'}
              </span>
            </div>
          )}

          {/* Huy hiệu nhận diện trang khi xem trên màn hình */}
          <div className="no-print absolute top-3 right-4 text-xs font-semibold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-md border border-slate-200 select-none">
            Trang 1 / 2
          </div>

          <div className="flex-1 space-y-4 text-justify text-[13px]">
            {/* Quốc hiệu & Tiêu ngữ */}
            <div className="text-center mb-5">
              <p className="font-bold uppercase tracking-wider text-[13px]">
                CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM
              </p>
              <p className="font-semibold text-[13px] border-b border-slate-800 inline-block pb-1">
                Độc lập – Tự do – Hạnh phúc
              </p>
              <p className="italic text-[12px] text-slate-600 mt-2">
                TP. Hồ Chí Minh, {formatDate(hopDong.ngayTao)}
              </p>
            </div>

            {/* Tiêu đề hợp đồng */}
            <div className="text-center my-4">
              <h1 className="text-xl font-bold uppercase tracking-wide text-black">
                {hopDong.tieuDe}
              </h1>
              <p className="text-[13px] text-slate-700 mt-1">
                Số: {hopDong.maHopDong}
              </p>
            </div>

            {/* Căn cứ pháp lý */}
            <div className="italic text-[13px] text-slate-700 mb-3 space-y-0.5">
              <p>- Căn cứ Bộ luật Dân sự số 91/2015/QH13 ngày 24/11/2015;</p>
              <p>- Căn cứ Luật Nhà ở số 27/2023/QH15 và Luật Kinh doanh Bất động sản số 29/2023/QH15;</p>
              <p>- Căn cứ vào nhu cầu và khả năng thực tế của hai bên.</p>
            </div>

            <p className="mb-3 text-[13px]">Hôm nay, {formatDate(hopDong.ngayHieuLuc)}, tại văn phòng Tòa nhà {hopDong.tenToaNha}, chúng tôi gồm có:</p>

            {/* BÊN A */}
            <div className="mb-3 space-y-1 text-[13px]">
              <p className="font-bold uppercase text-black mb-1">
                BÊN A: BÊN {isHopDongThue ? 'CHO THUÊ' : 'BÁN'} (BAN QUẢN LÝ / CHỦ ĐẦU TƯ)
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-[1.4fr_1fr] print:grid-cols-[1.4fr_1fr] gap-x-8 gap-y-1">
                <p>Đại diện: Ban Quản Lý Tòa Nhà Skyline Residence</p>
                <p>Số điện thoại: 028 3822 6868</p>
                <p>Địa chỉ: Đường Nguyễn Văn Linh, Phường Tân Phú, Quận 7, TP. HCM</p>
                <p>Mã số thuế: 0312345678</p>
              </div>
            </div>

            {/* BÊN B */}
            <div className="mb-4 space-y-1 text-[13px]">
              <p className="font-bold uppercase text-black mb-1">
                BÊN B: BÊN {isHopDongThue ? 'THUÊ CĂN HỘ' : 'MUA CĂN HỘ'}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-[1.4fr_1fr] print:grid-cols-[1.4fr_1fr] gap-x-8 gap-y-1">
                <p>Họ và tên: {hopDong.hoVaTen}</p>
                <p>Số CCCD/CMND: {hopDong.soCccd || '..............................'}</p>
                <p>Ngày sinh: {formatDDMMYYYY(hopDong.ngaySinh)}</p>
                <p>Số điện thoại: {hopDong.soDienThoai || '..............................'}</p>
                <p className="sm:col-span-2 print:col-span-2">Địa chỉ thường trú: {hopDong.diaChi || hopDong.queQuan || 'Căn hộ Skyline Residence'}</p>
              </div>
            </div>

            {/* NỘI DUNG ĐIỀU KHOẢN TRANG 1 */}
            <div className="space-y-3.5 text-justify text-[13px]">
              <div>
                <p className="font-bold text-[13px]">ĐIỀU 1: ĐỐI TƯỢNG HỢP ĐỒNG</p>
                <p className="mt-1">
                  Bên A đồng ý {isHopDongThue ? 'cho Bên B thuê' : 'bán cho Bên B'} và Bên B đồng ý {isHopDongThue ? 'thuê' : 'mua'} căn hộ với các thông tin chi tiết như sau:
                </p>
                <ul className="list-disc pl-6 mt-1 space-y-0.5">
                  <li>Căn hộ số: {hopDong.maCanHo} (Tầng {hopDong.soTang})</li>
                  <li>Tòa nhà: {hopDong.tenToaNha}</li>
                  <li>Diện tích sử dụng: {hopDong.dienTich ? `${hopDong.dienTich} m²` : 'Theo hồ sơ kỹ thuật bàn giao'}</li>
                  <li>Số phòng ngủ: {hopDong.phongNgu != null ? `${hopDong.phongNgu} phòng ngủ` : '02 phòng ngủ'}</li>
                  <li>Số nhà vệ sinh: {hopDong.nhaVeSinh != null ? `${hopDong.nhaVeSinh} nhà vệ sinh` : '01 nhà vệ sinh'}</li>
                  <li>Mục đích sử dụng: Dùng để ở và sinh hoạt theo đúng quy chế chung cư.</li>
                </ul>
              </div>

              <div>
                <p className="font-bold text-[13px]">
                  ĐIỀU 2: {isHopDongThue ? 'THỜI HẠN VÀ TIẾN ĐỘ BÀN GIAO' : 'THỜI ĐIỂM BÀN GIAO VÀ QUYỀN SỞ HỮU'}
                </p>
                {isHopDongThue ? (
                  <p className="mt-1">
                    - Thời hạn thuê căn hộ là từ {formatDate(hopDong.ngayHieuLuc)} đến hết {formatDate(hopDong.ngayHetHan)}.<br />
                    - Sau khi hết thời hạn trên, nếu Bên B có nhu cầu tiếp tục thuê thì phải thông báo bằng văn bản cho Bên A trước 20 ngày để tiến hành thanh lý và ký hợp đồng mới.
                  </p>
                ) : (
                  <p className="mt-1">
                    - Thời điểm bàn giao và chuyển giao quyền sử dụng: Từ {formatDate(hopDong.ngayHieuLuc)}.<br />
                    - Bên B được quyền sở hữu lâu dài căn hộ và sử dụng các công trình tiện ích công cộng chung trong khuôn viên nhà chung cư theo quy định của pháp luật.<br />
                    - Bên A có trách nhiệm hoàn tất hồ sơ cấp Giấy chứng nhận quyền sở hữu căn hộ (Sổ hồng) cho Bên B theo đúng quy định.
                  </p>
                )}
              </div>

              <div>
                <p className="font-bold text-[13px]">ĐIỀU 3: GIÁ TRỊ VÀ PHƯƠNG THỨC THANH TOÁN</p>
                <div className="mt-1 space-y-1">
                  <p>- {isHopDongThue ? 'Giá thuê căn hộ:' : 'Giá bán căn hộ:'} {formatVND(hopDong.giaTri)} {isHopDongThue ? '/ tháng' : '(đã bao gồm thuế GTGT và 2% kinh phí bảo trì nhà chung cư)'}.</p>
                  {isHopDongThue ? (
                    <>
                      <p>- Tiền đặt cọc bảo đảm: {formatVND(hopDong.tienDatCoc || 0)} (Khoản tiền này sẽ được hoàn trả cho Bên B sau khi kết thúc hợp đồng).</p>
                      <p>- Kỳ hạn thanh toán: Định kỳ {hopDong.chuKyThanhToan || 1} tháng/lần vào trước ngày 05 của tháng thanh toán.</p>
                    </>
                  ) : (
                    <>
                      {hopDong.tienDatCoc ? (
                        <p>- Tiền đặt cọc mua căn hộ: {formatVND(hopDong.tienDatCoc)} (khoản tiền này được khấu trừ trực tiếp vào tổng giá trị mua bán khi thanh toán đợt 1).</p>
                      ) : null}
                      <p>- Tiến độ thanh toán: Bên B thanh toán giá trị mua bán căn hộ theo thỏa thuận hoặc hoàn tất 100% trước thời điểm nhận bàn giao nhà.</p>
                    </>
                  )}
                  <p>- Phương thức thanh toán: Chuyển khoản ngân hàng hoặc thanh toán trực tuyến qua Cổng dịch vụ Cư dân Skyline.</p>
                </div>
              </div>

              <div>
                <p className="font-bold text-[13px]">ĐIỀU 4: QUYỀN VÀ NGHĨA VỤ CỦA CÁC BÊN</p>
                {isHopDongThue ? (
                  <div className="mt-1 space-y-0.5">
                    <p>- Bên B có nghĩa vụ chấp hành nghiêm chỉnh Nội quy quản lý tòa nhà, quy định phòng cháy chữa cháy và giữ gìn trật tự công cộng.</p>
                    <p>- Không được tự ý thay đổi kết cấu chịu lực, không cơi nới hoặc sử dụng căn hộ vào mục đích vi phạm pháp luật.</p>
                    <p>- Bên A cam kết bàn giao căn hộ đúng hiện trạng kỹ thuật và bảo đảm các dịch vụ tiện ích cơ bản (điện, nước, an ninh, vệ sinh).</p>
                    <p>- Bên B có quyền sử dụng các dịch vụ tiện ích công cộng chung trong khuôn viên tòa nhà theo đúng quy chế quản lý vận hành.</p>
                  </div>
                ) : (
                  <div className="mt-1 space-y-0.5">
                    <p>- Bên B là chủ sở hữu hợp pháp, có toàn quyền chiếm hữu, sử dụng và định đoạt căn hộ theo quy định của Luật Nhà ở và pháp luật liên quan.</p>
                    <p>- Bên B có nghĩa vụ đóng kinh phí bảo trì phần sở hữu chung, phí quản lý vận hành tòa nhà và tuân thủ Nội quy chung cư.</p>
                    <p>- Bên A cam kết bàn giao căn hộ đúng tiêu chuẩn chất lượng, hồ sơ thiết kế và bảo hành kết cấu nhà ở 60 tháng theo luật định.</p>
                    <p>- Bên A có nghĩa vụ thực hiện thủ tục và bàn giao Giấy chứng nhận quyền sở hữu nhà ở cho Bên B trong thời hạn pháp luật quy định.</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* CHÂN TRANG 1 */}
          <div className={`a4-footer pt-1.5 border-t border-slate-300 text-[11px] text-slate-500 flex items-center italic mt-auto select-none ${isResidentMode ? 'justify-end' : 'justify-between'}`}>
            {!isResidentMode && <span>Số hợp đồng: {hopDong.maHopDong}</span>}
            <span>Trang 1/2</span>
          </div>
        </div>

        {/* DẢI PHÂN CÁCH TRANG TRÊN MÀN HÌNH (Không in ra) */}
        <div className="no-print my-6 flex items-center justify-center gap-3 text-xs text-slate-400 font-medium select-none">
          <div className="h-px bg-slate-400/40 w-32"></div>
          <span>Hết Trang 1 — Chuyển sang Trang 2</span>
          <div className="h-px bg-slate-400/40 w-32"></div>
        </div>

        {/* ===================== TRANG 2: ĐIỀU KHOẢN & CHỮ KÝ (MẶT SAU) ===================== */}
        <div
          id="hopdong-page-2"
          className="a4-page w-full max-w-[820px] bg-white shadow-2xl rounded-sm p-5 sm:p-8 md:p-12 print:p-12 text-slate-900 border border-slate-200 text-[13px] leading-relaxed relative flex flex-col justify-between overflow-hidden min-h-0 sm:min-h-[1120px] print:min-h-[1120px]"
          style={{ fontFamily: '"Times New Roman", Times, serif', fontSize: '13px' }}
        >
          {/* Con dấu chìm ĐÃ THANH LÝ / ĐÃ HỦY (Trang 2) */}
          {(isDaThanhLy || isDaHuy) && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center z-20 opacity-15 select-none">
              <span className="rotate-[-35deg] text-6xl sm:text-7xl font-black uppercase tracking-widest text-rose-700 border-8 border-rose-700 px-8 py-3 rounded-2xl">
                {isDaThanhLy ? 'ĐÃ THANH LÝ' : 'ĐÃ HỦY'}
              </span>
            </div>
          )}

          {/* Huy hiệu nhận diện trang khi xem trên màn hình */}
          <div className="no-print absolute top-3 right-4 text-xs font-semibold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-md border border-slate-200 select-none">
            Trang 2 / 2
          </div>

          <div className="flex-1 space-y-3 text-justify text-[13px]">
            {hopDong.dieuKhoan ? (
              <div>
                <p className="font-bold text-[13px]">ĐIỀU 5: THỎA THUẬN KHÁC</p>
                <div className="mt-1 space-y-0.5 text-justify text-[11.5px] leading-snug">
                  {hopDong.dieuKhoan
                    .split('\n')
                    .map(l => l.trim())
                    .filter(l => l.length > 0)
                    .map((line, idx) => {
                      const isHeader = /^Điều\s+\d+/i.test(line);
                      return (
                        <p
                          key={idx}
                          className={isHeader ? 'font-bold mt-1 text-black' : 'text-slate-800 pl-3'}
                        >
                          {isHeader ? line : line.startsWith('-') || line.startsWith('•') ? line : `• ${line}`}
                        </p>
                      );
                    })}
                </div>
              </div>
            ) : (
              <div>
                <p className="font-bold text-[13px]">ĐIỀU 5: GIẢI QUYẾT TRANH CHẤP</p>
                <p className="mt-1 leading-relaxed">
                  Hai bên cam kết thực hiện nghiêm túc các điều khoản đã thỏa thuận trong hợp đồng. Mọi bất đồng hoặc tranh chấp phát sinh sẽ được ưu tiên giải quyết thông qua thương lượng, hòa giải. Trường hợp không thể thương lượng được, một trong hai bên có quyền yêu cầu Tòa án có thẩm quyền tại TP. Hồ Chí Minh giải quyết theo quy định của pháp luật.
                </p>
              </div>
            )}

            <div>
              <p className="font-bold text-[13px]">ĐIỀU 6: ĐIỀU KHOẢN THI HÀNH</p>
              <div className="mt-1 space-y-0.5 text-[12px]">
                <p>- Hợp đồng này có hiệu lực kể từ ngày hai bên hoàn tất việc ký kết (ký bản giấy hoặc xác thực chữ ký điện tử hợp lệ).</p>
                <p>- Hợp đồng được lập thành 02 (hai) bản có giá trị pháp lý như nhau, Bên A giữ 01 bản, Bên B giữ 01 bản để làm căn cứ thực hiện.</p>
              </div>
            </div>

            {/* PHẦN CHỮ KÝ HAI BÊN */}
            <div className="signature-section mt-4 pt-2.5 border-t border-slate-200">
              <div className="grid grid-cols-1 sm:grid-cols-2 print:grid-cols-2 gap-6 sm:gap-8 text-center">
                {/* Bên A: Ban Quản Lý */}
                <div className="flex flex-col items-center">
                  <p className="font-bold uppercase text-xs">ĐẠI DIỆN BÊN A</p>
                  <p className="italic text-[11px] text-slate-500 mb-2">Bên {isHopDongThue ? 'cho thuê' : 'bán'} (Ký, đóng dấu)</p>
                  
                  {/* Dấu mộc điện tử của Ban Quản Lý */}
                  <div className="relative my-1 flex size-20 items-center justify-center rounded-full border-2 border-dashed border-red-500 bg-red-50/20 p-1 text-center text-red-700 shadow-xs">
                    <div className="text-[9px] font-bold leading-tight">
                      BAN QUẢN LÝ<br />
                      <span className="text-[8px] text-red-600">SKYLINE RESIDENCE</span><br />
                      ★ ĐÃ KÝ SỐ ★
                    </div>
                  </div>
                  <p className="text-xs mt-1">Ban Quản Lý Tòa Nhà</p>
                </div>

                {/* Bên B: Cư dân */}
                <div className="flex flex-col items-center">
                  <p className="font-bold uppercase text-xs">ĐẠI DIỆN BÊN B</p>
                  <p className="italic text-[11px] text-slate-500 mb-2">Bên {isHopDongThue ? 'thuê' : 'mua'} (Ký, ghi rõ họ tên)</p>

                  {/* Nếu ĐÃ CÓ CHỮ KÝ ẢNH (cho cả HĐ đang hiệu lực lẫn HĐ đã thanh lý) */}
                  {hopDong.chuKyAnh ? (
                    <div className="flex flex-col items-center">
                      <img
                        src={hopDong.chuKyAnh}
                        alt="Chữ ký cư dân"
                        className="max-h-16 max-w-[160px] object-contain my-1"
                      />
                      <p className="text-xs">{hopDong.hoVaTen}</p>
                      {hopDong.ngayKy && (
                        <p className="text-[10px] text-slate-500 mt-0.5">
                          Ký ngày: {new Date(hopDong.ngayKy).toLocaleDateString('vi-VN')}
                        </p>
                      )}
                    </div>
                  ) : isResidentMode && isChoKy ? (
                    /* Cư dân đang mở để ký trực tiếp trên màn hình - CHỈ KHI TRẠNG THÁI LÀ CHỜ KÝ (0) */
                    <div className="no-print w-full flex flex-col items-center my-2">
                      <SignaturePad ref={signaturePadRef} width={340} height={140} />
                      <div className="mt-3 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => signaturePadRef.current?.clear()}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 transition cursor-pointer"
                        >
                          <RotateCcw className="size-3.5" /> Xóa trắng
                        </button>
                        <button
                          type="button"
                          onClick={handleCuDanKy}
                          disabled={saving}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-blue-700 disabled:opacity-50 transition cursor-pointer"
                        >
                          <Save className="size-3.5" /> {saving ? 'Đang lưu...' : 'Lưu & Ký hợp đồng'}
                        </button>
                      </div>
                    </div>
                  ) : isDaThanhLy || daKy ? (
                    /* Đã ký giấy (không có chữ ký ảnh điện tử) hoặc đã thanh lý */
                    <div className="h-16 flex flex-col items-center justify-center">
                      <p className="text-xs font-semibold text-slate-700 italic">(Đã ký)</p>
                      {hopDong.ngayKy && (
                        <p className="text-[10px] text-slate-500 mt-0.5">
                          Ngày: {new Date(hopDong.ngayKy).toLocaleDateString('vi-VN')}
                        </p>
                      )}
                    </div>
                  ) : (
                    /* Bản in trống chưa ký để đem ký tay */
                    <div className="h-16 flex items-end justify-center">
                      <p className="text-xs text-slate-400 italic">(Ký và ghi rõ họ tên)</p>
                    </div>
                  )}
                  
                  {/* Tên cư dân phía dưới chữ ký */}
                  {(!isResidentMode || !isChoKy) && (
                    <p className="text-xs mt-1 uppercase">{hopDong.hoVaTen}</p>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* CHÂN TRANG 2 */}
          <div className={`a4-footer pt-1.5 border-t border-slate-300 text-[11px] text-slate-500 flex items-center italic mt-auto select-none ${isResidentMode ? 'justify-end' : 'justify-between'}`}>
            {!isResidentMode && <span>Số hợp đồng: {hopDong.maHopDong}</span>}
            <span>Trang 2/2</span>
          </div>
        </div>
      </div>

      {/* Print CSS ẩn toàn bộ UI thừa, xóa header/footer mặc định của trình duyệt và ngắt trang A4 chuẩn */}
      <style>{`
        .a4-page {
          font-family: "Times New Roman", Times, serif !important;
          font-size: 13px !important;
        }
        @media print {
          @page {
            size: A4 portrait;
            margin: 0; /* ẨN HOÀN TOÀN HEADER & FOOTER CỦA TRÌNH DUYỆT (ngày giờ, localhost:5173, số trang tự động) */
          }
          html, body {
            margin: 0 !important;
            padding: 0 !important;
            background: #fff !important;
            overflow: visible !important;
            height: auto !important;
            min-height: auto !important;
          }
          /* Ẩn hoàn toàn toàn bộ ứng dụng (#root) để không chiếm khoảng trống phía trên trang in */
          body > *:not(.hopdong-modal-wrapper) {
            display: none !important;
          }
          .no-print, .no-print * {
            display: none !important;
          }
          .hopdong-modal-wrapper {
            position: static !important;
            inset: auto !important;
            width: 100% !important;
            height: auto !important;
            min-height: auto !important;
            overflow: visible !important;
            background: transparent !important;
            padding: 0 !important;
            margin: 0 !important;
            display: block !important;
          }
          .hopdong-print-container {
            position: static !important;
            width: 100% !important;
            margin: 0 !important;
            padding: 0 !important;
            background: transparent !important;
            box-shadow: none !important;
            display: block !important;
          }
          #hopdong-page-1 {
            page-break-after: always !important;
            break-after: page !important;
          }
          .a4-page {
            position: relative !important;
            width: 210mm !important;
            height: 297mm !important;
            max-height: 297mm !important;
            padding: 14mm 20mm 12mm 20mm !important;
            margin: 0 auto !important;
            box-sizing: border-box !important;
            background: white !important;
            box-shadow: none !important;
            border: none !important;
            font-family: "Times New Roman", Times, serif !important;
            font-size: 12pt !important;
            line-height: 1.3 !important;
            overflow: hidden !important;
            display: flex !important;
            flex-direction: column !important;
            justify-content: space-between !important;
          }
          .a4-footer {
            margin-top: auto !important;
          }
        }
      `}</style>
    </div>,
    document.body
  );
}
