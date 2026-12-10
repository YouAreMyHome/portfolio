import React, { useState, useEffect } from 'react'
import {
  Brain,
  Save,
  Copy,
  Check,
  Sparkles,
  Send,
  AlertTriangle,
  Database,
  RefreshCw,
} from 'lucide-react'
import dataService, { DEFAULT_AI_MEMORY } from '../../services/dataService'
import { askPortfolioCompanion, isEdgeAIConfigured } from '../../services/aiCompanionService'
import { useSounds } from '../../utils/useSounds'

const GEMINI_WEB_EXPORT_PROMPT = `Dựa trên toàn bộ những gì bạn đã biết về tôi qua các cuộc trò chuyện trước (tính cách, phong cách giao tiếp, sở thích, định hướng nghề nghiệp, điểm mạnh/điểm yếu, công nghệ yêu thích, câu chuyện phía sau các dự án, gu nhạc/game), hãy tổng hợp thành một bản "AI Persona & Memory" ngắn gọn khoảng 300–500 từ, chia theo từng mục gạch đầu dòng rõ ràng.

Lưu ý: Bản này sẽ dùng làm System Prompt cho trợ lý AI công khai trên portfolio cá nhân của tôi, nên CHỈ đưa những thông tin phù hợp chia sẻ công khai (tuyệt đối KHÔNG đưa thông tin nhạy cảm, bí mật cá nhân hay địa chỉ riêng).`

const TONE_OPTIONS = [
  {
    id: 'friendly',
    label: 'Thân thiện & Tự nhiên',
    desc: 'Gần gũi, cởi mở như người bạn đồng hành trong phòng 3D.',
  },
  {
    id: 'professional',
    label: 'Chuyên nghiệp (HR-ready)',
    desc: 'Gãy gọn, tự tin, nhấn mạnh giá trị kỹ thuật và thành tích.',
  },
  {
    id: 'playful',
    label: 'Vui vẻ & Sáng tạo',
    desc: 'Hài hước nhẹ nhàng kiểu dev, giàu năng lượng khám phá.',
  },
  {
    id: 'mentor',
    label: 'Sâu sắc & Kỹ thuật',
    desc: 'Điềm tĩnh, giải thích rõ kiến trúc, tư duy thiết kế hệ thống.',
  },
]

