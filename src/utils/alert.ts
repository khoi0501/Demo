// Tiện ích dùng SweetAlert2 (nạp qua CDN jsDelivr trong index.html, gọi bằng Swal.fire())

/* eslint-disable @typescript-eslint/no-explicit-any */
declare const Swal: {
  fire: (options: any) => Promise<any>
  close: () => void
}

const MAU = {
  xanh: '#2563eb',
  do: '#dc2626',
  xam: '#64748b',
}

const coSwal = () => typeof Swal !== 'undefined'

/** Escape để chèn dữ liệu người dùng vào html của Swal an toàn */
export function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

export interface ConfirmOptions {
  title: string
  /** Nội dung html (nhớ escapeHtml dữ liệu động) */
  html?: string
  confirmText?: string
  cancelText?: string
  icon?: 'warning' | 'question' | 'info' | 'error' | 'success'
  /** true = nút xác nhận màu đỏ (xóa, hủy...) */
  danger?: boolean
}

/** Hộp thoại hỏi xác nhận. Trả về true nếu người dùng bấm nút xác nhận. */
export async function confirmDialog(options: ConfirmOptions): Promise<boolean> {
  if (!coSwal()) {
    return window.confirm(options.title)
  }
  const result = await Swal.fire({
    title: options.title,
    html: options.html,
    icon: options.icon ?? (options.danger ? 'warning' : 'question'),
    showCancelButton: true,
    confirmButtonText: options.confirmText ?? 'Xác nhận',
    cancelButtonText: options.cancelText ?? 'Hủy',
    confirmButtonColor: options.danger ? MAU.do : MAU.xanh,
    cancelButtonColor: MAU.xam,
    reverseButtons: true,
    focusCancel: !!options.danger,
  })
  return !!result.isConfirmed
}

/** Hỏi xác nhận xóa. Ví dụ: await confirmDelete('căn hộ A101') */
export function confirmDelete(tenDoiTuong?: string, ghiChu?: string): Promise<boolean> {
  const dong1 = tenDoiTuong
    ? `Bạn có chắc muốn xóa <b>${escapeHtml(tenDoiTuong)}</b>?`
    : 'Bạn có chắc muốn xóa mục này?'
  const dong2 = ghiChu ? escapeHtml(ghiChu) : 'Hành động này không thể hoàn tác.'
  return confirmDialog({
    title: 'Xác nhận xóa?',
    html: `${dong1}<br/>${dong2}`,
    confirmText: 'Xóa',
    icon: 'warning',
    danger: true,
  })
}

/** Thông báo thành công, tự đóng sau ~2 giây */
export function showSuccess(message: string) {
  if (!coSwal()) return Promise.resolve()
  return Swal.fire({
    icon: 'success',
    title: message,
    timer: 2000,
    timerProgressBar: true,
    showConfirmButton: false,
  })
}

/** Thông báo lỗi, người dùng bấm Đóng (hoặc tự đóng sau ~5 giây) */
export function showError(message: string) {
  if (!coSwal()) {
    window.alert(message)
    return Promise.resolve()
  }
  return Swal.fire({
    icon: 'error',
    title: 'Có lỗi xảy ra',
    text: message,
    confirmButtonText: 'Đóng',
    confirmButtonColor: MAU.xanh,
    timer: 5000,
    timerProgressBar: true,
  })
}

export function notify(message: string, type: 'success' | 'error') {
  return type === 'success' ? showSuccess(message) : showError(message)
}

/** Đóng popup Swal đang mở (nếu có) */
export function closeAlert() {
  if (coSwal()) Swal.close()
}