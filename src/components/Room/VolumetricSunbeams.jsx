import { useMemo, useRef, memo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import useStore from '../../store/useStore'

const _targetColor = new THREE.Color()
const _dummy = new THREE.Object3D()

const PRESET_BEAMS = {
  morning: { color: '#fde68a', opacity: 0.11, floorOpacity: 0.16 },
  sunset: { color: '#fb923c', opacity: 0.14, floorOpacity: 0.2 },
  rainy: { color: '#93c5fd', opacity: 0.05, floorOpacity: 0.15 },
  night: { color: '#bfdbfe', opacity: 0.085, floorOpacity: 0.13 },
  aurora: { color: '#c084fc', opacity: 0.12, floorOpacity: 0.18 },
}

const VERTEX_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const BEAM_FRAGMENT_SHADER = `
  uniform float uTime;
  uniform float uOpacity;
  uniform vec3 uColor;
  varying vec2 vUv;

  void main() {
    float lengthFade = smoothstep(0.0, 0.35, vUv.y) * smoothstep(1.0, 0.82, vUv.y);
    float edgeFade = pow(sin(clamp(vUv.x, 0.0, 1.0) * 3.14159265), 1.75);
    float ray = 0.78 + 0.22 * sin(vUv.x * 16.0 + uTime * 0.45) * cos(vUv.y * 6.0 - uTime * 0.25);
    float alpha = lengthFade * edgeFade * ray * uOpacity;
    if (alpha < 0.002) discard;
    gl_FragColor = vec4(uColor, alpha);
  }
`

const FLOOR_POOL_FRAGMENT_SHADER = `
  uniform float uTime;
  uniform float uOpacity;
  uniform float uRainSheen;
  uniform vec3 uColor;
  varying vec2 vUv;

  void main() {
    float edgeX = smoothstep(0.0, 0.22, vUv.x) * smoothstep(1.0, 0.78, vUv.x);
    float edgeY = smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.75, vUv.y);
    // Window mullion cross shadow
    float mullionV = smoothstep(0.02, 0.06, abs(vUv.x - 0.5));
    float mullionH = smoothstep(0.02, 0.06, abs(vUv.y - 0.5));
    float windowMask = mix(0.45, 1.0, mullionV * mullionH);

    // Subtle animated wet specular ripples near window floor in rainy mood
    float ripple = 0.0;
    vec3 finalCol = uColor;
    if (uRainSheen > 0.01) {
      float wave = sin(vUv.x * 26.0 + uTime * 2.4) * cos(vUv.y * 20.0 - uTime * 3.1);
      ripple = smoothstep(0.45, 0.96, wave) * 0.42 * uRainSheen;
      finalCol = mix(uColor, vec3(0.76, 0.89, 1.0), ripple);
    }

    float alpha = edgeX * edgeY * windowMask * (uOpacity + ripple * 0.18);
    if (alpha < 0.002) discard;
    gl_FragColor = vec4(finalCol, alpha);
  }
`

const beamPlaneGeo = new THREE.PlaneGeometry(1.55, 3.35)
const floorPoolGeo = new THREE.PlaneGeometry(1.75, 2.35)
const rainGeo = new THREE.BoxGeometry(0.006, 0.16, 0.006)
const RAIN_COUNT = 32

function VolumetricSunbeams() {
  const isNightMode = useStore((state) => state.isNightMode)
  const lightingPreset = useStore((state) => state.lightingPreset)
  const activePreset = isNightMode ? 'night' : lightingPreset || 'morning'

  const rainRef = useRef()

  const shaderMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uOpacity: { value: 0.11 },
          uColor: { value: new THREE.Color('#fde68a') },
        },
        vertexShader: VERTEX_SHADER,
        fragmentShader: BEAM_FRAGMENT_SHADER,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      }),
    []
  )

  const floorPoolMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uOpacity: { value: 0.16 },
          uRainSheen: { value: 0 },
          uColor: { value: new THREE.Color('#fde68a') },
        },
        vertexShader: VERTEX_SHADER,
        fragmentShader: FLOOR_POOL_FRAGMENT_SHADER,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    []
  )

  const rainMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: '#bae6fd',
        transparent: true,
        opacity: 0.45,
        depthWrite: false,
      }),
    []
  )

  const rainSeeds = useMemo(
    () =>
      Array.from({ length: RAIN_COUNT }, (_, i) => ({
        x: -2.55 + ((i * 0.37) % 1.1),
        yOffset: (i * 0.43) % 1.5,
        speed: 2.2 + (i % 4) * 0.4,
      })),
    []
  )

  const currentOpacityRef = useRef(0.11)
  const currentFloorOpacityRef = useRef(0.16)
  const rainSheenRef = useRef(0)

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05)
    const t = state.clock.elapsedTime
    const cfg = PRESET_BEAMS[activePreset] || PRESET_BEAMS.morning
    const lerpRate = 1 - Math.exp(-3.0 * dt)

    shaderMat.uniforms.uTime.value = t
    floorPoolMat.uniforms.uTime.value = t
    _targetColor.set(cfg.color)
    shaderMat.uniforms.uColor.value.lerp(_targetColor, lerpRate)
    floorPoolMat.uniforms.uColor.value.lerp(_targetColor, lerpRate)

    currentOpacityRef.current = THREE.MathUtils.lerp(currentOpacityRef.current, cfg.opacity, lerpRate)
    currentFloorOpacityRef.current = THREE.MathUtils.lerp(currentFloorOpacityRef.current, cfg.floorOpacity, lerpRate)
    rainSheenRef.current = THREE.MathUtils.lerp(rainSheenRef.current, activePreset === 'rainy' ? 1.0 : 0.0, lerpRate)
    shaderMat.uniforms.uOpacity.value = currentOpacityRef.current
    floorPoolMat.uniforms.uOpacity.value = currentFloorOpacityRef.current
    floorPoolMat.uniforms.uRainSheen.value = rainSheenRef.current

    // 3D Rain streaks outside the window (idle-throttled when not rainy)
    if (rainRef.current) {
      const isRainy = activePreset === 'rainy'
      rainRef.current.visible = isRainy
      if (isRainy) {
        for (let i = 0; i < RAIN_COUNT; i++) {
          const r = rainSeeds[i]
          const y = 2.5 - ((t * r.speed + r.yOffset) % 1.5)
          _dummy.position.set(r.x, y, -3.97)
          _dummy.rotation.set(0, 0, -0.14)
          _dummy.scale.set(1, 1, 1)
          _dummy.updateMatrix()
          rainRef.current.setMatrixAt(i, _dummy.matrix)
        }
        rainRef.current.instanceMatrix.needsUpdate = true
      }
    }
  })

  return (
    <group>
      {/* Window Light Shafts */}
      <group position={[-1.45, 1.15, -2.55]} rotation={[0.58, 0.35, -0.18]}>
        <mesh geometry={beamPlaneGeo} material={shaderMat} />
        <mesh position={[0.18, 0.02, 0.12]} rotation={[0, 0.45, 0]} geometry={beamPlaneGeo} material={shaderMat} />
      </group>

      {/* Projected Window Light Pool on Floor */}
      <mesh
        position={[-1.55, 0.013, -2.15]}
        rotation={[-Math.PI / 2, 0, -0.25]}
        geometry={floorPoolGeo}
        material={floorPoolMat}
      />

      {/* Sleek 3D Window Rain Streaks */}
      <instancedMesh
        ref={rainRef}
        args={[rainGeo, rainMat, RAIN_COUNT]}
        visible={false}
        frustumCulled={false}
      />
    </group>
  )
}

export default memo(VolumetricSunbeams)
