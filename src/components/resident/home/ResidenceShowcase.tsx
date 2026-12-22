import { motion, useReducedMotion, type Variants } from 'framer-motion';
import {
  ArrowRight,
  Bell,
  Building2,
  CalendarDays,
  CalendarCheck,
  FileText,
  House,
  PhoneCall,
  Trees,
  UsersRound,
  type LucideIcon,
} from 'lucide-react';
import type { PageKey } from '../../../data/mockResidentData';
import {
  residenceInfo,
  type ResidenceFactIcon,
  type ResidentInfoIcon,
} from '../../../data/residenceInfo';
import { facilities } from '../../../data/facilities';
import FacilityCard from './facility/FacilityCard';

const factIcons: Record<ResidenceFactIcon, LucideIcon> = {
  buildings: Building2,
  apartments: House,
  residents: UsersRound,
  year: CalendarCheck,
  green: Trees,
};

const infoIcons: Record<ResidentInfoIcon, LucideIcon> = {
  notices: Bell,
  calendar: CalendarDays,
  documents: FileText,
  contact: PhoneCall,
};

const EASE = [0.22, 1, 0.36, 1] as const;

const viewport = { once: true, amount: 0.2 } as const;

function useMotionPresets() {
  const reduce = useReducedMotion();
  const fadeUp: Variants = {
    hidden: { opacity: 0, y: reduce ? 0 : 20 },
    show: { opacity: 1, y: 0, transition: { duration: reduce ? 0 : 0.45, ease: EASE } },
  };
  const stagger: Variants = {
    hidden: {},
    show: { transition: { staggerChildren: reduce ? 0 : 0.07 } },
  };
  const reveal: Variants = {
    hidden: reduce ? { opacity: 0 } : { opacity: 0, clipPath: 'inset(8% 8% 8% 8% round 24px)', scale: 1.04 },
    show: {
      opacity: 1,
      clipPath: 'inset(0% 0% 0% 0% round 24px)',
      scale: 1,
      transition: { duration: reduce ? 0 : 0.5, ease: EASE },
    },
  };
  return { fadeUp, stagger, reveal };
}

function SectionHeading({ eyebrow, title, description, id }: { eyebrow: string; title: string; description?: string; id: string }) {
  const { fadeUp } = useMotionPresets();
  return (
    <motion.div variants={fadeUp} initial="hidden" whileInView="show" viewport={viewport} className="mb-6 max-w-2xl">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-blue-600">{eyebrow}</p>
      <h2 id={id} className="mt-2 text-balance text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
        {title}
      </h2>
      {description && <p className="mt-2 text-pretty leading-7 text-slate-600">{description}</p>}
    </motion.div>
  );
}

function ResidenceIntro() {
  const { fadeUp, stagger, reveal } = useMotionPresets();

  return (
    <section aria-labelledby="gioi-thieu" className="grid items-center gap-8 lg:grid-cols-[1.1fr_1fr] lg:gap-12">
      <motion.figure
        variants={reveal}
        initial="hidden"
        whileInView="show"
        viewport={viewport}
        className="relative overflow-hidden rounded-3xl shadow-md border border-slate-100"
      >
        <img
          src={residenceInfo.coverImage}
          alt={residenceInfo.coverAlt}
          className="aspect-[16/10] w-full object-cover"
          loading="lazy"
        />
      </motion.figure>

      <motion.div variants={stagger} initial="hidden" whileInView="show" viewport={viewport}>
        <motion.div variants={fadeUp}>
          <span className="inline-flex items-center rounded-full bg-blue-100/80 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-blue-600">
            SKYLINE RESIDENCE
          </span>
        </motion.div>
        <motion.h2
          id="gioi-thieu"
          variants={fadeUp}
          className="mt-4 text-balance text-2xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-3xl lg:text-[2.1rem]"
        >
          Không gian sống hiện đại<br className="hidden sm:inline" /> dành cho cộng đồng cư dân
        </motion.h2>
        <motion.p variants={fadeUp} className="mt-4 text-pretty text-sm sm:text-base leading-relaxed text-slate-500">
          {residenceInfo.description}
        </motion.p>
      </motion.div>
    </section>
  );
}

