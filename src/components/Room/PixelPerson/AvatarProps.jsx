import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Text, Billboard } from '@react-three/drei'
import * as THREE from 'three'

const _greetScaleVec = new THREE.Vector3()

export function CoffeeMugHand() {
  const steamRef = useRef()

  useFrame((state) => {
    if (steamRef.current) {
      const t = state.clock.elapsedTime
      steamRef.current.children.forEach((puff, idx) => {
        const cycle = (t * 0.85 + idx * 0.32) % 1.4
        puff.position.y = 0.048 + cycle * 0.12
        puff.position.x = Math.sin(t * 2.4 + idx * 1.6) * 0.014 + Math.cos(t * 1.5 + idx) * 0.006
        puff.position.z = Math.cos(t * 2.0 + idx * 1.4) * 0.008
        const s = 0.007 + cycle * 0.015
        puff.scale.set(s, s * 1.25, s)
        puff.material.opacity = Math.max(0, (1 - cycle / 1.4) * 0.42)
      })
    }
  })

  return (
    <group position={[0, 0.32, 0.07]}>
      <mesh position={[0, 0, 0]} castShadow>
        <cylinderGeometry args={[0.027, 0.023, 0.062, 16]} />
        <meshStandardMaterial color="#c26344" roughness={0.55} metalness={0.08} />
      </mesh>
      <mesh position={[0, 0.029, 0]}>
        <cylinderGeometry args={[0.0275, 0.0275, 0.006, 16]} />
        <meshStandardMaterial color="#fef3c7" roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.025, 0]}>
        <cylinderGeometry args={[0.024, 0.024, 0.006, 16]} />
        <meshStandardMaterial color="#221510" roughness={0.2} metalness={0.15} />
      </mesh>
      <mesh position={[0, 0.026, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.021, 0.002, 6, 16]} />
        <meshStandardMaterial color="#92400e" roughness={0.3} />
      </mesh>
      <mesh position={[0.030, 0.002, 0]}>
        <boxGeometry args={[0.014, 0.038, 0.011]} />
        <meshStandardMaterial color="#c26344" roughness={0.55} />
      </mesh>
      <group ref={steamRef}>
        {[0, 1, 2, 3].map((i) => (
          <mesh key={i} position={[0, 0.045, 0]}>
            <sphereGeometry args={[1, 7, 7]} />
            <meshBasicMaterial color="#ffffff" transparent opacity={0.35} depthWrite={false} />
          </mesh>
        ))}
      </group>
    </group>
  )
}

export function WaterBottleHand() {
  return (
    <group position={[0, 0.32, 0.06]}>
      <mesh position={[0, 0, 0]} castShadow>
        <cylinderGeometry args={[0.023, 0.023, 0.078, 16]} />
        <meshStandardMaterial
          color="#38bdf8"
          transparent
          opacity={0.78}
          roughness={0.25}
          metalness={0.1}
        />
      </mesh>
      <mesh position={[0, -0.008, 0]}>
        <cylinderGeometry args={[0.020, 0.020, 0.055, 12]} />
        <meshStandardMaterial color="#0284c7" transparent opacity={0.65} roughness={0.15} />
      </mesh>
      <mesh position={[0, 0.046, 0]}>
        <cylinderGeometry args={[0.016, 0.018, 0.016, 14]} />
        <meshStandardMaterial color="#0f172a" roughness={0.4} metalness={0.6} />
      </mesh>
      <mesh position={[0, 0.057, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.008, 0.0025, 6, 12]} />
        <meshStandardMaterial color="#0f172a" roughness={0.4} />
      </mesh>
    </group>
  )
}

