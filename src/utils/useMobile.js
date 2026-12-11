import { useState, useEffect } from 'react'

/**
 * Hook to detect mobile device and screen size
 * Used for performance optimization and UI adjustments
 */
function detectDeviceMetrics() {
  if (typeof window === 'undefined') {
    return {
      isMobile: false,
      isTablet: false,
      isTouchDevice: false,
      isLandscapeMobile: false,
      isCompactViewport: false,
      screenSize: 'desktop',
    }
  }

  const width = window.innerWidth
  const height = window.innerHeight

  // Touch detection
  const isTouchDevice =
    'ontouchstart' in window ||
    navigator.maxTouchPoints > 0 ||
    (typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches)

  // Screen size categories
  const isMobile = width <= 480
  const isTablet = width > 480 && width <= 1024
  const isLandscapeMobile = Boolean(
    width > height && ((isTouchDevice && height <= 520) || (height <= 500 && width <= 960))
  )
  const isCompactViewport = Boolean(width <= 768 || (height <= 520 && width > height))
  const screenSize = isMobile ? 'mobile' : isTablet ? 'tablet' : 'desktop'

  return {
    isMobile,
    isTablet,
    isTouchDevice,
    isLandscapeMobile,
    isCompactViewport,
    screenSize,
  }
}

export function useMobile() {
  const [metrics, setMetrics] = useState(() => detectDeviceMetrics())

  useEffect(() => {
    const checkDevice = () => {
      const next = detectDeviceMetrics()
      setMetrics((prev) => {
        if (
          prev.isMobile === next.isMobile &&
          prev.isTablet === next.isTablet &&
          prev.isTouchDevice === next.isTouchDevice &&
          prev.isLandscapeMobile === next.isLandscapeMobile &&
          prev.isCompactViewport === next.isCompactViewport &&
          prev.screenSize === next.screenSize
        ) {
          return prev
        }
        return next
      })
    }

    checkDevice()
    window.addEventListener('resize', checkDevice)
    window.addEventListener('orientationchange', checkDevice)

    return () => {
      window.removeEventListener('resize', checkDevice)
      window.removeEventListener('orientationchange', checkDevice)
    }
  }, [])

  return {
    ...metrics,
    isSmallScreen: metrics.isMobile || metrics.isTablet
  }
}

/**
 * Get optimized graphics settings based on device
 * Full quality for all devices with mathematically responsive zoom
 */
export function getGraphicsSettings(isMobile, isTablet, graphicsMode = 'smooth') {
  const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1
  const width = typeof window !== 'undefined' ? window.innerWidth : 1200
  const height = typeof window !== 'undefined' ? window.innerHeight : 800
  const aspect = width / height
  const isHigh = graphicsMode === 'high'

  // Tính toán zoom ban đầu chuẩn xác theo tỉ lệ màn hình
  const responsiveZoom = aspect < 0.65
    ? Math.max(34, Math.round(width / 10.0))
    : aspect < 1.0
      ? Math.max(48, Math.round(width / 10.8))
      : aspect < 1.3
        ? Math.max(65, Math.round(width / 12.0))
        : 95

  // Mobile ưu tiên FPS ổn định, giảm các hiệu ứng nặng GPU.
  if (isMobile) {
    return {
      shadows: false,
      postProcessing: false,
      pixelRatio: Math.min(dpr, 1.35),
      antialias: true,
      aoSamples: 4,
      bloomIntensity: 0.22,
      softShadows: false,
      shadowSamples: 4,
      shadowSize: 16,
      contactShadows: false,
      contactShadowFramesMain: 1,
      contactShadowFramesRug: 1,
      contactShadowResolutionMain: 256,
      contactShadowResolutionRug: 128,
      composerMultisampling: 0,
      zoom: responsiveZoom,
      isMobile: true,
    }
  }

  // Tablet giữ phần lớn trải nghiệm visual nhưng giới hạn chi phí render.
  if (isTablet) {
    return {
      shadows: true,
      postProcessing: isHigh,
      pixelRatio: Math.min(dpr, isHigh ? 1.6 : 1.35),
      antialias: true,
      aoSamples: 6,
      bloomIntensity: 0.28,
      softShadows: false,
      shadowSamples: 8,
      shadowSize: 20,
      contactShadows: true,
      contactShadowFramesMain: 1,
      contactShadowFramesRug: 1,
      contactShadowResolutionMain: 256,
      contactShadowResolutionRug: 128,
      composerMultisampling: 0,
      zoom: responsiveZoom,
      isTablet: true,
    }
  }

  // Desktop: 'smooth' dùng MSAA gốc không qua multi-pass EffectComposer để đạt 60-120 FPS cực mượt;
  // 'high' bật Bloom + SMAA + ACES Filmic.
  return {
    shadows: true,
    postProcessing: isHigh,
    pixelRatio: Math.min(dpr, isHigh ? 1.75 : 1.5),
    antialias: true,
    aoSamples: 8,
    bloomIntensity: 0.35,
    softShadows: isHigh,
    shadowSamples: 8,
    shadowSize: 20,
    contactShadows: true,
    contactShadowFramesMain: 1,
    contactShadowFramesRug: 1,
    contactShadowResolutionMain: 256,
    contactShadowResolutionRug: 128,
    composerMultisampling: 0,
    zoom: responsiveZoom,
    isMobile: false,
  }
}

export default useMobile
