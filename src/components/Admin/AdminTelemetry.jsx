import React, { useState, useEffect, useCallback } from 'react'
import {
  Activity,
  Database,
  RefreshCw,
  RotateCcw,
  Timer,
  Trash2,
  Users,
  Cat,
  KeyRound,
  Eye,
  AlertTriangle,
  CheckCircle2,
  Image as ImageIcon,
  ExternalLink,
  Bot,
  ThumbsUp,
} from 'lucide-react'
import dataService from '../../services/dataService'
import { getAIFeedbackSummary } from '../../services/aiCompanionService'
import { emitSound } from '../../utils/eventBus'

function formatSpeedrunMs(ms) {
  if (!Number.isFinite(ms)) return '--:--.--'
  const totalCs = Math.max(0, Math.floor(ms / 10))
  const cs = String(totalCs % 100).padStart(2, '0')
  const totalSec = Math.floor(totalCs / 100)
  const sec = String(totalSec % 60).padStart(2, '0')
  const min = String(Math.floor(totalSec / 60)).padStart(2, '0')
  return `${min}:${sec}.${cs}`
}

export default function AdminTelemetry() {
  const [health, setHealth] = useState(null)
  const [stats, setStats] = useState({ totalVisits: 0, totalCatPets: 0, totalCipherSolves: 0 })
  const [speedruns, setSpeedruns] = useState([])
  const [profiles, setProfiles] = useState([])
  const [photos, setPhotos] = useState([])
  const [aiFeedback, setAiFeedback] = useState(() => getAIFeedbackSummary())
  const [loading, setLoading] = useState(true)
  const [checkingHealth, setCheckingHealth] = useState(false)

  const loadAll = useCallback(async () => {
    setLoading(true)
    const [h, st, sr, pr, ph] = await Promise.all([
      dataService.checkCloudHealth(),
      dataService.getRoomStats(),
      dataService.getSpeedrunLeaderboard(),
      dataService.getExplorerProfiles(30),
      dataService.getCommunityPhotos(24),
    ])
    setHealth(h)
    setStats(st || { totalVisits: 0, totalCatPets: 0, totalCipherSolves: 0 })
    setSpeedruns(sr || [])
    setProfiles(pr || [])
    setPhotos(ph || [])
    setAiFeedback(getAIFeedbackSummary())
    setLoading(false)
  }, [])

  useEffect(() => {
    let active = true
    Promise.all([
      dataService.checkCloudHealth(),
      dataService.getRoomStats(),
      dataService.getSpeedrunLeaderboard(),
      dataService.getExplorerProfiles(30),
      dataService.getCommunityPhotos(24),
    ]).then(([h, st, sr, pr, ph]) => {
      if (!active) return
      setHealth(h)
      setStats(st || { totalVisits: 0, totalCatPets: 0, totalCipherSolves: 0 })
      setSpeedruns(sr || [])
      setProfiles(pr || [])
      setPhotos(ph || [])
      setLoading(false)
    })
    return () => {
      active = false
    }
  }, [])

  const handleHealthCheck = async () => {
    emitSound('click')
    setCheckingHealth(true)
    const h = await dataService.checkCloudHealth()
    setHealth(h)
    setCheckingHealth(false)
  }

  const handleResetStats = async () => {
    if (!window.confirm('Đặt lại bộ đếm Visits / Cat Pets / Cipher Solves về 0?')) return
    emitSound('click')
    const zeroed = await dataService.resetRoomStats()
    setStats(zeroed)
    emitSound('success')
  }

  const handleDeleteSpeedrun = async (id) => {
    if (!window.confirm('Xóa kỷ lục Speedrun này khỏi bảng xếp hạng?')) return
    emitSound('click')
    await dataService.deleteSpeedrun(id)
    setSpeedruns((prev) => prev.filter((item) => item.id !== id))
    emitSound('success')
  }

  const handleDeleteProfile = async (visitorId) => {
    if (!window.confirm(`Xóa hồ sơ Cloud của ${visitorId}?`)) return
    emitSound('click')
    await dataService.deleteExplorerProfile(visitorId)
    setProfiles((prev) => prev.filter((item) => item.visitor_id !== visitorId))
    emitSound('success')
  }

  const handleDeletePhoto = async (photo) => {
    if (!window.confirm(`Xóa ảnh của "${photo.author_name || 'Explorer'}" khỏi Tường Ảnh?`)) return
    emitSound('click')
    await dataService.deleteCommunityPhoto(photo.id, photo.image_url)
    setPhotos((prev) =>
      prev.filter((item) => item.id !== photo.id && item.image_url !== photo.image_url)
    )
    emitSound('success')
  }

  return (
    <div className="space-y-6 max-w-5xl">
      {/* 1. Cloud Health Card */}
      <section className="p-5 bg-slate-900 border border-slate-800 rounded-2xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
              <Database size={18} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-100">
                Trạng thái Cloud & Realtime Health
              </h3>
              <p className="text-xs text-slate-400">
                Kiểm tra kết nối Supabase PostgreSQL, phiên Auth và kênh Presence
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleHealthCheck}
            disabled={checkingHealth}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition disabled:opacity-50"
          >
            <RefreshCw size={14} className={checkingHealth ? 'animate-spin' : ''} />
            <span>Kiểm tra kết nối</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800">
            <span className="text-slate-400 block mb-1">Chế độ lưu trữ</span>
            <span className="font-bold flex items-center gap-1.5 text-slate-100">
              {health?.configured ? (
                <>
                  <CheckCircle2 size={14} className="text-emerald-400" />
                  Supabase Cloud
                </>
              ) : (
                <>
                  <AlertTriangle size={14} className="text-amber-400" />
                  LocalStorage Fallback
                </>
              )}
            </span>
          </div>

          <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800">
            <span className="text-slate-400 block mb-1">Độ trễ Database</span>
            <span className="font-bold font-mono text-slate-100">
              {health?.dbReachable && health?.latencyMs !== null
                ? `${health.latencyMs} ms`
                : health?.configured
                ? 'Không kết nối được'
                : 'Offline'}
            </span>
          </div>

          <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800">
            <span className="text-slate-400 block mb-1">Phiên Auth</span>
            <span className="font-semibold text-slate-100 truncate block">
              {health?.authEmail || 'Local / Chưa đăng nhập Auth'}
            </span>
          </div>

          <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800">
            <span className="text-slate-400 block mb-1">Realtime Channel</span>
            <span className="font-mono font-semibold text-indigo-300 truncate block">
              {health?.realtimeChannel || 'pixel-room-lobby'}
            </span>
          </div>
        </div>

        {health?.error && (
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
            Lỗi truy vấn: {health.error}
          </div>
        )}

        <p className="text-[11px] text-slate-400">
          * Lưu ý triển khai: chạy tuần tự{' '}
          <code className="text-indigo-300 font-mono">supabase/schema_v3.sql</code>,{' '}
          <code className="text-indigo-300 font-mono">supabase/schema_v3_1_security.sql</code> và{' '}
          <code className="text-indigo-300 font-mono">supabase/schema_v3_3_studio.sql</code>{' '}
          trong Supabase SQL Editor để kích hoạt đầy đủ ràng buộc chống gian lận và quyền kiểm duyệt cho Admin.
        </p>
      </section>

      {/* 2. Global Telemetry Stats */}
      <section className="p-5 bg-slate-900 border border-slate-800 rounded-2xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Activity size={17} className="text-emerald-400" />
            <h3 className="text-sm font-bold text-slate-100">
              Thống kê Phòng Toàn Cầu (room_world_state)
            </h3>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                emitSound('click')
                loadAll()
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium transition"
            >
              <RefreshCw size={13} />
              <span>Làm mới</span>
            </button>
            <button
              type="button"
              onClick={handleResetStats}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 text-xs font-semibold transition"
            >
              <RotateCcw size={13} />
              <span>Đặt lại bộ đếm</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-sky-500/15 text-sky-400 flex items-center justify-center">
              <Eye size={18} />
            </div>
            <div>
              <span className="text-xs text-slate-400 block">Tổng lượt ghé thăm</span>
              <span className="text-xl font-bold font-mono text-white">{stats.totalVisits}</span>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-400 flex items-center justify-center">
              <Cat size={18} />
            </div>
            <div>
              <span className="text-xs text-slate-400 block">Lượt vuốt mèo</span>
              <span className="text-xl font-bold font-mono text-white">{stats.totalCatPets}</span>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-500/15 text-purple-400 flex items-center justify-center">
              <KeyRound size={18} />
            </div>
            <div>
              <span className="text-xs text-slate-400 block">Lượt giải mã NOVA42</span>
              <span className="text-xl font-bold font-mono text-white">
                {stats.totalCipherSolves}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 2B. AI Companion Feedback Insights */}
      <section className="p-5 bg-slate-900 border border-slate-800 rounded-2xl space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Bot size={17} className="text-indigo-400" />
            <h3 className="text-sm font-bold text-slate-100">
              AI Companion Insights ({aiFeedback.total} đánh giá)
            </h3>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
            <ThumbsUp size={13} />
            {aiFeedback.helpfulRate}% hữu ích ({aiFeedback.upCount}/{aiFeedback.total})
          </span>
        </div>

        {aiFeedback.recent.length === 0 ? (
          <p className="text-xs text-slate-400">
            Chưa có phản hồi 👍/👎 từ khách trong phiên trình duyệt hiện tại.
          </p>
        ) : (
          <div className="space-y-2">
            {aiFeedback.recent.slice(0, 5).map((item) => (
              <div
                key={item.messageId}
                className="flex items-center justify-between gap-3 px-3 py-2 rounded-xl bg-slate-950/70 border border-slate-800 text-xs"
              >
                <div className="min-w-0">
                  <div className="font-medium text-slate-200 truncate">
                    {item.prompt || item.replyPreview}
                  </div>
                  <div className="text-[11px] text-slate-400 truncate">{item.replyPreview}</div>
                </div>
                <span
                  className={`shrink-0 px-2 py-0.5 rounded-full font-semibold ${
                    item.rating === 'up'
                      ? 'bg-emerald-500/15 text-emerald-300'
                      : 'bg-rose-500/15 text-rose-300'
                  }`}
                >
                  {item.rating === 'up' ? '👍' : '👎'} • {item.mode}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 3. Speedrun Moderation Table */}
      <section className="p-5 bg-slate-900 border border-slate-800 rounded-2xl space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Timer size={17} className="text-amber-400" />
            <h3 className="text-sm font-bold text-slate-100">
              Kiểm duyệt Bảng xếp hạng Speedrun ({speedruns.length})
            </h3>
          </div>
        </div>

        {loading ? (
          <div className="py-6 text-center text-xs text-slate-400">Đang tải dữ liệu...</div>
        ) : speedruns.length === 0 ? (
          <div className="py-6 text-center text-xs text-slate-400">
            Chưa có lượt hoàn thành Speedrun nào.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="py-2 pr-3">#</th>
                  <th className="py-2 pr-3">Người chơi</th>
                  <th className="py-2 pr-3">Thời gian</th>
                  <th className="py-2 pr-3">Cổ vật</th>
                  <th className="py-2 pr-3">Mảnh ký ức</th>
                  <th className="py-2 pr-3">Ngày ghi nhận</th>
                  <th className="py-2 text-right">Xóa</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {speedruns.map((row, index) => {
                  const suspicious = Number(row.duration_ms) < 15000
                  return (
                    <tr key={row.id || `${row.player_name}-${index}`} className="hover:bg-slate-800/40">
                      <td className="py-2.5 pr-3 font-mono text-slate-400">{index + 1}</td>
                      <td className="py-2.5 pr-3 font-semibold text-slate-100">
                        <span>{row.player_name}</span>
                        {suspicious && (
                          <span className="ml-2 px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px] font-bold">
                            Nghi ngờ
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 pr-3 font-mono text-emerald-300 font-bold">
                        {formatSpeedrunMs(row.duration_ms)}
                      </td>
                      <td className="py-2.5 pr-3 text-slate-300">{row.relics_count ?? 8}/8</td>
                      <td className="py-2.5 pr-3 text-slate-300">{row.shards_count ?? 0}</td>
                      <td className="py-2.5 pr-3 text-slate-400 font-mono">
                        {row.created_at ? new Date(row.created_at).toLocaleString('vi-VN') : '—'}
                      </td>
                      <td className="py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => handleDeleteSpeedrun(row.id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition"
                          title="Xóa bản ghi"
                        >
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* 4. Explorer Cloud Profiles */}
      <section className="p-5 bg-slate-900 border border-slate-800 rounded-2xl space-y-4">
        <div className="flex items-center gap-2.5">
          <Users size={17} className="text-indigo-400" />
          <h3 className="text-sm font-bold text-slate-100">
            Hồ sơ Cloud Explorer ({profiles.length})
          </h3>
        </div>

        {loading ? (
          <div className="py-6 text-center text-xs text-slate-400">Đang tải hồ sơ...</div>
        ) : profiles.length === 0 ? (
          <div className="py-6 text-center text-xs text-slate-400">
            Chưa có hồ sơ đồng bộ nào.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="py-2 pr-3">Tên hiển thị</th>
                  <th className="py-2 pr-3">Visitor ID</th>
                  <th className="py-2 pr-3">XP</th>
                  <th className="py-2 pr-3">Kỷ lục Speedrun</th>
                  <th className="py-2 pr-3">Cập nhật</th>
                  <th className="py-2 text-right">Xóa</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {profiles.map((profile) => (
                  <tr key={profile.visitor_id} className="hover:bg-slate-800/40">
                    <td className="py-2.5 pr-3 font-semibold text-slate-100">
                      {profile.display_name || 'Explorer'}
                      {profile._local && (
                        <span className="ml-2 px-1.5 py-0.5 rounded bg-slate-700 text-slate-300 text-[10px]">
                          Local
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 pr-3 font-mono text-indigo-300">{profile.visitor_id}</td>
                    <td className="py-2.5 pr-3 font-mono text-amber-300">{profile.xp ?? 0}</td>
                    <td className="py-2.5 pr-3 font-mono text-slate-300">
                      {typeof profile.best_speedrun_ms === 'number'
                        ? formatSpeedrunMs(profile.best_speedrun_ms)
                        : '—'}
                    </td>
                    <td className="py-2.5 pr-3 text-slate-400 font-mono">
                      {profile.updated_at
                        ? new Date(profile.updated_at).toLocaleString('vi-VN')
                        : '—'}
                    </td>
                    <td className="py-2.5 text-right">
                      <button
                        type="button"
                        disabled={Boolean(profile._local)}
                        onClick={() => handleDeleteProfile(profile.visitor_id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition disabled:opacity-30 disabled:pointer-events-none"
                        title="Xóa hồ sơ Cloud"
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* 5. Community Photo Wall Moderation */}
      <section className="p-5 bg-slate-900 border border-slate-800 rounded-2xl space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ImageIcon size={17} className="text-rose-400" />
            <h3 className="text-sm font-bold text-slate-100">
              Kiểm duyệt Tường Ảnh Cộng Đồng ({photos.length})
            </h3>
          </div>
        </div>

        {loading ? (
          <div className="py-6 text-center text-xs text-slate-400">Đang tải danh sách ảnh...</div>
        ) : photos.length === 0 ? (
          <div className="py-6 text-center text-xs text-slate-400">
            Chưa có ảnh Polaroid nào được đăng lên Tường Cộng Đồng.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {photos.map((photo, idx) => {
              const isCloudPhoto =
                photo.id !== undefined &&
                photo.id !== null &&
                !String(photo.id).startsWith('photo_')
              return (
                <div
                  key={photo.id || `${photo.image_url}-${idx}`}
                  className="rounded-xl bg-slate-950/70 border border-slate-800 overflow-hidden flex flex-col"
                >
                  <div className="relative aspect-[4/3] bg-slate-950 overflow-hidden">
                    <img
                      src={photo.image_url}
                      alt={photo.caption || photo.author_name || 'Community Polaroid'}
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                    <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-950/85 text-slate-200 border border-slate-700">
                      {isCloudPhoto ? 'Cloud' : 'Local'} • {photo.filter_id || 'original'}
                    </span>
                  </div>

                  <div className="p-3 flex-1 flex flex-col justify-between gap-2 text-xs">
                    <div>
                      <div className="font-semibold text-slate-100 truncate">
                        {photo.author_name || 'Explorer'}
                      </div>
                      {photo.caption && (
                        <p className="text-slate-400 text-[11px] line-clamp-2 mt-0.5">
                          {photo.caption}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-slate-800/70 text-[11px] text-slate-400">
                      <span className="font-mono">
                        {photo.created_at
                          ? new Date(photo.created_at).toLocaleDateString('vi-VN')
                          : '—'}
                      </span>

                      <div className="flex items-center gap-1.5">
                        {photo.image_url && photo.image_url.startsWith('http') && (
                          <a
                            href={photo.image_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-300 hover:bg-indigo-500/10 transition"
                            title="Mở ảnh gốc"
                          >
                            <ExternalLink size={13} />
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDeletePhoto(photo)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition"
                          title="Xóa ảnh"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}
