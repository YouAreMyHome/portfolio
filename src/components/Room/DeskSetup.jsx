import { useRef, useEffect, useState, memo, lazy, Suspense } from 'react'
import { useFrame } from '@react-three/fiber'
import { RoundedBox, ContactShadows, Html } from '@react-three/drei'
import * as THREE from 'three'
import { COLORS } from './colors'
import useStore from '../../store/useStore'
import { projects as defaultProjects } from '../../data/portfolio'
import { texturePool } from './pools/TexturePool'
import { useMonitorTexture } from './desk/monitorCanvas'
import {
  getGitHubActivity,
  buildFallbackGitHubActivity,
  getDevPresence,
} from '../../services/githubService'

const PortfolioOSDesktop = lazy(() =>
  import('../PortfolioOS/PortfolioOS').then((m) => ({ default: m.PortfolioOSDesktop }))
)

const deskWoodMaps = texturePool.getFurnitureWoodMaps()

/**
 * Monitor Component - Micro-bezel 3D Display with High-DPI screen
 */
const Monitor = ({
  type,
  position,
  rotation,
  onClick,
  noStand = false,
  activeProject = null,
  githubData = null,
  devPresence = null,
  isWorkstationActive = false,
  onExit = null,
}) => {
  const screenTexture = useMonitorTexture(type, activeProject, githubData, devPresence)
  const glowColor = type === 'profile' ? '#38bdf8' : '#60a5fa'

  return (
    <group position={position} rotation={rotation} onClick={onClick}>
      {/* Monitor chassis - Ultra-slim micro-bezel 2mm */}
      <RoundedBox args={[0.686, 0.406, 0.02]} radius={0.005} smoothness={4} castShadow>
        <meshStandardMaterial color="#0c0d12" roughness={0.25} metalness={0.85} />
      </RoundedBox>

      {/* Screen panel with High-DPI texture */}
      <mesh position={[0, 0, 0.011]}>
        <planeGeometry args={[0.67, 0.39]} />
        <meshBasicMaterial map={screenTexture} toneMapped={false} />
      </mesh>

      {/* Screen emissive bloom layer */}
      <mesh position={[0, 0, 0.012]}>
        <planeGeometry args={[0.67, 0.39]} />
        <meshStandardMaterial
          transparent
          opacity={0.12}
          emissive={glowColor}
          emissiveIntensity={0.06}
          toneMapped={false}
          depthWrite={false}
        />
      </mesh>

      {/* Glass reflection layer */}
      <mesh position={[0, 0, 0.013]}>
        <planeGeometry args={[0.67, 0.39]} />
        <meshStandardMaterial
          transparent
          opacity={0.06}
          roughness={0.1}
          metalness={0.1}
          color="#ffffff"
          depthWrite={false}
        />
      </mesh>

      {/* ── MÀN HÌNH TƯƠNG TÁC THỜI GIAN THỰC (PORTFOLIO OS TRÊN MẶT MÀN HÌNH 3D) ── */}
      {isWorkstationActive && type === 'os' && (
        <Html
          transform
          position={[0, 0, 0.014]}
          distanceFactor={0.335}
          style={{
            width: '800px',
            height: '465px',
            userSelect: 'none',
          }}
        >
          <div
            style={{
              width: '800px',
              height: '465px',
              position: 'relative',
              overflow: 'hidden',
              borderRadius: '2px',
            }}
            onPointerDown={(e) => e.stopPropagation()}
            onPointerMove={(e) => e.stopPropagation()}
            onPointerUp={(e) => e.stopPropagation()}
            onClick={(e) => e.stopPropagation()}
          >
            <Suspense fallback={null}>
              <PortfolioOSDesktop onExit={onExit} />
            </Suspense>
          </div>
        </Html>
      )}

      {/* Power LED Indicator */}
      <mesh position={[0.31, -0.19, 0.012]}>
        <circleGeometry args={[0.0035, 16]} />
        <meshBasicMaterial color={type === 'profile' ? '#38bdf8' : '#4ade80'} toneMapped={false} />
      </mesh>

      {/* Monitor stand — ẩn khi arm-mounted */}
      {!noStand && (
        <group position={[0, -0.27, -0.02]}>
          <mesh castShadow>
            <boxGeometry args={[0.05, 0.12, 0.03]} />
            <meshStandardMaterial color="#0a0a0a" roughness={0.3} metalness={0.7} />
          </mesh>
          <mesh position={[0, -0.07, 0.04]} rotation={[-0.1, 0, 0]} castShadow>
            <boxGeometry args={[0.18, 0.008, 0.12]} />
            <meshStandardMaterial color="#0a0a0a" roughness={0.3} metalness={0.7} />
          </mesh>
        </group>
      )}
    </group>
  )
}


