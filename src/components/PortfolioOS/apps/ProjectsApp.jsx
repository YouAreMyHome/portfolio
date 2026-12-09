import { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { FolderOpen, FolderSearch, Info, Star, Square } from 'lucide-react'
import { projects } from '../../../data/portfolio'
import dataService from '../../../services/dataService'
import {
  buildFallbackGitHubActivity,
  getGitHubActivity,
  getRepoStatsForProject,
  formatRelativeCommitTime,
} from '../../../services/githubService'

export default function ProjectsApp() {
  const [projectList, setProjectList] = useState(projects)
  const [selectedProject, setSelectedProject] = useState(null)
  const [githubData, setGithubData] = useState(() => buildFallbackGitHubActivity())
  const { i18n } = useTranslation()
  const lf = (vi, en) => (i18n.language === 'en' && en ? en : vi)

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

  const selectedObj = projectList.find((p) => p.id === selectedProject) || null
  const selectedRepoStats = selectedObj ? getRepoStatsForProject(githubData, selectedObj) : null
  const selectedPushTime = selectedRepoStats?.pushedAt
    ? formatRelativeCommitTime(selectedRepoStats.pushedAt, i18n.language)
    : ''

  return (
    <>
      <div className="window-menubar">
        <span className="menu-item">File</span>
        <span className="menu-item">Edit</span>
        <span className="menu-item">View</span>
        <span className="menu-item">Help</span>
      </div>
      <div className="projects-toolbar">
        <button className="toolbar-btn">
          <FolderOpen size={14} /> Open
        </button>
        <button className="toolbar-btn">
          <FolderSearch size={14} /> Find
        </button>
        <button className="toolbar-btn">
          <Info size={14} /> Details
        </button>
      </div>
      <div className="window-content">
        <div className="projects-content">
          <div className="projects-list">
            {projectList.map((project) => {
              const repoStats = getRepoStatsForProject(githubData, project)
              return (
                <div
                  key={project.id}
                  className={`project-item ${selectedProject === project.id ? 'selected' : ''}`}
                  onClick={() => setSelectedProject(project.id)}
                  onDoubleClick={() => project.demo && window.open(project.demo, '_blank')}
                >
                  <span className="project-icon">
                    {project.featured ? <Star size={20} /> : <Square size={20} />}
                  </span>
                  <div className="project-info">
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '8px',
                      }}
                    >
                      <h4>{project.title}</h4>
                      {repoStats && (
                        <span
                          style={{
                            fontSize: '11px',
                            fontWeight: 700,
                            whiteSpace: 'nowrap',
                            opacity: 0.9,
                          }}
                        >
                          ★ {repoStats.stars} • {repoStats.language}
                        </span>
                      )}
                    </div>
                    <p>{lf(project.description, project.descriptionEn)}</p>
                    <div className="project-tags">
                      {project.tags.slice(0, 4).map((tag) => (
                        <span key={tag} className="project-tag">
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>
      <div className="window-statusbar">
        <span className="statusbar-item">{projectList.length} projects</span>
        <span className="statusbar-item">
          {selectedProject
            ? selectedPushTime
              ? lf(
                  `Cập nhật ${selectedPushTime} • Double-click để mở demo`,
                  `Updated ${selectedPushTime} • Double-click to open demo`
                )
              : lf('Double-click để mở demo', 'Double-click to open demo')
            : lf('Chọn một dự án', 'Select a project')}
        </span>
      </div>
    </>
  )
}

