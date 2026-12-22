export type Apartment = {
  id: string;
  code: string;
  floor: number;
  area: number;
  bedrooms: number;
  relationship: string;
};

export type Notice = {
  id: string;
  title: string;
  content: string;
  priority: 0 | 1 | 2;
  pinned: boolean;
  date: string;
  type: { name: string; color: string };
  read: boolean;
  attachments?: { name: string; size: string }[];
};

export type Bill = {
  id: string;
  number: string;
  month: number;
  year: number;
  issued: string;
  due: string;
  total: number;
  paid: number;
  status: number;
  items: { label: string; quantity: string; unit: number; amount: number }[];
  payments: { code: string; amount: number; method: string; date: string; status: string }[];
};

export type Ticket = {
  id: string;
  code: string;
  kind: 0 | 1;
  title: string;
  content: string;
  location: string;
  status: number;
  category: string;
  created: string;
  completed?: string;
  rating?: number;
  feedback?: string;
  files: string[];
  history: { status: string; note: string; person: string; date: string }[];
};

export type Vehicle = {
  id: string;
  bienSo: string;
  tenLoaiPhuongTien: string;
  hangXe: string;
  mauXe: string;
  anhXe: string;
  trangThai: string;
  phiHangThang: number;
};

export type ParkingApplication = {
  id: string;
  bienSo: string;
  tenLoaiPhuongTien: string;
  hangXe: string;
  mauXe: string;
  tepMinhChung: string;
  ngayYeuCau: string;
  trangThai: string;
  lyDoTuChoi?: string;
};

export type SurveyQuestion = {
  id: string;
  noiDungCauHoi: string;
  loaiCauHoi: 0 | 1 | 2 | 3;
  batBuocTraLoi: boolean;
  thuTuHienThi: number;
  luaChon: { id: string; noiDungLuaChon: string }[];
};

export type Survey = {
  id: string;
  tieuDe: string;
  moTa: string;
  ngayKetThuc: string;
  khaoSatAnDanh: boolean;
  choPhepGuiNhieuLan: boolean;
  daThamGia: boolean;
  trangThai: string;
  cauHoi: SurveyQuestion[];
};

export type Post = {
  id: string;
  tieuDe: string;
  noiDung: string;
  tenLoaiBaiViet: string;
  nguoiDang: { id: string; hoVaTen: string; anhDaiDien: string };
  trangThai: string;
  ghimBaiViet: boolean;
  luotXem: number;
  soBinhLuan: number;
  soLuotTuongTac: number;
  tuongTacCuaToi: number | null;
  ngayTao: string;
  tepDinhKem: string[];
  binhLuan: {
    id: string;
    idBinhLuanCha: string | null;
    nguoiBinhLuan: { hoVaTen: string; anhDaiDien: string };
    noiDung: string;
    ngayTao: string;
    laCuaToi: boolean;
  }[];
};

export type Profile = {
  hoVaTen: string;
  soDienThoai: string;
  anhDaiDien: string;
  gioiTinh: string;
  ngaySinh: string;
  soCccd: string;
  diaChi: string;
  queQuan: string;
  quocTich: string;
  trangThai: string;
};

export const apartments: Apartment[] = [
  { id: 'a1', code: 'A-1201', floor: 12, area: 75, bedrooms: 2, relationship: 'Chủ hộ' },
  { id: 'b2', code: 'B-0812', floor: 8, area: 68, bedrooms: 2, relationship: 'Thành viên' }
];

export const notices: Notice[] = [
  { id: 'n1', title: 'Thông báo bảo trì thang máy tòa A', content: 'Ban quản lý sẽ tiến hành bảo trì định kỳ thang máy số 1 tại tòa A.', priority: 1, pinned: true, date: '20/09/2026', type: { name: 'Bảo trì - Sự cố', color: '#f59e0b' }, read: false },
  { id: 'n2', title: 'Mời cư dân tham gia khảo sát dịch vụ quý III', content: 'Ý kiến của cư dân giúp chúng tôi nâng cao chất lượng dịch vụ.', priority: 0, pinned: false, date: '18/09/2026', type: { name: 'Khảo sát', color: '#c2703d' }, read: false },
  { id: 'n3', title: 'Cập nhật lịch thu phí quản lý tháng 9/2026', content: 'Hóa đơn phí quản lý tháng 9 đã được phát hành.', priority: 0, pinned: false, date: '15/09/2026', type: { name: 'Tài chính - Phí', color: '#10b981' }, read: true }
];