// ── Flyweight Assets cho Keyboard (Tránh tạo 52 geometries & materials lặp lại) ──
const sharedKeyGeo = new THREE.BoxGeometry(0.024, 0.012, 0.022)
const sharedSpacebarGeo = new THREE.BoxGeometry(0.16, 0.012, 0.022)
const keyMatRow0 = new THREE.MeshStandardMaterial({ color: '#374151', roughness: 0.6 })
const keyMatEven = new THREE.MeshStandardMaterial({ color: '#1e2a3a', roughness: 0.6 })
const keyMatOdd = new THREE.MeshStandardMaterial({ color: '#263244', roughness: 0.6 })
const spacebarMat = new THREE.MeshStandardMaterial({ color: '#1e2a3a', roughness: 0.6 })

// ── Flyweight Assets cho Chân bàn Hairpin ──
const hairpinLegGeo = new THREE.CylinderGeometry(0.009, 0.007, 0.74, 8)
const hairpinCrossGeo = new THREE.BoxGeometry(0.007, 0.007, 0.062)
const hairpinMat = new THREE.MeshStandardMaterial({ color: '#0f172a', metalness: 0.88, roughness: 0.14 })

const DESK_LED_HEX = {
  indigo: '#818cf8',
  cyan: '#22d3ee',
  amber: '#f59e0b',
  rose: '#fb7185',
  emerald: '#34d399',
}

// Module-level zero-allocation scratch objects & Flyweight assets
const _steamDummy = new THREE.Object3D()
const STEAM_COUNT = 12
const steamPuffGeo = new THREE.SphereGeometry(0.0085, 8, 8)
const steamPuffMat = new THREE.MeshBasicMaterial({
  color: '#f8fafc',
  transparent: true,
  opacity: 0.28,
  depthWrite: false,
})
const fanBladeGeo = new THREE.BoxGeometry(0.003, 0.068, 0.014)
const fanHubGeo = new THREE.CylinderGeometry(0.011, 0.011, 0.01, 10)
const fanRingGeo = new THREE.TorusGeometry(0.044, 0.0035, 6, 20)
const fanBladeMat = new THREE.MeshStandardMaterial({
  color: '#1e293b',
  roughness: 0.4,
  metalness: 0.3,
})

function CoffeeSteamInstanced() {
  const meshRef = useRef()

  useFrame(({ clock }) => {
    if (!meshRef.current) return
    const t = clock.elapsedTime
    for (let i = 0; i < STEAM_COUNT; i++) {
      const p = (t * 0.36 + i / STEAM_COUNT) % 1
      const rise = p * 0.145
      const curlX = Math.sin(p * 5.2 + i * 1.3) * 0.014
      const curlZ = Math.cos(p * 4.4 + i * 0.9) * 0.012
      const scale = Math.sin(p * Math.PI) * (0.55 + p * 0.78)
      _steamDummy.position.set(curlX, rise, curlZ)
      _steamDummy.scale.setScalar(Math.max(0.001, scale))
      _steamDummy.updateMatrix()
      meshRef.current.setMatrixAt(i, _steamDummy.matrix)
    }
    meshRef.current.instanceMatrix.needsUpdate = true
  })

  return (
    <instancedMesh
      ref={meshRef}
      args={[steamPuffGeo, steamPuffMat, STEAM_COUNT]}
      position={[0, 0.09, 0]}
      frustumCulled={false}
    />
  )
}

