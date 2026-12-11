import { memo, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { Text } from '@react-three/drei'
import * as THREE from 'three'
import InteractiveObject from './InteractiveObject'
import useStore from '../../store/useStore'
import { emitSound } from '../../utils/eventBus'
import {
  HEATMAP_WEEKS,
  HEATMAP_DAYS,
  buildFallbackGitHubActivity,
  getDevPresence,
  getGitHubActivity,
} from '../../services/githubService'

const CELL_COUNT = HEATMAP_WEEKS * HEATMAP_DAYS
const CELL_PALETTE = ['#1e293b', '#0e4429', '#006d32', '#26a641', '#39d353']

// Flyweight Geometries & Materials (Zero per-render allocations)
const boardFrameGeo = new THREE.BoxGeometry(0.92, 0.44, 0.028)
const boardBackplateGeo = new THREE.BoxGeometry(0.86, 0.38, 0.01)
const cellGeo = new THREE.BoxGeometry(0.036, 0.036, 0.012)
const statusDotGeo = new THREE.CircleGeometry(0.011, 12)
const legendBarGeo = new THREE.BoxGeometry(0.18, 0.01, 0.008)

const boardFrameMat = new THREE.MeshStandardMaterial({
  color: '#1e293b',
  roughness: 0.42,
  metalness: 0.35,
})
const boardBackplateMat = new THREE.MeshStandardMaterial({
  color: '#090d16',
  roughness: 0.78,
  metalness: 0.08,
})
const legendBarMat = new THREE.MeshStandardMaterial({
  color: '#22c55e',
  roughness: 0.4,
  metalness: 0.2,
})
const cellMat = new THREE.MeshStandardMaterial({
  color: '#ffffff',
  roughness: 0.45,
  metalness: 0.1,
})

// Module-level zero-allocation scratch objects
const _ghDummy = new THREE.Object3D()
const _ghColor = new THREE.Color()

function GitHubWallBoard() {
  const openQuickCV = useStore((state) => state.openQuickCV)
  const hasEnteredRoom = useStore((state) => state.hasEnteredRoom)
  const cellsRef = useRef(null)
  const ledMatRef = useRef(null)
  const [githubData, setGithubData] = useState(() => buildFallbackGitHubActivity())
  const [devPresence, setDevPresence] = useState(() => getDevPresence())

  useEffect(() => {
    if (!hasEnteredRoom) return undefined

    let active = true
    getGitHubActivity()
      .then((activity) => {
        if (active && activity) setGithubData(activity)
      })
      .catch(() => {})

    const presenceTimer = setInterval(() => {
      setDevPresence(getDevPresence())
    }, 60000)

    return () => {
      active = false
      clearInterval(presenceTimer)
    }
  }, [hasEnteredRoom])

  useLayoutEffect(() => {
    const mesh = cellsRef.current
    if (!mesh) return

    const cells = Array.isArray(githubData?.cells) ? githubData.cells : []
    const stepX = 0.044
    const stepY = 0.042

    for (let week = 0; week < HEATMAP_WEEKS; week += 1) {
      for (let day = 0; day < HEATMAP_DAYS; day += 1) {
        const idx = week * HEATMAP_DAYS + day
        const level = Math.min(4, Math.max(0, cells[idx]?.level ?? 0))
        const x = (week - (HEATMAP_WEEKS - 1) / 2) * stepX
        const y = (3 - day) * stepY - 0.032
        const z = 0.02 + level * 0.0025

        _ghDummy.position.set(x, y, z)
        _ghDummy.rotation.set(0, 0, 0)
        _ghDummy.scale.set(1, 1, 1)
        _ghDummy.updateMatrix()
        mesh.setMatrixAt(idx, _ghDummy.matrix)

        _ghColor.set(CELL_PALETTE[level])
        mesh.setColorAt(idx, _ghColor)
      }
    }

    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  }, [githubData])

  useFrame((state) => {
    if (ledMatRef.current) {
      ledMatRef.current.opacity = 0.72 + Math.sin(state.clock.elapsedTime * 2.4) * 0.28
    }
  })

  const handleOpenQuickCV = () => {
    emitSound('panelOpen')
    openQuickCV()
  }

  return (
    <InteractiveObject name="githubboard" onClick={handleOpenQuickCV} hoverLift={0.03}>
      <group position={[1.0, 2.08, -3.88]}>
        {/* Aluminum & Slate Chassis */}
        <mesh castShadow receiveShadow geometry={boardFrameGeo} material={boardFrameMat} />

        {/* Matte OLED Dark Backplate */}
        <mesh position={[0, 0, 0.012]} geometry={boardBackplateGeo} material={boardBackplateMat} />

        {/* Lazy-mount troika Text labels after entering room to avoid SDF font generation on frame 1 */}
        {hasEnteredRoom && (
          <>
            {/* Header Username Label */}
            <Text
              position={[-0.39, 0.155, 0.022]}
              fontSize={0.028}
              color="#cbd5e1"
              anchorX="left"
              anchorY="middle"
            >
              {`@${githubData.username || 'YouAreMyHome'} • GitHub`}
            </Text>

            {/* Commit Summary Count */}
            <Text
              position={[0.33, 0.155, 0.022]}
              fontSize={0.024}
              color="#4ade80"
              anchorX="right"
              anchorY="middle"
            >
              {`${githubData.totalContributions ?? 0} commits`}
            </Text>
          </>
        )}

        {/* Synchronized Dev Presence LED */}
        <mesh position={[0.37, 0.155, 0.022]} geometry={statusDotGeo}>
          <meshBasicMaterial
            ref={ledMatRef}
            color={devPresence?.dot || '#4ade80'}
            transparent
            opacity={0.9}
            toneMapped={false}
          />
        </mesh>

        {/* 16x7 Contribution Grid via Single InstancedMesh */}
        <instancedMesh
          ref={cellsRef}
          args={[cellGeo, cellMat, CELL_COUNT]}
          frustumCulled={false}
        />

        {/* Subtle Bottom Accent Bar */}
        <mesh position={[0.28, -0.174, 0.019]} geometry={legendBarGeo} material={legendBarMat} />
      </group>
    </InteractiveObject>
  )
}

export default memo(GitHubWallBoard)
