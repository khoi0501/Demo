import { type FormEvent, useState } from 'react'
import {
  AlertCircle,
  Building2,
  Check,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { dangNhap } from '../services/api'
import { layEmailGhiNho, luuPhienDangNhap } from '../utils/phienDangNhap'

type ErrorType = 'none' | 'wrong-credentials' | 'locked' | 'disabled'

export default function LoginPage({ onLoginSuccess, onForgotPassword }: { onLoginSuccess?: () => void; onForgotPassword?: () => void }) {
  const [email, setEmail] = useState(() => layEmailGhiNho())
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [errorType, setErrorType] = useState<ErrorType>('none')
  const [errorMessage, setErrorMessage] = useState('')
  const [rememberMe, setRememberMe] = useState(() => !!layEmailGhiNho())
  const [touched, setTouched] = useState({ email: false, password: false })

  const emailError = touched.email && !email.trim()
  const passwordError = touched.password && !password
  const isLocked = errorType === 'locked' || errorType === 'disabled'

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setTouched({ email: true, password: true })
    if (!email.trim() || !password) return

    setIsLoading(true)
    setErrorType('none')
    setErrorMessage('')

    try {
      // Gọi API đăng nhập thật
      const result = await dangNhap(email.trim(), password, rememberMe)

      if (result.success) {
        // Lưu thông tin đăng nhập (có ghi nhớ hay chỉ trong phiên trình duyệt)
        luuPhienDangNhap(result.data, email.trim(), rememberMe)
        if (onLoginSuccess) onLoginSuccess()
      } else {
        // Xử lý lỗi từ backend
        setErrorMessage(result.message ?? 'Đăng nhập thất bại.')
        if (result.message?.includes('khóa')) {
          setErrorType('locked')
        } else if (result.message?.includes('vô hiệu hóa')) {
          setErrorType('disabled')
        } else {
          setErrorType('wrong-credentials')
        }
      }
    } catch {
      setErrorMessage('Không thể kết nối tới server. Vui lòng kiểm tra lại.')
      setErrorType('wrong-credentials')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <main className="min-h-screen bg-[#f4f7fb] text-slate-950 lg:grid lg:grid-cols-[minmax(420px,1fr)_minmax(520px,0.9fr)]">
      <section className="relative hidden min-h-screen overflow-hidden bg-[#102b52] lg:block" aria-label="Giới thiệu Skyline Residence">
        <img src="/skyline-residence.png" alt="Khu căn hộ Skyline Residence lúc chạng vạng" className="absolute inset-0 size-full object-cover opacity-85" />
        <div className="absolute inset-0 bg-gradient-to-br from-[#09244a]/95 via-[#0e315c]/55 to-[#103d72]/70" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(101,171,255,0.22),transparent_32%)]" />
        <div className="relative flex min-h-screen flex-col justify-between p-12 xl:p-16">
          <div className="flex items-center gap-3 text-white">
            <div className="flex size-11 items-center justify-center rounded-xl bg-white/12 ring-1 ring-white/25 backdrop-blur-sm"><Building2 className="size-5" /></div>
            <div><p className="text-[15px] font-semibold tracking-wide">Skyline Residence</p><p className="text-[10px] uppercase tracking-[0.24em] text-blue-100/75">Digital community</p></div>
          </div>
          <div className="max-w-xl pb-4 text-white">
            <div className="mb-5 flex items-center gap-2 text-xs font-medium uppercase tracking-[0.24em] text-blue-100"><Sparkles className="size-4" /> Sống tiện nghi · Kết nối bền vững</div>
            <h1 className="max-w-lg text-4xl font-semibold leading-[1.12] tracking-[-0.04em] xl:text-5xl">Nền tảng số hóa quản lý tòa nhà và kết nối cộng đồng cư dân</h1>
            <p className="mt-6 max-w-md text-sm leading-7 text-blue-50/75">Mọi tiện ích, thông tin và kết nối trong tầm tay — dành riêng cho cộng đồng Skyline.</p>
          </div>
          <div className="flex items-center gap-3 text-xs text-blue-100/70"><ShieldCheck className="size-4" /> Không gian số riêng tư và an toàn cho cư dân</div>
        </div>
      </section>

      <section className="flex min-h-screen items-center justify-center px-5 py-10 sm:px-8 lg:px-12">
        <div className="w-full max-w-[430px]">
          <div className="mb-7 flex items-center gap-3 lg:hidden"><div className="flex size-10 items-center justify-center rounded-xl bg-blue-600 text-white"><Building2 className="size-5" /></div><span className="font-semibold tracking-tight">Skyline Residence</span></div>
          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[0_18px_55px_rgba(30,64,114,0.09)] sm:p-9">
            <div className="mb-8">
              <div className="mb-6 hidden items-center gap-3 lg:flex">
                <div className="flex size-10 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm shadow-blue-200"><Building2 className="size-5" /></div>
                <div><p className="font-semibold tracking-tight">Skyline Residence</p><p className="text-[11px] uppercase tracking-[0.18em] text-slate-400">Resident portal</p></div>
              </div>
              <h2 className="text-2xl font-semibold tracking-[-0.03em]">Đăng nhập</h2>
              <p className="mt-2 text-sm text-slate-500">Chào mừng bạn trở lại với Skyline Residence.</p>
            </div>

            {/* Hiển thị thông báo lỗi từ API */}
            {errorType !== 'none' && (
              <div role="alert" className={`mb-6 flex gap-3 rounded-xl border px-4 py-3 text-sm leading-5 ${errorType === 'locked' ? 'border-amber-200 bg-amber-50 text-amber-800' : 'border-red-200 bg-red-50 text-red-700'}`}>
                <AlertCircle className="mt-0.5 size-4 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
              <div>
                <label htmlFor="email" className="mb-2 block text-sm font-medium text-slate-700">Email</label>
                <div className={`flex h-12 items-center gap-3 rounded-xl border bg-slate-50/60 px-3.5 transition focus-within:border-blue-500 focus-within:bg-white focus-within:ring-4 focus-within:ring-blue-500/10 ${emailError ? 'border-red-300' : 'border-slate-200'}`}>
                  <Mail className="size-[18px] text-slate-400" />
                  <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} onBlur={() => setTouched(s => ({ ...s, email: true }))} placeholder="Nhập email của bạn" className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-slate-400" />
                </div>
                {emailError && <p className="mt-1.5 text-xs text-red-600">Vui lòng nhập email.</p>}
              </div>

              <div>
                <label htmlFor="password" className="mb-2 block text-sm font-medium text-slate-700">Mật khẩu</label>
                <div className={`flex h-12 items-center gap-3 rounded-xl border bg-slate-50/60 px-3.5 transition focus-within:border-blue-500 focus-within:bg-white focus-within:ring-4 focus-within:ring-blue-500/10 ${passwordError ? 'border-red-300' : 'border-slate-200'}`}>
                  <Lock className="size-[18px] text-slate-400" />
                  <input id="password" type={showPassword ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} onBlur={() => setTouched(s => ({ ...s, password: true }))} placeholder="Nhập mật khẩu" className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-slate-400" />
                  <button type="button" onClick={() => setShowPassword(v => !v)} aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'} className="rounded-md p-1 text-slate-400 transition hover:text-slate-700">
                    {showPassword ? <EyeOff className="size-[18px]" /> : <Eye className="size-[18px]" />}
                  </button>
                </div>
                {passwordError && <p className="mt-1.5 text-xs text-red-600">Vui lòng nhập mật khẩu.</p>}
              </div>

              <div className="flex items-center justify-between gap-3 text-sm">
                <label className="flex cursor-pointer items-center gap-2 text-slate-600">
                  <button type="button" role="checkbox" aria-checked={rememberMe} onClick={() => setRememberMe(c => !c)} className={`flex size-4 items-center justify-center rounded border transition ${rememberMe ? 'border-blue-600 bg-blue-600 text-white' : 'border-slate-300 bg-white'}`}>
                    {rememberMe && <Check className="size-3" />}
                  </button>
                  Ghi nhớ đăng nhập
                </label>
                <button type="button" onClick={onForgotPassword} className="font-medium text-blue-600 hover:text-blue-700">Quên mật khẩu?</button>
              </div>

              <button type="submit" disabled={isLoading || isLocked} className="mt-1 flex h-12 items-center justify-center gap-2 rounded-xl bg-blue-600 text-sm font-semibold text-white shadow-sm shadow-blue-200 transition hover:bg-blue-700 focus:outline-none focus:ring-4 focus:ring-blue-500/20 disabled:cursor-not-allowed disabled:bg-blue-300">
                {isLoading
                  ? <><span className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />Đang đăng nhập...</>
                  : 'Đăng nhập'
                }
              </button>
            </form>
          </div>
          <p className="mt-6 text-center text-xs leading-5 text-slate-400">Hệ thống nội bộ dành cho cư dân và Ban quản lý tòa nhà</p>
        </div>
      </section>
    </main>
  )
}