function PCRigCoolingFans({ ledHex }) {
  const fan0Ref = useRef()
  const fan1Ref = useRef()
  const fan2Ref = useRef()
  const hddMatRef = useRef()

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05)
    const rotStep = dt * 7.2
    if (fan0Ref.current) fan0Ref.current.rotation.x += rotStep
    if (fan1Ref.current) fan1Ref.current.rotation.x += rotStep * 0.94
    if (fan2Ref.current) fan2Ref.current.rotation.x += rotStep * 1.06
    if (hddMatRef.current) {
      const t = clock.elapsedTime
      const blink = Math.sin(t * 9.5) * Math.sin(t * 3.7) > 0.32
      hddMatRef.current.opacity = blink ? 0.95 : 0.12
    }
  })

  const fanRefs = [fan0Ref, fan1Ref, fan2Ref]
  const fanY = [0.14, 0.26, 0.38]

  return (
    <>
      {/* 3 Illuminated Internal PC Fans visible behind glass panel */}
      {fanY.map((fy, idx) => (
        <group key={idx} position={[-0.105, fy, 0.13]} rotation={[0, Math.PI / 2, 0]}>
          <mesh geometry={fanRingGeo}>
            <meshBasicMaterial color={ledHex} transparent opacity={0.78} toneMapped={false} />
          </mesh>
          <group ref={fanRefs[idx]} rotation={[0, 0, Math.PI / 2]}>
            <mesh geometry={fanHubGeo} material={fanBladeMat} />
            {[0, Math.PI / 3, (Math.PI * 2) / 3].map((ang, bIdx) => (
              <mesh key={bIdx} rotation={[ang, 0, 0]} geometry={fanBladeGeo} material={fanBladeMat} />
            ))}
          </group>
        </group>
      ))}

      {/* Internal GPU Accent Glow Bar */}
      <mesh position={[-0.085, 0.22, -0.04]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[0.17, 0.011]} />
        <meshBasicMaterial color={ledHex} transparent opacity={0.85} toneMapped={false} />
      </mesh>

      {/* Subtle Front Top HDD Activity LED */}
      <mesh position={[0.119, 0.43, 0.15]}>
        <circleGeometry args={[0.0045, 8]} />
        <meshBasicMaterial
          ref={hddMatRef}
          color="#38bdf8"
          transparent
          opacity={0.2}
          toneMapped={false}
        />
      </mesh>
    </>
  )
}

function SpeakerWooferPulse({ isPlaying, leftRef, rightRef }) {
  useFrame(({ clock }) => {
    if (!isPlaying) {
      if (leftRef.current && leftRef.current.scale.x !== 1) {
        leftRef.current.scale.setScalar(1)
      }
      if (rightRef.current && rightRef.current.scale.x !== 1) {
        rightRef.current.scale.setScalar(1)
      }
      return
    }
    const pulse = 1 + Math.abs(Math.sin(clock.elapsedTime * 7.2)) * 0.085
    if (leftRef.current) leftRef.current.scale.setScalar(pulse)
    if (rightRef.current) rightRef.current.scale.setScalar(pulse)
  })
  return null
}

