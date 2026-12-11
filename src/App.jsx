import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Suspense, lazy, useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from '@react-three/drei'
import { Analytics } from '@vercel/analytics/react'
import { track } from '@vercel/analytics'
import { Hand, RotateCw } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { ErrorBoundary, WebGLErrorBoundary } from './components/UI/ErrorBoundary'
import Room from './components/Room/Room'
import SpatialAudioBridge from './components/Room/SpatialAudioBridge'
import SceneLighting from './components/Room/SceneLighting'
import CameraController from './components/Room/CameraController'
import AdaptiveFpsGovernor from './components/Room/AdaptiveFpsGovernor'
import HUD from './components/UI/HUD'
import GameHUD from './components/UI/GameHUD'
import RoomMinimap from './components/UI/RoomMinimap'
import DialogueBox from './components/UI/DialogueBox'
import DiscoveryToast from './components/UI/DiscoveryToast'
import MobileGameControls from './components/UI/MobileGameControls'
import ConstructionHUD from './components/UI/ConstructionHUD'
import ClockTimeDisplay from './components/UI/ClockTimeDisplay'
import TransitionOverlay from './components/UI/TransitionOverlay'
import useStore from './store/useStore'
import { useSounds } from './utils/useSounds'
import { useMobile, getGraphicsSettings } from './utils/useMobile'
import { IMAGES } from './data/images'
import { preloadImages } from './utils/preloadImages'
import { clearLoadingMarks, mark, measure } from './utils/loadingMetrics'
import { eventBus, APP_EVENTS } from './utils/eventBus'
import { setCameraInteracting, updateCameraInteractionTime } from './utils/cameraState'
import { shouldHideBottomHints, shouldPause3DCanvas, selectIsStudioDark } from './utils/uiLayoutState'
import { parseRoomUrlParams } from './utils/roomUrlParams'

// Lazy load heavy 3D sub-systems (only mounted when needed)
const BalconyDiorama = lazy(() => import('./components/Room/BalconyDiorama'))
const PostProcessingEffects = lazy(() => import('./components/Room/PostProcessingEffects'))

// Lazy load UI overlay components
const PanelOverlay = lazy(() => import('./components/UI/PanelOverlay'))
const WorkstationOverlay = lazy(() => import('./components/UI/WorkstationOverlay'))
const TVGameOverlay = lazy(() => import('./components/UI/TVGameOverlay'))
const KanbanOverlay = lazy(() => import('./components/UI/KanbanOverlay'))
const MusicPlayer = lazy(() => import('./components/UI/MusicPlayer'))
const PolaroidLightbox = lazy(() => import('./components/UI/PolaroidLightbox'))
const GuestbookOverlay = lazy(() => import('./components/UI/GuestbookOverlay'))
const LeaderboardOverlay = lazy(() => import('./components/UI/LeaderboardOverlay'))
const PhotoMode = lazy(() => import('./components/UI/PhotoMode'))
const ExplorationJournal = lazy(() => import('./components/UI/ExplorationJournal'))
const CustomizerModal = lazy(() => import('./components/UI/CustomizerModal'))
const SocialDock = lazy(() => import('./components/UI/SocialDock'))
const AICompanionModal = lazy(() => import('./components/UI/AICompanionModal'))
const QuickCVOverlay = lazy(() => import('./components/UI/QuickCVOverlay'))
const CommandPalette = lazy(() => import('./components/UI/CommandPalette'))
const CameraDirectorOverlay = lazy(() => import('./components/UI/CameraDirectorOverlay'))
const PortfolioOS = lazy(() => import('./components/PortfolioOS/PortfolioOS'))

/**
 * THE DEV'S PIXEL ROOM
 * 
 * Portfolio cá nhân dạng Isometric 3D Room
 * - Bảng màu nền thống nhất 100% giữa HTML Body, Container Div và Three.js Canvas
 */
const AMBIENT_BG_COLORS = {
  morning: '#eee9e0',
  sunset: '#2a110a',
  rainy: '#18202d',
  night: '#090d16',
  aurora: '#131129',
}

const BALCONY_CITY_BACKDROPS = {
  morning: '/images/balcony-city-day.png',
  sunset: '/images/balcony-city-sunset.png',
  rainy: '/images/balcony-city-night.png',
  night: '/images/balcony-city-night.png',
  aurora: '/images/balcony-city-night.png',
}