export default function AdminAIMemory() {
  const [memory, setMemory] = useState(DEFAULT_AI_MEMORY)
  const [source, setSource] = useState('local')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [saveBanner, setSaveBanner] = useState(null)
  const [copiedPrompt, setCopiedPrompt] = useState(false)

  const [testPrompt, setTestPrompt] = useState(
    'Bạn hiểu gì về tính cách, sở thích và mục tiêu của Nghĩa?'
  )
  const [testing, setTesting] = useState(false)
  const [testResult, setTestResult] = useState(null)

  const { playClick, playSuccess } = useSounds()
  const edgeReady = isEdgeAIConfigured()

  useEffect(() => {
    let active = true
    dataService.getAIMemory().then((res) => {
      if (!active) return
      setMemory({
        personaName: res.personaName || DEFAULT_AI_MEMORY.personaName,
        toneStyle: res.toneStyle || DEFAULT_AI_MEMORY.toneStyle,
        ownerBio: res.ownerBio ?? DEFAULT_AI_MEMORY.ownerBio,
        memoryNotes: res.memoryNotes ?? DEFAULT_AI_MEMORY.memoryNotes,
        customRules: res.customRules ?? DEFAULT_AI_MEMORY.customRules,
        updatedAt: res.updatedAt || null,
      })
      setSource(res.source || 'local')
      setLoading(false)
    })
    return () => {
      active = false
    }
  }, [])

  const handleCopyPrompt = async () => {
    playClick()
    try {
      await navigator.clipboard.writeText(GEMINI_WEB_EXPORT_PROMPT)
      playSuccess()
      setCopiedPrompt(true)
      setTimeout(() => setCopiedPrompt(false), 2500)
    } catch {
      setSaveBanner({
        type: 'error',
        text: 'Trình duyệt không cho copy tự động — bạn hãy bôi đen đoạn prompt và Ctrl+C.',
      })
    }
  }

  const handleSave = async (e) => {
    e.preventDefault()
    playClick()
    setSaving(true)
    setSaveBanner(null)

    const result = await dataService.saveAIMemory(memory)
    setMemory(result.memory)
    setSaving(false)

    if (result.error) {
      setSaveBanner({
        type: 'warn',
        text: `Đã lưu tạm vào máy, nhưng Supabase từ chối ghi (${result.error}). Hãy đăng nhập tài khoản Supabase Auth của bạn để đồng bộ Cloud.`,
      })
      return
    }

    playSuccess()
    setSource(result.savedToCloud ? 'cloud' : 'local')
    setSaveBanner({
      type: 'ok',
      text: result.savedToCloud
        ? 'Đã đồng bộ AI Memory lên Supabase Cloud! Edge Function sẽ tự dùng bộ nhớ mới nhất.'
        : 'Đã lưu AI Memory vào LocalStorage (chế độ cục bộ).',
    })
  }

  const handleTestAI = async (e) => {
    e.preventDefault()
    const q = testPrompt.trim()
    if (!q || testing) return
    playClick()
    setTesting(true)
    setTestResult(null)

    const res = await askPortfolioCompanion({
      message: q,
      lang: 'vi',
      forceRefresh: true,
      skipLocalFastPath: true,
    })

    setTestResult(res)
    setTesting(false)
    if (res.mode === 'edge') {
      playSuccess()
    }
  }

  if (loading) {
    return <div className="text-slate-400 text-xs">Đang tải AI Memory & Persona...</div>
  }

  return (
    <div className="space-y-6 max-w-4xl font-sans text-xs">
      {/* ── Header & Save ── */}
      <form onSubmit={handleSave} className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
              <Brain size={16} className="text-indigo-400" />
              <span>AI Memory & Persona Studio</span>
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                  source === 'cloud'
                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                    : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                }`}
              >
                <Database size={10} />
                {source === 'cloud' ? 'Supabase Cloud' : 'Local Cache'}
              </span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Dạy Gemini API hiểu tính cách, câu chuyện và giọng điệu của bạn mà không cần deploy lại Edge Function.
            </p>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl flex items-center gap-2 shadow-lg shadow-indigo-600/30 transition disabled:opacity-50"
          >
            {saving ? <RefreshCw size={14} className="animate-spin" /> : <Save size={14} />}
            <span>{saving ? 'Đang lưu...' : 'Lưu AI Memory'}</span>
          </button>
        </div>

        {saveBanner && (
          <div
            className={`p-3 rounded-xl border text-xs font-medium flex items-start gap-2 ${
              saveBanner.type === 'ok'
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                : saveBanner.type === 'warn'
                ? 'bg-amber-500/10 border-amber-500/30 text-amber-300'
                : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
            }`}
          >
            <AlertTriangle size={14} className="shrink-0 mt-0.5" />
            <span>{saveBanner.text}</span>
          </div>
        )}

        {/* ── Gemini Web Export Helper Card ── */}
        <div className="bg-gradient-to-br from-indigo-950/60 to-slate-900 border border-indigo-500/30 rounded-2xl p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-indigo-300 font-bold text-xs">
              <Sparkles size={15} />
              <span>Bước nhanh: Lấy bộ nhớ từ Gemini Web sang đây</span>
            </div>
            <button
              type="button"
              onClick={handleCopyPrompt}
              className="px-3 py-1.5 rounded-lg bg-indigo-600/80 hover:bg-indigo-500 text-white font-semibold text-[11px] flex items-center gap-1.5 transition"
            >
              {copiedPrompt ? <Check size={13} /> : <Copy size={13} />}
              <span>{copiedPrompt ? 'Đã copy prompt!' : 'Copy Prompt cho Gemini Web'}</span>
            </button>
          </div>
          <p className="text-[11px] text-slate-300 leading-relaxed">
            Mở <b>gemini.google.com</b>, dán prompt bên dưới để Gemini Web tự tóm tắt tính cách, sở thích và câu chuyện của bạn, rồi dán kết quả vào 2 ô <b>Hồ sơ cá nhân</b> và <b>Ký ức & Câu chuyện</b> phía dưới:
          </p>
          <pre className="p-3 rounded-xl bg-slate-950/90 border border-slate-800 text-[11px] text-slate-300 whitespace-pre-wrap leading-relaxed font-mono">
            {GEMINI_WEB_EXPORT_PROMPT}
          </pre>
        </div>

        {/* ── Persona & Tone Selector ── */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
          <div>
            <label className="block font-semibold text-slate-200 mb-1.5">
              Tên Trợ lý AI (Persona Name)
            </label>
            <input
              type="text"
              required
              maxLength={80}
              value={memory.personaName}
              onChange={(e) => setMemory({ ...memory, personaName: e.target.value })}
              placeholder="Pixel Room Companion"
              className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-200 mb-2">
              Giọng điệu trả lời (Tone & Voice)
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {TONE_OPTIONS.map((tone) => {
                const selected = memory.toneStyle === tone.id
                return (
                  <button
                    key={tone.id}
                    type="button"
                    onClick={() => {
                      playClick()
                      setMemory({ ...memory, toneStyle: tone.id })
                    }}
                    className={`text-left p-3 rounded-xl border transition ${
                      selected
                        ? 'bg-indigo-600/20 border-indigo-500 text-white shadow-sm'
                        : 'bg-slate-800/60 border-slate-700/70 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    <div className="font-bold text-xs">{tone.label}</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">{tone.desc}</div>
                  </button>
                )
              })}
            </div>
          </div>
        </div>

        {/* ── Memory Textareas ── */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="font-semibold text-slate-200">
                1. Hồ sơ cá nhân & Thế mạnh (từ Gemini Web)
              </label>
              <span className="text-[10px] font-mono text-slate-500">
                {(memory.ownerBio || '').length}/4000
              </span>
            </div>
            <textarea
              rows={4}
              maxLength={4000}
              value={memory.ownerBio}
              onChange={(e) => setMemory({ ...memory, ownerBio: e.target.value })}
              placeholder="Ví dụ: Lê Trọng Nghĩa — Full-stack Developer, đam mê Web 3D và giao diện có hồn..."
              className="w-full px-3 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-white leading-relaxed focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="font-semibold text-slate-200">
                2. Ký ức, Sở thích, Tính cách & Câu chuyện dự án
              </label>
              <span className="text-[10px] font-mono text-slate-500">
                {(memory.memoryNotes || '').length}/6000
              </span>
            </div>
            <textarea
              rows={6}
              maxLength={6000}
              value={memory.memoryNotes}
              onChange={(e) => setMemory({ ...memory, memoryNotes: e.target.value })}
              placeholder="- Gu nhạc Lo-Fi, thích làm UI/UX có hồn...\n- Lý do làm căn phòng 3D..."
              className="w-full px-3 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-white leading-relaxed focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="font-semibold text-slate-200">
                3. Quy tắc xưng hô & Giao tiếp bắt buộc
              </label>
              <span className="text-[10px] font-mono text-slate-500">
                {(memory.customRules || '').length}/2000
              </span>
            </div>
            <textarea
              rows={3}
              maxLength={2000}
              value={memory.customRules}
              onChange={(e) => setMemory({ ...memory, customRules: e.target.value })}
              placeholder='- Xưng "mình", gọi khách là "bạn"...'
              className="w-full px-3 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-white leading-relaxed focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/25 text-[11px] text-amber-200/90 flex items-start gap-2">
            <AlertTriangle size={14} className="shrink-0 mt-0.5 text-amber-400" />
            <span>
              <b>Lưu ý bảo mật:</b> Trợ lý AI phục vụ công khai khách xem portfolio — tuyệt đối không nhập mật khẩu, API key, số CCCD hay địa chỉ nhà riêng vào bộ nhớ này.
            </span>
          </div>
        </div>
      </form>

      {/* ── Live Test Panel ── */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="text-sm font-bold text-slate-100">Test trực tiếp với Gemini Edge</h4>
            <p className="text-[11px] text-slate-400">
              Bỏ qua cache 60s để kiểm tra ngay xem Gemini đã nhận AI Memory mới lưu chưa.
            </p>
          </div>
          <span
            className={`px-2 py-0.5 rounded-full text-[10px] font-mono ${
              edgeReady
                ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                : 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
            }`}
          >
            {edgeReady ? 'Edge Configured' : 'Missing VITE_AI_COMPANION_ENDPOINT'}
          </span>
        </div>

        <form onSubmit={handleTestAI} className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={testPrompt}
            onChange={(e) => setTestPrompt(e.target.value)}
            maxLength={280}
            className="flex-1 px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-white text-xs focus:outline-none focus:border-indigo-500"
          />
          <button
            type="submit"
            disabled={testing || !testPrompt.trim()}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl flex items-center justify-center gap-1.5 transition disabled:opacity-50 shrink-0"
          >
            <Send size={13} />
            <span>{testing ? 'Đang hỏi Gemini...' : 'Test Gemini ngay'}</span>
          </button>
        </form>

        {testResult && (
          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2.5">
            <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono">
              <span
                className={`px-2 py-0.5 rounded-md font-bold ${
                  testResult.mode === 'edge'
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'bg-amber-500/20 text-amber-300'
                }`}
              >
                mode: {testResult.mode}
              </span>
              {testResult.model && (
                <span className="px-2 py-0.5 rounded-md bg-indigo-500/20 text-indigo-300">
                  model: {testResult.model}
                </span>
              )}
              <span
                className={`px-2 py-0.5 rounded-md ${
                  testResult.memoryLoaded
                    ? 'bg-sky-500/20 text-sky-300'
                    : 'bg-slate-800 text-slate-400'
                }`}
              >
                memoryLoaded: {String(Boolean(testResult.memoryLoaded))}
              </span>
            </div>
            <p className="text-xs text-slate-200 whitespace-pre-wrap leading-relaxed">
              {testResult.reply}
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