function DeskSetup({ onProjectClick }) {
  const deskLampOn = useStore((state) => state.deskLampOn)
  const toggleDeskLamp = useStore((state) => state.toggleDeskLamp)
  const activePanel = useStore((state) => state.activePanel)
  const closePanel = useStore((state) => state.closePanel)
  const activeProjectIndex = useStore((state) => state.activeProjectIndex)
  const deskLedTheme = useStore((state) => state.deskLedTheme)
  const goldenRigOn = useStore((state) => state.goldenRigOn)
  const isRecordPlaying = useStore((state) => state.isRecordPlaying)
  const leftWooferRef = useRef()
  const rightWooferRef = useRef()
  const ledHex = goldenRigOn ? '#fbbf24' : DESK_LED_HEX[deskLedTheme] || DESK_LED_HEX.indigo
  const [projectList, setProjectList] = useState(defaultProjects)
  const [githubData, setGithubData] = useState(() => buildFallbackGitHubActivity())
  const [devPresence, setDevPresence] = useState(() => getDevPresence())

  useEffect(() => {
    let isMounted = true
    import('../../services/dataService')
      .then(({ default: ds }) => ds.getProjects())
      .then((data) => {
        if (isMounted && data && data.length > 0) {
          setProjectList(data)
        }
      })
      .catch(() => { })

    getGitHubActivity()
      .then((activity) => {
        if (isMounted && activity) {
          setGithubData(activity)
        }
      })
      .catch(() => { })

    const presenceTimer = setInterval(() => {
      setDevPresence(getDevPresence())
    }, 60000)

    return () => {
      isMounted = false
      clearInterval(presenceTimer)
    }
  }, [])

  const currentProject =
    activePanel === 'projects' && projectList.length > 0
      ? projectList[activeProjectIndex % projectList.length]
      : null

  const DESK_H = 0.76   // Y-center của mặt bàn (dày 0.05 → top tại +0.025)
  const LEG_H = 0.74

  return (
    <group position={[-2.8, 0, -2.5]} rotation={[0, Math.PI / 4, 0]}>

      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
          PC TOWER — sÃ n nhÃ  bÃªn pháº£i bÃ n
          Chiá»u cao 0.54, Ä‘áº·t ngay cáº¡nh chÃ¢n bÃ n pháº£i
          â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      <group position={[1.08, 0, 0.08]}>
        {/* Thân case ATX */}
        <RoundedBox args={[0.23, 0.52, 0.48]} radius={0.014} smoothness={4} castShadow position={[0, 0.26, 0]}>
          <meshStandardMaterial color="#0c0c12" metalness={0.5} roughness={0.3} />
        </RoundedBox>

        {/* Tempered glass side panel (mặt nhìn từ camera) */}
        <mesh position={[-0.117, 0.26, 0]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[0.44, 0.46]} />
          <meshStandardMaterial color="#06060e" transparent opacity={0.5} roughness={0.08} metalness={0.2} depthWrite={false} />
        </mesh>

        {/* Front mesh panel */}
        <mesh position={[0.117, 0.26, 0]}>
          <boxGeometry args={[0.003, 0.48, 0.44]} />
          <meshStandardMaterial color="#12121a" roughness={0.88} />
        </mesh>

        {/* RGB front strip */}
        <mesh position={[0.119, 0.07, 0]}>
          <planeGeometry args={[0.42, 0.016]} />
          <meshBasicMaterial color={ledHex} transparent opacity={0.92} toneMapped={false} />
        </mesh>

        {/* Ventilation slots top */}
        {[-0.14, -0.05, 0.04, 0.13].map((z, i) => (
          <mesh key={i} position={[0, 0.525, z]}>
            <boxGeometry args={[0.18, 0.003, 0.014]} />
            <meshStandardMaterial color="#1a1a22" />
          </mesh>
        ))}

        {/* Power button + LED ring */}
        <mesh position={[0.119, 0.46, 0.15]}>
          <circleGeometry args={[0.011, 12]} />
          <meshBasicMaterial color="#e2e8f0" />
        </mesh>
        <mesh position={[0.119, 0.46, 0.15]}>
          <ringGeometry args={[0.013, 0.016, 12]} />
          <meshBasicMaterial color={ledHex} transparent opacity={0.78} toneMapped={false} />
        </mesh>

        {/* Logo khắc trên kính */}
        <mesh position={[-0.118, 0.28, 0]} rotation={[0, -Math.PI / 2, 0]}>
          <planeGeometry args={[0.038, 0.038]} />
          <meshBasicMaterial color={ledHex} transparent opacity={0.65} toneMapped={false} />
        </mesh>

        {/* Spinning RGB Cooling Fans & Activity LED */}
        <PCRigCoolingFans ledHex={ledHex} />

        {/* Rubber feet */}
        {[[-0.09, -0.13], [0.09, -0.13], [-0.09, 0.13], [0.09, 0.13]].map(([x, z], i) => (
          <mesh key={i} position={[x, 0.007, z]}>
            <cylinderGeometry args={[0.011, 0.013, 0.013, 8]} />
            <meshStandardMaterial color="#0a0a0e" />
          </mesh>
        ))}

        {/* Golden Architect Core Emblem (Act II Reward) */}
        {goldenRigOn && (
          <group position={[0, 0.565, 0]}>
            <mesh position={[0, -0.02, 0]}>
              <cylinderGeometry args={[0.036, 0.042, 0.012, 12]} />
              <meshStandardMaterial color="#d4af37" metalness={0.88} roughness={0.22} />
            </mesh>
            <mesh position={[0, 0.012, 0]} rotation={[0.4, 0.8, 0]}>
              <octahedronGeometry args={[0.024, 0]} />
              <meshStandardMaterial
                color="#fbbf24"
                emissive="#f59e0b"
                emissiveIntensity={1.25}
                metalness={0.9}
                roughness={0.18}
                toneMapped={false}
              />
            </mesh>
          </group>
        )}
      </group>

      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
          Máº¶T BÃ€N + Äá»’ Váº¬T
          Má»i thá»© bÃªn trong tá»± nÃ¢ng theo DESK_H
          â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      <group position={[0, DESK_H, 0]}>

        {/* Mặt bàn dark walnut */}
        <RoundedBox args={[2.3, 0.05, 1.1]} radius={0.013} smoothness={4} castShadow receiveShadow>
          <meshStandardMaterial
            color="#1c1008"
            map={deskWoodMaps?.map || null}
            bumpMap={deskWoodMaps?.bumpMap || null}
            bumpScale={0.006}
            roughness={0.58}
          />
        </RoundedBox>
        {/* Grain highlight */}
        <mesh position={[0, 0.026, 0]}>
          <boxGeometry args={[2.28, 0.001, 1.08]} />
          <meshStandardMaterial color="#2a180c" roughness={0.72} />
        </mesh>

        {/* Micro Contact Shadows trên mặt bàn (Bóng tiếp xúc mềm cho màn hình, bàn phím, cốc cà phê) */}
        <ContactShadows
          position={[0, 0.027, 0]}
          scale={[2.2, 1.05]}
          opacity={0.38}
          blur={1.8}
          far={0.35}
          resolution={256}
          frames={1}
        />
        {/* Cạnh trước accent strip */}
        <mesh position={[0, -0.003, 0.548]}>
          <boxGeometry args={[2.27, 0.044, 0.005]} />
          <meshStandardMaterial
            color={goldenRigOn ? '#d4af37' : '#0f0804'}
            metalness={goldenRigOn ? 0.85 : 0.1}
            roughness={goldenRigOn ? 0.25 : 0.35}
          />
        </mesh>
        {/* Rear under-desk RGB LED strip */}
        <mesh position={[0, -0.015, -0.53]}>
          <boxGeometry args={[2.16, 0.014, 0.01]} />
          <meshBasicMaterial color={ledHex} toneMapped={false} />
        </mesh>
        {/* Cable channel sau */}
        <mesh position={[0.1, 0.008, -0.505]}>
          <boxGeometry args={[1.5, 0.024, 0.036]} />
          <meshStandardMaterial color="#080808" roughness={0.96} />
        </mesh>

        {/* Desk mat lớn */}
        <mesh position={[-0.02, 0.027, 0.19]} receiveShadow>
          <boxGeometry args={[1.55, 0.005, 0.66]} />
          <meshStandardMaterial color="#141418" roughness={0.95} />
        </mesh>
        {/* Logo nhá» gÃ³c mat */}
        <mesh position={[0.66, 0.0295, 0.42]}>
          <planeGeometry args={[0.05, 0.011]} />
          <meshBasicMaterial color="#6366f1" transparent opacity={0.6} />
        </mesh>

        {/* ── MONITOR ARM (VESA dual) ──────────────── */}
        <group position={[0.06, 0.027, -0.43]}>
          {/* Clamp bÃ n */}
          <mesh position={[0, 0.02, 0]}>
            <boxGeometry args={[0.052, 0.04, 0.052]} />
            <meshStandardMaterial color="#0f172a" metalness={0.75} roughness={0.3} />
          </mesh>
          {/* Trụ đứng */}
          <mesh position={[0, 0.31, 0]} castShadow>
            <cylinderGeometry args={[0.013, 0.015, 0.62, 12]} />
            <meshStandardMaterial color="#1e293b" metalness={0.85} roughness={0.18} />
          </mesh>
          {/* Khớp đỉnh */}
          <mesh position={[0, 0.6, 0]}>
            <sphereGeometry args={[0.019, 10, 10]} />
            <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.2} />
          </mesh>
          {/* Cánh tay trái */}
          <group position={[-0.24, 0.59, 0]}>
            <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
              <cylinderGeometry args={[0.008, 0.008, 0.48, 8]} />
              <meshStandardMaterial color="#1e293b" metalness={0.8} roughness={0.2} />
            </mesh>
            {/* Drop-down VESA trái */}
            <mesh position={[-0.16, -0.07, 0.06]}>
              <cylinderGeometry args={[0.006, 0.006, 0.14, 8]} />
              <meshStandardMaterial color="#1e293b" metalness={0.8} roughness={0.2} />
            </mesh>
          </group>
          {/* Cánh tay phải */}
          <group position={[0.24, 0.59, 0]}>
            <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
              <cylinderGeometry args={[0.008, 0.008, 0.48, 8]} />
              <meshStandardMaterial color="#1e293b" metalness={0.8} roughness={0.2} />
            </mesh>
            <mesh position={[0.16, -0.07, 0.06]}>
              <cylinderGeometry args={[0.006, 0.006, 0.14, 8]} />
              <meshStandardMaterial color="#1e293b" metalness={0.8} roughness={0.2} />
            </mesh>
          </group>
        </group>

        {/* ── MONITORS (arm-mounted, không stand) ── */}
        <Monitor
          type="profile"
          position={[-0.44, 0.44, -0.27]}
          rotation={[0, 0.13, 0]}
          onClick={onProjectClick}
          githubData={githubData}
          devPresence={devPresence}
          noStand
        />
        <Monitor
          type="os"
          position={[0.50, 0.44, -0.27]}
          rotation={[0, -0.13, 0]}
          noStand
          activeProject={currentProject}
          githubData={githubData}
          devPresence={devPresence}
          isWorkstationActive={activePanel === 'projects'}
          onExit={closePanel}
        />

        {/* ── KEYBOARD (mechanical, per-key RGB) ── */}
        <group position={[0, 0.036, 0.25]}>
          <RoundedBox args={[0.46, 0.022, 0.165]} radius={0.012} smoothness={4} castShadow>
            <meshStandardMaterial color="#0f172a" metalness={0.1} roughness={0.72} />
          </RoundedBox>
          {[
            { z: -0.055, count: 13 },
            { z: -0.022, count: 14 },
            { z: 0.011, count: 13 },
            { z: 0.044, count: 12 },
          ].flatMap(({ z, count }, ri) => {
            const mat = ri === 0 ? keyMatRow0 : ri % 2 === 0 ? keyMatEven : keyMatOdd
            return Array.from({ length: count }, (_, ki) => (
              <mesh
                key={`r${ri}k${ki}`}
                position={[-0.188 + ki * 0.03, 0.02, z]}
                geometry={sharedKeyGeo}
                material={mat}
              />
            ))
          })}
          {/* Spacebar */}
          <mesh position={[0, 0.02, 0.064]} geometry={sharedSpacebarGeo} material={spacebarMat} />
        </group>

        {/* ── MOUSE (ergonomic) ── */}
        <group position={[0.36, 0.04, 0.25]}>
          <RoundedBox args={[0.062, 0.03, 0.105]} radius={0.018} smoothness={6} castShadow>
            <meshStandardMaterial color="#0c0c12" roughness={0.35} metalness={0.2} />
          </RoundedBox>
          {/* Nút trái */}
          <mesh position={[-0.015, 0.016, -0.022]}>
            <boxGeometry args={[0.025, 0.004, 0.052]} />
            <meshStandardMaterial color="#1a1a1e" />
          </mesh>
          {/* Nút phải */}
          <mesh position={[0.015, 0.016, -0.022]}>
            <boxGeometry args={[0.025, 0.004, 0.052]} />
            <meshStandardMaterial color="#181820" />
          </mesh>
          {/* Scroll wheel */}
          <mesh position={[0, 0.018, -0.014]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.006, 0.006, 0.02, 10]} />
            <meshStandardMaterial color="#2d2d35" />
          </mesh>
          {/* RGB underglow */}
          <mesh position={[0, -0.012, 0.026]}>
            <boxGeometry args={[0.059, 0.002, 0.072]} />
            <meshBasicMaterial color="#6366f1" transparent opacity={0.5} />
          </mesh>
        </group>

        {/* ── LOA TRÃI (Studio monitor, hÆ°á»›ng ra phÃ­a trÆ°á»›c) ── */}
        <group position={[-0.88, 0.125, -0.18]}>
          <RoundedBox args={[0.088, 0.2, 0.12]} radius={0.01} castShadow>
            <meshStandardMaterial color="#0a0a0c" roughness={0.62} metalness={0.1} />
          </RoundedBox>
          {/* Front face tweeter */}
          <mesh position={[0, 0.064, 0.061]}>
            <circleGeometry args={[0.014, 16]} />
            <meshStandardMaterial color="#1a1a1e" />
          </mesh>
          <mesh position={[0, 0.064, 0.062]}>
            <circleGeometry args={[0.006, 12]} />
            <meshStandardMaterial color="#0d0d10" />
          </mesh>
          {/* Woofer surround */}
          <mesh position={[0, -0.026, 0.061]}>
            <ringGeometry args={[0.022, 0.034, 22]} />
            <meshStandardMaterial color="#1a1a1e" />
          </mesh>
          <mesh ref={leftWooferRef} position={[0, -0.026, 0.062]}>
            <circleGeometry args={[0.022, 22]} />
            <meshStandardMaterial color="#1e1e24" />
          </mesh>
          {/* Badge vÃ ng */}
          <mesh position={[0, 0.088, 0.062]}>
            <boxGeometry args={[0.038, 0.007, 0.001]} />
            <meshStandardMaterial color="#fbbf24" roughness={0.4} />
          </mesh>
          {/* Power LED */}
          <mesh position={[0.027, 0.088, 0.062]}>
            <circleGeometry args={[0.003, 8]} />
            <meshBasicMaterial color="#22c55e" />
          </mesh>
        </group>

        {/* ── LOA PHẢI ── */}
        <group position={[0.68, 0.125, -0.18]}>
          <RoundedBox args={[0.088, 0.2, 0.12]} radius={0.01} castShadow>
            <meshStandardMaterial color="#0a0a0c" roughness={0.62} metalness={0.1} />
          </RoundedBox>
          <mesh position={[0, 0.064, 0.061]}>
            <circleGeometry args={[0.014, 16]} />
            <meshStandardMaterial color="#1a1a1e" />
          </mesh>
          <mesh position={[0, 0.064, 0.062]}>
            <circleGeometry args={[0.006, 12]} />
            <meshStandardMaterial color="#0d0d10" />
          </mesh>
          <mesh position={[0, -0.026, 0.061]}>
            <ringGeometry args={[0.022, 0.034, 22]} />
            <meshStandardMaterial color="#1a1a1e" />
          </mesh>
          <mesh ref={rightWooferRef} position={[0, -0.026, 0.062]}>
            <circleGeometry args={[0.022, 22]} />
            <meshStandardMaterial color="#1e1e24" />
          </mesh>
          <SpeakerWooferPulse isPlaying={isRecordPlaying} leftRef={leftWooferRef} rightRef={rightWooferRef} />
          <mesh position={[0, 0.088, 0.062]}>
            <boxGeometry args={[0.038, 0.007, 0.001]} />
            <meshStandardMaterial color="#fbbf24" roughness={0.4} />
          </mesh>
        </group>

        {/* ── ÄÃˆN BÃ€N LED BAR ── */}
        <group position={[-0.08, 0.025, -0.40]}>
          {/* Äáº¿ trÃ²n */}
          <mesh position={[0, 0.012, 0]}>
            <cylinderGeometry args={[0.036, 0.043, 0.022, 14]} />
            <meshStandardMaterial color="#0f172a" metalness={0.76} roughness={0.28} />
          </mesh>
          {/* Cột đứng */}
          <mesh position={[0, 0.245, 0]} castShadow>
            <cylinderGeometry args={[0.009, 0.011, 0.46, 10]} />
            <meshStandardMaterial color="#1e293b" metalness={0.82} roughness={0.2} />
          </mesh>
          {/* Khớp trên */}
          <mesh position={[0, 0.465, 0]}>
            <sphereGeometry args={[0.014, 8, 8]} />
            <meshStandardMaterial color="#334155" metalness={0.78} roughness={0.22} />
          </mesh>
          {/* Arm ngắn chếch ra phía trước */}
          <group position={[0.08, 0.465, 0.04]} rotation={[-0.3, 0, 0]}>
            <mesh position={[0, 0, 0.085]}>
              <cylinderGeometry args={[0.007, 0.007, 0.18, 8]} />
              <meshStandardMaterial color="#1e293b" metalness={0.8} roughness={0.2} />
            </mesh>
            {/* LED bar - Nhấp chuột để bật/tắt đèn bàn làm việc */}
            <group
              position={[0, 0, 0.19]}
              rotation={[0.5, 0, 0]}
              onClick={(e) => {
                e.stopPropagation()
                toggleDeskLamp()
              }}
              style={{ cursor: 'pointer' }}
            >
              <RoundedBox args={[0.28, 0.02, 0.03]} radius={0.006} castShadow>
                <meshStandardMaterial color="#0f172a" metalness={0.6} roughness={0.2} />
              </RoundedBox>
              {/* Dải LED ấm */}
              <mesh position={[0, -0.011, 0]}>
                <boxGeometry args={[0.26, 0.003, 0.026]} />
                <meshBasicMaterial color={deskLampOn ? "#fff8e1" : "#334155"} />
              </mesh>
            </group>
          </group>
        </group>

        {/* ── LY CÀ PHÊ ── */}
        <group position={[0.82, 0.024, 0.34]}>
          {/* ÄÄ©a lÃ³t */}
          <mesh position={[0, 0.007, 0]} castShadow>
            <cylinderGeometry args={[0.038, 0.042, 0.012, 18]} />
            <meshStandardMaterial color="#f1f5f9" roughness={0.22} />
          </mesh>
          {/* Thân ly */}
          <mesh position={[0, 0.054, 0]} castShadow>
            <cylinderGeometry args={[0.019, 0.016, 0.062, 16]} />
            <meshStandardMaterial color="#f1f5f9" roughness={0.22} />
          </mesh>
          {/* CÃ  phÃª */}
          <mesh position={[0, 0.083, 0]}>
            <cylinderGeometry args={[0.017, 0.017, 0.003, 14]} />
            <meshStandardMaterial color="#1a0800" roughness={0.78} />
          </mesh>
          {/* Quai */}
          <mesh position={[0.028, 0.054, 0]} rotation={[0, 0, Math.PI / 2]}>
            <torusGeometry args={[0.011, 0.003, 6, 14, Math.PI]} />
            <meshStandardMaterial color="#e8edf2" roughness={0.28} />
          </mesh>
          {/* Animated Instanced Coffee Steam */}
          <CoffeeSteamInstanced />
        </group>

        {/* ── LAPTOP (đóng, trên laptop stand nhôm) ── */}
        <group position={[-0.87, 0.025, 0.1]}>
          {/* Stand bar trước */}
          <mesh position={[0, 0.022, 0.038]} rotation={[-0.2, 0, 0]} castShadow>
            <boxGeometry args={[0.21, 0.007, 0.055]} />
            <meshStandardMaterial color="#2d3748" metalness={0.74} roughness={0.2} />
          </mesh>
          {/* Stand bar sau */}
          <mesh position={[0, 0.022, -0.04]} rotation={[0.42, 0, 0]} castShadow>
            <boxGeometry args={[0.21, 0.007, 0.065]} />
            <meshStandardMaterial color="#2d3748" metalness={0.74} roughness={0.2} />
          </mesh>
          {/* Laptop body */}
          <group position={[0, 0.048, -0.016]} rotation={[-0.07, 0, 0]}>
            <RoundedBox args={[0.23, 0.012, 0.165]} radius={0.009} smoothness={4} castShadow>
              <meshStandardMaterial color="#8fa3b8" metalness={0.82} roughness={0.1} />
            </RoundedBox>
            {/* Apple-style logo */}
            <mesh position={[0, 0.007, -0.008]}>
              <circleGeometry args={[0.013, 14]} />
              <meshStandardMaterial color="#6b8299" metalness={0.9} roughness={0.04} />
            </mesh>
          </group>
        </group>

      </group>

      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
          CHÃ‚N BÃ€N — Hairpin legs (2 thanh má»—i chÃ¢n)
          â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      {[[-1.02, -0.42], [-1.02, 0.42], [1.02, -0.42], [1.02, 0.42]].map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <mesh position={[0, LEG_H / 2, 0.026]} rotation={[0.05, 0, 0]} castShadow geometry={hairpinLegGeo} material={hairpinMat} />
          <mesh position={[0, LEG_H / 2, -0.026]} rotation={[-0.05, 0, 0]} castShadow geometry={hairpinLegGeo} material={hairpinMat} />
          {/* Thanh ngang nối đáy */}
          <mesh position={[0, 0.02, 0]} geometry={hairpinCrossGeo} material={hairpinMat} />
        </group>
      ))}

    </group>
  )
}

export default memo(DeskSetup)
