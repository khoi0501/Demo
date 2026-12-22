import { useCallback, useEffect, useState } from 'react';
import { motion, useReducedMotion, type Variants } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  Clock,
  MapPin,
  ShieldCheck,
  UsersRound,
  X,
} from 'lucide-react';
import type { Facility } from '../../../../data/facilities';
import FacilityCard, { facilityIcons } from './FacilityCard';

const EASE = [0.22, 1, 0.36, 1] as const;

function useMotionPresets() {
  const reduce = useReducedMotion();
  const fadeUp: Variants = {
    hidden: { opacity: 0, y: reduce ? 0 : 24 },
    show: { opacity: 1, y: 0, transition: { duration: reduce ? 0 : 0.5, ease: EASE } },
  };
  const stagger: Variants = {
    hidden: {},
    show: { transition: { staggerChildren: reduce ? 0 : 0.08 } },
  };
  const reveal: Variants = {
    hidden: reduce ? { opacity: 0 } : { opacity: 0, scale: 1.05 },
    show: { opacity: 1, scale: 1, transition: { duration: reduce ? 0 : 0.7, ease: EASE } },
  };
  return { fadeUp, stagger, reveal };
}

const viewport = { once: true, amount: 0.2 } as const;

function Lightbox({
  images,
  index,
  onClose,
  onNavigate,
}: {
  images: { src: string; alt: string }[];
  index: number;
  onClose: () => void;
  onNavigate: (next: number) => void;
}) {
  const go = useCallback(
    (dir: number) => onNavigate((index + dir + images.length) % images.length),
    [index, images.length, onNavigate],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') go(1);
      if (e.key === 'ArrowLeft') go(-1);
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [go, onClose]);

  const current = images[index];
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={current.alt}
    >
      <button
        onClick={onClose}
        aria-label="Đóng"
        className="absolute right-4 top-4 flex size-10 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
      >
        <X className="size-5" />
      </button>
      <button
        onClick={e => {
          e.stopPropagation();
          go(-1);
        }}
        aria-label="Ảnh trước"
        className="absolute left-3 flex size-10 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20 sm:left-6"
      >
        <ArrowLeft className="size-5" />
      </button>
      <motion.img
        key={current.src}
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.3, ease: EASE }}
        src={current.src || '/placeholder.svg'}
        alt={current.alt}
        className="max-h-[85vh] max-w-full rounded-2xl object-contain shadow-2xl"
        onClick={e => e.stopPropagation()}
      />
      <button
        onClick={e => {
          e.stopPropagation();
          go(1);
        }}
        aria-label="Ảnh tiếp theo"
        className="absolute right-3 flex size-10 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20 sm:right-6"
      >
        <ArrowRight className="size-5" />
      </button>
      <p className="absolute bottom-5 left-1/2 -translate-x-1/2 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-white/90">
        {index + 1} / {images.length}
      </p>
    </motion.div>
  );
}

