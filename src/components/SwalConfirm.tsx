import { useEffect, useRef } from 'react'
import { closeAlert, confirmDialog, type ConfirmOptions } from '../utils/alert'

interface SwalConfirmProps extends ConfirmOptions {
  /** true thì hiện hộp thoại SweetAlert2 */
  open: boolean
  onConfirm: () => void
  onCancel: () => void
}

/**
 * Thay thế các modal xác nhận tự viết bằng SweetAlert2.
 * Giữ nguyên state `open` như modal cũ: open=true -> hiện Swal.fire(), bấm Xác nhận -> onConfirm, Hủy -> onCancel.
 */
export default function SwalConfirm({ open, onConfirm, onCancel, ...options }: SwalConfirmProps) {
  const latest = useRef({ onConfirm, onCancel, options })

  useEffect(() => {
    latest.current = { onConfirm, onCancel, options }
  })

  useEffect(() => {
    if (!open) return
    let active = true
    let resolved = false

    confirmDialog(latest.current.options).then(ok => {
      resolved = true
      if (!active) return
      if (ok) latest.current.onConfirm()
      else latest.current.onCancel()
    })

    return () => {
      active = false
      // Chỉ đóng nếu hộp thoại xác nhận của chính mình còn đang mở
      if (!resolved) closeAlert()
    }
  }, [open])

  return null
}