const _cityBackdropCache = new Map()
const _cityLoader = new THREE.TextureLoader()

function applyCoverFit(tex, viewW, viewH) {
  if (!tex || !tex.image) return
  const imgW = tex.image.width || 16
  const imgH = tex.image.height || 9
  const viewAspect = (viewW || 16) / Math.max(1, viewH || 9)
  const imgAspect = imgW / Math.max(1, imgH)

  let repeatX = 1
  let repeatY = 1
  let offsetX = 0
  let offsetY = 0

  if (viewAspect > imgAspect) {
    repeatY = imgAspect / viewAspect
    offsetY = (1 - repeatY) / 2
  } else {
    repeatX = viewAspect / imgAspect
    offsetX = (1 - repeatX) / 2
  }

  tex.repeat.set(repeatX, repeatY)
  tex.offset.set(offsetX, offsetY)
  tex.needsUpdate = true
}

// Background color controller component
function BackgroundController() {
  const isNightMode = useStore((state) => state.isNightMode)
  const lightingPreset = useStore((state) => state.lightingPreset)
  const activeSpace = useStore((state) => state.activeSpace)

  useEffect(() => {
    document.body.style.transition = 'background-color 0.6s ease'
    const preset = isNightMode ? 'night' : (lightingPreset || 'morning')
    const bg =
      activeSpace === 'balcony' && preset === 'morning'
        ? '#dbe7f3'
        : AMBIENT_BG_COLORS[preset] || AMBIENT_BG_COLORS.morning
    document.body.style.backgroundColor = bg
  }, [isNightMode, lightingPreset, activeSpace])

  return null
}

// Sound system connector - connects Web Audio and Analytics via AppEventBus
function SoundSystem() {
  const { playSound } = useSounds()

  useEffect(() => {
    const unsubAudio = eventBus.on(APP_EVENTS.AUDIO_PLAY, (name) => {
      playSound(name)
    })
    const unsubAnalytics = eventBus.on(APP_EVENTS.ANALYTICS_TRACK, ({ name, properties }) => {
      try {
        track(name, properties)
      } catch { }
    })
    return () => {
      unsubAudio()
      unsubAnalytics()
    }
  }, [playSound])

  return null
}

// Dynamic scene background mượt mà đồng bộ 100% với body + ảnh nền thành phố khi ở ban công
function SmoothSceneBackground({ targetColor, backdropUrl }) {
  const { scene, size } = useThree()
  const roomBgColorRef = useRef(new THREE.Color(targetColor))
  const targetColorObj = useRef(new THREE.Color(targetColor))

  useEffect(() => {
    targetColorObj.current.set(targetColor)
    if (!backdropUrl) {
      if (!scene.background || !scene.background.isColor) {
        roomBgColorRef.current.copy(targetColorObj.current)
        scene.background = roomBgColorRef.current
      }
    }
  }, [targetColor, backdropUrl, scene])

  useEffect(() => {
    if (!backdropUrl) {
      roomBgColorRef.current.copy(targetColorObj.current)
      scene.background = roomBgColorRef.current
      return undefined
    }

    let cancelled = false
    const cached = _cityBackdropCache.get(backdropUrl)
    if (cached) {
      applyCoverFit(cached, size.width, size.height)
      scene.background = cached
      return undefined
    }

    _cityLoader.load(backdropUrl, (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace
      tex.minFilter = THREE.LinearFilter
      tex.magFilter = THREE.LinearFilter
      tex.generateMipmaps = false
      _cityBackdropCache.set(backdropUrl, tex)
      if (!cancelled) {
        applyCoverFit(tex, size.width, size.height)
        scene.background = tex
      }
    })

    return () => {
      cancelled = true
    }
  }, [backdropUrl, scene, size.width, size.height])

  useFrame((_, delta) => {
    if (!backdropUrl && scene.background && scene.background.isColor) {
      const target = targetColorObj.current
      const diff =
        Math.abs(scene.background.r - target.r) +
        Math.abs(scene.background.g - target.g) +
        Math.abs(scene.background.b - target.b)
      if (diff < 0.0005) {
        if (diff > 0) scene.background.copy(target)
        return
      }
      scene.background.lerp(target, 1 - Math.exp(-3.5 * Math.min(delta, 0.05)))
    }
  })

  return null
}