function ResidenceFacts() {
  const { fadeUp, stagger } = useMotionPresets();
  return (
    <section aria-label="Thông tin khu căn hộ">
      <motion.dl
        variants={stagger}
        initial="hidden"
        whileInView="show"
        viewport={viewport}
        className="grid grid-cols-2 gap-x-6 gap-y-6 border-y border-slate-200/80 py-6 sm:grid-cols-3 lg:grid-cols-5 lg:gap-0 lg:divide-x lg:divide-slate-200/80"
      >
        {residenceInfo.facts.map(fact => {
          const Icon = factIcons[fact.icon];
          return (
            <motion.div key={fact.label} variants={fadeUp} className="flex items-start gap-3 lg:px-6 lg:first:pl-0">
              <Icon className="mt-1 size-5 shrink-0 text-blue-600" strokeWidth={1.75} aria-hidden="true" />
              <div className="flex flex-col-reverse">
                <dt className="text-sm text-slate-500">{fact.label}</dt>
                <dd className="text-lg font-bold tracking-tight text-slate-900 sm:text-xl">{fact.value}</dd>
              </div>
            </motion.div>
          );
        })}
      </motion.dl>
    </section>
  );
}

function Amenities() {
  const { fadeUp, stagger } = useMotionPresets();
  return (
    <section aria-labelledby="tien-ich" className="scroll-mt-24">
      <SectionHeading
        id="tien-ich"
        eyebrow="Tiện ích cư dân"
        title="Tiện ích tại Skyline Residence"
        description="Mọi tiện ích cần thiết cho cuộc sống hàng ngày của bạn."
      />
      <motion.ul
        variants={stagger}
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, amount: 0.1 }}
        className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
      >
        {facilities.map(facility => (
          <motion.li key={facility.id} variants={fadeUp}>
            <FacilityCard facility={facility} />
          </motion.li>
        ))}
      </motion.ul>
    </section>
  );
}

function ResidentInformation({ go }: { go: (p: PageKey) => void }) {
  const { fadeUp, stagger } = useMotionPresets();
  return (
    <section aria-labelledby="thong-tin-cu-dan">
      <SectionHeading id="thong-tin-cu-dan" eyebrow="Dành cho cư dân" title="Thông tin cư dân cần biết" />
      <motion.ul
        variants={stagger}
        initial="hidden"
        whileInView="show"
        viewport={viewport}
        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        {residenceInfo.residentInfo.map(item => {
          const Icon = infoIcons[item.icon];
          return (
            <motion.li key={item.id} variants={fadeUp}>
              <button
                type="button"
                onClick={() => go(item.page)}
                className="group flex h-full w-full flex-col items-start rounded-[20px] border border-slate-200/70 bg-white p-5 text-left transition duration-300 ease-out hover:-translate-y-1 hover:border-blue-200 hover:shadow-[0_16px_32px_-16px_rgba(37,99,235,0.25)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 motion-reduce:hover:translate-y-0"
              >
                <span className="icon-tile">
                  <Icon aria-hidden="true" />
                </span>
                <h3 className="mt-4 font-semibold text-slate-900">{item.title}</h3>
                <p className="mt-1.5 text-sm leading-6 text-slate-600">{item.description}</p>
                {item.meta && <p className="mt-2 text-xs font-medium text-slate-500">{item.meta}</p>}
                <span className="mt-auto inline-flex items-center gap-1.5 pt-4 text-sm font-semibold text-blue-600">
                  Xem chi tiết
                  <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-0.5" aria-hidden="true" />
                </span>
              </button>
            </motion.li>
          );
        })}
      </motion.ul>
    </section>
  );
}

export default function ResidenceShowcase({ go }: { go: (p: PageKey) => void }) {
  return (
    <div className="flex flex-col gap-16 py-2 sm:gap-24">
      <div className="flex flex-col gap-8">
        <ResidenceIntro />
        <ResidenceFacts />
      </div>
      <Amenities />
      <ResidentInformation go={go} />
    </div>
  );
}