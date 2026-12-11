import { useEffect, useMemo, useRef, useState } from 'react'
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
  ChevronDown,
  ChevronUp,
  Route,
  CheckCircle2,
  Users,
  Star,
  Clock,
  GitBranch,
} from 'lucide-react'
import useStore from '../../store/useStore'
import { emitSound } from '../../utils/eventBus'
import { useFocusTrap } from '../../utils/useFocusTrap'
import {
  buildFallbackGitHubActivity,
  getDevPresence,
  getGitHubActivity,
  getRepoStatsForProject,
  formatRelativeCommitTime,
} from '../../services/githubService'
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
  const [expandedProjectId, setExpandedProjectId] = useState(null)
  const [githubData, setGithubData] = useState(() => buildFallbackGitHubActivity())
  const [devPresence, setDevPresence] = useState(() => getDevPresence())
  const dialogRef = useRef(null)
  useFocusTrap(dialogRef, showQuickCV)

  // Dynamically hydrate CMS + Live GitHub data when opened (never pulling Supabase into initial bundle)
  useEffect(() => {
    if (!showQuickCV) return
    let active = true
    setDevPresence(getDevPresence())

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

    getGitHubActivity()
      .then((activity) => {
        if (active && activity) {
          setGithubData(activity)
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
  const localClockLabel = new Date().toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  })
  const ghSourceLabel =
    githubData?.source === 'live'
      ? t('game.github.live_badge')
      : githubData?.source === 'cache'
        ? t('game.github.cached_badge')
        : t('game.github.offline_badge')

  return (
    <div
      ref={dialogRef}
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
              onClick={() => useStore.getState().startExpressTour()}
            >
              <Route size={14} />
              <span>{t('game.quickcv.express_tour_btn')}</span>
            </button>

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
              <div className="quick-cv-status-row">
                <div className="quick-cv-status-pill">
                  <span className="quick-cv-status-dot" />
                  <span>{t('game.quickcv.open_to_work')}</span>
                </div>
                <div className="quick-cv-presence-pill no-print">
                  <span
                    className="quick-cv-presence-dot"
                    style={{ backgroundColor: devPresence.dot }}
                  />
                  <span>{t(devPresence.labelKey)}</span>
                  <span className="quick-cv-presence-time">{localClockLabel}</span>
                </div>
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

            {/* Live GitHub Activity & Contribution Strip */}
            <div className="quick-cv-github-strip">
              <div className="quick-cv-github-meta">
                <div className="quick-cv-github-head">
                  <Github size={14} />
                  <strong>@{githubData.username || 'YouAreMyHome'}</strong>
                  <span className="quick-cv-github-source">{ghSourceLabel}</span>
                </div>
                <div className="quick-cv-github-stats">
                  <span>
                    <GitBranch size={12} /> {githubData.totalContributions ?? 0}{' '}
                    {t('game.github.commits_label')}
                  </span>
                  <span>
                    • {githubData.currentStreak ?? 1}d {t('game.github.streak_label')}
                  </span>
                  <span>
                    • {githubData.publicRepos ?? 14} {t('game.github.repos_label')}
                  </span>
                  <span>• ★ {githubData.totalStars ?? 0}</span>
                </div>
              </div>

              <div
                className="quick-cv-heatmap-grid"
                aria-label={t('game.github.activity_title')}
                title={t('game.github.activity_title')}
              >
                {(githubData.cells || []).map((cell, idx) => (
                  <span
                    key={cell.date || idx}
                    className={`quick-cv-heat-cell level-${Math.min(4, Math.max(0, cell.level || 0))}`}
                    title={`${cell.date}: ${cell.count} ${t('game.github.commits_label')}`}
                  />
                ))}
              </div>
            </div>

            <div className="quick-cv-projects-grid">
              {filteredProjects.map((project) => {
                const isExpanded = expandedProjectId === project.id
                const featuresList = isEN
                  ? project.featuresEn || project.features || []
                  : project.features || []
                const fullDesc = isEN
                  ? project.fullDescriptionEn || project.fullDescription
                  : project.fullDescription
                const teamLabel = isEN ? project.teamEn || project.team : project.team
                const repoStats = getRepoStatsForProject(githubData, project)
                const relativePush = repoStats?.pushedAt
                  ? formatRelativeCommitTime(repoStats.pushedAt, isEN ? 'en' : 'vi')
                  : ''

                return (
                  <div
                    key={project.id}
                    className={`quick-cv-project-card ${isExpanded ? 'expanded' : ''}`}
                  >
                    <div className="quick-cv-project-top">
                      <div>
                        <h3 className="quick-cv-project-title">{project.title}</h3>
                        <p className="quick-cv-project-meta">
                          {project.role} •{' '}
                          {isEN ? project.durationEn || project.duration : project.duration}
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

                    {repoStats && (
                      <div className="quick-cv-repo-badges">
                        <span className="quick-cv-repo-badge star">
                          <Star size={11} />
                          <span>{repoStats.stars}</span>
                        </span>
                        {repoStats.language && (
                          <span className="quick-cv-repo-badge">{repoStats.language}</span>
                        )}
                        {relativePush && (
                          <span className="quick-cv-repo-badge">
                            <Clock size={11} />
                            <span>
                              {t('game.github.updated_prefix')} {relativePush}
                            </span>
                          </span>
                        )}
                      </div>
                    )}

                    <div className="quick-cv-tags-row">
                      <div className="quick-cv-tags">
                        {(project.tags || []).map((tag) => (
                          <span key={tag} className="quick-cv-tag">
                            {tag}
                          </span>
                        ))}
                      </div>

                      <button
                        type="button"
                        className="quick-cv-case-toggle no-print"
                        aria-expanded={isExpanded}
                        onClick={() => {
                          emitSound('click')
                          setExpandedProjectId(isExpanded ? null : project.id)
                        }}
                      >
                        <span>
                          {isExpanded
                            ? t('game.quickcv.case_study_close')
                            : t('game.quickcv.case_study_open')}
                        </span>
                        {isExpanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                      </button>
                    </div>

                    {isExpanded && (() => {
                      const caseStudy = isEN
                        ? project.caseStudyEn || project.caseStudy
                        : project.caseStudy || project.caseStudyEn
                      return (
                        <div className="quick-cv-case-body no-print">
                          {project.image && (
                            <img
                              src={project.image}
                              alt={project.title}
                              className="quick-cv-case-thumb"
                              loading="lazy"
                            />
                          )}
                          {fullDesc && <p className="quick-cv-case-full">{fullDesc}</p>}
                          {caseStudy && (
                            <div className="quick-cv-case-grid">
                              {[
                                { label: t('panel.case_study_problem'), text: caseStudy.problem },
                                { label: t('panel.case_study_arch'), text: caseStudy.architecture },
                                { label: t('panel.case_study_impact'), text: caseStudy.impact },
                              ]
                                .filter((item) => item.text)
                                .map((item) => (
                                  <div key={item.label} className="quick-cv-case-pill">
                                    <div className="quick-cv-case-sub">{item.label}</div>
                                    <p>{item.text}</p>
                                  </div>
                                ))}
                            </div>
                          )}
                          {teamLabel && (
                            <div className="quick-cv-case-team">
                              <Users size={12} />
                              <span>
                                {t('game.quickcv.team_label')}: {teamLabel}
                              </span>
                            </div>
                          )}
                          {featuresList.length > 0 && (
                            <div className="quick-cv-case-features-wrap">
                              <div className="quick-cv-case-sub">{t('game.quickcv.key_highlights')}</div>
                              <ul className="quick-cv-case-features">
                                {featuresList.map((feat, fIdx) => (
                                  <li key={fIdx}>
                                    <CheckCircle2 size={12} />
                                    <span>{feat}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                      )
                    })()}
                  </div>
                )
              })}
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