// Scene component - chứa tất cả 3D elements
function Scene({ isNightMode, graphics = {} }) {
  const { gl, scene, camera } = useThree()
  const controlsRef = useRef()
  // Disable controls when viewing TV (boolean selector prevents re-rendering Scene on other panels)
  const controlsEnabled = useStore((state) => state.activePanel !== 'playground')
  const isSceneReady = useStore((state) => state.isSceneReady)
  const setSceneReady = useStore((state) => state.setSceneReady)
  const lightingPreset = useStore((state) => state.lightingPreset)
  const activeSpace = useStore((state) => state.activeSpace)

  const handleOrbitStart = () => {
    setCameraInteracting(true)
    useStore.getState().setHoveredObject(null)
    document.body.style.cursor = 'grabbing'
  }

  const handleOrbitEnd = () => {
    setCameraInteracting(false)
    document.body.style.cursor = 'auto'
  }

  const handleOrbitChange = () => {
    updateCameraInteractionTime()
  }

  // Bắt tín hiệu frame đầu tiên render xong và pre-compile toàn bộ GPU shaders
  useFrame(() => {
    if (!isSceneReady) {
      mark('loading:first-frame')
      setSceneReady()
      // Pre-compile toàn bộ shader programs bất đồng bộ để triệt tiêu hiện tượng đứng hình tại frame đầu tiên
      if (gl && scene && camera) {
        if (typeof gl.compileAsync === 'function') {
          gl.compileAsync(scene, camera).catch(() => {})
        } else {
          try {
            gl.compile(scene, camera)
          } catch { }
        }
      }
    }
  })

  const {
    postProcessing = true,
  } = graphics

  const activePreset = isNightMode ? 'night' : (lightingPreset || 'morning')
  const sceneBgColor =
    activeSpace === 'balcony' && activePreset === 'morning'
      ? '#dbe7f3'
      : AMBIENT_BG_COLORS[activePreset] || AMBIENT_BG_COLORS.morning
  const balconyBackdropUrl =
    activeSpace === 'balcony'
      ? BALCONY_CITY_BACKDROPS[activePreset] || BALCONY_CITY_BACKDROPS.night
      : null

  return (
    <>
      {/* Dynamic scene background chuyển màu nhung mượt mà hoặc ảnh nền thành phố */}
      <SmoothSceneBackground targetColor={sceneBgColor} backdropUrl={balconyBackdropUrl} />

      <Suspense fallback={null}>
        {/* Dynamic Lighting */}
        <SceneLighting />

        {/* Room (Unmounted cleanly when stepping out to Balcony so 0 indoor raycasts or keyboard leaks occur) */}
        {activeSpace === 'room' && <Room graphics={graphics} />}

        {/* Dedicated Night Balcony Diorama (Lazy-loaded & rendered only when stepping out to Balcony) */}
        <Suspense fallback={null}>
          {activeSpace === 'balcony' && <BalconyDiorama />}
        </Suspense>

        {/* Dynamic Ambient Soundscape Bridge across both spaces */}
        <SpatialAudioBridge />

        {/* Camera Controller - animate camera for TV view */}
        <CameraController controlsRef={controlsRef} />

        {/* Adaptive FPS Governor, Progressive DPR Ramp-up & Synchronous Photo Capture */}
        <AdaptiveFpsGovernor targetDpr={graphics.pixelRatio} />

        {/* OrbitControls - Quán tính xoay mượt mà chuẩn Awwwards */}
        <OrbitControls
          ref={controlsRef}
          enableDamping
          dampingFactor={0.085}
          minZoom={graphics.isMobile ? 22 : graphics.isTablet ? 32 : 40}
          maxZoom={graphics.isMobile ? 130 : 160}
          minAzimuthAngle={-Math.PI / 2.8}
          maxAzimuthAngle={Math.PI / 2.8}
          minPolarAngle={Math.PI / 7}
          maxPolarAngle={Math.PI / 2.3}
          rotateSpeed={1.0}
          enablePan={controlsEnabled}
          enableRotate={controlsEnabled}
          enableZoom={controlsEnabled}
          panSpeed={0.65}
          target={[0, 0.5, 0]}
          touches={{
            ONE: 1, // ROTATE
            TWO: 2  // DOLLY_PAN
          }}
          onStart={handleOrbitStart}
          onEnd={handleOrbitEnd}
          onChange={handleOrbitChange}
        />

        {/* Post-processing Effects (Lazy-loaded in isolated Suspense so main Room renders immediately) */}
        {postProcessing && (
          <Suspense fallback={null}>
            <PostProcessingEffects graphics={graphics} />
          </Suspense>
        )}
      </Suspense>
    </>
  )
}

