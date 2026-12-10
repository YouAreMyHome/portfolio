import React, { useState } from 'react'
import { Lock, Mail, KeyRound, Sparkles, ArrowRight, X } from 'lucide-react'
import { supabase, isSupabaseConfigured } from '../../services/supabaseClient'
import useStore from '../../store/useStore'
import { useSounds } from '../../utils/useSounds'

export default function AdminLogin({ onLoginSuccess, onClose }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [passcode, setPasscode] = useState('')
  const [loginMode, setLoginMode] = useState('password')
  const [infoMessage, setInfoMessage] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const closeAdmin = useStore((state) => state.closeAdmin)
  const { playClick, playSuccess } = useSounds()

  const isConfigured = isSupabaseConfigured()
  const hasCustomPasscode = Boolean(import.meta.env.VITE_ADMIN_PASSCODE)
  const fallbackCode = import.meta.env.VITE_ADMIN_PASSCODE || 'admin123'

  const handleLogin = async (e) => {
    e.preventDefault()
    setError('')
    setInfoMessage('')
    setLoading(true)
    playClick()

    try {
      if (isConfigured && supabase) {
        if (loginMode === 'magic') {
          const { error: otpError } = await supabase.auth.signInWithOtp({
            email: email.trim(),
            options: {
              emailRedirectTo: `${window.location.origin}/admin`,
            },
          })
          if (otpError) {
            setError(otpError.message || 'Không thể gửi Magic Link')
            return
          }
          playSuccess()
          setInfoMessage('Đã gửi liên kết đăng nhập tới email của bạn. Vui lòng kiểm tra hộp thư.')
          return
        }

        const { data, error: authError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        })
        if (authError) {
          setError(authError.message || 'Email hoặc mật khẩu không đúng')
          return
        }
        playSuccess()
        onLoginSuccess(data.user)
      } else {
        // Fallback passcode login
        if (passcode.trim() === fallbackCode) {
          playSuccess()
          onLoginSuccess({ email: 'admin@portfolio.local', role: 'admin' })
        } else {
          setError(
            hasCustomPasscode
              ? 'Mã bảo mật không đúng'
              : 'Mã bảo mật không đúng (Mặc định: admin123)'
          )
        }
      }
    } catch (err) {
      setError(err.message || 'Đăng nhập thất bại')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="h-full w-full overflow-y-auto flex items-center justify-center p-4 sm:p-6 bg-slate-950 text-slate-100 font-sans">
      <div className="relative w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl shadow-indigo-950/60 overflow-hidden">
        {/* Nút đóng cửa sổ */}
        <button
          type="button"
          onClick={() => {
            playClick()
            if (onClose) onClose()
            else closeAdmin()
          }}
          aria-label="Đóng Admin Login"
          className="absolute top-5 right-5 p-2 text-slate-400 hover:text-white rounded-full hover:bg-slate-800 transition"
        >
          <X size={18} />
        </button>

        {/* Header */}
        <div className="flex flex-col items-center text-center mb-6">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-indigo-500 to-purple-600 flex items-center justify-center text-white shadow-xl shadow-indigo-500/30 mb-4">
            <Lock size={26} />
          </div>
          <h1 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
            Quản Trị Căn Phòng 3D
            <Sparkles size={16} className="text-amber-400" />
          </h1>
          <p className="text-[11px] font-mono text-sky-400/90 mt-1">
            Widow 11 Pro Max • Admin CMS
          </p>
          <p className="text-xs text-slate-400 mt-1">
            {isConfigured
              ? 'Đăng nhập qua tài khoản Supabase Quản trị viên'
              : 'Đang dùng chế độ Fallback Passcode'}
          </p>
        </div>

        {error && (
          <div className="mb-5 p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl text-rose-400 text-xs text-center font-medium">
            {error}
          </div>
        )}

        {infoMessage && (
          <div className="mb-5 p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-emerald-300 text-xs text-center font-medium">
            {infoMessage}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          {isConfigured ? (
            <>
              <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-800/80 rounded-xl border border-slate-700/60">
                <button
                  type="button"
                  onClick={() => {
                    setLoginMode('password')
                    setError('')
                    setInfoMessage('')
                  }}
                  className={`py-1.5 rounded-lg text-xs font-semibold transition ${
                    loginMode === 'password'
                      ? 'bg-indigo-600 text-white shadow'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Mật khẩu
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLoginMode('magic')
                    setError('')
                    setInfoMessage('')
                  }}
                  className={`py-1.5 rounded-lg text-xs font-semibold transition ${
                    loginMode === 'magic'
                      ? 'bg-indigo-600 text-white shadow'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Magic Link
                </button>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Email Quản trị
                </label>
                <div className="relative">
                  <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@example.com"
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-800/80 border border-slate-700/80 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              {loginMode === 'password' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Mật khẩu
                  </label>
                  <div className="relative">
                    <KeyRound size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full pl-10 pr-4 py-2.5 bg-slate-800/80 border border-slate-700/80 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>
              )}
            </>
          ) : (
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Mã bảo mật Quản trị (Passcode)
              </label>
              <div className="relative">
                <KeyRound size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                <input
                  type="password"
                  required
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  placeholder={hasCustomPasscode ? 'Nhập mã bảo mật' : 'Nhập passcode (mặc định: admin123)'}
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-800/80 border border-slate-700/80 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                />
              </div>
              {!hasCustomPasscode && (
                <p className="text-[11px] text-slate-500 mt-2">
                  * Gợi ý: Khi chưa điền `VITE_SUPABASE_URL`, nhập mã <b>admin123</b> để vào quản trị.
                </p>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-2 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-bold text-sm rounded-xl shadow-lg shadow-indigo-600/30 flex items-center justify-center gap-2 transition disabled:opacity-50"
          >
            <span>
              {loading
                ? 'Đang xác thực...'
                : isConfigured && loginMode === 'magic'
                ? 'Gửi Magic Link đăng nhập'
                : 'Đăng nhập Quản trị'}
            </span>
            <ArrowRight size={16} />
          </button>
        </form>
      </div>
    </div>
  )
}
