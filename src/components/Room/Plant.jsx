import React, { useRef, useLayoutEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import useStore from '../../store/useStore'
import playerState from '../../utils/playerState'
import { emitSound, emitVfxBurst } from '../../utils/eventBus'

const _plantVfxPos = [0, 0.5, 0]
const _plDummy = new THREE.Object3D()
const _plParent = new THREE.Object3D()
const _plColor = new THREE.Color()

const pebbleGeo = new THREE.SphereGeometry(0.014, 8, 8)
const pebbleInstMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.8 })
const blossomGeo = new THREE.SphereGeometry(0.024, 8, 8)
const blossomCenterGeo = new THREE.SphereGeometry(0.012, 6, 6)
const blossomPetalInstMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.45 })
const blossomMatCenter = new THREE.MeshStandardMaterial({ color: '#fbbf24', roughness: 0.35 })

const BLOSSOM_CLUSTERS = [
  { pos: [0.18, 0.24, 0.14], color: '#fb7185' },
  { pos: [-0.16, 0.28, 0.10], color: '#fef3c7' },
  { pos: [0.02, 0.32, -0.16], color: '#c084fc' },
]

function MonsteraPebbles() {
  const meshRef = useRef()

  useLayoutEffect(() => {
    const mesh = meshRef.current
    if (!mesh) return
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.3
      _plDummy.position.set(Math.cos(a) * 0.08, 0.248, Math.sin(a) * 0.08)
      _plDummy.rotation.set(0, 0, 0)
      _plDummy.scale.set(1, 1, 1)
      _plDummy.updateMatrix()
      mesh.setMatrixAt(i, _plDummy.matrix)
      _plColor.set(i % 2 === 0 ? '#e2d7c5' : '#c9baaa')
      mesh.setColorAt(i, _plColor)
    }
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  }, [])

  return (
    <instancedMesh
      ref={meshRef}
      args={[pebbleGeo, pebbleInstMat, 6]}
      frustumCulled={false}
    />
  )
}

function MonsteraBlossomPetals() {
  const meshRef = useRef()

  useLayoutEffect(() => {
    const mesh = meshRef.current
    if (!mesh) return
    let idx = 0
    for (const fl of BLOSSOM_CLUSTERS) {
      for (let pIdx = 0; pIdx < 4; pIdx++) {
        const a = (pIdx / 4) * Math.PI * 2
        _plDummy.position.set(
          fl.pos[0] + Math.cos(a) * 0.018,
          fl.pos[1],
          fl.pos[2] + Math.sin(a) * 0.018
        )
        _plDummy.rotation.set(0, 0, 0)
        _plDummy.scale.set(1, 1, 1)
        _plDummy.updateMatrix()
        mesh.setMatrixAt(idx, _plDummy.matrix)
        _plColor.set(fl.color)
        mesh.setColorAt(idx, _plColor)
        idx += 1
      }
    }
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  }, [])

  return (
    <instancedMesh
      ref={meshRef}
      args={[blossomGeo, blossomPetalInstMat, 12]}
      castShadow
      frustumCulled={false}
    />
  )
}

