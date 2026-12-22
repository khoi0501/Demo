import { lazy, Suspense, useState } from 'react'
import Toast, { type ToastData } from './components/Toast'
import { xoaPhienNeuHetHan, laNhanVienHoacAdmin } from './utils/phienDangNhap'

const AdminDashboard = lazy(() => import('./components/AdminDashboard'))
const ResidentPortal = lazy(() => import('./components/resident/ResidentPortal'))
const ForgotPasswordPage = lazy(() => import('./components/ForgotPasswordPage'))
const LoginPage = lazy(() => import('./components/LoginPage'))

function PageFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#fff8f4]">
      <div className="size-9 animate-spin rounded-full border-4 border-orange-500 border-t-transparent" />
    </div>
  )
}

// Đăng nhập không "Ghi nhớ" thì mở lại trình duyệt phải đăng nhập lại
xoaPhienNeuHetHan()

type Page = 'login' | 'forgot-password' | 'dashboard' | 'resident'

function App() {
  const [page, setPage] = useState<Page>(() => {
    return localStorage.getItem('token') ? 'dashboard' : 'resident'
  })
  const [toast, setToast] = useState<ToastData | null>(null)

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type })
    setTimeout(() => setToast(null), 3000)
  }

  if (page === 'forgot-password') {
    return (
      <Suspense fallback={<PageFallback />}>
        <ForgotPasswordPage onBackToLogin={() => setPage('login')} />
      </Suspense>
    )
  }

  if (page === 'dashboard') {
    if (!localStorage.getItem('token')) {
      return (
        <Suspense fallback={<PageFallback />}>
          <LoginPage
            onLoginSuccess={() => setPage('dashboard')}
            onForgotPassword={() => setPage('forgot-password')}
          />
        </Suspense>
      )
    }

    // Kiểm tra tài khoản có thuộc bộ phận Quản lý/Vận hành (Admin hoặc Ban Quản Lý) hay là Cư dân
    const isStaffOrAdmin = laNhanVienHoacAdmin()

    if (isStaffOrAdmin) {
      return (
        <>
          <Suspense fallback={<PageFallback />}>
            <AdminDashboard
              onLogout={() => {
                localStorage.removeItem('token')
                localStorage.removeItem('hoVaTen')
                localStorage.removeItem('anhDaiDien')
                localStorage.removeItem('isAdmin')
                localStorage.removeItem('idPhanLoaiNguoiDung')
                localStorage.removeItem('tenPhanLoai')
                localStorage.removeItem('permissions')
                setPage('login')
                showToast('Đã đăng xuất thành công', 'success')
              }}
            />
          </Suspense>
          <Toast toast={toast} onClose={() => setToast(null)} />
        </>
      )
    }

    // Cổng cư dân
    return (
      <>
        <Suspense fallback={<PageFallback />}>
          <ResidentPortal onLoginClick={() => setPage('login')} />
        </Suspense>
        <Toast toast={toast} onClose={() => setToast(null)} />
      </>
    )
  }

  if (page === 'resident') {
    // Cổng cư dân: cho phép truy cập công khai
    return (
      <>
        <Suspense fallback={<PageFallback />}>
          <ResidentPortal onLoginClick={() => setPage('login')} />
        </Suspense>
        <Toast toast={toast} onClose={() => setToast(null)} />
      </>
    )
  }

  return (
    <>
      <Suspense fallback={<PageFallback />}>
        <LoginPage
          onLoginSuccess={() => {
            showToast('Đăng nhập thành công! Chào mừng trở lại', 'success')
            setPage('dashboard')
          }}
          onForgotPassword={() => setPage('forgot-password')}
        />
      </Suspense>
      <Toast toast={toast} onClose={() => setToast(null)} />
    </>
  )
}

export default App