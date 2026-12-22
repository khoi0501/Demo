import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Building2, Phone, Mail, MapPin, Clock } from 'lucide-react';
import type { PageKey } from '../../../data/mockResidentData';
import { fetchThongTinToaNha } from '../../../services/api';

interface FooterProps {
  go: (page: PageKey) => void;
}

interface ToaNhaInfo {
  tenToaNha?: string;
  diaChi?: string;
  phuong?: string;
  quan?: string;
  tinhThanh?: string;
  soHotline?: string;
}

const quickLinks: { label: string; page: PageKey }[] = [
  { label: 'Thông báo', page: 'notices' },
  { label: 'Hóa đơn & Thanh toán', page: 'bills' },
  { label: 'Phản ánh & Hỗ trợ', page: 'tickets' },
  { label: 'Khảo sát', page: 'survey' },
  { label: 'Cộng đồng', page: 'community' },
  { label: 'Phương tiện & Gửi xe', page: 'parking' },
];

export default function Footer({ go }: FooterProps) {
  const reduce = useReducedMotion();
  const [toaNha, setToaNha] = useState<ToaNhaInfo | null>(null);

  useEffect(() => {
    let mounted = true;
    fetchThongTinToaNha()
      .then((res) => {
        if (!mounted) return;
        if (res?.success && res?.data?.daKhoiTao && res?.data?.data) {
          setToaNha(res.data.data);
        }
      })
      .catch(() => {
        // Giữ giá trị mặc định nếu không tải được thông tin tòa nhà
      });
    return () => {
      mounted = false;
    };
  }, []);

  const buildingName = toaNha?.tenToaNha?.trim() || 'Skyline Residence';
  const hotline = toaNha?.soHotline?.trim() || '1900 0000';
  const fullAddress =
    [toaNha?.diaChi, toaNha?.phuong, toaNha?.quan, toaNha?.tinhThanh]
      .map((s) => s?.trim())
      .filter(Boolean)
      .join(', ') || 'Tầng trệt Block A';

  const contacts = [
    { icon: Phone, label: 'Hotline', value: hotline },
    { icon: Mail, label: 'Email', value: 'bql@skyline.vn' },
    { icon: MapPin, label: 'Địa chỉ', value: fullAddress },
  ];

  const workHours = [
    '07:30 – 17:30 (Thứ 2 – Thứ 7)',
    `Hỗ trợ khẩn cấp 24/7: ${hotline}`,
  ];

  const fadeIn: import('framer-motion').Variants = {
    hidden: { opacity: 0, y: reduce ? 0 : 16 },
    show: { opacity: 1, y: 0, transition: { duration: reduce ? 0 : 0.5, ease: [0.22, 1, 0.36, 1] } },
  };

  return (
    <motion.footer
      variants={fadeIn}
      initial="hidden"
      animate="show"
      className="relative z-10 bg-slate-900 text-slate-300 border-t border-slate-800"
      role="contentinfo"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 lg:py-14">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {/* Column 1: Logo & description */}
          <div className="lg:col-span-1">
            <div className="flex items-center gap-2.5">
              <Building2 className="size-7 text-blue-500 shrink-0" aria-hidden="true" />
              <span className="text-lg font-extrabold tracking-tight text-white">{buildingName}</span>
            </div>
            <p className="mt-3 text-sm text-slate-400 leading-relaxed">Cổng thông tin dành cho cư dân.</p>
          </div>

          {/* Column 2: Quick links */}
          <nav aria-label="Liên kết nhanh" className="lg:col-span-1">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-white">Liên kết nhanh</h3>
            <ul className="mt-4 flex flex-col gap-3" role="list">
              {quickLinks.map(link => (
                <li key={link.page}>
                  <button
                    onClick={() => go(link.page)}
                    className="flex items-center gap-2 text-sm text-slate-400 hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded"
                  >
                    {link.label}
                  </button>
                </li>
              ))}
            </ul>
          </nav>

          {/* Column 3: Contact */}
          <div className="lg:col-span-1">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-white">Liên hệ Ban quản lý</h3>
            <ul className="mt-4 flex flex-col gap-3" role="list">
              {contacts.map(c => (
                <li key={c.label} className="flex items-start gap-3 text-sm text-slate-400">
                  <c.icon className="size-5 shrink-0 mt-0.5 text-slate-500" aria-hidden="true" />
                  <div>
                    <p className="font-medium text-slate-300">{c.label}</p>
                    <p>{c.value}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 4: Work hours */}
          <div className="lg:col-span-1">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-white">Giờ làm việc</h3>
            <ul className="mt-4 flex flex-col gap-2" role="list">
              {workHours.map((h, i) => (
                <li key={i} className="flex items-center gap-2 text-sm text-slate-400">
                  <Clock className="size-4 shrink-0 text-slate-500" aria-hidden="true" />
                  <span>{h}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </motion.footer>
  );
}