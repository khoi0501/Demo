/**
 * Ticket Service - Quản lý phản ánh/hỗ trợ.
 * Gọi API thật tới backend (/api/phananh), dữ liệu lưu trong SQL Server.
 * Giữ nguyên chữ ký các hàm cũ để ResidentPortal không phải sửa.
 */
import { API_BASE_URL } from './api';

export type TicketStatus = 0 | 1 | 2 | 3 | 4;

export interface TicketAttachment {
  id: string;
  name: string;
  url: string;
  size: number;
  type: string;
}

export interface TicketStatusEvent {
  status: TicketStatus;
  note: string;
  person: string;
  date: string;
}

export interface TicketAdminNote {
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
  status: TicketStatus;
  images: TicketAttachment[];
  attachments: TicketAttachment[];
  statusHistory: TicketStatusEvent[];
  adminNotes: TicketAdminNote[];
  pinned?: boolean;
  residentId: string;
  residentName: string;
  residentApartment: string;
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
}

export interface CreateTicketInput {
  category: string;
  title: string;
  content: string;
  location: string;
  images: File[];
  attachments?: File[];
}

const STATUS_LABELS: Record<TicketStatus, string> = {
  0: 'Mới',
  1: 'Tiếp nhận',
  2: 'Đang xử lý',
  3: 'Hoàn thành',
  4: 'Đã hủy',
};

function getStatusLabel(status: TicketStatus): string {
  return STATUS_LABELS[status] ?? 'Không rõ';
}

// ---------- Helper gọi API ----------

function authHeader(): Record<string, string> {
  return { Authorization: `Bearer ${localStorage.getItem('token')}` };
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const isFormData = options.body instanceof FormData;
  const headers: Record<string, string> = {
    ...authHeader(),
    // FormData: để trình duyệt tự set Content-Type (có boundary)
    ...(isFormData || !options.body ? {} : { 'Content-Type': 'application/json' }),
  };

  const res = await fetch(`${API_BASE_URL}${path}`, { ...options, headers });
  const body = await res.json().catch(() => null);

  if (!res.ok) {
    throw new Error(body?.message || body?.title || `Lỗi máy chủ (HTTP ${res.status})`);
  }
  return body as T;
}

function errMsg(e: unknown, fallback: string): string {
  return e instanceof Error && e.message ? e.message : fallback;
}

type ListResponse = { items: Ticket[]; total: number; page: number; pageSize: number };

export const ticketService = {
  // ===== Dùng chung =====
  async getCategories(): Promise<string[]> {
    const res = await request<{ success: boolean; data: string[] }>('/api/phananh/loai');
    return res.data ?? [];
  },

  // ===== Cư dân =====
  async getMyTicketsFiltered(
    statusFilter: 'all' | 'active' | 'done' = 'all',
    page = 1,
    pageSize = 50
  ): Promise<{ items: Ticket[]; total: number }> {
    const params = new URLSearchParams({
      status: statusFilter,
      pageNumber: String(page),
      pageSize: String(pageSize),
    });
    const res = await request<ListResponse>(`/api/phananh/cua-toi?${params.toString()}`);
    return { items: res.items, total: res.total };
  },

  async getMyTickets(): Promise<{ success: true; data: Ticket[] }> {
    const { items } = await this.getMyTicketsFiltered('all', 1, 100);
    return { success: true, data: items };
  },

  async getTicketDetail(id: string): Promise<Ticket> {
    const res = await request<{ success: boolean; data: Ticket }>(`/api/phananh/cua-toi/${id}`);
    return res.data;
  },

  async createTicket(
    data: CreateTicketInput
  ): Promise<{ success: true; data: Ticket } | { success: false; message: string }> {
    try {
      const fd = new FormData();
      fd.append('category', data.category);
      fd.append('title', data.title.trim());
      fd.append('content', data.content.trim());
      fd.append('location', data.location.trim());
      data.images.forEach(f => fd.append('images', f));
      (data.attachments ?? []).forEach(f => fd.append('attachments', f));

      const res = await request<{ success: boolean; data: Ticket }>('/api/phananh', {
        method: 'POST',
        body: fd,
      });
      return { success: true, data: res.data };
    } catch (e) {
      return { success: false, message: errMsg(e, 'Tạo phản ánh thất bại') };
    }
  },

  async cancelTicket(id: string): Promise<{ success: true } | { success: false; message: string }> {
    try {
      await request(`/api/phananh/${id}/huy`, { method: 'POST' });
      return { success: true };
    } catch (e) {
      return { success: false, message: errMsg(e, 'Hủy phản ánh thất bại') };
    }
  },

  // ===== Admin =====
  async getAllTicketsFiltered(
    page = 1,
    pageSize = 10,
    filters: { keyword?: string; status?: TicketStatus; category?: string; dateFrom?: string; dateTo?: string } = {}
  ): Promise<ListResponse> {
    const params = new URLSearchParams({ pageNumber: String(page), pageSize: String(pageSize) });
    if (filters.keyword) params.append('keyword', filters.keyword);
    if (filters.status !== undefined) params.append('status', String(filters.status));
    if (filters.category) params.append('category', filters.category);
    if (filters.dateFrom) params.append('dateFrom', filters.dateFrom);
    if (filters.dateTo) params.append('dateTo', filters.dateTo);
    return request<ListResponse>(`/api/phananh/quan-tri?${params.toString()}`);
  },

  async getTicketDetailAdmin(id: string): Promise<Ticket> {
    const res = await request<{ success: boolean; data: Ticket }>(`/api/phananh/quan-tri/${id}`);
    return res.data;
  },

  async updateTicketStatus(
    id: string,
    data: { status: TicketStatus; note?: string }
  ): Promise<{ success: true; data: Ticket } | { success: false; message: string }> {
    try {
      const res = await request<{ success: boolean; data: Ticket }>(`/api/phananh/quan-tri/${id}/trang-thai`, {
        method: 'POST',
        body: JSON.stringify({ status: data.status, note: data.note ?? '' }),
      });
      return { success: true, data: res.data };
    } catch (e) {
      return { success: false, message: errMsg(e, 'Cập nhật trạng thái thất bại') };
    }
  },

  async addAdminNote(
    ticketId: string,
    content: string
  ): Promise<{ success: true; data: TicketAdminNote } | { success: false; message: string }> {
    try {
      const res = await request<{ success: boolean; data: TicketAdminNote }>(`/api/phananh/quan-tri/${ticketId}/ghi-chu`, {
        method: 'POST',
        body: JSON.stringify({ content }),
      });
      return { success: true, data: res.data };
    } catch (e) {
      return { success: false, message: errMsg(e, 'Thêm ghi chú thất bại') };
    }
  },

  async deleteTicket(id: string): Promise<{ success: true } | { success: false; message: string }> {
    try {
      await request(`/api/phananh/quan-tri/${id}`, { method: 'DELETE' });
      return { success: true };
    } catch (e) {
      return { success: false, message: errMsg(e, 'Xóa phản ánh thất bại') };
    }
  },

  async togglePin(id: string): Promise<{ success: true; data: Ticket } | { success: false; message: string }> {
    try {
      const res = await request<{ success: boolean; data: Ticket }>(`/api/phananh/quan-tri/${id}/ghim`, {
        method: 'POST',
      });
      return { success: true, data: res.data };
    } catch (e) {
      return { success: false, message: errMsg(e, 'Ghim phản ánh thất bại') };
    }
  },

  getStatusLabel,
};

export default ticketService;