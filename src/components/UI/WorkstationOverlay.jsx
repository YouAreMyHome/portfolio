import { useState, useEffect, useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Code,
  Star,
  Eye,
  Lightbulb,
  MousePointer,
  Monitor,
} from 'lucide-react'
import useStore from '../../store/useStore'
import dataService from '../../services/dataService'
import { projects as defaultProjects } from '../../data/portfolio'
import { emitSound } from '../../utils/eventBus'
import { selectIsStudioDark } from '../../utils/uiLayoutState'
import './WorkstationOverlay.css'

/**
 * WorkstationOverlay - Trạm làm việc máy tính trong căn phòng 3D (Image 2)
 *
 * Tính năng chuẩn Awwwards:
 * 1. 100% Căn phòng 3D hiển thị trọn vẹn, không bị che chắn bởi khung viền 2D giả lập
 * 2. Tương tác trực tiếp trên màn hình máy tính 3D (PortfolioOS chạy thời gian thực trên màn hình máy tính trong phòng)
 * 3. Hỗ trợ chuyển đổi giữa góc nhìn tổng quan bàn (Image 2) và góc cận cảnh Focus màn hình
 * 4. Nút thoát "Quay lại phòng [ESC]" đưa camera dolly lướt êm về góc toàn cảnh
 */