export const bills: Bill[] = [
  { id: 'b1', number: 'HD-092026-1201', month: 9, year: 2026, issued: '01/09/2026', due: '30/09/2026', total: 2148500, paid: 0, status: 1, items: [], payments: [] },
  { id: 'b2', number: 'HD-082026-1201', month: 8, year: 2026, issued: '01/08/2026', due: '31/08/2026', total: 1980000, paid: 1980000, status: 3, items: [], payments: [] }
];

export const tickets: Ticket[] = [
  { id: 't1', code: 'PA-2026-000123', kind: 0, title: 'Đèn hành lang tầng 12 bị hỏng', content: 'Đèn tại khu vực trước căn hộ A-1201 không sáng.', location: 'Hành lang tầng 12', status: 2, category: 'Điện', created: '19/09/2026', files: [], history: [] }
];

export const phuongTien: Vehicle[] = [
  { id: 'v1', bienSo: '59A1-123.45', tenLoaiPhuongTien: 'Xe máy', hangXe: 'Honda', mauXe: 'Đen', anhXe: '', trangThai: 'Đang gửi', phiHangThang: 120000 },
  { id: 'v2', bienSo: 'XE-0012', tenLoaiPhuongTien: 'Xe đạp', hangXe: 'Giant', mauXe: 'Xanh', anhXe: '', trangThai: 'Ngưng gửi', phiHangThang: 50000 }
];

export const donDangKy: ParkingApplication[] = [
  { id: 'd1', bienSo: '30F-999.88', tenLoaiPhuongTien: 'Ô tô', hangXe: 'Toyota', mauXe: 'Trắng', tepMinhChung: '', ngayYeuCau: '25/09/2026', trangThai: 'Chờ duyệt' }
];

const q = (id: string, text: string, type: 0 | 1 | 2 | 3, required = true, choices: string[] = []): SurveyQuestion => ({
  id,
  noiDungCauHoi: text,
  loaiCauHoi: type,
  batBuocTraLoi: required,
  thuTuHienThi: 1,
  luaChon: choices.map((x, i) => ({ id: `${id}-${i}`, noiDungLuaChon: x }))
});

export const khaoSat: Survey[] = [
  { id: 's1', tieuDe: 'Khảo sát chất lượng dịch vụ quý III', moTa: 'Hãy chia sẻ trải nghiệm của bạn tại Skyline Residence.', ngayKetThuc: '30/09/2026', khaoSatAnDanh: true, choPhepGuiNhieuLan: false, daThamGia: false, trangThai: 'Đang mở', cauHoi: [
    q('q1', 'Bạn đánh giá dịch vụ vệ sinh thế nào?', 0, true, ['Rất tốt', 'Tốt', 'Cần cải thiện']),
    q('q2', 'Dịch vụ nào cần được ưu tiên?', 1, true, ['An ninh', 'Vệ sinh', 'Kỹ thuật']),
    q('q3', 'Ý kiến khác của bạn?', 2, false),
    q('q4', 'Mức độ hài lòng chung', 3, true)
  ]}
];

export const baiViet: Post[] = [
  { id: 'p1', tieuDe: 'Tìm người cùng đi bộ buổi sáng', noiDung: 'Mình thường đi bộ quanh công viên lúc 6h, ai muốn tham gia cùng thì bình luận nhé.', tenLoaiBaiViet: 'Hoạt động cộng đồng', nguoiDang: { id: 'u1', hoVaTen: 'Nguyễn Minh Anh', anhDaiDien: '' }, trangThai: 'Đã duyệt', ghimBaiViet: true, luotXem: 128, soBinhLuan: 2, soLuotTuongTac: 14, tuongTacCuaToi: null, ngayTao: '2 giờ trước', tepDinhKem: [], binhLuan: [
    { id: 'c1', idBinhLuanCha: null, nguoiBinhLuan: { hoVaTen: 'Trần Lan', anhDaiDien: '' }, noiDung: 'Mình tham gia với!', ngayTao: '1 giờ trước', laCuaToi: false }
  ]}
];

