import { useState, useRef, useEffect, useCallback, useMemo, memo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import InteractiveObject from './InteractiveObject'
import useStore from '../../store/useStore'
import { eventBus, APP_EVENTS } from '../../utils/eventBus'

/**
 * DigitalGallery - Khung tranh điện tử tương tác
 * 
 * Features:
 * - Click để chuyển ảnh
 * - Tự động slideshow
 * - Hiệu ứng chuyển ảnh mượt
 * - Phát sáng như màn hình điện tử
 * - Viền LED khi đang active
 * 
 * Để thêm ảnh: chỉ cần copy ảnh vào thư mục public/assets/gallery/
 * Hỗ trợ: jpg, jpeg, png, gif, webp
 */

import { IMAGES } from '../../data/images'

// Ảnh gallery lấy từ Cloudinary (cấu hình trong src/data/images.js)
const GALLERY_IMAGES = IMAGES.gallery

// Fallback colors nếu không có ảnh
const FALLBACK_COLORS = [
  '#1e3a5f',
  '#2d1b4e',
  '#1a3d2e',
  '#3d2b1a',
  '#3d1a2b',
]

function DigitalGallery({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  size = [0.5, 0.65],
  autoSlide = true,
  slideInterval = 8000, // 8 giây
}) {
  const hasEnteredRoom = useStore((state) => state.hasEnteredRoom)
  const [currentIndex, setCurrentIndex] = useState(0)
  const [isTransitioning, setIsTransitioning] = useState(false)
  const [isHovered, setIsHovered] = useState(false)
  const [texturesLoaded, setTexturesLoaded] = useState(false)
  const [textureArray, setTextureArray] = useState([])
  const [communityUrls, setCommunityUrls] = useState([])
  const frameRef = useRef()
  const screenRef = useRef()
  const glowRef = useRef()
  const textureCacheRef = useRef(new Map())

  const allImageUrls = useMemo(
    () => Array.from(new Set([...communityUrls, ...GALLERY_IMAGES])).slice(0, 12),
    [communityUrls]
  )
  const imageCount = allImageUrls.length

  useEffect(() => {
    if (!hasEnteredRoom) return undefined

    let mounted = true
    const loadCommunity = () => {
      import('../../services/dataService')
        .then(({ dataService }) => dataService.getCommunityPhotos(6))
        .then((rows) => {
          if (!mounted || !Array.isArray(rows)) return
          setCommunityUrls(rows.map((r) => r.image_url).filter(Boolean))
        })
        .catch(() => { })
    }

    const idleTimer = setTimeout(loadCommunity, 1400)
    const unsub = eventBus.on(APP_EVENTS.COMMUNITY_PHOTOS_UPDATED, (entry) => {
      if (!mounted) return
      if (entry?.image_url) {
        setCommunityUrls((prev) => [entry.image_url, ...prev.filter((u) => u !== entry.image_url)].slice(0, 6))
        setCurrentIndex(0)
      } else {
        loadCommunity()
      }
    })

    return () => {
      mounted = false
      clearTimeout(idleTimer)
      unsub()
    }
  }, [hasEnteredRoom])

  useEffect(() => {
    if (imageCount === 0) {
      setTexturesLoaded(true)
      return
    }

    let active = true
    let loadRestTimer = null
    const loader = new THREE.TextureLoader()
    loader.setCrossOrigin('anonymous')
    const cache = textureCacheRef.current

    const syncFromCache = () => {
      const next = allImageUrls.map((url) => cache.get(url) || null)
      setTextureArray(next)
    }

    const configureTexture = (texture) => {
      texture.colorSpace = THREE.SRGBColorSpace
      texture.minFilter = THREE.LinearFilter
      texture.magFilter = THREE.LinearFilter
      texture.generateMipmaps = false
      texture.needsUpdate = true
    }

          const loadUrl = (url, onDone) => {
            if (cache.has(url)) {
              syncFromCache()
              onDone?.()
              return
            }
            loader.load(
              url,
              (texture) => {
                if (!active) return
            configureTexture(texture)
            cache.set(url, texture)
            syncFromCache()
            onDone?.()
          },
            undefined,
          (err) => {
            console.warn('[DigitalGallery] Slide load failed:', err)
            onDone?.()
          }
      )
      }

  syncFromCache()
  loadUrl(allImageUrls[0], () => {
    if (!active) return
    setTexturesLoaded(true)
    loadRestTimer = setTimeout(() => {
      if (!active) return
      for (let i = 1; i < imageCount; i++) {
        loadUrl(allImageUrls[i])
      }
    }, 1800)
  })

  return () => {
    active = false
    if (loadRestTimer) clearTimeout(loadRestTimer)
  }
  }, [allImageUrls, imageCount])

// Chuyển ảnh tiếp theo
const nextImage = useCallback(() => {
  if (isTransitioning || imageCount === 0) return

  setIsTransitioning(true)
  setTimeout(() => {
    setCurrentIndex((prev) => (prev + 1) % imageCount)
    setIsTransitioning(false)
  }, 300)
}, [isTransitioning, imageCount])

// Auto slideshow
useEffect(() => {
  if (!autoSlide || !texturesLoaded) return

  const interval = setInterval(() => {
    nextImage()
  }, slideInterval)

  return () => clearInterval(interval)
}, [autoSlide, slideInterval, texturesLoaded, nextImage])

// Animation cho glow effect
useFrame((state) => {
  if (glowRef.current) {
    const pulse = Math.sin(state.clock.elapsedTime * 2) * 0.1 + 0.9
    glowRef.current.material.opacity = isHovered ? 0.6 : pulse * 0.3
  }

  if (screenRef.current) {
    // Slight emissive pulse
    const emissivePulse = Math.sin(state.clock.elapsedTime * 1.5) * 0.05 + 0.95
    screenRef.current.material.emissiveIntensity = emissivePulse * (isHovered ? 0.5 : 0.3)
  }
})

const [frameWidth, frameHeight] = size
const screenWidth = frameWidth - 0.08
const screenHeight = frameHeight - 0.08

// Get current texture or use fallback
const currentTexture = texturesLoaded && textureArray[currentIndex]
  ? textureArray[currentIndex]
  : null

return (
  <InteractiveObject
    name="digitalgallery"
    onClick={nextImage}
    onPointerEnter={() => setIsHovered(true)}
    onPointerLeave={() => setIsHovered(false)}
  >
    <group position={position} rotation={rotation}>
      {/* Frame - Khung màu tối */}
      <mesh ref={frameRef}>
        <boxGeometry args={[frameWidth, frameHeight, 0.04]} />
        <meshStandardMaterial
          color="#1a1a1a"
          roughness={0.3}
          metalness={0.5}
        />
      </mesh>

      {/* LED Strip viền - Glowing border */}
      <mesh ref={glowRef} position={[0, 0, 0.021]}>
        <planeGeometry args={[frameWidth - 0.02, frameHeight - 0.02]} />
        <meshBasicMaterial
          color="#00ffff"
          transparent
          opacity={0.3}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>

      {/* Inner bezel - Viền trong */}
      <mesh position={[0, 0, 0.022]}>
        <boxGeometry args={[screenWidth + 0.02, screenHeight + 0.02, 0.01]} />
        <meshStandardMaterial color="#0a0a0a" />
      </mesh>

      {/* Screen - Màn hình chính */}
      <mesh
        ref={screenRef}
        position={[0, 0, 0.03]}
        scale={isTransitioning ? [0.98, 0.98, 1] : [1, 1, 1]}
      >
        <planeGeometry args={[screenWidth, screenHeight]} />
        {currentTexture ? (
          <meshStandardMaterial
            key={currentTexture.uuid}
            map={currentTexture}
            emissive="#ffffff"
            emissiveMap={currentTexture}
            emissiveIntensity={0.15}
            roughness={0.4}
            toneMapped={false}
          />
        ) : (
          <meshStandardMaterial
            color={FALLBACK_COLORS[currentIndex % FALLBACK_COLORS.length]}
            emissive={FALLBACK_COLORS[currentIndex % FALLBACK_COLORS.length]}
            emissiveIntensity={0.3}
            toneMapped={false}
          />
        )}
      </mesh>

      {/* Screen reflection overlay */}
      <mesh position={[0, 0, 0.032]}>
        <planeGeometry args={[screenWidth, screenHeight]} />
        <meshBasicMaterial
          color="#ffffff"
          transparent
          opacity={isHovered ? 0.08 : 0.03}
          depthWrite={false}
          polygonOffset
          polygonOffsetFactor={-1}
        />
      </mesh>

      {/* Navigation indicator dots */}
      <group position={[0, -screenHeight / 2 - 0.03, 0.033]}>
            {Array.from({ length: Math.min(imageCount, 10) }).map((_, idx) => (
              <mesh key={idx} position={[(idx - (Math.min(imageCount, 10) - 1) / 2) * 0.038, 0, 0]}>
                <circleGeometry args={[0.008, 8]} />
                <meshBasicMaterial
                  color={idx === currentIndex % Math.min(imageCount, 10) ? '#00ffff' : '#333333'}
                  depthWrite={false}
                />
              </mesh>
            ))}
          </group>
      </group>
  </InteractiveObject>
)
}

export default memo(DigitalGallery)