function AppContent() {
  const isNightMode = useStore((state) => state.isNightMode)
  const lightingPreset = useStore((state) => state.lightingPreset)
  const isSceneReady = useStore((state) => state.isSceneReady)
  const isCriticalAssetsReady = useStore((state) => state.isCriticalAssetsReady)
  const startLoadingSession = useStore((state) => state.startLoadingSession)
  const setCriticalAssetsTotal = useStore((state) => state.setCriticalAssetsTotal)
  const markCriticalAssetLoaded = useStore((state) => state.markCriticalAssetLoaded)
  const markCriticalAssetFailed = useStore((state) => state.markCriticalAssetFailed)
  const setCriticalAssetsReady = useStore((state) => state.setCriticalAssetsReady)
  const setLoadingMetrics = useStore((state) => state.setLoadingMetrics)
  const hasEnteredRoom = useStore((state) => state.hasEnteredRoom)
  const graphicsMode = useStore((state) => state.graphicsMode)
  const { isMobile, isTablet, isTouchDevice, isCompactViewport } = useMobile()
  const graphics = getGraphicsSettings(isMobile, isTablet, graphicsMode)
  const [initialDpr] = useState(() => Math.min(graphics.pixelRatio || 1, 1.0))

  const pause3DCanvas = useStore(shouldPause3DCanvas)

  // Smart idle: dừng render loop khi tab bị ẩn hoặc overlay toàn màn hình che kín 3D Canvas
  const [isTabHidden, setIsTabHidden] = useState(() => typeof document !== 'undefined' && document.hidden)

  useEffect(() => {
    const handleVisibility = () => {
      setIsTabHidden(document.hidden)
    }
    document.addEventListener('visibilitychange', handleVisibility)
    return () => document.removeEventListener('visibilitychange', handleVisibility)
  }, [])

  useEffect(() => {
    const connectionType = navigator.connection?.effectiveType || '4g'
    const saveData = navigator.connection?.saveData
    const minDisplayMs = (saveData || connectionType === '2g' || connectionType === 'slow-2g') ? 1200 : 800

    // Tinh gọn critical assets: chỉ preload 2 hình tranh nhẹ (w_400 ~15kB) để giải phóng hoàn toàn băng thông cho 3D render
    const criticalAssets = [
      IMAGES.polaroid1,
      IMAGES.frame1,
    ]

    const uniqueAssets = [...new Set(criticalAssets.filter(Boolean))]

    clearLoadingMarks()
    mark('loading:start')
    mark('loading:preload-start')

    startLoadingSession({ total: uniqueAssets.length, minDisplayMs })
    setCriticalAssetsTotal(uniqueAssets.length)

    let cancelled = false

    const runPreload = async () => {
      await preloadImages(uniqueAssets, {
        timeoutMs: isMobile ? 3000 : 2000,
        retries: 1,
        onAssetSettled: (result) => {
          if (cancelled) return
          if (result.ok) {
            markCriticalAssetLoaded()
          } else {
            markCriticalAssetFailed()
          }
        },
      })

      if (!cancelled) {
        mark('loading:preload-done')
        setCriticalAssetsReady(true)
      }
    }

    runPreload()

    return () => {
      cancelled = true
    }
  }, [
    isMobile,
    startLoadingSession,
    setCriticalAssetsTotal,
    markCriticalAssetLoaded,
    markCriticalAssetFailed,
    setCriticalAssetsReady,
    setLoadingMetrics,
  ])

  useEffect(() => {
    if (!isSceneReady || !isCriticalAssetsReady) return

    const preloadMs = measure('loading:preload', 'loading:preload-start', 'loading:preload-done')
    const waitFrameMs = measure('loading:wait-first-frame', 'loading:preload-done', 'loading:first-frame')

    setLoadingMetrics((prev) => ({
      ...(prev || {}),
      preloadMs,
      waitFrameMs,
    }))
  }, [isSceneReady, isCriticalAssetsReady, setLoadingMetrics])

  // Chỉ nạp trước các overlays phổ biến nhất sau khi phòng đã ổn định (giảm bandwidth/main-thread jitter lúc khởi tạo)
  useEffect(() => {
    if (!hasEnteredRoom) return

    const timer = setTimeout(() => {
      const idleCallback = typeof window !== 'undefined' && window.requestIdleCallback
        ? window.requestIdleCallback
        : (cb) => setTimeout(cb, 800)

      idleCallback(() => {
        import('./components/UI/PanelOverlay')
        import('./components/UI/QuickCVOverlay')
        import('./components/UI/CommandPalette')
      })
    }, 2500)

    return () => clearTimeout(timer)
  }, [hasEnteredRoom])

  // Direct ?cv=1 / /admin / ?recruiter=1 / ?preset=... URL entry + Ctrl+K & Escape handler
  useEffect(() => {
    let recruiterTourTimer = null
    try {
      const { openCV, openAdmin, startRecruiterTour, moodOverrides } = parseRoomUrlParams(
        window.location.search,
        window.location.pathname
      )
      const st = useStore.getState()

      if (moodOverrides.lightingPreset) {
        st.setLightingPreset?.(moodOverrides.lightingPreset)
      }
      if (moodOverrides.wallTheme) {
        st.setWallTheme?.(moodOverrides.wallTheme)
      }
      if (moodOverrides.rugTheme) {
        st.setRugTheme?.(moodOverrides.rugTheme)
      }
      if (moodOverrides.deskLedTheme) {
        st.setDeskLedTheme?.(moodOverrides.deskLedTheme)
      }
      if (moodOverrides.catTheme) {
        st.setCatTheme?.(moodOverrides.catTheme)
      }
      if (moodOverrides.activeSpace) {
        st.setActiveSpace?.(moodOverrides.activeSpace, { silent: true })
      }
      if (openCV) {
        st.openQuickCV()
      }
      if (openAdmin) {
        st.openAdmin()
      }
      if (startRecruiterTour && !openCV && !openAdmin) {
        st.enterRoom?.()
        st.completeWelcomeExit?.()
        recruiterTourTimer = setTimeout(() => {
          useStore.getState().startExpressTour?.()
        }, 900)
      }
    } catch { }

    const onGlobalKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        e.stopPropagation()
        useStore.getState().toggleCommandPalette()
        return
      }

      if (e.key !== 'Escape') return
      const s = useStore.getState()
      if (s.showPortfolioOS || s.showAdmin) return
      let handled = false

      if (s.showCommandPalette) {
        s.closeCommandPalette()
        handled = true
      } else if (s.showQuickCV) {
        s.closeQuickCV()
        handled = true
      } else if (s.showKanbanBoard) {
        s.closeKanbanBoard()
        handled = true
      } else if (s.showCustomizer) {
        s.closeCustomizer()
        handled = true
      } else if (s.showAICompanion) {
        s.closeAICompanion()
        handled = true
      } else if (s.showSocialPanel) {
        s.closeSocialPanel()
        handled = true
      } else if (s.showGuestbook) {
        s.closeGuestbook()
        handled = true
      } else if (s.showLeaderboard) {
        s.closeLeaderboard()
        handled = true
      } else if (s.activeDialogue) {
        s.closeDialogue()
        handled = true
      } else if (s.activePanel && s.activePanel !== 'playground' && s.activePanel !== 'projects') {
        s.closePanel()
        handled = true
      }

      if (handled) {
        e.preventDefault()
        e.stopPropagation()
      }
    }

    window.addEventListener('keydown', onGlobalKeyDown, true)
    return () => {
      if (recruiterTourTimer) clearTimeout(recruiterTourTimer)
      window.removeEventListener('keydown', onGlobalKeyDown, true)
    }
  }, [])

  const activePreset = isNightMode ? 'night' : (lightingPreset || 'morning')
  const currentBgColor = AMBIENT_BG_COLORS[activePreset] || AMBIENT_BG_COLORS.morning

  return (
    <div className="w-full h-full" style={{
      backgroundColor: currentBgColor,
      transition: 'background-color 0.6s ease'
    }}>
      <BackgroundController />
      <SoundSystem />
      <WebGLErrorBoundary>
        <Canvas
          frameloop={isTabHidden || pause3DCanvas ? 'never' : 'always'}
          orthographic
          camera={{
            position: [10, 10, 10],
            zoom: graphics.zoom,
            near: 0.1,
            far: 100
          }}
          shadows={graphics.shadows ? "soft" : false}
          gl={{
            antialias: graphics.antialias,
            powerPreference: isMobile ? "low-power" : "high-performance",
            alpha: false,
            stencil: false,
            depth: true
          }}
          dpr={initialDpr}
          onCreated={({ gl, camera }) => {
            gl.toneMappingExposure = 1.06
            camera.lookAt(0, 0, 0)
          }}
        >
          <Scene isNightMode={isNightMode} graphics={graphics} />
        </Canvas>
      </WebGLErrorBoundary>

      <Suspense fallback={<OverlayFallback />}>
        {/* State-gated HTML Overlay Hosts (0 JS parsed/mounted until activated) */}
        <PanelOverlayHost />
        <WorkstationOverlayHost />
        <TVGameOverlayHost />
        <KanbanOverlayHost />
        <GuestbookOverlayHost />
        <LeaderboardOverlayHost />
        <PhotoModeHost />
        <ExplorationJournalHost />
        <CustomizerModalHost />
        <SocialDockHost />
        <AICompanionModalHost />
        <QuickCVOverlayHost />
        <CommandPaletteHost />
        <CameraDirectorOverlayHost />

        {/* Widow 11 Pro Max Full-Viewport Desktop */}
        <PortfolioOSHost />
      </Suspense>

      {/* Architectural Procedural Genesis HUD */}
      <ConstructionHUD />

      {/* Game HUD, Minimap, RPG Dialogue, Toasts & Mobile Controls */}
      <GameHUD isTouchDevice={isTouchDevice} isCompactViewport={isCompactViewport} />
      <RoomMinimap />
      <DialogueBox />
      <DiscoveryToast />
      <MobileGameControls isTouchDevice={isTouchDevice} />

      {/* HUD */}
      <HUD isTouchDevice={isTouchDevice} />

      <Suspense fallback={<OverlayFallback />}>
        {/* Music Player - Sticky host once opened or playing so Lo-Fi persists */}
        <MusicPlayerHost />
      </Suspense>

      {/* Clock Time Display */}
      <ClockTimeDisplay />

      {/* Scene Transition Overlay — chạy khi toggle day/night */}
      <TransitionOverlay />

      <Suspense fallback={<OverlayFallback />}>
        {/* Polaroid Lightbox */}
        <PolaroidLightboxHost />
      </Suspense>

      {/* Mobile touch hint */}
      {isTouchDevice && <MobileTouchHint />}

      {/* Vercel Analytics */}
      <Analytics />
    </div>
  )
}

