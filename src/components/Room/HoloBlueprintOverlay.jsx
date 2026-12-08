import { useEffect, useMemo, useRef, memo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import useStore from '../../store/useStore'

const floorGeo = new THREE.PlaneGeometry(7.92, 7.92)

const VERTEX_SHADER = `
  varying vec2 vXZ;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vXZ = wp.xz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`

const FRAGMENT_SHADER = `
  uniform float uTime;
  varying vec2 vXZ;

  void main() {
    vec2 cell = abs(fract(vXZ * 2.0 - 0.5) - 0.5) / 0.5;
    float minorGrid = 1.0 - smoothstep(0.0, 0.04, min(cell.x, cell.y));

    vec2 majorCell = abs(fract(vXZ * 0.5 - 0.5) - 0.5) / 0.5;
    float majorGrid = 1.0 - smoothstep(0.0, 0.028, min(majorCell.x, majorCell.y));

    float diag = (vXZ.x + vXZ.y) * 0.35 - uTime * 1.15;
    float scanWave = pow(max(0.0, cos(diag)), 14.0);

    float distEdge = max(abs(vXZ.x), abs(vXZ.y));
    float border = smoothstep(3.86, 3.94, distEdge);

    vec3 cyan = vec3(0.13, 0.83, 0.93);
    vec3 sky = vec3(0.38, 0.65, 0.98);
    vec3 col = mix(cyan, sky, 0.35) * (minorGrid * 0.16 + majorGrid * 0.38 + scanWave * 0.45 + border * 0.5);
    float alpha = clamp(minorGrid * 0.14 + majorGrid * 0.32 + scanWave * 0.25 + border * 0.42, 0.0, 0.68);

    if (alpha < 0.01) discard;
    gl_FragColor = vec4(col, alpha);
  }
`

function HoloBlueprintOverlay() {
  const holoBlueprintOn = useStore((state) => state.holoBlueprintOn)
  const lineMatRef = useRef()

  const { shaderMat, edgesGeo, lineMat } = useMemo(() => {
    const sMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
      },
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
    const box = new THREE.BoxGeometry(7.96, 3.2, 7.96)
    const eGeo = new THREE.EdgesGeometry(box)
    box.dispose()
    const lMat = new THREE.LineBasicMaterial({
      color: '#22d3ee',
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    })
    return { shaderMat: sMat, edgesGeo: eGeo, lineMat: lMat }
  }, [])

  useEffect(() => {
    return () => {
      shaderMat.dispose()
      edgesGeo.dispose()
      lineMat.dispose()
    }
  }, [shaderMat, edgesGeo, lineMat])

  useFrame((state) => {
    if (!holoBlueprintOn) return
    const t = state.clock.elapsedTime
    shaderMat.uniforms.uTime.value = t
    if (lineMatRef.current) {
      lineMatRef.current.opacity = 0.26 + Math.sin(t * 2.2) * 0.08
    }
  })

  if (!holoBlueprintOn) return null

  return (
    <group>
      <mesh
        position={[0, 0.017, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        geometry={floorGeo}
        material={shaderMat}
      />
      <lineSegments position={[0, 1.6, 0]} geometry={edgesGeo}>
        <primitive object={lineMat} ref={lineMatRef} attach="material" />
      </lineSegments>
    </group>
  )
}

export default memo(HoloBlueprintOverlay)