export const hoSo: Profile = { hoVaTen: 'Nguyễn Minh Anh', soDienThoai: '0901 234 567', anhDaiDien: '', gioiTinh: 'Nữ', ngaySinh: '12/04/1992', soCccd: '001092012345', diaChi: 'Căn hộ A-1201, Skyline Residence', queQuan: 'Hà Nội', quocTich: 'Việt Nam', trangThai: 'Đang cư trú' };

export const formatMoney = (v: number) => `${new Intl.NumberFormat('vi-VN').format(v)}đ`;

export const navItems = [
  { key: 'home', label: 'Trang chủ' },
  { key: 'notices', label: 'Thông báo' },
  { key: 'tickets', label: 'Phản ánh & Yêu cầu' },
  { key: 'survey', label: 'Khảo sát' },
  { key: 'community', label: 'Cộng đồng' },
  { key: 'parking', label: 'Phương tiện & Cư dân' },
  { key: 'bills', label: 'Hóa đơn & Thanh toán' },
  { key: 'profile', label: 'Hồ sơ của tôi' }
];

export type PageKey = 'home' | 'notices' | 'tickets' | 'bills' | 'survey' | 'community' | 'parking' | 'profile';
export type Toast = { message: string; type: 'success' | 'error' };
export const priorityLabel = ['Thường', 'Quan trọng', 'Khẩn'];
export const ticketStatuses = ['Mới', 'Tiếp nhận', 'Đang xử lý', 'Hoàn thành'];
export const wait = (ms = 250) => new Promise(r => setTimeout(r, ms));

export const residentApi = {
  fetchThongBao: async () => { await wait(); return notices; },
  danhDauDaDoc: async (id: string) => { await wait(); const x = notices.find(n => n.id === id); if (x) x.read = true; return x; },
  danhDauTatCaDaDoc: async () => { await wait(); notices.forEach(n => n.read = true); },
  guiThanhToan: async (id: string, _amount: number, _method: string, _code: string) => { await wait(); return bills.find(b => b.id === id); },
  guiPhanAnh: async (d: Partial<Ticket>) => { await wait(); return d; },
  guiDanhGia: async () => { await wait(); },
  fetchPhuongTien: async () => { await wait(); return { phuongTien, donDangKy }; },
  guiDangKyGuiXe: async (d: Partial<ParkingApplication>) => { await wait(); const x = { ...d, id: `d${Date.now()}`, ngayYeuCau: '28/09/2026', trangThai: 'Chờ duyệt' } as ParkingApplication; donDangKy.unshift(x); return x; },
  huyDonGuiXe: async (id: string) => { await wait(); const x = donDangKy.find(d => d.id === id); if (x) x.trangThai = 'Đã hủy'; return x; },
  fetchKhaoSat: async () => { await wait(); return khaoSat; },
  guiKhaoSat: async (id: string) => { await wait(); const x = khaoSat.find(s => s.id === id); if (x) x.daThamGia = true; return x; },
  fetchBaiViet: async () => { await wait(); return baiViet; },
  dangBaiViet: async (d: Partial<Post>) => { await wait(); const x = { ...d, id: `p${Date.now()}`, trangThai: 'Chờ duyệt', nguoiDang: { id: 'me', hoVaTen: 'Nguyễn Minh Anh', anhDaiDien: '' }, ngayTao: 'Vừa xong', ghimBaiViet: false, luotXem: 0, soBinhLuan: 0, soLuotTuongTac: 0, tuongTacCuaToi: null, tepDinhKem: [], binhLuan: [] } as Post; baiViet.unshift(x); return x; },
  tuongTacBaiViet: async (id: string, type: number | null) => { await wait(); const x = baiViet.find(p => p.id === id); if (x) x.tuongTacCuaToi = type; return x; },
  guiBinhLuan: async (id: string, text: string) => { await wait(); const x = baiViet.find(p => p.id === id); if (x) x.binhLuan.push({ id: `c${Date.now()}`, idBinhLuanCha: null, nguoiBinhLuan: { hoVaTen: 'Nguyễn Minh Anh', anhDaiDien: '' }, noiDung: text, ngayTao: 'Vừa xong', laCuaToi: true }); return x; },
  xoaBinhLuan: async () => { await wait(); },
  fetchHoSo: async () => { await wait(); return hoSo; },
  capNhatSoDienThoai: async (v: string) => { await wait(); hoSo.soDienThoai = v; return hoSo; },
  doiMatKhau: async () => { await wait(); }
};

export default { apartments, notices, bills, tickets };