function OverlayFallback() {
  const isDark = useStore(selectIsStudioDark)
  return (
    <div
      style={{
        fontFamily: 'var(--studio-font)',
        position: 'fixed',
        right: 14,
        bottom: 14,
        zIndex: 80,
        fontSize: 12,
        fontWeight: 600,
        color: isDark ? 'var(--studio-muted-dark)' : 'var(--studio-muted)',
        background: isDark ? 'var(--studio-surface-dark)' : 'var(--studio-surface)',
        border: `1px solid ${isDark ? 'var(--studio-border-dark)' : 'var(--studio-border)'}`,
        boxShadow: isDark ? 'var(--studio-shadow-dark)' : 'var(--studio-shadow)',
        padding: '6px 12px',
        borderRadius: 999,
        pointerEvents: 'none',
      }}
    >
      Loading UI...
    </div>
  )
}

/**
 * Mobile touch hint - shows briefly on first load
 */
function MobileTouchHint() {
  const [show, setShow] = useState(true)
  const hasEnteredRoom = useStore((state) => state.hasEnteredRoom)
  const showWelcome = useStore((state) => state.showWelcome)
  const gameMode = useStore((state) => state.gameMode)
  const hideBottomHints = useStore(shouldHideBottomHints)
  const isDark = useStore(selectIsStudioDark)
  const { t } = useTranslation()

  useEffect(() => {
    if (!hasEnteredRoom || showWelcome) return
    const timer = setTimeout(() => setShow(false), 4000)
    return () => clearTimeout(timer)
  }, [hasEnteredRoom, showWelcome])

  if (!show || !hasEnteredRoom || showWelcome || gameMode === 'explore' || hideBottomHints) return null

  return (
    <div className="mobile-touch-hint">
      <div className={`touch-hint-content ${isDark ? 'dark' : ''}`}>
        <span className="touch-icon"><Hand size={17} /></span>
        <span>{t('app.touch_interact')}</span>
        <span className="touch-icon rotate"><RotateCw size={17} /></span>
        <span>{t('app.swipe_rotate')}</span>
      </div>
    </div>
  )
}

