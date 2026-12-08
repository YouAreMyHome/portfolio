import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  FileText,
  Printer,
  ArrowLeft,
  Mail,
  Github,
  Linkedin,
  Globe,
  MapPin,
  Copy,
  Check,
  ExternalLink,
  Code2,
  Briefcase,
  GraduationCap,
  Award,
  Sparkles,
  Share2,
} from 'lucide-react'
import useStore from '../../store/useStore'
import { emitSound } from '../../utils/eventBus'
import {
  personalInfo as defaultPersonalInfo,
  aboutMe as defaultAboutMe,
  skills as defaultSkills,
  projects as defaultProjects,
  experience,
  awards,
  education,
} from '../../data/portfolio'
import './QuickCVOverlay.css'

export default function QuickCVOverlay() {
  const showQuickCV = useStore((state) => state.showQuickCV)
  const closeQuickCV = useStore((state) => state.closeQuickCV)
  const isNightMode = useStore((state) => state.isNightMode)
  const lightingPreset = useStore((state) => state.lightingPreset)
  const { t, i18n } = useTranslation()

  const [projects, setProjects] = useState(defaultProjects)
  const [skills, setSkills] = useState(defaultSkills)
  const [info, setInfo] = useState(defaultPersonalInfo)
  const [about, setAbout] = useState(defaultAboutMe)
  const [selectedTag, setSelectedTag] = useState('ALL')
  const [copiedLink, setCopiedLink] = useState(false)
  const [copiedEmail, setCopiedEmail] = useState(false)

  // Dynamically hydrate CMS data when opened (never pulling Supabase into initial bundle)
  useEffect(() => {
    if (!showQuickCV) return
    let active = true
    import('../../services/dataService')
      .then(async ({ dataService }) => {
        const [liveProjects, liveSkills, liveProfile] = await Promise.all([
          dataService.getProjects?.().catch(() => null),
          dataService.getSkills?.().catch(() => null),
          dataService.getProfile?.().catch(() => null),
        ])
        if (!active) return
        if (Array.isArray(liveProjects) && liveProjects.length > 0) {
          setProjects(liveProjects)
        }
        if (liveSkills && typeof liveSkills === 'object' && liveSkills.frontend) {
          setSkills(liveSkills)
        }
        if (liveProfile && typeof liveProfile === 'object') {
          if (liveProfile.personalInfo) setInfo(liveProfile.personalInfo)
          if (liveProfile.aboutMe) setAbout(liveProfile.aboutMe)
        }
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [showQuickCV])

  const allTags = useMemo(() => {
    const counts = new Map()
    projects.forEach((p) => {
      ;(p.tags || []).forEach((tag) => {
        counts.set(tag, (counts.get(tag) || 0) + 1)
      })
    })
    return Array.from(counts.keys()).slice(0, 8)
  }, [projects])

  const filteredProjects = useMemo(() => {
    if (selectedTag === 'ALL') return projects
    return projects.filter((p) => (p.tags || []).includes(selectedTag))
  }, [projects, selectedTag])

  if (!showQuickCV) return null

  const activePreset = isNightMode ? 'night' : lightingPreset || 'morning'
  const isDark =
    isNightMode ||
    activePreset === 'rainy' ||
    activePreset === 'sunset' ||
    activePreset === 'aurora'

  const isEN = (i18n.language || 'vi').startsWith('en')

  const handleToggleLang = () => {
    emitSound('click')
    i18n.changeLanguage(isEN ? 'vi' : 'en')
  }

  const handleCopyShareLink = async () => {
    emitSound('click')
    try {
      const url = `${window.location.origin}${window.location.pathname}?cv=1`
      await navigator.clipboard.writeText(url)
      setCopiedLink(true)
      setTimeout(() => setCopiedLink(false), 2000)
    } catch {
      setCopiedLink(true)
      setTimeout(() => setCopiedLink(false), 2000)
    }
  }

  const handleCopyEmail = async () => {
    emitSound('click')
    try {
      await navigator.clipboard.writeText(info.email)
      setCopiedEmail(true)
      setTimeout(() => setCopiedEmail(false), 2000)
    } catch {
      window.location.href = `mailto:${info.email}`
    }
  }

  const handlePrint = () => {
    emitSound('click')
    window.print()
  }

  const skillColumns = [
    { key: 'frontend', label: t('game.quickcv.frontend'), items: skills.frontend || [] },
    { key: 'backend', label: t('game.quickcv.backend'), items: skills.backend || [] },
    { key: 'tools', label: t('game.quickcv.tools'), items: skills.tools || [] },
  ]

  const highlights = isEN ? about.highlightsEn || about.highlights : about.highlights || []

  return (
    <div
      className={`quick-cv-backdrop ${isDark ? 'dark' : ''}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) closeQuickCV()
      }}
      role="dialog"
      aria-modal="true"
      aria-label={t('game.quickcv.title')}
    >
      <div className="quick-cv-container">
        {/* Sticky Studio Toolbar (hidden on print) */}
        <header className="quick-cv-toolbar no-print">
          <div className="quick-cv-toolbar-left">
            <span className="quick-cv-badge">
              <FileText size={14} />
              <span>{t('game.quickcv.title')}</span>
            </span>
          </div>

          <div className="quick-cv-toolbar-actions">
            <button
              type="button"
              className="quick-cv-btn"
              onClick={handleCopyShareLink}
              title={t('game.quickcv.copy_link_tooltip')}
            >
              {copiedLink ? <Check size={14} /> : <Share2 size={14} />}
              <span>
                {copiedLink ? t('game.quickcv.link_copied') : t('game.quickcv.copy_link')}
              </span>
            </button>

            <button
              type="button"
              className="quick-cv-btn"
              onClick={handleToggleLang}
              title={isEN ? 'Chuyển sang Tiếng Việt' : 'Switch to English'}
            >
              <Globe size={14} />
              <span>{isEN ? 'EN' : 'VI'}</span>
            </button>

            <button
              type="button"
              className="quick-cv-btn primary"
              onClick={handlePrint}
            >
              <Printer size={14} />
              <span>{t('game.quickcv.print_pdf')}</span>
            </button>

            <button
              type="button"
              className="quick-cv-btn close"
              onClick={closeQuickCV}
            >
              <ArrowLeft size={14} />
              <span>{t('game.quickcv.back_3d')}</span>
            </button>
          </div>
        </header>

        {/* Editorial A4 Printable Sheet */}
        <article className="quick-cv-sheet">
          {/* Hero Header */}
          <section className="quick-cv-hero">
            <div className="quick-cv-hero-main">
              <div className="quick-cv-status-pill">
                <span className="quick-cv-status-dot" />
                <span>{t('game.quickcv.open_to_work')}</span>
              </div>
              <h1 className="quick-cv-name">{info.name}</h1>
              <p className="quick-cv-tagline">
                {isEN ? info.taglineEn || info.tagline : info.tagline}
              </p>
              <p className="quick-cv-role">
                {isEN ? info.titleEn || info.title : info.title} •{' '}
                <span className="quick-cv-loc">
                  <MapPin size={13} />
                  {isEN ? info.locationEn || info.location : info.location}
                </span>
              </p>
            </div>

            <div className="quick-cv-contact-grid">
              <button
                type="button"
                className="quick-cv-contact-pill"
                onClick={handleCopyEmail}
                title={t('game.quickcv.copy_email')}
              >
                {copiedEmail ? <Check size={14} /> : <Copy size={14} />}
                <span>{copiedEmail ? t('game.quickcv.email_copied') : info.email}</span>
              </button>

              <a
                className="quick-cv-contact-pill"
                href={`mailto:${info.email}`}
              >
                <Mail size={14} />
                <span>{t('game.quickcv.send_email')}</span>
              </a>

              {info.github && (
                <a
                  className="quick-cv-contact-pill"
                  href={info.github}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Github size={14} />
                  <span>GitHub</span>
                  <ExternalLink size={12} className="no-print" />
                </a>
              )}

              {info.linkedin && (
                <a
                  className="quick-cv-contact-pill"
                  href={info.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Linkedin size={14} />
                  <span>LinkedIn</span>
                  <ExternalLink size={12} className="no-print" />
                </a>
              )}
            </div>
          </section>

          {/* Summary & Highlights */}
          <section className="quick-cv-section">
            <h2 className="quick-cv-section-title">
              <Sparkles size={15} />
              <span>{t('game.quickcv.summary')}</span>
            </h2>
            <p className="quick-cv-intro">
              {isEN ? about.introEn || about.intro : about.intro}
            </p>
            <p className="quick-cv-bio">
              {isEN ? about.descriptionEn || about.description : about.description}
            </p>
            {highlights.length > 0 && (
              <div className="quick-cv-highlights">
                {highlights.map((item, idx) => (
                  <span key={idx} className="quick-cv-highlight-chip">
                    {item}
                  </span>
                ))}
              </div>
            )}
          </section>

          {/* Featured Projects + Interactive Tag Filter */}
          <section className="quick-cv-section">
            <div className="quick-cv-section-head">
              <h2 className="quick-cv-section-title">
                <Code2 size={15} />
                <span>{t('game.quickcv.projects')}</span>
                <span className="quick-cv-count">{filteredProjects.length}</span>
              </h2>

              <div className="quick-cv-filters no-print">
                <button
                  type="button"
                  className={`quick-cv-filter-chip ${selectedTag === 'ALL' ? 'active' : ''}`}
                  onClick={() => {
                    emitSound('click')
                    setSelectedTag('ALL')
                  }}
                >
                  {t('game.quickcv.filter_all')}
                </button>
                {allTags.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    className={`quick-cv-filter-chip ${selectedTag === tag ? 'active' : ''}`}
                    onClick={() => {
                      emitSound('click')
                      setSelectedTag(tag)
                    }}
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>

            <div className="quick-cv-projects-grid">
              {filteredProjects.map((project) => (
                <div key={project.id} className="quick-cv-project-card">
                  <div className="quick-cv-project-top">
                    <div>
                      <h3 className="quick-cv-project-title">{project.title}</h3>
                      <p className="quick-cv-project-meta">
                        {project.role} • {isEN ? project.durationEn || project.duration : project.duration}
                      </p>
                    </div>
                    <div className="quick-cv-project-links no-print">
                      {project.github && (
                        <a
                          href={project.github}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="quick-cv-link-btn"
                          title={t('game.quickcv.source_code')}
                        >
                          <Github size={13} />
                          <span>{t('game.quickcv.source_code')}</span>
                        </a>
                      )}
                      {project.demo && project.demo !== project.github && (
                        <a
                          href={project.demo}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="quick-cv-link-btn accent"
                          title={t('game.quickcv.live_demo')}
                        >
                          <ExternalLink size={13} />
                          <span>{t('game.quickcv.live_demo')}</span>
                        </a>
                      )}
                    </div>
                  </div>

                  <p className="quick-cv-project-desc">
                    {isEN ? project.descriptionEn || project.description : project.description}
                  </p>

                  <div className="quick-cv-tags">
                    {(project.tags || []).map((tag) => (
                      <span key={tag} className="quick-cv-tag">
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Skills Matrix */}
          <section className="quick-cv-section">
            <h2 className="quick-cv-section-title">
              <Code2 size={15} />
              <span>{t('game.quickcv.skills')}</span>
            </h2>
            <div className="quick-cv-skills-grid">
              {skillColumns.map((col) => (
                <div key={col.key} className="quick-cv-skill-col">
                  <h3 className="quick-cv-skill-col-title">{col.label}</h3>
                  <div className="quick-cv-skill-list">
                    {col.items.map((skill) => (
                      <div key={skill.name} className="quick-cv-skill-row">
                        <div className="quick-cv-skill-label">
                          <span>{skill.name}</span>
                          <span className="quick-cv-skill-pct">{skill.level}%</span>
                        </div>
                        <div className="quick-cv-skill-bar-bg">
                          <div
                            className="quick-cv-skill-bar-fill"
                            style={{ width: `${Math.min(100, Math.max(0, skill.level))}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Experience & Education + Certifications */}
          <section className="quick-cv-two-col">
            <div className="quick-cv-col">
              <h2 className="quick-cv-section-title">
                <Briefcase size={15} />
                <span>{t('game.quickcv.experience')}</span>
              </h2>
              <div className="quick-cv-timeline">
                {experience.map((exp) => {
                  const expHighlights = isEN
                    ? exp.highlightsEn || exp.highlights || []
                    : exp.highlights || []
                  return (
                    <div key={exp.id} className="quick-cv-timeline-item">
                      <div className="quick-cv-timeline-head">
                        <strong>{isEN ? exp.positionEn || exp.position : exp.position}</strong>
                        <span className="quick-cv-period">
                          {isEN ? exp.durationEn || exp.duration : exp.duration}
                        </span>
                      </div>
                      <div className="quick-cv-org">{exp.company}</div>
                      <p className="quick-cv-timeline-desc">
                        {isEN ? exp.descriptionEn || exp.description : exp.description}
                      </p>
                      {expHighlights.length > 0 && (
                        <ul className="quick-cv-bullets">
                          {expHighlights.map((h, i) => (
                            <li key={i}>{h}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>

            <div className="quick-cv-col">
              <h2 className="quick-cv-section-title">
                <GraduationCap size={15} />
                <span>{t('game.quickcv.education')}</span>
              </h2>
              <div className="quick-cv-timeline">
                {education.map((edu) => (
                  <div key={edu.id} className="quick-cv-timeline-item">
                    <div className="quick-cv-timeline-head">
                      <strong>{isEN ? edu.degreeEn || edu.degree : edu.degree}</strong>
                      <span className="quick-cv-period">{edu.duration}</span>
                    </div>
                    <div className="quick-cv-org">
                      {isEN ? edu.schoolEn || edu.school : edu.school}
                    </div>
                    <p className="quick-cv-timeline-desc">
                      {isEN ? edu.descriptionEn || edu.description : edu.description}
                      {edu.gpa ? ` • GPA: ${edu.gpa}` : ''}
                    </p>
                  </div>
                ))}
              </div>

              <h2 className="quick-cv-section-title quick-cv-awards-head">
                <Award size={15} />
                <span>{t('game.quickcv.awards')}</span>
              </h2>
              <div className="quick-cv-awards-list">
                {awards.map((award) => (
                  <div key={award.id} className="quick-cv-award-item">
                    <strong>{award.title}</strong>
                    <span>
                      {award.organization} • {award.year}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </article>
      </div>
    </div>
  )
}
