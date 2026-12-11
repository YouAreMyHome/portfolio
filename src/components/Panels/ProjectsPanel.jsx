import { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { Star, Code, ExternalLink, ChevronDown, ChevronUp, CheckCircle2, Clock } from 'lucide-react'
import { projects } from '../../data/portfolio'
import dataService from '../../services/dataService'
import { emitSound } from '../../utils/eventBus'
import {
  buildFallbackGitHubActivity,
  getGitHubActivity,
  getRepoStatsForProject,
  formatRelativeCommitTime,
} from '../../services/githubService'

export default function ProjectsPanel() {
  const [projectList, setProjectList] = useState(projects)
  const [expandedId, setExpandedId] = useState(null)
  const [githubData, setGithubData] = useState(() => buildFallbackGitHubActivity())
  const { t, i18n } = useTranslation()
  const lang = i18n.language
  const lf = (vi, en) => (lang === 'en' && en ? en : vi)

  useEffect(() => {
    let active = true
    dataService.getProjects().then((data) => {
      if (active && data && data.length > 0) setProjectList(data)
    })
    getGitHubActivity()
      .then((activity) => {
        if (active && activity) setGithubData(activity)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  return (
    <div className="panel-content">
      <h2>{t('panel.projects')}</h2>
      <div className="projects-grid">
        {projectList.map((project) => {
          const isExpanded = expandedId === project.id
          const features = lf(project.features, project.featuresEn) || []
          const fullDesc = lf(project.fullDescription, project.fullDescriptionEn)
          const repoStats = getRepoStatsForProject(githubData, project)
          const relativePush = repoStats?.pushedAt
            ? formatRelativeCommitTime(repoStats.pushedAt, lang?.startsWith('en') ? 'en' : 'vi')
            : ''
          return (
            <div key={project.id} className={`project-card ${project.featured ? 'featured' : ''}`}>
              <div className="project-header">
                <h3>{project.title}</h3>
                {project.featured && (
                  <span className="featured-badge">
                    <Star size={14} /> {t('panel.featured')}
                  </span>
                )}
              </div>
              {repoStats && (
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    gap: '6px',
                    marginBottom: '8px',
                  }}
                >
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      padding: '2px 8px',
                      borderRadius: '999px',
                      fontSize: '11px',
                      fontWeight: 600,
                      color: '#fbbf24',
                      background: 'rgba(245, 158, 11, 0.12)',
                      border: '1px solid rgba(245, 158, 11, 0.3)',
                    }}
                  >
                    <Star size={11} /> {repoStats.stars}
                  </span>
                  {repoStats.language && (
                    <span
                      style={{
                        padding: '2px 8px',
                        borderRadius: '999px',
                        fontSize: '11px',
                        fontWeight: 600,
                        color: '#cbd5e1',
                        background: 'rgba(148, 163, 184, 0.14)',
                        border: '1px solid rgba(148, 163, 184, 0.25)',
                      }}
                    >
                      {repoStats.language}
                    </span>
                  )}
                  {relativePush && (
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        padding: '2px 8px',
                        borderRadius: '999px',
                        fontSize: '11px',
                        color: '#94a3b8',
                        background: 'rgba(15, 23, 42, 0.45)',
                        border: '1px solid rgba(148, 163, 184, 0.2)',
                      }}
                    >
                      <Clock size={11} /> {t('game.github.updated_prefix')} {relativePush}
                    </span>
                  )}
                </div>
              )}
              <p>{lf(project.description, project.descriptionEn)}</p>
              <div className="tech-tags">
                {project.tags.map((tag) => (
                  <span key={tag}>{tag}</span>
                ))}
              </div>
              <div className="project-links">
                {project.github && (
                  <a href={project.github} target="_blank" rel="noopener noreferrer">
                    <Code size={14} /> {t('panel.code')}
                  </a>
                )}
                {project.demo && (
                  <a href={project.demo} target="_blank" rel="noopener noreferrer">
                    <ExternalLink size={14} /> {t('panel.demo')}
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => {
                    emitSound('click')
                    setExpandedId(isExpanded ? null : project.id)
                  }}
                  style={{
                    marginLeft: 'auto',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    padding: '6px 10px',
                    borderRadius: '6px',
                    border: '1px solid rgba(148, 163, 184, 0.25)',
                    background: 'rgba(148, 163, 184, 0.1)',
                    color: '#e2e8f0',
                    fontSize: '12px',
                    fontWeight: 600,
                    cursor: 'pointer',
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
                const caseStudy = lf(project.caseStudy, project.caseStudyEn)
                return (
                  <div
                    style={{
                      marginTop: '12px',
                      paddingTop: '12px',
                      borderTop: '1px dashed rgba(148, 163, 184, 0.25)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '10px',
                    }}
                  >
                    {project.image && (
                      <img
                        src={project.image}
                        alt={project.title}
                        loading="lazy"
                        style={{
                          width: '100%',
                          aspectRatio: '16 / 9',
                          objectFit: 'cover',
                          borderRadius: '8px',
                          border: '1px solid rgba(148, 163, 184, 0.2)',
                        }}
                      />
                    )}
                    {fullDesc && (
                      <p style={{ fontSize: '12.5px', lineHeight: 1.55, color: '#cbd5e1', margin: 0 }}>
                        {fullDesc}
                      </p>
                    )}
                    {caseStudy && (
                      <div
                        style={{
                          display: 'grid',
                          gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
                          gap: '8px',
                        }}
                      >
                        {[
                          { label: t('panel.case_study_problem'), text: caseStudy.problem },
                          { label: t('panel.case_study_arch'), text: caseStudy.architecture },
                          { label: t('panel.case_study_impact'), text: caseStudy.impact },
                        ]
                          .filter((item) => item.text)
                          .map((item) => (
                            <div
                              key={item.label}
                              style={{
                                padding: '8px 10px',
                                borderRadius: '8px',
                                background: 'rgba(15, 23, 42, 0.45)',
                                border: '1px solid rgba(148, 163, 184, 0.2)',
                              }}
                            >
                              <div
                                style={{
                                  fontSize: '10.5px',
                                  fontWeight: 700,
                                  textTransform: 'uppercase',
                                  letterSpacing: '0.04em',
                                  color: '#38bdf8',
                                  marginBottom: '4px',
                                }}
                              >
                                {item.label}
                              </div>
                              <div style={{ fontSize: '11.5px', lineHeight: 1.45, color: '#cbd5e1' }}>
                                {item.text}
                              </div>
                            </div>
                          ))}
                      </div>
                    )}
                    {Array.isArray(features) && features.length > 0 && (
                      <ul
                        style={{
                          listStyle: 'none',
                          padding: 0,
                          margin: 0,
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '4px',
                        }}
                      >
                        {features.map((feat, idx) => (
                          <li
                            key={idx}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '6px',
                              fontSize: '12px',
                              color: '#94a3b8',
                            }}
                          >
                            <CheckCircle2 size={12} style={{ color: '#38bdf8', flexShrink: 0 }} />
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )
              })()}
            </div>
          )
        })}
      </div>
    </div>
  )
}

