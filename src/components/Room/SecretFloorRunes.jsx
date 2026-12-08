import { useMemo, useRef, memo } from 'react'
import { useFrame } from '@react-three/fiber'
import { Text } from '@react-three/drei'
import * as THREE from 'three'
import useStore from '../../store/useStore'
import playerState from '../../utils/playerState'

const floorRunePlaneGeo = new THREE.PlaneGeometry(7.6, 7.6)

const VERTEX_SHADER = `
  varying vec2 vWorldXZ;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldXZ = wp.xz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`

const FRAGMENT_SHADER = `
  uniform float uTime;
  uniform vec4 uShards;
  uniform float uNightRunes;
  uniform float uAwakened;
  varying vec2 vWorldXZ;

  float ringMask(vec2 p, float r, float w) {
    return smoothstep(w, 0.0, abs(length(p) - r));
  }

  void main() {
    vec2 center = vec2(0.0, 0.3);
    vec2 p = vWorldXZ - center;
    float dist = length(p);
    float angle = atan(p.y, p.x);

    vec3 col = vec3(0.0);
    float alpha = 0.0;

    // 1. Center Rug Constellation Ring
    float baseRing = ringMask(p, 1.08, 0.018);
    float innerRing = ringMask(p, 0.88, 0.012);
    float collectedCount = uShards.x + uShards.y + uShards.z + uShards.w;
    float baseVis = 0.08 + collectedCount * 0.04 + uAwakened * 0.2;
    col += vec3(0.95, 0.82, 0.45) * (baseRing * 0.9 + innerRing * 0.5);
    alpha += (baseRing + innerRing * 0.5) * baseVis;

    // 4 Cardinal Story Orbs along the ring
    vec2 orbOffsets[4];
    orbOffsets[0] = vec2(0.0, -1.08);
    orbOffsets[1] = vec2(1.08, 0.0);
    orbOffsets[2] = vec2(0.0, 1.08);
    orbOffsets[3] = vec2(-1.08, 0.0);

    vec3 orbCols[4];
    orbCols[0] = vec3(0.98, 0.75, 0.14);
    orbCols[1] = vec3(0.98, 0.57, 0.24);
    orbCols[2] = vec3(0.22, 0.74, 0.97);
    orbCols[3] = vec3(0.66, 0.33, 0.97);

    float lit[4];
    lit[0] = uShards.x;
    lit[1] = uShards.y;
    lit[2] = uShards.z;
    lit[3] = uShards.w;

    for (int i = 0; i < 4; i++) {
      float dOrb = distance(p, orbOffsets[i]);
      float dotGlow = smoothstep(0.11, 0.01, dOrb);
      float strength = mix(0.12, 0.85 + 0.15 * sin(uTime * 3.0 + float(i)), lit[i]);
      col += orbCols[i] * dotGlow * strength;
      alpha += dotGlow * strength * 0.7;
    }

    // 2. Hidden Starlight Runes (visible on Night + Fairy Lights, Aurora, or Radar Q)
    if (uNightRunes > 0.01) {
      vec2 grid = fract(vWorldXZ * 1.25) - 0.5;
      float starCross = smoothstep(0.028, 0.0, min(abs(grid.x), abs(grid.y))) *
                        smoothstep(0.24, 0.04, length(grid));
      float wave = 0.55 + 0.45 * sin(dist * 3.2 - uTime * 2.2 + angle * 4.0);
      vec3 runeCol = mix(vec3(0.42, 0.52, 0.98), vec3(0.66, 0.33, 0.97), 0.5 + 0.5 * sin(uTime + dist));
      float runeA = starCross * wave * uNightRunes * 0.36 * smoothstep(3.9, 1.4, dist);
      col += runeCol * runeA;
      alpha += runeA;
    }

    // 3. Awakened Golden Mandala Pulse
    if (uAwakened > 0.01) {
      float petals = 0.5 + 0.5 * cos(angle * 8.0 + uTime * 0.8);
      float mandala = smoothstep(0.03, 0.0, abs(dist - (0.62 + petals * 0.12)));
      col += vec3(0.75, 0.52, 0.99) * mandala * uAwakened * 0.45;
      alpha += mandala * uAwakened * 0.35;
    }

    if (alpha < 0.004) discard;
    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.78));
  }
`

function SecretFloorRunes() {
  const collectedShards = useStore((state) => state.collectedShards)
  const roomAwakened = useStore((state) => state.roomAwakened)
  const isNightMode = useStore((state) => state.isNightMode)
  const lightingPreset = useStore((state) => state.lightingPreset)
  const stringLightsOn = useStore((state) => state.stringLightsOn)

  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uShards: { value: new THREE.Vector4(0, 0, 0, 0) },
          uNightRunes: { value: 0 },
          uAwakened: { value: 0 },
        },
        vertexShader: VERTEX_SHADER,
        fragmentShader: FRAGMENT_SHADER,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    []
  )

  const nightRuneRef = useRef(0)
  const awakenedRef = useRef(0)
  const cipherTextRef = useRef()

  const activePreset = isNightMode ? 'night' : lightingPreset || 'morning'

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05)
    mat.uniforms.uTime.value = state.clock.elapsedTime

    mat.uniforms.uShards.value.set(
      collectedShards.includes('dawn_spark') ? 1 : 0,
      collectedShards.includes('sunset_rhythm') ? 1 : 0,
      collectedShards.includes('rainy_focus') ? 1 : 0,
      collectedShards.includes('midnight_dream') ? 1 : 0
    )

    const radarActive = performance.now() / 1000 - playerState.radarPulseTime < 3.4
    const showRunes =
      (activePreset === 'night' && stringLightsOn) ||
      activePreset === 'aurora' ||
      radarActive

    nightRuneRef.current = THREE.MathUtils.lerp(nightRuneRef.current, showRunes ? 1 : 0, 1 - Math.exp(-3.5 * dt))
    awakenedRef.current = THREE.MathUtils.lerp(awakenedRef.current, roomAwakened ? 1 : 0, 1 - Math.exp(-2.5 * dt))
    mat.uniforms.uNightRunes.value = nightRuneRef.current
    mat.uniforms.uAwakened.value = awakenedRef.current
    if (cipherTextRef.current) {
      cipherTextRef.current.material.opacity = nightRuneRef.current * 0.88
      cipherTextRef.current.visible = nightRuneRef.current > 0.04
    }
  })

  return (
    <group>
      <mesh
        position={[0, 0.0145, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        geometry={floorRunePlaneGeo}
        material={mat}
      />
      <Text
        ref={cipherTextRef}
        position={[0, 0.0155, -0.58]}
        rotation={[-Math.PI / 2, 0, 0]}
        fontSize={0.22}
        color="#c084fc"
        anchorX="center"
        anchorY="middle"
        material-transparent
        material-opacity={0}
      >
        ③ 42
      </Text>
    </group>
  )
}

export default memo(SecretFloorRunes)
