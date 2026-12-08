import { useEffect, useRef, memo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import useStore from '../../store/useStore'
import playerState from '../../utils/playerState'

// Module-level Flyweight Geometries & Materials
const hitPlaneGeo = new THREE.PlaneGeometry(3.4, 2.8)
const hitPlaneMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
const dotGeo = new THREE.CircleGeometry(0.032, 16)
const haloGeo = new THREE.RingGeometry(0.036, 0.06, 16)
const dotMat = new THREE.MeshBasicMaterial({ color: '#ff1e56', toneMapped: false })
const haloMat = new THREE.MeshBasicMaterial({
  color: '#fb7185',
  transparent: true,
  opacity: 0.65,
  depthWrite: false,
  toneMapped: false,
})

function CatLaserToy() {
  const catLaserMode = useStore((state) => state.catLaserMode)
  const dotGroupRef = useRef()
  const haloMeshRef = useRef()

  useEffect(() => {
    if (!catLaserMode) {
      playerState.laserActive = false
    } else {
      playerState.laserActive = true
      playerState.laserPos.set(0.25, 0.02, 0.35)
    }
    return () => {
      playerState.laserActive = false
    }
  }, [catLaserMode])

  useFrame((state, delta) => {
    if (!catLaserMode || !dotGroupRef.current) return
    const dt = Math.min(delta, 0.05)
    const t = state.clock.elapsedTime
    dotGroupRef.current.position.x = THREE.MathUtils.lerp(
      dotGroupRef.current.position.x,
      playerState.laserPos.x,
      Math.min(1, dt * 18)
    )
    dotGroupRef.current.position.z = THREE.MathUtils.lerp(
      dotGroupRef.current.position.z,
      playerState.laserPos.z,
      Math.min(1, dt * 18)
    )
    dotGroupRef.current.position.y = 0.018

    if (haloMeshRef.current) {
      const pulse = 1 + Math.sin(t * 14) * 0.22
      haloMeshRef.current.scale.setScalar(pulse)
    }
  })

  if (!catLaserMode) return null

  return (
    <group>
      {/* Non-blocking floor raycast zone for aiming laser dot */}
      <mesh
        position={[0, 0.014, 0.25]}
        rotation={[-Math.PI / 2, 0, 0]}
        geometry={hitPlaneGeo}
        material={hitPlaneMat}
        onPointerMove={(e) => {
          const lx = Math.max(-1.5, Math.min(1.5, e.point.x))
          const lz = Math.max(-0.95, Math.min(1.45, e.point.z))
          playerState.laserPos.set(lx, 0.02, lz)
          playerState.laserActive = true
        }}
      />

      {/* Glowing Laser Dot on Rug/Floor */}
      <group ref={dotGroupRef} position={[0.25, 0.018, 0.35]} rotation={[-Math.PI / 2, 0, 0]}>
        <mesh geometry={dotGeo} material={dotMat} />
        <mesh ref={haloMeshRef} position={[0, 0, -0.001]} geometry={haloGeo} material={haloMat} />
      </group>
    </group>
  )
}

export default memo(CatLaserToy)