/* ─────────────────────────────────────────────────────────────────
   1. MONSTERA DELICIOSA (Trầu bà lá xẻ Nam Mỹ cao cấp)
   - Phiến lá to bản xẻ rãnh nghệ thuật, màu xanh ngọc bích chuyển sắc
   - Cuống lá uốn cong tự nhiên theo trọng lực, đung đưa nhẹ trong gió
   - Chậu gốm tráng men gân sọc đặt trên giá gỗ 3 chân sang trọng
───────────────────────────────────────────────────────────────── */
function MonsteraPlant({ worldPosition = [0, 0, 0] }) {
  const crownRef = useRef()
  const bloomRef = useRef()
  const swayRef = useRef({ angleZ: 0, velZ: 0, angleX: 0, velX: 0, lastRustleAt: 0 })
  const plantWatered = useStore((state) => state.plantWatered)

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05)
    const t = clock.elapsedTime
    const s = swayRef.current

    if (crownRef.current) {
      if (playerState.isMoving) {
        const dx = worldPosition[0] - playerState.position.x
        const dz = worldPosition[2] - playerState.position.z
        const distSq = dx * dx + dz * dz
        if (distSq < 0.72) {
          s.velZ += Math.sin(t * 16) * 0.65 * dt + 0.14
          s.velX += Math.cos(t * 14) * 0.55 * dt
          if (t - s.lastRustleAt > 1.3) {
            s.lastRustleAt = t
            emitSound('plantRustle')
            _plantVfxPos[0] = worldPosition[0]
            _plantVfxPos[1] = 0.65
            _plantVfxPos[2] = worldPosition[2]
            emitVfxBurst({ position: _plantVfxPos, color: '#4ade80', type: 'footstep', count: 4 })
          }
        }
      }

      const accelZ = -55 * s.angleZ - 5.5 * s.velZ
      const accelX = -55 * s.angleX - 5.5 * s.velX
      s.velZ += accelZ * dt
      s.angleZ = THREE.MathUtils.clamp(s.angleZ + s.velZ * dt, -0.24, 0.24)
      s.velX += accelX * dt
      s.angleX = THREE.MathUtils.clamp(s.angleX + s.velX * dt, -0.22, 0.22)

      crownRef.current.rotation.z = Math.sin(t * 0.45) * 0.015 + s.angleZ
      crownRef.current.rotation.x = Math.sin(t * 0.35 + 0.8) * 0.012 + s.angleX
    }

    if (bloomRef.current) {
      const targetScale = plantWatered ? 1 : 0.001
      const curScale = bloomRef.current.scale.x
      if (Math.abs(curScale - targetScale) > 0.002) {
        const nextScale = THREE.MathUtils.lerp(curScale, targetScale, Math.min(1, dt * 6.5))
        bloomRef.current.scale.setScalar(nextScale)
        bloomRef.current.visible = nextScale > 0.01
      }
    }
  })

  // Dữ liệu các tán lá Monstera: [góc quay Y, độ ngả, chiều dài, độ rộng, màu sắc]
  const leaves = [
    { ry: 0.1, tilt: 0.52, len: 0.55, w: 0.32, color: '#166534' },
    { ry: 1.1, tilt: 0.62, len: 0.58, w: 0.34, color: '#15803d' },
    { ry: 2.2, tilt: 0.48, len: 0.52, w: 0.30, color: '#14532d' },
    { ry: 3.3, tilt: 0.58, len: 0.60, w: 0.36, color: '#166534' },
    { ry: 4.4, tilt: 0.45, len: 0.54, w: 0.32, color: '#15803d' },
    { ry: 5.5, tilt: 0.32, len: 0.46, w: 0.26, color: '#22c55e' }, // Lá non mới nhú
  ]

  const woodColor = '#9a6b42'

  return (
    <group>
      {/* ── Giá đỡ gỗ 3 chân (Tripod Stand) ── */}
      {[0, (Math.PI * 2) / 3, (Math.PI * 4) / 3].map((angle, idx) => (
        <group key={idx} rotation={[0, angle, 0]}>
          {/* Chân gỗ nghiêng thanh mảnh */}
          <mesh position={[0.13, 0.12, 0]} rotation={[0, 0, -0.06]} castShadow>
            <cylinderGeometry args={[0.011, 0.014, 0.26, 10]} />
            <meshStandardMaterial color={woodColor} roughness={0.65} />
          </mesh>
          {/* Thanh giằng ngang liên kết 3 chân */}
          <mesh position={[0.065, 0.15, 0]}>
            <boxGeometry args={[0.13, 0.016, 0.016]} />
            <meshStandardMaterial color={woodColor} roughness={0.65} />
          </mesh>
        </group>
      ))}

      {/* ── Chậu gốm tráng men màu kem thanh lịch (Ceramic Planter) ── */}
      <group position={[0, 0.18, 0]}>
        <mesh position={[0, 0.12, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.14, 0.11, 0.24, 24]} />
          <meshStandardMaterial color="#f1ede6" roughness={0.5} metalness={0.04} />
        </mesh>
        {/* Miệng chậu bo viền */}
          <mesh position={[0, 0.24, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.14, 0.012, 10, 24]} />
            <meshStandardMaterial color="#e5ded3" roughness={0.5} />
          </mesh>
          {/* Lớp đất trồng cây màu nâu thẫm */}
          <mesh position={[0, 0.236, 0]}>
            <cylinderGeometry args={[0.13, 0.13, 0.02, 18]} />
            <meshStandardMaterial color="#22150e" roughness={0.95} />
          </mesh>
          {/* Lớp sỏi trang trí rải mặt chậu (InstancedMesh - 1 Draw Call) */}
          <MonsteraPebbles />
      </group>

      {/* ── Cụm tán lá Monstera uốn lượn tự nhiên ── */}
      <group ref={crownRef} position={[0, 0.41, 0]}>
        {leaves.map((leaf, idx) => (
          <group key={idx} rotation={[0, leaf.ry, 0]}>
            {/* Cuống lá (Petiole) vươn cong ra ngoài */}
            <group rotation={[leaf.tilt * 0.6, 0, 0]}>
                <mesh position={[0, leaf.len * 0.2, 0]}>
                  <cylinderGeometry args={[0.007, 0.012, leaf.len * 0.42, 8]} />
                  <meshStandardMaterial color="#1e5c2b" roughness={0.6} />
                </mesh>
            </group>

            {/* Phiến lá Monstera xẻ rãnh */}
            <group position={[0, leaf.len * 0.35, 0]} rotation={[leaf.tilt, 0, 0]}>
              {/* Sống lá chính giữa */}
                <mesh position={[0, leaf.len * 0.3, 0.006]}>
                  <boxGeometry args={[0.012, leaf.len * 0.6, 0.008]} />
                  <meshStandardMaterial color="#4ade80" roughness={0.5} />
                </mesh>

                {/* Thân lá trung tâm */}
                <mesh position={[0, leaf.len * 0.3, 0]} castShadow>
                  <boxGeometry args={[leaf.w * 0.55, leaf.len * 0.58, 0.006]} />
                  <meshStandardMaterial color={leaf.color} roughness={0.5} side={2} />
                </mesh>

                {/* Các dải lá xẻ đối xứng hai bên (Leaf Fenestrations) */}
                {[-0.14, 0.14].map((sideX, sIdx) => (
                  <group key={sIdx} position={[sideX, leaf.len * 0.28, 0]}>
                    {[-0.1, 0, 0.1].map((fy, fIdx) => (
                        <mesh key={fIdx} position={[0, fy, 0]} rotation={[0, 0, sIdx === 0 ? -0.2 : 0.2]}>
                          <boxGeometry args={[leaf.w * 0.42, 0.065, 0.006]} />
                          <meshStandardMaterial color={leaf.color} roughness={0.5} side={2} />
                        </mesh>
                  ))}
                      </group>
                    ))}

                    {/* Chóp đầu lá rủ nhẹ xuống */}
                    <group position={[0, leaf.len * 0.58, 0]} rotation={[0.3, 0, 0]}>
                        <mesh position={[0, 0.06, 0]}>
                          <coneGeometry args={[leaf.w * 0.28, 0.14, 4]} />
                          <meshStandardMaterial color={leaf.color} roughness={0.5} side={2} />
                        </mesh>
                    </group>
                  </group>
          </group>
        ))}

            {/* Hoa nở rộ khi cây được tưới nước (Instanced Petals) */}
            <group ref={bloomRef} scale={0.001} visible={false}>
              <MonsteraBlossomPetals />
              {BLOSSOM_CLUSTERS.map((fl, fIdx) => (
                <mesh
                  key={fIdx}
                  position={[fl.pos[0], fl.pos[1] + 0.008, fl.pos[2]]}
                  geometry={blossomCenterGeo}
                  material={blossomMatCenter}
                />
              ))}
            </group>
          </group>
    </group>
      )
}

      /* ─────────────────────────────────────────────────────────────────
         2. SUCCULENT PLANTER (Chậu sen đá Jade Plant mọng nước cạnh giường)
         - Chậu đất nung Terracotta dập nổi hoa văn hình học
         - Các nhánh sen đá xếp cánh mọng nước chuyển màu xanh ngọc pha phớt hồng
      ───────────────────────────────────────────────────────────────── */
      // ── Flyweight Assets cho Sen Đá (Succulent) ──
      const succulentLowerConeGeo = new THREE.ConeGeometry(0.048, 0.11, 6)
      const succulentLowerSphereGeo = new THREE.SphereGeometry(0.014, 6, 6)
      const succulentUpperConeGeo = new THREE.ConeGeometry(0.036, 0.09, 6)
      const succulentUpperSphereGeo = new THREE.SphereGeometry(0.011, 6, 6)
      const succulentCenterGeo = new THREE.SphereGeometry(0.03, 8, 8)

      const succulentLowerMat = new THREE.MeshStandardMaterial({color: '#4ade80', roughness: 0.6 })
      const succulentLowerTipMat = new THREE.MeshStandardMaterial({color: '#fb7185', roughness: 0.5 })
      const succulentUpperMat = new THREE.MeshStandardMaterial({color: '#86efac', roughness: 0.55 })
      const succulentUpperTipMat = new THREE.MeshStandardMaterial({color: '#f43f5e', roughness: 0.5 })
      const succulentCenterMat = new THREE.MeshStandardMaterial({color: '#bbf7d0', roughness: 0.5 })

      function SucculentRosetteInstanced() {
  const lowerConesRef = useRef()
      const lowerTipsRef = useRef()
      const upperConesRef = useRef()
      const upperTipsRef = useRef()

  useLayoutEffect(() => {
    const lCones = lowerConesRef.current
      const lTips = lowerTipsRef.current
      const uCones = upperConesRef.current
      const uTips = upperTipsRef.current
      if (!lCones || !lTips || !uCones || !uTips) return

      _plParent.add(_plDummy)
      _plDummy.scale.set(1, 1, 1)

      for (let i = 0; i < 6; i++) {
        _plParent.position.set(0, 0, 0)
      _plParent.rotation.set(0, (i / 6) * Math.PI * 2, 0)

      _plDummy.position.set(0.07, 0.03, 0)
      _plDummy.rotation.set(0, 0, -0.45)
      _plParent.updateMatrixWorld(true)
      lCones.setMatrixAt(i, _plDummy.matrixWorld)

      _plDummy.position.set(0.11, 0.05, 0)
      _plParent.updateMatrixWorld(true)
      lTips.setMatrixAt(i, _plDummy.matrixWorld)
    }

      for (let i = 0; i < 5; i++) {
        _plParent.position.set(0, 0, 0)
      _plParent.rotation.set(0, (i / 5) * Math.PI * 2 + 0.4, 0)

      _plDummy.position.set(0.045, 0.08, 0)
      _plDummy.rotation.set(0, 0, -0.25)
      _plParent.updateMatrixWorld(true)
      uCones.setMatrixAt(i, _plDummy.matrixWorld)

      _plDummy.position.set(0.065, 0.11, 0)
      _plParent.updateMatrixWorld(true)
      uTips.setMatrixAt(i, _plDummy.matrixWorld)
    }

      _plParent.remove(_plDummy)
      lCones.instanceMatrix.needsUpdate = true
      lTips.instanceMatrix.needsUpdate = true
      uCones.instanceMatrix.needsUpdate = true
      uTips.instanceMatrix.needsUpdate = true
  }, [])

      return (
      <>
        <instancedMesh ref={lowerConesRef} args={[succulentLowerConeGeo, succulentLowerMat, 6]} castShadow frustumCulled={false} />
        <instancedMesh ref={lowerTipsRef} args={[succulentLowerSphereGeo, succulentLowerTipMat, 6]} frustumCulled={false} />
        <instancedMesh ref={upperConesRef} args={[succulentUpperConeGeo, succulentUpperMat, 5]} castShadow frustumCulled={false} />
        <instancedMesh ref={upperTipsRef} args={[succulentUpperSphereGeo, succulentUpperTipMat, 5]} frustumCulled={false} />
      </>
      )
}

      function SucculentPlant({worldPosition = [0, 0, 0]}) {
  const plantRef = useRef()
      const swayRef = useRef({angle: 0, vel: 0, lastRustleAt: 0 })

      useFrame(({clock}, delta) => {
    if (!plantRef.current) return
      const dt = Math.min(delta, 0.05)
      const t = clock.elapsedTime
      const s = swayRef.current

      if (playerState.isMoving) {
      const dx = worldPosition[0] - playerState.position.x
      const dz = worldPosition[2] - playerState.position.z
      if (dx * dx + dz * dz < 0.72) {
        s.vel += Math.sin(t * 15) * 0.6 * dt + 0.12
        if (t - s.lastRustleAt > 1.3) {
        s.lastRustleAt = t
          emitSound('plantRustle')
      _plantVfxPos[0] = worldPosition[0]
      _plantVfxPos[1] = 0.42
      _plantVfxPos[2] = worldPosition[2]
      emitVfxBurst({position: _plantVfxPos, color: '#86efac', type: 'footstep', count: 3 })
        }
      }
    }

      const accel = -55 * s.angle - 5.5 * s.vel
      s.vel += accel * dt
      s.angle = THREE.MathUtils.clamp(s.angle + s.vel * dt, -0.22, 0.22)
      plantRef.current.rotation.y = Math.sin(t * 0.3) * 0.01
      plantRef.current.rotation.z = s.angle
  })

      return (
      <group>
        {/* ── Đĩa lót chậu đất nung (Terracotta Saucer) ── */}
        <mesh position={[0, 0.015, 0]} receiveShadow>
          <cylinderGeometry args={[0.22, 0.19, 0.03, 18]} />
          <meshStandardMaterial color="#c26a45" roughness={0.85} />
        </mesh>

        {/* ── Thân chậu đất nung gờ miệng nổi ── */}
        <mesh position={[0, 0.18, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.18, 0.13, 0.3, 18]} />
          <meshStandardMaterial color="#c8704b" roughness={0.85} />
        </mesh>
        {/* Vành miệng chậu dày dặn */}
          <mesh position={[0, 0.335, 0]}>
            <cylinderGeometry args={[0.195, 0.185, 0.035, 18]} />
            <meshStandardMaterial color="#b9623e" roughness={0.85} />
          </mesh>

          {/* ── Lớp sỏi núi lửa phủ mặt ── */}
          <mesh position={[0, 0.33, 0]}>
            <cylinderGeometry args={[0.17, 0.17, 0.02, 16]} />
            <meshStandardMaterial color="#382a22" roughness={0.95} />
          </mesh>

          {/* ── Cụm hoa sen đá mọng nước (InstancedMesh - 4 Draw Calls) ── */}
          <group ref={plantRef} position={[0, 0.35, 0]}>
            <SucculentRosetteInstanced />

            {/* Búp non giữa tâm sen đá */}
            <mesh position={[0, 0.13, 0]} geometry={succulentCenterGeo} material={succulentCenterMat} />
          </group>
      </group>
      )
}

      /**
       * Plant Component tổng hợp
       */
      function Plant({variant = 'tropical', position = [0, 0, 0], ...props }) {
  return (
      <group position={position} {...props}>
        {variant === 'tropical' ? (
          <MonsteraPlant worldPosition={position} />
        ) : (
          <SucculentPlant worldPosition={position} />
        )}
      </group>
      )
}

      export default React.memo(Plant)
