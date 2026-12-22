import {
  Car,
  Clock,
  Dumbbell,
  ShieldCheck,
  Sofa,
  Trees,
  Waves,
  type LucideIcon,
} from 'lucide-react';
import type { Facility, FacilityIcon } from '../../../../data/facilities';

export const facilityIcons: Record<FacilityIcon, LucideIcon> = {
  pool: Waves,
  gym: Dumbbell,
  park: Trees,
  parking: Car,
  security: ShieldCheck,
  lobby: Sofa,
};

export default function FacilityCard({ facility }: { facility: Facility }) {
  const Icon = facilityIcons[facility.icon];
  return (
    <div
      className="flex h-full flex-col overflow-hidden rounded-[20px] border border-slate-200/70 bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04),0_12px_32px_-16px_rgba(16,24,40,0.12)] cursor-default select-none"
    >
      <div className="relative overflow-hidden">
        <img
          src={facility.heroImage || '/placeholder.svg'}
          alt={`${facility.title} tại Skyline Residence`}
          loading="lazy"
          className="aspect-[16/10] w-full object-cover"
        />
        <span className="absolute left-3 top-3 flex size-9 items-center justify-center rounded-xl bg-white/90 text-indigo-600 shadow-sm backdrop-blur">
          <Icon className="size-[18px]" aria-hidden="true" />
        </span>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <h3 className="font-semibold text-slate-900">
          {facility.title}
        </h3>
        <p className="mt-1.5 text-sm leading-6 text-slate-600">{facility.shortDescription}</p>
        <p className="mt-3 flex items-center gap-1.5 text-xs font-medium text-slate-500">
          <Clock className="size-3.5" aria-hidden="true" />
          {facility.openingHours}
        </p>
      </div>
    </div>
  );
}