function App() {
  return (
    <ErrorBoundary resetable>
      <AppContent />
    </ErrorBoundary>
  )
}

function PanelOverlayHost() {
  const activePanel = useStore((state) => state.activePanel)
  const showEasterEgg = useStore((state) => state.showEasterEgg)
  if (!((activePanel && activePanel !== 'playground' && activePanel !== 'projects') || showEasterEgg)) return null
  return <PanelOverlay />
}

function WorkstationOverlayHost() {
  const activePanel = useStore((state) => state.activePanel)
  if (activePanel !== 'projects') return null
  return <WorkstationOverlay />
}

function TVGameOverlayHost() {
  const activePanel = useStore((state) => state.activePanel)
  if (activePanel !== 'playground') return null
  return <TVGameOverlay />
}

function KanbanOverlayHost() {
  const showKanbanBoard = useStore((state) => state.showKanbanBoard)
  if (!showKanbanBoard) return null
  return <KanbanOverlay />
}

function GuestbookOverlayHost() {
  const showGuestbook = useStore((state) => state.showGuestbook)
  if (!showGuestbook) return null
  return <GuestbookOverlay />
}

function LeaderboardOverlayHost() {
  const showLeaderboard = useStore((state) => state.showLeaderboard)
  if (!showLeaderboard) return null
  return <LeaderboardOverlay />
}

