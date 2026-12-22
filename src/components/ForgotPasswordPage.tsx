import { type FormEvent, useState } from 'react'
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  CheckCircle2,
  KeyRound,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { guiOtp, xacThucOtp, datLaiMatKhau } from '../services/api'

type Step = 'email' | 'otp' | 'newpassword' | 'success'

interface Props {
  onBackToLogin: () => void
}

export default function ForgotPasswordPage({ onBackToLogin }: Props) {
  const [step, setStep] = useState<Step>('email')

  // --- Bước 1: Nhập email ---
  const [email, setEmail] = useState('')
  const [emailLoading, setEmailLoading] = useState(false)
  const [emailError, setEmailError] = useState('')

  // --- Bước 2: Nhập OTP ---
  const [otp, setOtp] = useState('')
  const [otpLoading, setOtpLoading] = useState(false)
  const [otpError, setOtpError] = useState('')
  const [resetToken, setResetToken] = useState('')

  // --- Bước 3: Mật khẩu mới ---
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [pwLoading, setPwLoading] = useState(false)
  const [pwError, setPwError] = useState('')

  // Bước 1: Gửi OTP
  async function handleGuiOtp(e: FormEvent) {
    e.preventDefault()
    if (!email.trim()) { setEmailError('Vui lòng nhập email.'); return }
    setEmailLoading(true)
    setEmailError('')
    try {
      const result = await guiOtp(email.trim())
      if (result.success) {
        setStep('otp')
      } else {
        setEmailError(result.message ?? 'Không thể gửi OTP.')
      }
    } catch {
      setEmailError('Không thể kết nối tới server.')
    } finally {
      setEmailLoading(false)
    }
  }

  // Bước 2: Xác thực OTP
  async function handleXacThucOtp(e: FormEvent) {
    e.preventDefault()
    if (otp.length !== 6) { setOtpError('Mã OTP gồm 6 chữ số.'); return }
    setOtpLoading(true)
    setOtpError('')
    try {
      const result = await xacThucOtp(email, otp)
      if (result.success) {
        setResetToken(result.data.token)
        setStep('newpassword')
      } else {
        setOtpError(result.message ?? 'Mã OTP không đúng.')
      }
    } catch {
      setOtpError('Không thể kết nối tới server.')
    } finally {
      setOtpLoading(false)
    }
  }

  // Bước 3: Đặt lại mật khẩu
  async function handleDatLaiMatKhau(e: FormEvent) {
    e.preventDefault()
    if (newPassword.length < 8) { setPwError('Mật khẩu phải có ít nhất 8 ký tự.'); return }
    if (newPassword !== confirmPassword) { setPwError('Mật khẩu xác nhận không khớp.'); return }
    setPwLoading(true)
    setPwError('')
    try {
      const result = await datLaiMatKhau(resetToken, newPassword)
      if (result.success) {
        setStep('success')
      } else {
        setPwError(result.message ?? 'Không thể đổi mật khẩu.')
      }
    } catch {
      setPwError('Không thể kết nối tới server.')
    } finally {
      setPwLoading(false)
    }
  }

  // Gửi lại OTP
  async function handleGuiLaiOtp() {
    setOtpError('')
    setOtp('')
    try {
      await guiOtp(email)
    } catch { /* ignore */ }
  }

  return (
    <main className="min-h-screen bg-[#f4f7fb] text-slate-950 lg:grid lg:grid-cols-[minmax(420px,1fr)_minmax(520px,0.9fr)]">
      {/* Panel trái - giống trang đăng nhập */}
      <section className="relative hidden min-h-screen overflow-hidden bg-[#102b52] lg:block">
        <img src="/skyline-residence.png" alt="Skyline Residence" className="absolute inset-0 size-full object-cover opacity-85" />
        <div className="absolute inset-0 bg-gradient-to-br from-[#09244a]/95 via-[#0e315c]/55 to-[#103d72]/70" />
        <div className="relative flex min-h-screen flex-col justify-between p-12 xl:p-16">
          <div className="flex items-center gap-3 text-white">
            <div className="flex size-11 items-center justify-center rounded-xl bg-white/12 ring-1 ring-white/25 backdrop-blur-sm"><Building2 className="size-5" /></div>
            <div><p className="text-[15px] font-semibold tracking-wide">Skyline Residence</p><p className="text-[10px] uppercase tracking-[0.24em] text-blue-100/75">Digital community</p></div>
          </div>
          <div className="max-w-xl pb-4 text-white">
            <div className="mb-5 flex items-center gap-2 text-xs font-medium uppercase tracking-[0.24em] text-blue-100"><Sparkles className="size-4" /> Sống tiện nghi · Kết nối bền vững</div>
            <h1 className="max-w-lg text-4xl font-semibold leading-[1.12] tracking-[-0.04em] xl:text-5xl">Nền tảng số hóa quản lý tòa nhà và kết nối cộng đồng cư dân</h1>
          </div>
          <div className="flex items-center gap-3 text-xs text-blue-100/70"><ShieldCheck className="size-4" /> Không gian số riêng tư và an toàn cho cư dân</div>
        </div>
      </section>

      {/* Panel phải - nội dung thay đổi theo bước */}
      <section className="flex min-h-screen items-center justify-center px-5 py-10 sm:px-8 lg:px-12">
        <div className="w-full max-w-[430px]">

          {/* Bước 1: Nhập email */}
          {step === 'email' && (
            <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[0_18px_55px_rgba(30,64,114,0.09)] sm:p-9">
              <button onClick={onBackToLogin} className="mb-6 flex items-center gap-2 text-sm text-slate-500 hover:text-slate-800 transition">
                <ArrowLeft className="size-4" /> Quay lại đăng nhập
              </button>
              <h2 className="text-2xl font-semibold tracking-[-0.03em]">Quên mật khẩu?</h2>
              <p className="mt-2 mb-7 text-sm text-slate-500">Nhập email đăng ký, chúng tôi sẽ gửi mã OTP để xác thực.</p>

              {emailError && (
                <div className="mb-5 flex gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  <AlertCircle className="mt-0.5 size-4 shrink-0" /><span>{emailError}</span>
                </div>
              )}

              <form onSubmit={handleGuiOtp} className="flex flex-col gap-5">
                <div>
                  <label htmlFor="forgot-email" className="mb-2 block text-sm font-medium text-slate-700">Email</label>
                  <div className="flex h-12 items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 transition focus-within:border-blue-500 focus-within:bg-white focus-within:ring-4 focus-within:ring-blue-500/10">
                    <Mail className="size-[18px] text-slate-400" />
                    <input id="forgot-email" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="Nhập email của bạn" className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-slate-400" />
                  </div>
                </div>
                <button type="submit" disabled={emailLoading} className="flex h-12 items-center justify-center gap-2 rounded-xl bg-blue-600 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:bg-blue-300">
                  {emailLoading ? <><span className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />Đang gửi...</> : <><Mail className="size-4" />Gửi mã OTP</>}
                </button>
              </form>
            </div>
          )}

          {/* Bước 2: Nhập OTP */}
          {step === 'otp' && (
            <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[0_18px_55px_rgba(30,64,114,0.09)] sm:p-9">
              <button onClick={() => setStep('email')} className="mb-6 flex items-center gap-2 text-sm text-slate-500 hover:text-slate-800 transition">
                <ArrowLeft className="size-4" /> Quay lại
              </button>
              <h2 className="text-2xl font-semibold tracking-[-0.03em]">Nhập mã OTP</h2>
              <p className="mt-2 mb-1 text-sm text-slate-500">Mã 6 chữ số đã được gửi đến</p>
              <p className="mb-7 text-sm font-semibold text-blue-600">{email}</p>

              {otpError && (
                <div className="mb-5 flex gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  <AlertCircle className="mt-0.5 size-4 shrink-0" /><span>{otpError}</span>
                </div>
              )}

              <form onSubmit={handleXacThucOtp} className="flex flex-col gap-5">
                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">Mã OTP</label>
                  <div className="flex justify-between gap-2">
                    {Array.from({ length: 6 }).map((_, index) => (
                      <input
                        key={index}
                        id={`otp-input-${index}`}
                        type="text"
                        inputMode="numeric"
                        maxLength={1}
                        value={otp[index] || ''}
                        onChange={(e) => {
                          const val = e.target.value.replace(/\D/g, '')
                          if (!val && e.target.value !== '') return // block non-numeric

                          const char = val.slice(-1)
                          const newOtpArray = Array.from({ length: 6 }, (_, i) => otp[i] || '')
                          newOtpArray[index] = char
                          setOtp(newOtpArray.join(''))

                          if (char && index < 5) {
                            document.getElementById(`otp-input-${index + 1}`)?.focus()
                          }
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Backspace' && !otp[index] && index > 0) {
                            document.getElementById(`otp-input-${index - 1}`)?.focus()
                          }
                        }}
                        onPaste={(e) => {
                          e.preventDefault()
                          const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6)
                          if (pasted) {
                            setOtp(pasted)
                            const focusIndex = Math.min(pasted.length, 5)
                            document.getElementById(`otp-input-${focusIndex}`)?.focus()
                          }
                        }}
                        className="h-14 w-12 rounded-xl border border-slate-200 bg-slate-50/60 text-center text-xl font-bold outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10 sm:w-14"
                      />
                    ))}
                  </div>
                </div>
                <button type="submit" disabled={otpLoading} className="flex h-12 items-center justify-center gap-2 rounded-xl bg-blue-600 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:bg-blue-300">
                  {otpLoading ? <><span className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />Đang xác thực...</> : <><ShieldCheck className="size-4" />Xác thực OTP</>}
                </button>
                <button type="button" onClick={handleGuiLaiOtp} className="text-center text-sm text-slate-500 hover:text-blue-600 transition">
                  Chưa nhận được mã? <span className="font-semibold text-blue-600">Gửi lại</span>
                </button>
              </form>
            </div>
          )}

          {/* Bước 3: Đặt mật khẩu mới */}
          {step === 'newpassword' && (
            <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[0_18px_55px_rgba(30,64,114,0.09)] sm:p-9">
              <h2 className="text-2xl font-semibold tracking-[-0.03em] mb-2">Đặt mật khẩu mới</h2>
              <p className="mb-7 text-sm text-slate-500">Mật khẩu phải có ít nhất 8 ký tự.</p>

              {pwError && (
                <div className="mb-5 flex gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  <AlertCircle className="mt-0.5 size-4 shrink-0" /><span>{pwError}</span>
                </div>
              )}

              <form onSubmit={handleDatLaiMatKhau} className="flex flex-col gap-5">
                <div>
                  <label htmlFor="new-password" className="mb-2 block text-sm font-medium text-slate-700">Mật khẩu mới</label>
                  <div className="flex h-12 items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 transition focus-within:border-blue-500 focus-within:bg-white focus-within:ring-4 focus-within:ring-blue-500/10">
                    <Lock className="size-[18px] text-slate-400" />
                    <input id="new-password" type="password" value={newPassword} onChange={e => setNewPassword(e.target.value)} placeholder="Tối thiểu 8 ký tự" className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-slate-400" />
                  </div>
                </div>
                <div>
                  <label htmlFor="confirm-password" className="mb-2 block text-sm font-medium text-slate-700">Xác nhận mật khẩu</label>
                  <div className="flex h-12 items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 transition focus-within:border-blue-500 focus-within:bg-white focus-within:ring-4 focus-within:ring-blue-500/10">
                    <Lock className="size-[18px] text-slate-400" />
                    <input id="confirm-password" type="password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} placeholder="Nhập lại mật khẩu" className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-slate-400" />
                  </div>
                </div>
                <button type="submit" disabled={pwLoading} className="flex h-12 items-center justify-center gap-2 rounded-xl bg-blue-600 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:bg-blue-300">
                  {pwLoading ? <><span className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />Đang lưu...</> : <><KeyRound className="size-4" />Đặt lại mật khẩu</>}
                </button>
              </form>
            </div>
          )}

          {/* Bước 4: Thành công */}
          {step === 'success' && (
            <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[0_18px_55px_rgba(30,64,114,0.09)] sm:p-9 text-center">
              <div className="mx-auto mb-5 flex size-16 items-center justify-center rounded-full bg-green-100">
                <CheckCircle2 className="size-8 text-green-600" />
              </div>
              <h2 className="text-2xl font-semibold tracking-[-0.03em] mb-2">Đổi mật khẩu thành công!</h2>
              <p className="text-sm text-slate-500 mb-7">Bạn có thể đăng nhập bằng mật khẩu mới ngay bây giờ.</p>
              <button onClick={onBackToLogin} className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 text-sm font-semibold text-white transition hover:bg-blue-700">
                <KeyRound className="size-4" /> Quay lại đăng nhập
              </button>
            </div>
          )}

        </div>
      </section>
    </main>
  )
}
