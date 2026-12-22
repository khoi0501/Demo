// Dữ liệu DEMO cho 6 tiện ích. Cấu trúc bám sát dạng dữ liệu API để có thể thay bằng
// residentApi.fetchTienIch() khi backend sẵn sàng mà không phải sửa giao diện.
export type FacilityIcon = 'pool' | 'gym' | 'park' | 'parking' | 'security' | 'lobby';

export type FacilityImage = { src: string; alt: string };
export type FacilityUsageInfo = { label: string; value: string };

export type Facility = {
  id: string;
  icon: FacilityIcon;
  title: string;
  detailTitle: string;
  tagline: string;
  category: string;
  shortDescription: string;
  introHeading: string;
  fullDescription: string[];
  heroImage: string;
  gallery: FacilityImage[];
  location: string;
  openingHours: string;
  audience: string;
  usageInfo: FacilityUsageInfo[];
  rules: string[];
};

const CATEGORY = 'Tiện ích cư dân';

export const facilities: Facility[] = [
  {
    id: 'ho-boi',
    icon: 'pool',
    title: 'Hồ bơi',
    detailTitle: 'Hồ bơi Skyline Residence',
    tagline: 'Không gian thư giãn dành riêng cho cư dân',
    category: CATEGORY,
    shortDescription: 'Hồ bơi tầng thượng với khu thư giãn dành riêng cho cư dân.',
    introHeading: 'Không gian thư giãn giữa lòng Skyline Residence',
    fullDescription: [
      'Nằm trên tầng thượng Tòa A, hồ bơi vô cực của Skyline Residence dài 25 m, được thiết kế theo phong cách resort nhiệt đới với sàn gỗ chống trơn, hàng cọ xanh và tầm nhìn mở rộng ra sông Sài Gòn. Đây là một trong những không gian được cư dân yêu thích nhất, đặc biệt vào buổi sáng sớm và lúc hoàng hôn.',
      'Hồ được chia thành hai khu: làn bơi chính sâu 1,4 m dành cho người lớn và hồ trẻ em sâu 0,6 m có tay vịn an toàn. Nước hồ được lọc tuần hoàn bằng hệ thống muối điện phân, hạn chế mùi clo và dịu nhẹ với da, được kiểm tra chất lượng hai lần mỗi ngày.',
      'Xung quanh hồ là khu ghế nằm có dù che, pergola nghỉ chân, phòng thay đồ, vòi sen tráng và tủ đựng đồ cá nhân. Nhân viên cứu hộ trực liên tục trong suốt giờ hoạt động để đảm bảo an toàn cho cư dân và khách đi cùng.',
      'Hồ bơi mở cửa từ 06:00 đến 21:00 hằng ngày, tạm ngưng vào sáng thứ Hai đầu tiên của mỗi tháng (06:00 – 09:00) để bảo trì định kỳ. Mỗi căn hộ được đăng ký tối đa 2 khách đi kèm mỗi lượt qua ứng dụng cư dân.',
    ],
    heroImage: '/images/residence/pool.png',
    gallery: [
      { src: '/images/residence/pool.png', alt: 'Toàn cảnh hồ bơi vô cực trên tầng thượng Tòa A' },
      { src: '/images/residence/pool-2.png', alt: 'Khu ghế nằm có dù che bên cạnh hồ bơi' },
      { src: '/images/residence/pool-3.png', alt: 'Sàn gỗ và pergola nghỉ chân xung quanh hồ bơi' },
      { src: '/images/residence/pool-4.png', alt: 'Tầm nhìn ra thành phố từ mép hồ bơi lúc hoàng hôn' },
    ],
    location: 'Tầng thượng, Tòa A',
    openingHours: '06:00 – 21:00',
    audience: 'Dành cho cư dân',
    usageInfo: [
      { label: 'Thời gian hoạt động', value: '06:00 – 21:00 hằng ngày' },
      { label: 'Vị trí', value: 'Tầng thượng, Tòa A' },
      { label: 'Đối tượng sử dụng', value: 'Cư dân Skyline Residence và khách đăng ký' },
      { label: 'Bảo trì định kỳ', value: 'Thứ Hai đầu tháng, 06:00 – 09:00' },
    ],
    rules: [
      'Mang theo thẻ cư dân khi vào khu hồ bơi',
      'Tắm tráng trước khi xuống hồ và mặc trang phục bơi phù hợp',
      'Không sử dụng đồ thủy tinh, đồ ăn trong khu vực hồ',
      'Trẻ em dưới 12 tuổi phải có người lớn đi kèm',
      'Tuân thủ hướng dẫn an toàn của nhân viên cứu hộ',
    ],
  },
  {
    id: 'phong-gym',
    icon: 'gym',
    title: 'Phòng gym',
    detailTitle: 'Phòng gym Skyline Residence',
    tagline: 'Rèn luyện sức khỏe ngay tại nơi bạn sống',
    category: CATEGORY,
    shortDescription: 'Trang thiết bị hiện đại, view xanh, mở cửa hằng ngày.',
    introHeading: 'Phòng tập hiện đại với tầm nhìn xanh',
    fullDescription: [
      'Phòng gym nằm tại tầng 3 Tòa B với diện tích hơn 400 m², bao quanh bởi vách kính lớn nhìn thẳng ra khu công viên nội khu. Ánh sáng tự nhiên và mảng xanh giúp mỗi buổi tập trở nên dễ chịu hơn, dù bạn tập vào sáng sớm hay sau giờ làm.',
      'Không gian được chia thành khu cardio với máy chạy bộ, xe đạp và máy leo cầu thang; khu tạ tự do với dàn tạ đơn từ 2 đến 40 kg; khu máy tập sức mạnh đa năng và một phòng yoga – stretching riêng biệt, yên tĩnh.',
      'Cư dân được sử dụng miễn phí toàn bộ thiết bị. Phòng thay đồ có tủ khóa, vòi sen nước nóng và khăn sạch. Huấn luyện viên có mặt từ 17:00 đến 21:00 các ngày trong tuần để hướng dẫn sử dụng máy và tư vấn bài tập cơ bản.',
      'Mỗi tuần, Ban quản lý tổ chức các lớp yoga, pilates và zumba miễn phí vào sáng thứ Bảy và Chủ nhật. Lịch lớp được cập nhật trong mục Cộng đồng của ứng dụng cư dân.',
    ],
    heroImage: '/images/residence/gym.png',
    gallery: [
      { src: '/images/residence/gym.png', alt: 'Khu cardio phòng gym với vách kính nhìn ra công viên' },
      { src: '/images/residence/gym-2.png', alt: 'Khu tạ tự do với giá tạ đơn và ghế tập' },
      { src: '/images/residence/gym-3.png', alt: 'Phòng yoga và stretching sàn gỗ yên tĩnh' },
      { src: '/images/residence/gym-4.png', alt: 'Phòng thay đồ với tủ khóa gỗ và ghế ngồi' },
    ],
    location: 'Tầng 3, Tòa B',
    openingHours: '05:30 – 22:00',
    audience: 'Cư dân từ 16 tuổi',
    usageInfo: [
      { label: 'Thời gian hoạt động', value: '05:30 – 22:00 hằng ngày' },
      { label: 'Vị trí', value: 'Tầng 3, Tòa B' },
      { label: 'Đối tượng sử dụng', value: 'Cư dân từ 16 tuổi trở lên' },
      { label: 'Huấn luyện viên', value: '17:00 – 21:00, thứ Hai – thứ Sáu' },
    ],
    rules: [
      'Quẹt thẻ cư dân tại cửa ra vào',
      'Mang giày thể thao sạch và khăn cá nhân',
      'Lau dụng cụ và trả tạ về đúng vị trí sau khi tập',
      'Mỗi thiết bị cardio sử dụng tối đa 30 phút khi có người chờ',
      'Không quay phim, chụp ảnh người khác khi chưa được đồng ý',
    ],
  },
  {
    id: 'khu-vui-choi-cong-vien',
    icon: 'park',
    title: 'Khu vui chơi & công viên',
    detailTitle: 'Khu vui chơi & công viên nội khu',
    tagline: 'Mảng xanh rộng 12.000 m² giữa các tòa nhà',
    category: CATEGORY,
    shortDescription: 'Sân chơi trẻ em, bãi cỏ và lối dạo bộ giữa các tòa.',
    introHeading: 'Lá phổi xanh của cộng đồng Skyline',
    fullDescription: [
      'Công viên nội khu trải dài giữa ba tòa nhà với hơn 12.000 m² cây xanh, bãi cỏ và hồ cảnh quan. Đây là nơi các gia đình dạo bộ buổi chiều, trẻ em vui chơi và cư dân gặp gỡ nhau sau một ngày làm việc.',
      'Sân chơi trẻ em được trải sàn cao su giảm chấn, có cầu trượt, khung leo, xích đu và khu cát, tất cả đều đạt tiêu chuẩn an toàn và được kiểm tra hằng tuần. Khu vực có ghế ngồi và mái che để phụ huynh tiện theo dõi.',
      'Lối dạo bộ dài 800 m uốn quanh hồ cá koi và chòi nghỉ gỗ, phù hợp cho chạy bộ nhẹ và đi dạo. Hệ thống đèn chiếu sáng đảm bảo an toàn vào buổi tối, cùng camera an ninh phủ toàn bộ khu vực.',
      'Công viên mở cửa cả ngày. Riêng sân chơi trẻ em hoạt động từ 06:00 đến 21:00. Cư dân có thể đăng ký sử dụng bãi cỏ trung tâm cho sự kiện gia đình nhỏ qua mục Phản ánh & Hỗ trợ.',
    ],
    heroImage: '/images/residence/park.png',
    gallery: [
      { src: '/images/residence/park.png', alt: 'Toàn cảnh công viên nội khu giữa các tòa nhà' },
      { src: '/images/residence/park-2.png', alt: 'Sân chơi trẻ em với sàn cao su và cầu trượt' },
      { src: '/images/residence/park-3.png', alt: 'Lối dạo bộ lát đá giữa bãi cỏ và hàng cây' },
      { src: '/images/residence/park-4.png', alt: 'Chòi nghỉ gỗ bên hồ cá koi trong công viên' },
    ],
    location: 'Khu trung tâm, giữa Tòa A – B – C',
    openingHours: 'Cả ngày',
    audience: 'Cư dân và gia đình',
    usageInfo: [
      { label: 'Thời gian hoạt động', value: 'Cả ngày · Sân chơi trẻ em 06:00 – 21:00' },
      { label: 'Vị trí', value: 'Khu trung tâm, giữa Tòa A – B – C' },
      { label: 'Đối tượng sử dụng', value: 'Cư dân, gia đình và khách đi cùng' },
      { label: 'Đăng ký sự kiện', value: 'Qua mục Phản ánh & Hỗ trợ, trước 3 ngày' },
    ],
    rules: [
      'Trẻ em dưới 10 tuổi cần có người lớn giám sát',
      'Dắt thú cưng bằng dây và dọn vệ sinh ngay',
      'Không đi xe đạp, xe điện trên lối dạo bộ',
      'Bỏ rác đúng nơi quy định, không hái hoa, bẻ cành',
      'Giữ yên lặng sau 22:00',
    ],
  },
  {
    id: 'bai-do-xe',
    icon: 'parking',
    title: 'Bãi đỗ xe',
    detailTitle: 'Bãi đỗ xe Skyline Residence',
    tagline: 'Gửi xe an toàn, ra vào nhanh bằng thẻ',
    category: CATEGORY,
    shortDescription: 'Hầm xe rộng, chia khu ô tô và xe máy, quản lý bằng thẻ.',
    introHeading: 'Hầm xe rộng rãi, quản lý thông minh',
    fullDescription: [
      'Hệ thống hầm xe gồm hai tầng B1 và B2 kết nối cả ba tòa nhà, với hơn 350 chỗ ô tô và 1.500 chỗ xe máy. Mỗi khu được sơn vạch và đánh số rõ ràng, có biển chỉ dẫn giúp cư dân dễ dàng tìm lại xe.',
      'Cổng ra vào sử dụng barrier tự động kết hợp thẻ từ và nhận diện biển số, giúp thời gian qua cổng chỉ vài giây. Camera giám sát phủ toàn bộ hầm, đội bảo vệ tuần tra định kỳ mỗi giờ.',
      'Tầng B1 có 20 trụ sạc xe điện dành cho ô tô và khu sạc riêng cho xe máy điện. Hệ thống thông gió, báo khói và phun sprinkler tự động được kiểm định định kỳ theo tiêu chuẩn PCCC.',
      'Cư dân đăng ký gửi xe, đổi thẻ hoặc báo mất thẻ trực tiếp trong mục Phương tiện & Gửi xe trên ứng dụng. Phí gửi xe được tính gộp vào hóa đơn dịch vụ hằng tháng.',
    ],
    heroImage: '/images/residence/parking.png',
    gallery: [
      { src: '/images/residence/parking.png', alt: 'Hầm xe ô tô rộng rãi với vạch sơn rõ ràng' },
      { src: '/images/residence/parking-2.png', alt: 'Cổng barrier tự động và đầu đọc thẻ tại lối vào hầm' },
      { src: '/images/residence/parking-3.png', alt: 'Khu gửi xe máy được chia làn gọn gàng' },
      { src: '/images/residence/parking-4.png', alt: 'Trụ sạc xe điện tại tầng hầm B1' },
    ],
    location: 'Tầng hầm B1 – B2',
    openingHours: '24/7',
    audience: 'Cư dân đã đăng ký xe',
    usageInfo: [
      { label: 'Thời gian hoạt động', value: '24/7' },
      { label: 'Vị trí', value: 'Tầng hầm B1 – B2, kết nối 3 tòa' },
      { label: 'Đối tượng sử dụng', value: 'Cư dân đã đăng ký phương tiện' },
      { label: 'Sạc xe điện', value: '20 trụ ô tô · khu sạc xe máy tại B1' },
    ],
    rules: [
      'Quẹt thẻ gửi xe mỗi lần ra vào',
      'Đỗ xe đúng vị trí và khu vực đã đăng ký',
      'Tốc độ tối đa 5 km/h trong hầm',
      'Không để vật dụng cá nhân, hàng hóa tại chỗ đỗ',
      'Báo ngay cho bảo vệ khi mất thẻ hoặc phát hiện sự cố',
    ],
  },
  {
    id: 'an-ninh',
    icon: 'security',
    title: 'An ninh 24/7',
    detailTitle: 'An ninh 24/7 tại Skyline Residence',
    tagline: 'Sự an tâm của cư dân là ưu tiên hàng đầu',
    category: CATEGORY,
    shortDescription: 'Kiểm soát ra vào bằng thẻ, camera và đội bảo vệ trực liên tục.',
    introHeading: 'Bảo vệ nhiều lớp, trực liên tục',
    fullDescription: [
      'Skyline Residence vận hành hệ thống an ninh nhiều lớp: từ cổng chính, sảnh, thang máy đến từng tầng căn hộ. Mọi lối ra vào đều được kiểm soát bằng thẻ cư dân, giúp hạn chế người lạ tiếp cận khu vực riêng tư.',
      'Hơn 300 camera độ phân giải cao phủ toàn bộ khu vực chung, được giám sát tại phòng điều hành trung tâm 24/7. Dữ liệu được lưu trữ tối thiểu 30 ngày và chỉ được trích xuất khi có yêu cầu hợp lệ.',
      'Đội bảo vệ chuyên nghiệp gồm 40 nhân sự làm việc theo ca, tuần tra định kỳ và phản ứng nhanh khi có sự cố. Khách đến thăm cần đăng ký tại quầy lễ tân hoặc được cư dân đăng ký trước qua ứng dụng.',
      'Trong trường hợp khẩn cấp, cư dân có thể gọi hotline an ninh hoặc nhấn nút khẩn cấp trong ứng dụng. Ban quản lý tổ chức diễn tập PCCC định kỳ hai lần mỗi năm.',
    ],
    heroImage: '/images/residence/security.png',
    gallery: [
      { src: '/images/residence/security.png', alt: 'Nhân viên an ninh trực tại khu vực ra vào' },
      { src: '/images/residence/security-2.png', alt: 'Phòng điều hành với hệ thống màn hình camera' },
      { src: '/images/residence/security-3.png', alt: 'Cổng kiểm soát ra vào bằng thẻ tại sảnh' },
      { src: '/images/residence/security-4.png', alt: 'Chốt bảo vệ tại cổng chính lúc chiều tối' },
    ],
    location: 'Toàn khu · Phòng điều hành tầng 1 Tòa A',
    openingHours: '24/7',
    audience: 'Toàn bộ cư dân',
    usageInfo: [
      { label: 'Thời gian hoạt động', value: '24/7, kể cả ngày lễ' },
      { label: 'Phòng điều hành', value: 'Tầng 1, Tòa A' },
      { label: 'Hotline an ninh', value: '1900 6868 (nhánh 1)' },
      { label: 'Đăng ký khách', value: 'Qua ứng dụng hoặc quầy lễ tân' },
    ],
    rules: [
      'Luôn mang theo thẻ cư dân khi ra vào',
      'Không cho người lạ đi kèm qua cổng kiểm soát',
      'Đăng ký trước cho khách, thợ sửa chữa và giao hàng',
      'Không chặn cửa thoát hiểm hoặc để đồ ở hành lang',
      'Báo ngay cho bảo vệ khi phát hiện dấu hiệu bất thường',
    ],
  },
  {
    id: 'sanh-khu-vuc-chung',
    icon: 'lobby',
    title: 'Sảnh & khu vực chung',
    detailTitle: 'Sảnh & khu vực chung',
    tagline: 'Nơi đón tiếp và kết nối cộng đồng cư dân',
    category: CATEGORY,
    shortDescription: 'Sảnh đón tiếp, khu tiếp khách và không gian sinh hoạt chung.',
    introHeading: 'Không gian chung ấm cúng, sang trọng',
    fullDescription: [
      'Mỗi tòa nhà có sảnh đón tiếp cao 6 m, ốp đá marble và gỗ ấm, với quầy lễ tân trực từ sáng đến tối. Lễ tân hỗ trợ nhận bưu phẩm, đăng ký khách, giải đáp thắc mắc và kết nối cư dân với Ban quản lý.',
      'Bên cạnh sảnh là phòng khách chung với sofa, bàn cà phê và kệ sách – nơi cư dân tiếp khách, làm việc nhẹ hoặc chờ gia đình. Wi-Fi tốc độ cao phủ toàn bộ khu vực.',
      'Phòng sinh hoạt cộng đồng tại tầng 2 Tòa C có sức chứa 60 người, trang bị bàn ghế linh hoạt, bếp nhỏ, máy chiếu và âm thanh. Đây là nơi diễn ra các buổi họp cư dân, lớp học kỹ năng và tiệc sinh nhật.',
      'Cư dân có thể đặt phòng sinh hoạt cộng đồng miễn phí tối đa 4 giờ mỗi lượt qua ứng dụng. Tủ nhận hàng thông minh đặt tại sảnh mỗi tòa hoạt động 24/7.',
    ],
    heroImage: '/images/residence/lobby.png',
    gallery: [
      { src: '/images/residence/lobby.png', alt: 'Sảnh đón tiếp rộng với trần cao và ánh sáng ấm' },
      { src: '/images/residence/lobby-2.png', alt: 'Quầy lễ tân ốp đá marble và gỗ' },
      { src: '/images/residence/lobby-3.png', alt: 'Phòng khách chung với sofa và kệ sách' },
      { src: '/images/residence/lobby-4.png', alt: 'Phòng sinh hoạt cộng đồng với bàn gỗ dài' },
    ],
    location: 'Tầng trệt mỗi tòa · Phòng cộng đồng tầng 2 Tòa C',
    openingHours: '06:00 – 23:00',
    audience: 'Cư dân và khách đã đăng ký',
    usageInfo: [
      { label: 'Thời gian hoạt động', value: '06:00 – 23:00 · Tủ nhận hàng 24/7' },
      { label: 'Vị trí', value: 'Tầng trệt mỗi tòa · Tầng 2 Tòa C' },
      { label: 'Đối tượng sử dụng', value: 'Cư dân và khách đã đăng ký' },
      { label: 'Đặt phòng cộng đồng', value: 'Miễn phí, tối đa 4 giờ/lượt' },
    ],
    rules: [
      'Giữ trật tự và nói chuyện nhỏ nhẹ tại sảnh',
      'Không hút thuốc trong toàn bộ khu vực chung',
      'Dọn dẹp và trả phòng cộng đồng đúng giờ đã đặt',
      'Không tự ý di chuyển nội thất khu vực chung',
      'Nhận bưu phẩm trong vòng 5 ngày kể từ khi có thông báo',
    ],
  },
];

export const getFacility = (id: string) => facilities.find(f => f.id === id);

export const getRelatedFacilities = (currentId: string, limit = 5) =>
  facilities.filter(f => f.id !== currentId).slice(0, limit);

export const facilityHref = (id: string) => `/tien-ich/${id}`;