function PhotoModeHost() {
  const showPhotoMode = useStore((state) => state.showPhotoMode)
  if (!showPhotoMode) return null
  return <PhotoMode />
}

function ExplorationJournalHost() {
  const showJournal = useStore((state) => state.showJournal)
  if (!showJournal) return null
  return <ExplorationJournal />
}

function CustomizerModalHost() {
  const showCustomizer = useStore((state) => state.showCustomizer)
  if (!showCustomizer) return null
  return <CustomizerModal />
}

function SocialDockHost() {
  const hasEnteredRoom = useStore((state) => state.hasEnteredRoom)
  const showSocialPanel = useStore((state) => state.showSocialPanel)
  if (!hasEnteredRoom && !showSocialPanel) return null
  return <SocialDock />
}

function AICompanionModalHost() {
  const showAICompanion = useStore((state) => state.showAICompanion)
  if (!showAICompanion) return null
  return <AICompanionModal />
}

function QuickCVOverlayHost() {
  const showQuickCV = useStore((state) => state.showQuickCV)
  if (!showQuickCV) return null
  return <QuickCVOverlay />
}

function CommandPaletteHost() {
  const showCommandPalette = useStore((state) => state.showCommandPalette)
  if (!showCommandPalette) return null
  return <CommandPalette />
}

function CameraDirectorOverlayHost() {
  const directorMode = useStore((state) => state.directorMode)
  if (!directorMode) return null
  return <CameraDirectorOverlay />
}

function MusicPlayerHost() {
  const showMusicPlayer = useStore((state) => state.showMusicPlayer)
  const isRecordPlaying = useStore((state) => state.isRecordPlaying)
  const [hasActivated, setHasActivated] = useState(() => Boolean(showMusicPlayer || isRecordPlaying))

  useEffect(() => {
    if (showMusicPlayer || isRecordPlaying) {
      setHasActivated(true)
    }
  }, [showMusicPlayer, isRecordPlaying])

  if (!hasActivated) return null
  return <MusicPlayer />
}

function PolaroidLightboxHost() {
  const polaroidImages = useStore((state) => state.polaroidImages)
  if (!polaroidImages || polaroidImages.length === 0) return null
  return <PolaroidLightbox />
}

function PortfolioOSHost() {
  const showPortfolioOS = useStore((state) => state.showPortfolioOS)
  const setShowPortfolioOS = useStore((state) => state.setShowPortfolioOS)
  const setActivePanel = useStore((state) => state.setActivePanel)

  if (!showPortfolioOS) return null

  return (
    <PortfolioOS
      onExit={() => {
        setShowPortfolioOS(false)
        if (typeof window !== 'undefined' && window.location.pathname.startsWith('/admin')) {
          window.history.replaceState(null, '', '/')
        }
      }}
      onViewDesk={() => {
        setShowPortfolioOS(false)
        setActivePanel('projects')
      }}
    />
  )
}

export default App