function WorkstationOverlay() {
  const { t, i18n } = useTranslation()
  const activePanel = useStore((state) => state.activePanel)
  const closePanel = useStore((state) => state.closePanel)
  const activeProjectIndex = useStore((state) => state.activeProjectIndex)
  const setActiveProjectIndex = useStore((state) => state.setActiveProjectIndex)
  const deskLampOn = useStore((state) => state.deskLampOn)
  const toggleDeskLamp = useStore((state) => state.toggleDeskLamp)
  const isMonitorFocused = useStore((state) => state.isMonitorFocused)
  const toggleMonitorFocus = useStore((state) => state.toggleMonitorFocus)
  const setShowPortfolioOS = useStore((state) => state.setShowPortfolioOS)
  const isDark = useStore(selectIsStudioDark)

  const [projectList, setProjectList] = useState(defaultProjects)
  const [showQuickCard, setShowQuickCard] = useState(false)

  const isVisible = activePanel === 'projects'
  const lang = i18n.language
  const lf = (vi, en) => (lang === 'en' && en ? en : vi)

  // Tải danh sách dự án
  useEffect(() => {
    let isMounted = true
    dataService.getProjects().then((data) => {
      if (isMounted && data && data.length > 0) {
        setProjectList(data)
      }
    })
    return () => {
      isMounted = false
    }
  }, [])

  const total = projectList.length
  const currentProject = projectList[activeProjectIndex % (total || 1)] || projectList[0]

  const handlePrev = useCallback(() => {
    emitSound('click')
    setActiveProjectIndex((activeProjectIndex - 1 + total) % total)
  }, [activeProjectIndex, total, setActiveProjectIndex])

  const handleNext = useCallback(() => {
    emitSound('click')
    setActiveProjectIndex((activeProjectIndex + 1) % total)
  }, [activeProjectIndex, total, setActiveProjectIndex])

  const handleExit = useCallback(() => {
    emitSound('click')
    closePanel()
  }, [closePanel])

  // Lắng nghe phím tắt điều hướng
  useEffect(() => {
    if (!isVisible) return

    const handleKeyDown = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      const tag = document.activeElement?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || document.activeElement?.isContentEditable) {
        return
      }
      const st = useStore.getState()
      if (st.showCommandPalette || st.showAICompanion || st.showCustomizer) return

      if (e.key === 'Escape') {
        e.preventDefault()
        handleExit()
      } else if (showQuickCard && e.key === 'ArrowLeft') {
        e.preventDefault()
        handlePrev()
      } else if (showQuickCard && e.key === 'ArrowRight') {
        e.preventDefault()
        handleNext()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isVisible, showQuickCard, handleExit, handlePrev, handleNext])

  if (!isVisible) return null

  return (
    <>
      <div className={`workstation-overlay ${isDark ? 'dark' : ''}`}>
        {/* 1. Thanh điều hướng đỉnh */}
        <div className="workstation-top-nav">
          <button
            className="workstation-back-btn"
            onClick={handleExit}
            title={t('workstation.back_to_room', 'Quay lại phòng')}
          >
            <ArrowLeft size={16} />
            <span>{t('workstation.back_to_room', 'Quay lại phòng')}</span>
            <span className="workstation-kbd">ESC</span>
          </button>

          <div className="workstation-status-pill">
            <span className="status-dot" />
            <span>{t('workstation.status', 'DEV RIG // DUAL DISPLAY')}</span>
          </div>

          <div className="workstation-quick-actions">
            <button
              className="workstation-action-btn active"
              onClick={() => {
                emitSound('click')
                setShowPortfolioOS(true)
              }}
              title={t('workstation.open_os', 'Mở Widow 11 Pro Max')}
            >
              <Monitor size={14} />
              <span>{t('workstation.open_os', 'Widow 11 Pro Max')}</span>
            </button>

            <button
              className={`workstation-action-btn ${isMonitorFocused ? 'active' : ''}`}
              onClick={() => {
                emitSound('click')
                toggleMonitorFocus()
              }}
              title={isMonitorFocused ? t('workstation.desk_view', 'Góc nhìn bàn') : t('workstation.focus_monitor', 'Focus màn hình')}
            >
              <Eye size={14} />
              <span>{isMonitorFocused ? t('workstation.desk_view', 'Góc nhìn bàn') : t('workstation.focus_monitor', 'Focus màn hình')}</span>
            </button>

            <button
              className={`workstation-action-btn ${deskLampOn ? 'active' : ''}`}
              onClick={() => {
                emitSound('click')
                toggleDeskLamp()
              }}
              title={t('workstation.toggle_lamp', 'Đèn bàn')}
            >
              <Lightbulb size={14} />
              <span>{t('workstation.toggle_lamp', 'Đèn bàn')}</span>
            </button>
          </div>
        </div>

        {/* 2. Chỉ dẫn tương tác màn hình 3D & Thẻ dự án tùy chọn */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', pointerEvents: 'none' }}>
          <div className="workstation-hint-pill">
            <MousePointer size={14} className="workstation-hint-icon" />
            <span className="workstation-hint-text">{t('workstation.interactive_hint', 'Nhấn màn hình hoặc nút bên để mở Widow 11 Pro Max')}</span>
            <button
              className="workstation-hint-toggle"
              onClick={() => {
                emitSound('click')
                setShowPortfolioOS(true)
              }}
            >
              🖥️ {t('workstation.open_os', 'Mở Widow 11 Pro Max')}
            </button>
            <button
              className="workstation-hint-toggle"
              onClick={() => {
                emitSound('click')
                setShowQuickCard((prev) => !prev)
              }}
            >
              {showQuickCard ? '✕ Đóng thẻ' : '📋 Thẻ dự án'}
            </button>
          </div>

          {showQuickCard && currentProject && (
            <div className="workstation-showcase-container">
              <div className="workstation-showcase-card">
                <div className="showcase-header">
                  <div className="showcase-category-group">
                    <span className="showcase-category">
                      {currentProject.role || 'Full-stack Experience'}
                    </span>
                    {currentProject.featured && (
                      <span className="showcase-featured-badge">
                        <Star size={11} /> Featured
                      </span>
                    )}
                  </div>

                  <div className="showcase-nav-controls">
                    <button
                      className="nav-arrow-btn"
                      onClick={handlePrev}
                      aria-label={t('workstation.prev', 'Trước')}
                    >
                      <ChevronLeft size={18} />
                    </button>
                    <span className="showcase-counter">
                      {String(activeProjectIndex + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}
                    </span>
                    <button
                      className="nav-arrow-btn"
                      onClick={handleNext}
                      aria-label={t('workstation.next', 'Sau')}
                    >
                      <ChevronRight size={18} />
                    </button>
                  </div>
                </div>

                <h3 className="showcase-title">{currentProject.title}</h3>
                <p className="showcase-desc">
                  {lf(currentProject.description, currentProject.descriptionEn)}
                </p>

                {currentProject.tags && currentProject.tags.length > 0 && (
                  <div className="showcase-tags">
                    {currentProject.tags.map((tag) => (
                      <span key={tag} className="showcase-tag">
                        {tag}
                      </span>
                    ))}
                  </div>
                )}

                <div className="showcase-links">
                  {currentProject.demo && (
                    <a
                      href={currentProject.demo}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-demo"
                    >
                      <ExternalLink size={14} />
                      <span>{t('workstation.live_demo', 'Live Demo')}</span>
                    </a>
                  )}
                  {currentProject.github && (
                    <a
                      href={currentProject.github}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-github"
                    >
                      <Code size={14} />
                      <span>{t('workstation.source_code', 'Mã nguồn')}</span>
                    </a>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  )
}

export default WorkstationOverlay