export function FloatingHearts() {
  const hRef1 = useRef()
  const hRef2 = useRef()

  useFrame((state) => {
    const t = state.clock.elapsedTime
    if (hRef1.current) {
      const c1 = (t * 0.7) % 2.2
      hRef1.current.position.y = 0.5 + c1 * 0.2
      hRef1.current.position.x = Math.sin(t * 2) * 0.03
      hRef1.current.material.opacity = c1 < 0.4 ? c1 * 2 : (2.2 - c1) * 0.6
      const s1 = 0.04 + c1 * 0.015
      hRef1.current.scale.set(s1, s1, s1)
    }
    if (hRef2.current) {
      const c2 = (t * 0.7 + 1.1) % 2.2
      hRef2.current.position.y = 0.5 + c2 * 0.2
      hRef2.current.position.x = -0.06 + Math.cos(t * 2) * 0.03
      hRef2.current.material.opacity = c2 < 0.4 ? c2 * 2 : (2.2 - c2) * 0.6
      const s2 = 0.035 + c2 * 0.012
      hRef2.current.scale.set(s2, s2, s2)
    }
  })

  return (
    <Billboard position={[0.3, 0.2, 0.5]} follow={true}>
      <Text ref={hRef1} fontSize={1} color="#f43f5e" anchorX="center" anchorY="middle" material-transparent material-opacity={0}>
        ♥
      </Text>
      <Text ref={hRef2} fontSize={1.1} color="#fb7185" anchorX="center" anchorY="middle" material-transparent material-opacity={0}>
        ♥
      </Text>
    </Billboard>
  )
}

export function FloatingZzz({ headPosRef }) {
  const zRef1 = useRef()
  const zRef2 = useRef()
  const billRef = useRef()

  useFrame((state) => {
    const t = state.clock.elapsedTime
    if (billRef.current && headPosRef?.current) {
      billRef.current.position.copy(headPosRef.current)
      billRef.current.position.y += 0.25
    }

    if (zRef1.current) {
      const c1 = (t * 0.6) % 2.5
      zRef1.current.position.y = c1 * 0.22
      zRef1.current.position.x = 0.08 + Math.sin(t * 1.5) * 0.03
      zRef1.current.material.opacity = c1 < 0.4 ? c1 * 2 : (2.5 - c1) * 0.5
      const s1 = 0.045 + c1 * 0.015
      zRef1.current.scale.set(s1, s1, s1)
    }
    if (zRef2.current) {
      const c2 = (t * 0.6 + 1.25) % 2.5
      zRef2.current.position.y = c2 * 0.22
      zRef2.current.position.x = -0.06 + Math.cos(t * 1.5) * 0.03
      zRef2.current.material.opacity = c2 < 0.4 ? c2 * 2 : (2.5 - c2) * 0.5
      const s2 = 0.04 + c2 * 0.015
      zRef2.current.scale.set(s2, s2, s2)
    }
  })

  return (
    <Billboard ref={billRef} follow={true}>
      <Text ref={zRef1} fontSize={1} color="#c084fc" anchorX="center" anchorY="middle" material-transparent material-opacity={0}>
        z
      </Text>
      <Text ref={zRef2} fontSize={1.2} color="#a855f7" anchorX="center" anchorY="middle" material-transparent material-opacity={0}>
        Z
      </Text>
    </Billboard>
  )
}

export function FloatingGreeting({ active, headPosRef }) {
  const billRef = useRef()
  const textRef = useRef()

  useFrame((state) => {
    if (billRef.current && headPosRef?.current) {
      billRef.current.position.copy(headPosRef.current)
      billRef.current.position.y += 0.35 + Math.sin(state.clock.elapsedTime * 4) * 0.02
    }
    if (textRef.current) {
      const targetScale = active ? 0.048 : 0
      _greetScaleVec.set(targetScale, targetScale, targetScale)
      textRef.current.scale.lerp(_greetScaleVec, 0.25)
      textRef.current.material.opacity = THREE.MathUtils.lerp(
        textRef.current.material.opacity,
        active ? 0.95 : 0,
        0.2
      )
    }
  })

  return (
    <Billboard ref={billRef} follow={true}>
      <Text
        ref={textRef}
        fontSize={1}
        color="#fbbf24"
        anchorX="center"
        anchorY="middle"
        material-transparent
        material-opacity={0}
      >
        Hello! (づ｡◕‿‿◕｡)づ ✨
      </Text>
    </Billboard>
  )
}
