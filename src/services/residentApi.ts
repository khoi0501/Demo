import { ticketService } from './ticketService';
import { TICKET_CATEGORIES } from '../types/ticket';
import type { TicketStatusFilter } from '../types/ticket';

export { residentApi } from '../data/mockResidentData';

export async function fetchMyTickets(
  statusFilter: TicketStatusFilter = 'all',
  page = 1,
  pageSize = 50
) {
  return ticketService.getMyTicketsFiltered(statusFilter, page, pageSize);
}

export async function createTicketApi(data: {
  category: string;
  title: string;
  content: string;
  location: string;
  images: File[];
  attachments?: File[];
}) {
  return ticketService.createTicket(data);
}

export async function fetchTicketDetail(id: string) {
  return ticketService.getTicketDetail(id);
}

export async function cancelTicketApi(id: string) {
  return ticketService.cancelTicket(id);
}

export async function fetchTicketCategories() {
  try {
    const data = await ticketService.getCategories();
    if (data.length) return { success: true as const, data };
  } catch {
    // Lỗi mạng/API: dùng danh sách mặc định
  }
  return { success: true as const, data: TICKET_CATEGORIES };
}