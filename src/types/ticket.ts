export type TicketStatus = 0 | 1 | 2 | 3 | 4; // 0: Mới, 1: Tiếp nhận, 2: Đang xử lý, 3: Hoàn thành, 4: Đã hủy

export type TicketStatusFilter = 'all' | 'active' | 'done';

export const TICKET_STATUS_LABELS: Record<number, string> = {
  0: 'Mới',
  1: 'Tiếp nhận',
  2: 'Đang xử lý',
  3: 'Hoàn thành',
  4: 'Đã hủy',
};

export const TICKET_STATUS_COLORS: Record<number, string> = {
  0: 'bg-blue-50 text-blue-700',
  1: 'bg-amber-50 text-amber-700',
  2: 'bg-orange-50 text-orange-700',
  3: 'bg-emerald-50 text-emerald-700',
  4: 'bg-slate-100 text-slate-600',
};

export const TICKET_CATEGORIES: string[] = [
  'Cơ sở vật chất',
  'An ninh trật tự',
  'Vệ sinh môi trường',
  'Tiếng ồn',
  'Khác',
];

export interface TicketAttachment {
  id: string;
  name: string;
  url: string;
  size: number;
  type: string;
  preview?: string;
}

export interface TicketTimelineEvent {
  status: number;
  note: string;
  person: string;
  date: string;
}

export interface AdminNote {
  id: string;
  content: string;
  author: string;
  authorId: string;
  createdAt: string;
}

export interface Ticket {
  id: string;
  code: string;
  category: string;
  title: string;
  content: string;
  location: string;
  status: number;
  images: TicketAttachment[];
  attachments: TicketAttachment[];
  statusHistory: TicketTimelineEvent[];
  adminNotes: AdminNote[];
  pinned?: boolean;
  residentId: string;
  residentName: string;
  residentApartment: string;
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
}

export interface CreateTicketRequest {
  category: string;
  title: string;
  content: string;
  location: string;
  images: File[];
  attachments?: File[];
}

export interface TicketListResponse {
  items: Ticket[];
  total: number;
  page: number;
  pageSize: number;
}

export const VALID_STATUS_TRANSITIONS: Record<number, number[]> = {
  0: [1],
  1: [2],
  2: [3],
  3: [],
  4: [],
};

export function canTransitionStatus(from: number, to: number): boolean {
  return VALID_STATUS_TRANSITIONS[from]?.includes(to) ?? false;
}

export function canCancelTicket(status: number): boolean {
  return status === 0;
}

export function getStatusLabel(status: number): string {
  return TICKET_STATUS_LABELS[status] || 'Không xác định';
}

export function getStatusColor(status: number): string {
  return TICKET_STATUS_COLORS[status] || 'bg-slate-100 text-slate-600';
}

export function formatDateTime(dateString: string): string {
  try {
    return new Date(dateString).toLocaleString('vi-VN', {
      day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
    });
  } catch {
    return dateString;
  }
}

export function formatDate(dateString: string): string {
  try {
    return new Date(dateString).toLocaleDateString('vi-VN');
  } catch {
    return dateString;
  }
}