export default function FacilityDetail({
  facility,
  related,
}: {
  facility: Facility;
  related: Facility[];
}) {
  const { fadeUp, stagger, reveal } = useMotionPresets();
  const [lightbox, setLightbox] = useState<number | null>(null);
  const Icon = facilityIcons[facility.icon];

  const quickFacts = [
    { icon: Clock, value: facility.openingHours },
    { icon: MapPin, value: facility.location },
    { icon: UsersRound, value: facility.audience },
  ];

  return (
    <div className="flex flex-col gap-14 pb-4 sm:gap-20">
      {/* Breadcrumb */}
      <motion.nav
        aria-label="Breadcrumb"
        initial={{ opacity: 0, y: -6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: EASE }}
        className="flex flex-wrap items-center gap-1.5 text-sm text-slate-500"
      >
        <a href="/" className="transition-colors hover:text-indigo-700">
          Trang chủ
        </a>
        <ChevronRight className="size-3.5 text-slate-300" aria-hidden="true" />
        <a href="/#tien-ich" className="transition-colors hover:text-indigo-700">
          Tiện ích
        </a>
        <ChevronRight className="size-3.5 text-slate-300" aria-hidden="true" />
        <span className="font-medium text-slate-800">{facility.title}</span>
      </motion.nav>

      {/* Hero */}
      <section className="flex flex-col gap-8">
        <motion.figure
          variants={reveal}
          initial="hidden"
          animate="show"
          className="relative overflow-hidden rounded-[28px] shadow-[0_30px_60px_-30px_rgba(120,72,40,0.4)]"
        >
          <img
            src={facility.heroImage || '/placeholder.svg'}
            alt={facility.gallery[0]?.alt || facility.detailTitle}
            className="aspect-[16/10] w-full object-cover sm:aspect-[21/9]"
          />
        </motion.figure>

        <motion.div variants={stagger} initial="hidden" animate="show" className="max-w-3xl">
          <motion.span
            variants={fadeUp}
            className="inline-flex items-center gap-2 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-indigo-700"
          >
            <Icon className="size-3.5" aria-hidden="true" />
            {facility.category}
          </motion.span>
          <motion.h1
            variants={fadeUp}
            className="mt-4 text-balance text-3xl font-bold leading-tight tracking-tight text-slate-900 sm:text-4xl lg:text-[2.75rem]"
          >
            {facility.detailTitle}
          </motion.h1>
          <motion.p variants={fadeUp} className="mt-3 text-pretty text-lg leading-8 text-slate-600">
            {facility.tagline}
          </motion.p>
          <motion.dl
            variants={fadeUp}
            className="mt-7 flex flex-wrap gap-x-8 gap-y-3 border-t border-slate-200/80 pt-6"
          >
            {quickFacts.map(fact => (
              <div key={fact.value} className="flex items-center gap-2 text-sm text-slate-700">
                <fact.icon className="size-4 text-indigo-600" aria-hidden="true" />
                <dd>{fact.value}</dd>
              </div>
            ))}
          </motion.dl>
        </motion.div>
      </section>

      {/* Editorial content + gallery */}
      <section className="grid gap-12 lg:grid-cols-[1.15fr_0.85fr] lg:gap-14">
        <motion.article
          variants={stagger}
          initial="hidden"
          whileInView="show"
          viewport={viewport}
          className="max-w-2xl"
        >
          <motion.h2
            variants={fadeUp}
            className="text-balance text-2xl font-bold tracking-tight text-slate-900 sm:text-[1.75rem]"
          >
            {facility.introHeading}
          </motion.h2>
          <div className="mt-5 flex flex-col gap-5">
            {facility.fullDescription.map((para, i) => (
              <motion.p key={i} variants={fadeUp} className="text-pretty leading-8 text-slate-600">
                {para}
              </motion.p>
            ))}
          </div>
        </motion.article>

        {/* Usage info */}
        <motion.aside
          variants={fadeUp}
          initial="hidden"
          whileInView="show"
          viewport={viewport}
          className="h-fit rounded-[24px] border border-slate-200/70 bg-[#f7f4ef] p-6 sm:p-7 lg:sticky lg:top-24"
        >
          <h2 className="text-lg font-bold tracking-tight text-slate-900">Thông tin sử dụng</h2>
          <dl className="mt-5 flex flex-col divide-y divide-slate-200/70">
            {facility.usageInfo.map(item => (
              <div key={item.label} className="flex flex-col gap-0.5 py-3 first:pt-0">
                <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  {item.label}
                </dt>
                <dd className="text-sm font-semibold text-slate-800">{item.value}</dd>
              </div>
            ))}
          </dl>

          <div className="mt-6 border-t border-slate-200/70 pt-5">
            <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <ShieldCheck className="size-4 text-indigo-600" aria-hidden="true" />
              Quy định sử dụng
            </h3>
            <ul className="mt-3 flex flex-col gap-2.5">
              {facility.rules.map(rule => (
                <li key={rule} className="flex items-start gap-2.5 text-sm leading-6 text-slate-600">
                  <span className="mt-2 size-1.5 shrink-0 rounded-full bg-indigo-500" aria-hidden="true" />
                  {rule}
                </li>
              ))}
            </ul>
          </div>
        </motion.aside>
      </section>

      {/* Gallery */}
      <section aria-labelledby="gallery-heading">
        <motion.h2
          id="gallery-heading"
          variants={fadeUp}
          initial="hidden"
          whileInView="show"
          viewport={viewport}
          className="mb-6 text-2xl font-bold tracking-tight text-slate-900 sm:text-[1.75rem]"
        >
          Hình ảnh {facility.title.toLowerCase()}
        </motion.h2>
        <motion.div
          variants={stagger}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.1 }}
          className="grid grid-cols-1 gap-4 sm:grid-cols-6"
        >
          {facility.gallery.map((img, i) => (
            <motion.button
              key={img.src}
              variants={fadeUp}
              type="button"
              onClick={() => setLightbox(i)}
              className={`group relative overflow-hidden rounded-[20px] border border-slate-200/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/40 ${
                i === 0 ? 'sm:col-span-4 sm:row-span-2' : 'sm:col-span-2'
              }`}
            >
              <img
                src={img.src || '/placeholder.svg'}
                alt={img.alt}
                loading="lazy"
                className={`w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.05] motion-reduce:group-hover:scale-100 ${
                  i === 0 ? 'aspect-[4/3] sm:h-full' : 'aspect-[16/10]'
                }`}
              />
              <span className="absolute inset-0 bg-slate-950/0 transition-colors duration-300 group-hover:bg-slate-950/10" />
            </motion.button>
          ))}
        </motion.div>
      </section>

      {/* CTA */}
      <motion.section
        variants={fadeUp}
        initial="hidden"
        whileInView="show"
        viewport={viewport}
        className="flex flex-col items-center gap-6 rounded-[28px] border border-slate-200/70 bg-[#f7f4ef] px-6 py-12 text-center sm:py-14"
      >
        <div className="max-w-lg">
          <h2 className="text-balance text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Bạn muốn khám phá thêm các tiện ích?
          </h2>
          <p className="mt-3 text-pretty leading-7 text-slate-600">
            Skyline Residence mang đến hệ sinh thái tiện ích trọn vẹn cho cuộc sống hằng ngày của cư dân.
          </p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row">
          <a
            href="/#tien-ich"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition duration-300 hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/40"
          >
            Xem tất cả tiện ích
            <ArrowRight className="size-4" aria-hidden="true" />
          </a>
          <a
            href="/"
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 transition duration-300 hover:border-slate-400 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400/40"
          >
            Quay lại trang chủ
          </a>
        </div>
      </motion.section>

      {/* Related facilities */}
      <section aria-labelledby="related-heading">
        <motion.div
          variants={fadeUp}
          initial="hidden"
          whileInView="show"
          viewport={viewport}
          className="mb-6 max-w-2xl"
        >
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-indigo-600">
            Khám phá thêm tiện ích
          </p>
          <h2
            id="related-heading"
            className="mt-2 text-balance text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl"
          >
            Có thể bạn cũng quan tâm
          </h2>
        </motion.div>
        <motion.ul
          variants={stagger}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.1 }}
          className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
        >
          {related.map(item => (
            <motion.li key={item.id} variants={fadeUp}>
              <FacilityCard facility={item} />
            </motion.li>
          ))}
        </motion.ul>
      </section>

      {lightbox !== null && (
        <Lightbox
          images={facility.gallery}
          index={lightbox}
          onClose={() => setLightbox(null)}
          onNavigate={setLightbox}
        />
      )}
    </div>
  );
}