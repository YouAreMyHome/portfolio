import { useState, useEffect } from 'react'
import AdminLogin from '../../Admin/AdminLogin'
import AdminLayout from '../../Admin/AdminLayout'
import { supabase, isSupabaseConfigured } from '../../../services/supabaseClient'

export default function AdminApp({ onClose, onExitOS }) {
  const [currentUser, setCurrentUser] = useState(null)
  const [checkingAuth, setCheckingAuth] = useState(true)

  useEffect(() => {
    const supabaseReady = isSupabaseConfigured() && supabase
    if (supabaseReady) {
      let active = true
      supabase.auth.getSession().then(({ data: { session } }) => {
        if (!active) return
        setCurrentUser(session?.user || null)
        setCheckingAuth(false)
      })

      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange((_event, session) => {
        setCurrentUser(session?.user || null)
      })

      return () => {
        active = false
        subscription.unsubscribe()
      }
    }

    const localAuth = sessionStorage.getItem('portfolio_admin_session')
    if (localAuth) {
      try {
        setCurrentUser(JSON.parse(localAuth))
      } catch {
        sessionStorage.removeItem('portfolio_admin_session')
      }
    }
    setCheckingAuth(false)
  }, [])

  const handleLoginSuccess = (user) => {
    setCurrentUser(user)
    if (!isSupabaseConfigured()) {
      sessionStorage.setItem('portfolio_admin_session', JSON.stringify(user))
    }
  }

  const handleLogout = async () => {
    if (isSupabaseConfigured() && supabase) {
      await supabase.auth.signOut()
    }
    sessionStorage.removeItem('portfolio_admin_session')
    setCurrentUser(null)
  }

  return (
    <div className="w11-admin-app h-full w-full overflow-hidden bg-slate-950 text-slate-100">
      {checkingAuth ? (
        <div className="h-full w-full flex items-center justify-center bg-slate-950 text-slate-400 text-xs font-mono">
          Đang xác thực bảo mật...
        </div>
      ) : !currentUser ? (
        <AdminLogin onLoginSuccess={handleLoginSuccess} onClose={onClose} />
      ) : (
        <AdminLayout
          onLogout={handleLogout}
          currentUser={currentUser}
          onExitRoom={onExitOS}
        />
      )}
    </div>
  )
}
