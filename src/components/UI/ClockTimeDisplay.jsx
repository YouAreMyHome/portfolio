import { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import useStore from '../../store/useStore'
import { getDevPresence } from '../../services/githubService'
import { shouldHideRoomChrome, selectIsStudioDark } from '../../utils/uiLayoutState'
import './ClockTime.css'

function ClockTimeDisplay() {
  const showClockTime = useStore((state) => state.showClockTime)
  const hideRoomChrome = useStore(shouldHideRoomChrome)
  const isDark = useStore(selectIsStudioDark)
  const speedrunActive = useStore((state) => state.speedrunActive)
  const visitingRoom = useStore((state) => state.visitingRoom)
  const [time, setTime] = useState(new Date())
  const { t, i18n } = useTranslation()

  useEffect(() => {
    if (!showClockTime || hideRoomChrome) return
    const interval = setInterval(() => setTime(new Date()), 1000)
    return () => clearInterval(interval)
  }, [showClockTime, hideRoomChrome])

  if (!showClockTime || hideRoomChrome || speedrunActive || visitingRoom) return null

  const hours = time.getHours().toString().padStart(2, '0')
  const minutes = time.getMinutes().toString().padStart(2, '0')
  const seconds = time.getSeconds().toString().padStart(2, '0')

  const days = t('clock.days', { returnObjects: true })
  const dayName = Array.isArray(days)
    ? days[time.getDay()]
    : time.toLocaleDateString(i18n.language === 'vi' ? 'vi-VN' : 'en-US', { weekday: 'long' })

  const dateStr =
    i18n.language === 'vi'
      ? `${dayName}, ${time.getDate()}/${time.getMonth() + 1}/${time.getFullYear()}`
      : time.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })

  const presence = getDevPresence(time)

  return (
    <aside className={`clock-time-overlay ${isDark ? 'dark' : ''}`} role="status" aria-live="polite">
      <div className="clock-time-badge">
        <span className="clock-time-icon">🕒</span>
        <div className="clock-time-digits">
          <span className="clock-hours">{hours}</span>
          <span className="clock-separator">:</span>
          <span className="clock-minutes">{minutes}</span>
          <span className="clock-seconds">{seconds}</span>
        </div>
        <span className="clock-divider">•</span>
        <span className="clock-date">{dateStr}</span>
        <span className="clock-divider clock-presence-divider">•</span>
        <span className="clock-presence-pill">
          <span
            className="clock-presence-dot"
            style={{ backgroundColor: presence.dot }}
          />
          <span>{t(presence.labelKey)}</span>
        </span>
      </div>
    </aside>
  )
}

export default ClockTimeDisplay
