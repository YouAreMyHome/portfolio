import React, { useState } from 'react'
import {
  FolderKanban,
  Wrench,
  Music,
  MessageSquare,
  Activity,
  Settings,
  LogOut,
  ExternalLink,
  Database,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Brain,
} from 'lucide-react'
import { isSupabaseConfigured } from '../../services/supabaseClient'
import { useSounds } from '../../utils/useSounds'

import AdminProjects from './AdminProjects'
import AdminSkills from './AdminSkills'
import AdminPlaylist from './AdminPlaylist'
import AdminGuestbook from './AdminGuestbook'
import AdminTelemetry from './AdminTelemetry'
import AdminAIMemory from './AdminAIMemory'
import AdminSettings from './AdminSettings'

const TABS = [
  { id: 'projects', label: 'Dự án', icon: FolderKanban },
  { id: 'skills', label: 'Kỹ năng', icon: Wrench },
  { id: 'playlist', label: 'Playlist Nhạc', icon: Music },
  { id: 'guestbook', label: 'Lưu bút & Sticky Notes', icon: MessageSquare },
  { id: 'telemetry', label: 'Cloud & Speedrun', icon: Activity },
  { id: 'ai_memory', label: 'AI Memory & Persona', icon: Brain },
  { id: 'settings', label: 'Hồ sơ & Cài đặt', icon: Settings },
]

export default function AdminLayout({ onLogout, currentUser, onExitRoom }) {
  const [activeTab, setActiveTab] = useState('projects')
  const { playClick } = useSounds()
  const isConnected = isSupabaseConfigured()

  return (
    <div className="h-full w-full flex flex-col md:flex-row bg-slate-950 text-slate-100 font-sans overflow-hidden">
      {/* ── Sidebar ── */}
      <aside className="w-full md:w-56 shrink-0 bg-slate-900 border-b md:border-b-0 md:border-r border-slate-800 flex flex-col justify-between p-3 md:p-4">
        <div>
          {/* Logo / Title */}
          <div className="hidden md:flex items-center gap-3 px-2.5 py-3 border-b border-slate-800/80 mb-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center text-white shadow-lg shadow-indigo-500/25">
              <Sparkles size={18} />
            </div>
            <div>
              <h1 className="text-sm font-bold tracking-wide text-white">
                Admin Console
              </h1>
              <p className="text-[11px] text-slate-400">Widow 11 Pro Max CMS</p>
            </div>
          </div>

          {/* Database connection badge */}
          <div className="hidden md:flex mb-4 px-3 py-2 bg-slate-800/50 rounded-xl border border-slate-700/60 items-center gap-2 text-xs">
            <Database size={14} className={isConnected ? 'text-emerald-400' : 'text-amber-400'} />
            <div className="flex-1 truncate">
              <span className="font-semibold block text-[11px] text-slate-300">
                {isConnected ? 'Supabase PostgreSQL' : 'Local Storage Mode'}
              </span>
              <span className="text-[10px] text-slate-500 block truncate">
                {isConnected ? 'Realtime Connected' : 'Chưa nhập Supabase key'}
              </span>
            </div>
            {isConnected ? (
              <CheckCircle2 size={14} className="text-emerald-400" />
            ) : (
              <AlertCircle size={14} className="text-amber-400" />
            )}
          </div>

          {/* Navigation Links */}
          <nav className="flex md:flex-col gap-1.5 overflow-x-auto pb-1 md:pb-0">
            {TABS.map((tab) => {
              const Icon = tab.icon
              const isActive = activeTab === tab.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    playClick()
                    setActiveTab(tab.id)
                  }}
                  className={`shrink-0 whitespace-nowrap md:w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold transition-all ${
                    isActive
                      ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-lg shadow-indigo-600/30'
                      : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/60'
                  }`}
                >
                  <Icon size={15} />
                  <span>{tab.label}</span>
                </button>
              )
            })}
          </nav>
        </div>

        {/* Bottom Actions */}
        <div className="hidden md:block pt-4 border-t border-slate-800/80 space-y-2">
          {onExitRoom && (
            <button
              type="button"
              onClick={() => {
                playClick()
                onExitRoom()
              }}
              className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-medium text-slate-300 bg-slate-800/50 hover:bg-slate-800 transition"
            >
              <span className="flex items-center gap-2">
                <ExternalLink size={14} />
                <span>Xem Căn phòng 3D</span>
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              playClick()
              if (onLogout) onLogout()
            }}
            className="w-full flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 rounded-xl transition"
          >
            <LogOut size={14} />
            <span>Đăng xuất</span>
          </button>
        </div>
      </aside>

      {/* ── Main Content Area ── */}
      <main className="flex-1 flex flex-col overflow-hidden bg-slate-950 min-w-0">
        {/* Top Header */}
        <header className="h-12 md:h-14 shrink-0 border-b border-slate-800/80 px-4 md:px-6 flex items-center justify-between bg-slate-900/95">
          <div className="flex items-center gap-2.5 min-w-0">
            <h2 className="text-sm md:text-base font-bold text-slate-100 truncate">
              {TABS.find((t) => t.id === activeTab)?.label}
            </h2>
            <span className="md:hidden inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-800 text-[10px] text-slate-300 shrink-0">
              <Database size={11} className={isConnected ? 'text-emerald-400' : 'text-amber-400'} />
              {isConnected ? 'Cloud' : 'Local'}
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            {currentUser?.email && (
              <span className="hidden sm:inline-flex items-center px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-700 text-[11px] font-mono text-slate-300">
                {currentUser.email}
              </span>
            )}
            <button
              type="button"
              onClick={() => {
                playClick()
                if (onLogout) onLogout()
              }}
              className="md:hidden inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 text-[11px] font-semibold rounded-lg transition"
            >
              <LogOut size={13} />
              <span>Đăng xuất</span>
            </button>
          </div>
        </header>

        {/* Tab Content */}
        <div className="flex-1 overflow-y-auto p-4 md:p-6">
          {activeTab === 'projects' && <AdminProjects />}
          {activeTab === 'skills' && <AdminSkills />}
          {activeTab === 'playlist' && <AdminPlaylist />}
          {activeTab === 'guestbook' && <AdminGuestbook />}
          {activeTab === 'telemetry' && <AdminTelemetry />}
          {activeTab === 'ai_memory' && <AdminAIMemory />}
          {activeTab === 'settings' && <AdminSettings />}
        </div>
      </main>
    </div>
  )
}
