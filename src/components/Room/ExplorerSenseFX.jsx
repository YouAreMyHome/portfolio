import { useMemo, useRef, memo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import useStore from '../../store/useStore'
import playerState from '../../utils/playerState'
import { ROOM_LANDMARKS } from '../../data/explorationData'

const _dummy = new THREE.Object3D()

const floorPlaneGeo = new THREE.PlaneGeometry(8, 8)
const rippleGeo = new THREE.RingGeometry(0.14, 0.2, 24)
const beaconGeo = new THREE.OctahedronGeometry(0.06, 0)

const RADAR_VERT = `
  varying vec2 vWorldXZ;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldXZ = wp.xz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`

const RADAR_FRAG = `
  uniform vec2 uOrigin;
  uniform float uRadius;
  uniform float uOpacity;
  varying vec2 vWorldXZ;

  void main() {
    float dist = distance(vWorldXZ, uOrigin);
    float ring = smoothstep(0.28, 0.0, abs(dist - uRadius));
    float innerGlow = smoothstep(uRadius, max(0.0, uRadius - 0.9), dist) * 0.14 * step(dist, uRadius);
    float alpha = (ring * 0.75 + innerGlow) * uOpacity;
    if (alpha < 0.005) discard;
    gl_FragColor = vec4(0.22, 0.74, 0.97, alpha);
  }
`

function ExplorerSenseFX() {
  const radarMeshRef = useRef()
  const rippleRef = useRef()
  const beaconsRef = useRef()

  const gameMode = useStore((state) => state.gameMode)
  const discoveredIds = useStore((state) => state.discoveredIds)

  const radarMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uOrigin: { value: new THREE.Vector2(0, 0) },
          uRadius: { value: 0 },
          uOpacity: { value: 0 },
        },
        vertexShader: RADAR_VERT,
        fragmentShader: RADAR_FRAG,
        transparent: true,
        depthWrite: false,
      }),
    []
  )

  const rippleMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: '#38bdf8',
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    []
  )

  const beaconMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#fbbf24',
        emissive: '#f59e0b',
        emissiveIntensity: 1.3,
        roughness: 0.25,
        transparent: true,
        opacity: 0.9,
      }),
    []
  )

  const undiscovered = useMemo(
    () => ROOM_LANDMARKS.filter((lm) => !discoveredIds.includes(lm.id)),
    [discoveredIds]
  )

  useFrame((state) => {
    const nowSec = performance.now() / 1000
    const t = state.clock.elapsedTime

    // 1. Floor Radar Sonar Pulse
    if (radarMeshRef.current) {
      const elapsed = nowSec - playerState.radarPulseTime
      if (elapsed >= 0 && elapsed < 2.2) {
        const progress = elapsed / 2.2
        radarMeshRef.current.visible = true
        radarMat.uniforms.uOrigin.value.set(playerState.position.x, playerState.position.z)
        radarMat.uniforms.uRadius.value = progress * 7.5
        radarMat.uniforms.uOpacity.value = 1 - progress
      } else {
        radarMeshRef.current.visible = false
      }
    }

    // 2. Click-to-Walk Floor Ripple
    if (rippleRef.current) {
      const clickElapsed = nowSec - playerState.lastClickRippleTime
      if (playerState.clickTarget && clickElapsed >= 0 && clickElapsed < 0.9) {
        const p = clickElapsed / 0.9
        rippleRef.current.visible = true
        rippleRef.current.position.set(playerState.clickTarget.x, 0.016, playerState.clickTarget.z)
        const s = 0.55 + p * 1.15
        rippleRef.current.scale.set(s, s, 1)
        rippleMat.opacity = (1 - p) * 0.8
      } else {
        rippleRef.current.visible = false
      }
    }

    // 3. Undiscovered Landmark Beacons (shown brightly during Radar Pulse)
    if (beaconsRef.current) {
      const radarActive = nowSec - playerState.radarPulseTime < 3.6
      if (gameMode === 'explore' && radarActive && undiscovered.length > 0) {
        beaconsRef.current.visible = true
        beaconsRef.current.count = undiscovered.length
        for (let i = 0; i < undiscovered.length; i++) {
          const lm = undiscovered[i]
          _dummy.position.set(lm.pos[0], lm.pos[1] + 0.45 + Math.sin(t * 4 + i) * 0.06, lm.pos[2])
          _dummy.rotation.set(0, t * 2.5 + i, 0)
          _dummy.scale.setScalar(1.0)
          _dummy.updateMatrix()
          beaconsRef.current.setMatrixAt(i, _dummy.matrix)
        }
        beaconsRef.current.instanceMatrix.needsUpdate = true
      } else {
        beaconsRef.current.visible = false
      }
    }
  })

  return (
    <group>
      <mesh
        ref={radarMeshRef}
        position={[0, 0.015, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        geometry={floorPlaneGeo}
        material={radarMat}
        visible={false}
      />

      <mesh
        ref={rippleRef}
        position={[0, 0.016, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        geometry={rippleGeo}
        material={rippleMat}
        visible={false}
      />

      <instancedMesh
        ref={beaconsRef}
        args={[beaconGeo, beaconMat, ROOM_LANDMARKS.length]}
        visible={false}
        frustumCulled={false}
      />
    </group>
  )
}

export default memo(ExplorerSenseFX)
