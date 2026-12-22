import { useEffect } from 'react'
import { notify } from '../utils/alert'

export type ToastType = 'success' | 'error'

export interface ToastData {
  message: string
  type: ToastType
}

interface ToastProps {
  toast: ToastData | null
  onClose: () => void
}

// Tránh hiện lại cùng một thông báo khi component bị mount lại (vd: App đổi trang)
let lastShown: ToastData | null = null

/**
 * Giữ nguyên props cũ (toast, onClose) nên các màn hình đang dùng <Toast ... /> không phải sửa.
 * Bên trong dùng SweetAlert2 (Swal.fire) thay cho toast tự vẽ.
 */
export default function Toast({ toast, onClose }: ToastProps) {
  useEffect(() => {
    if (!toast || toast === lastShown) return
    lastShown = toast
    notify(toast.message, toast.type).then(() => {
      if (lastShown === toast) onClose()
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [toast])

  return null
}