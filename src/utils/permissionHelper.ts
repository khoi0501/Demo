/**
 * Helper kiểm tra quyền hành động (Action-based permissions)
 * Tương tự hàm can() trong reference project quanlycuahangdogiadung1
 */

export function getStoredPermissions(): string[] {
  try {
    const raw = localStorage.getItem('permissions')
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function isUserAdmin(): boolean {
  return localStorage.getItem('isAdmin') === 'true'
}

/**
 * Kiểm tra xem tài khoản hiện tại có quyền thực hiện hành động này hay không
 * @param actionCode Mã hành động, ví dụ 'PHUONG_TIEN.DUYET_DON', 'CAN_HO.XEM'
 */
export function can(actionCode: string): boolean {
  const permissions = getStoredPermissions()
  if (permissions.includes('*')) return true
  return permissions.includes(actionCode)
}

/**
 * Kiểm tra xem tài khoản có ít nhất 1 trong các quyền này không
 */
export function canAny(actionCodes: string[]): boolean {
  const permissions = getStoredPermissions()
  if (permissions.includes('*')) return true
  return actionCodes.some(code => permissions.includes(code))
}

/**
 * Kiểm tra xem tài khoản có tất cả các quyền này không
 */
export function canAll(actionCodes: string[]): boolean {
  const permissions = getStoredPermissions()
  if (permissions.includes('*')) return true
  return actionCodes.every(code => permissions.includes(code))
}

/**
 * Kiểm tra tài khoản có bất kỳ quyền nào thuộc phân hệ này không
 * @param moduleCode Mã phân hệ, ví dụ 'CAN_HO', 'PHUONG_TIEN'
 */
export function canAccessModule(moduleCode: string): boolean {
  const permissions = getStoredPermissions()
  if (permissions.includes('*')) return true
  const prefix = moduleCode.toUpperCase() + '.'
  return permissions.some(code => code.startsWith(prefix))
}

/**
 * React hook tiện lợi để sử dụng trong components
 */
export function usePermission() {
  const isAdmin = isUserAdmin()
  const permissions = getStoredPermissions()

  return {
    isAdmin,
    permissions,
    can: (code: string) => permissions.includes('*') || permissions.includes(code),
    canAny: (codes: string[]) => permissions.includes('*') || codes.some(c => permissions.includes(c)),
    canAll: (codes: string[]) => permissions.includes('*') || codes.every(c => permissions.includes(c)),
    canAccessModule: (moduleCode: string) => permissions.includes('*') || permissions.some(c => c.startsWith(moduleCode.toUpperCase() + '.'))
  }
}
