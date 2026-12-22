import type { PageKey } from './mockResidentData';

export type ResidenceFactIcon = 'buildings' | 'apartments' | 'residents' | 'year' | 'green';
export type AmenityIcon = 'pool' | 'gym' | 'park' | 'parking' | 'security' | 'lobby';
export type ResidentInfoIcon = 'notices' | 'calendar' | 'documents' | 'contact';

export type ResidenceFact = { icon: ResidenceFactIcon; value: string; label: string };
export type Amenity = { id: string; icon: AmenityIcon; name: string; description: string; image: string; hours: string };
export type ResidentInfoItem = { id: string; icon: ResidentInfoIcon; title: string; description: string; page: PageKey; meta?: string };

export type ResidenceInfo = {
  name: string;
  heading: string;
  description: string;
  address: string;
  coverImage: string;
  coverAlt: string;
  facts: ResidenceFact[];
  amenities: Amenity[];
  residentInfo: ResidentInfoItem[];
};

export const residenceInfo: ResidenceInfo = {
  name: 'Skyline Residence',
  heading: 'Không gian sống hiện đại dành cho cộng đồng cư dân',
  description:
    'Skyline Residence là khu căn hộ hiện đại, nơi cư dân có thể dễ dàng quản lý căn hộ, thanh toán dịch vụ, gửi phản ánh, nhận thông báo và kết nối với cộng đồng ngay trên một nền tảng.',
  address: '120 Nguyễn Hữu Thọ, Quận 7, TP. Hồ Chí Minh',
  coverImage: '/images/residence/building.png',
  coverAlt: 'Toàn cảnh ba tòa căn hộ Skyline Residence cùng khu vườn cây xanh phía trước',
  facts: [
    { icon: 'buildings', value: '1 tòa nhà', label: 'Quy mô khu căn hộ' },
    { icon: 'apartments', value: '100+', label: 'Căn hộ' },
    { icon: 'residents', value: '1.200+', label: 'Cư dân' },
    { icon: 'year', value: '2018', label: 'Năm đưa vào hoạt động' },
    { icon: 'green', value: '12.000 m²', label: 'Không gian xanh' },
  ],
  amenities: [
    { id: 'pool', icon: 'pool', name: 'Hồ bơi', description: 'Hồ bơi tầng thượng với khu thư giãn dành riêng cho cư dân.', image: '/images/residence/pool.png', hours: '06:00 – 21:00' },
    { id: 'gym', icon: 'gym', name: 'Phòng gym', description: 'Trang thiết bị hiện đại, view xanh, mở cửa hằng ngày.', image: '/images/residence/gym.png', hours: '05:30 – 22:00' },
    { id: 'park', icon: 'park', name: 'Khu vui chơi & công viên', description: 'Sân chơi trẻ em, bãi cỏ và lối dạo bộ giữa các tòa.', image: '/images/residence/park.png', hours: 'Cả ngày' },
    { id: 'parking', icon: 'parking', name: 'Bãi đỗ xe', description: 'Hầm xe rộng, chia khu ô tô và xe máy, quản lý bằng thẻ.', image: '/images/residence/parking.png', hours: '24/7' },
    { id: 'security', icon: 'security', name: 'An ninh 24/7', description: 'Kiểm soát ra vào bằng thẻ, camera và đội bảo vệ trực liên tục.', image: '/images/residence/security.png', hours: '24/7' },
    { id: 'lobby', icon: 'lobby', name: 'Sảnh & khu vực chung', description: 'Sảnh đón tiếp, khu tiếp khách và không gian sinh hoạt chung.', image: '/images/residence/lobby.png', hours: '06:00 – 23:00' },
  ],
  residentInfo: [
    { id: 'notices', icon: 'notices', title: 'Thông báo tòa nhà', description: 'Xem các thông báo mới nhất từ Ban quản lý', page: 'notices' },
    { id: 'calendar', icon: 'calendar', title: 'Lịch hoạt động', description: 'Theo dõi các hoạt động và sự kiện tại khu dân cư', page: 'community' },
    { id: 'documents', icon: 'documents', title: 'Tài liệu', description: 'Quy định, biểu mẫu và tài liệu dành cho cư dân', page: 'notices' },
    { id: 'contact', icon: 'contact', title: 'Liên hệ Ban quản lý', description: 'Thông tin liên hệ và hỗ trợ khi cần', page: 'tickets', meta: 'Hotline 1900 6868 · 08:00 – 20:00' },
  ],
};