import React, { useRef, useLayoutEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import { RoundedBox, Text } from '@react-three/drei'
import * as THREE from 'three'
import useStore from '../../store/useStore'
import ArcadeTrophies from './ArcadeTrophies'
import { texturePool } from './pools/TexturePool'

const cabinetWoodMaps = texturePool.getFurnitureWoodMaps()

/**
 * Cabinet - Tủ ngăn kéo nan sóng phong cách Bắc Âu (Fluted Tambour Credenza)
 * Tinh xảo với vật liệu gỗ sồi PBR, phụ kiện bình gốm khuynh diệp, khay đá và nến thơm
 */
// ── Flyweight Assets cho Tủ Fluted Tambour Credenza ──
const _cabDummy = new THREE.Object3D()
const _cabColor = new THREE.Color()
const tambourSlatGeo = new THREE.BoxGeometry(0.028, 0.225, 0.008)
const tambourInstancedMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.6 })
const handlePinGeo = new THREE.CylinderGeometry(0.005, 0.005, 0.015, 8)
const eucalyptusLeafGeo = new THREE.CircleGeometry(0.022, 10)
const eucalyptusStemMat = new THREE.MeshStandardMaterial({ color: '#3c4e3f', roughness: 0.7 })
const eucalyptusLeafMats = ['#4a6b57', '#5c7f6b', '#6e8f7c'].map(
  (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.65, side: THREE.DoubleSide })
)

function DrawerTambourSlats() {
  const meshRef = useRef()

  useLayoutEffect(() => {
    const mesh = meshRef.current
    if (!mesh) return
    for (let s = 0; s < 17; s++) {
      _cabDummy.position.set(-0.38 + s * 0.0475, 0, 0.009)
      _cabDummy.rotation.set(0, 0, 0)
      _cabDummy.scale.set(1, 1, 1)
      _cabDummy.updateMatrix()
      mesh.setMatrixAt(s, _cabDummy.matrix)
      _cabColor.set(s % 2 === 0 ? '#b8895b' : '#c99b6c')
      mesh.setColorAt(s, _cabColor)
    }
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  }, [])

  return (
    <instancedMesh
      ref={meshRef}
      args={[tambourSlatGeo, tambourInstancedMat, 17]}
      frustumCulled={false}
    />
  )
}
const cabinetLegGeo = new THREE.CylinderGeometry(0.016, 0.026, 0.14, 10)
const cabinetFerruleGeo = new THREE.CylinderGeometry(0.023, 0.026, 0.035, 10)
const cabinetLegMat = new THREE.MeshStandardMaterial({ color: '#8a623c', roughness: 0.6 })
const cabinetBrassMat = new THREE.MeshStandardMaterial({ color: '#d4af37', metalness: 0.88, roughness: 0.25 })
const drawerBoxMat = new THREE.MeshStandardMaterial({ color: '#8b5e34', roughness: 0.72 })
const drawerSideGeo = new THREE.BoxGeometry(0.016, 0.16, 0.24)
const drawerBackGeo = new THREE.BoxGeometry(0.76, 0.16, 0.016)
const drawerBottomGeo = new THREE.BoxGeometry(0.76, 0.016, 0.24)
const cassetteBodyGeo = new THREE.BoxGeometry(0.14, 0.022, 0.09)
const cassetteLabelGeo = new THREE.BoxGeometry(0.105, 0.004, 0.048)
const cassetteReelGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.025, 10)
const cassetteGoldMat = new THREE.MeshStandardMaterial({
  color: '#fbbf24',
  emissive: '#f59e0b',
  emissiveIntensity: 1.15,
  roughness: 0.25,
  metalness: 0.78,
})
const cassetteReelMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.5 })
const noteGeo = new THREE.BoxGeometry(0.11, 0.006, 0.14)
const noteMat = new THREE.MeshStandardMaterial({ color: '#fef08a', roughness: 0.8 })
const candleFlameOuterGeo = new THREE.ConeGeometry(0.0065, 0.019, 8)
const candleFlameCoreGeo = new THREE.ConeGeometry(0.0034, 0.011, 8)
const candleHaloGeo = new THREE.SphereGeometry(0.02, 10, 10)
const candleFlameOuterMat = new THREE.MeshBasicMaterial({
  color: '#fb923c',
  transparent: true,
  opacity: 0.92,
  toneMapped: false,
})
const candleFlameCoreMat = new THREE.MeshBasicMaterial({
  color: '#fffbeb',
  toneMapped: false,
})
const candleHaloMat = new THREE.MeshBasicMaterial({
  color: '#fde68a',
  transparent: true,
  opacity: 0.22,
  depthWrite: false,
})

function CandleFlame() {
  const flameRef = useRef()
  const isNightMode = useStore((state) => state.isNightMode)
  const lightingPreset = useStore((state) => state.lightingPreset)
  const activePreset = isNightMode ? 'night' : lightingPreset || 'morning'
  const isLit = activePreset !== 'morning'

  useFrame(({ clock }) => {
    if (!isLit || !flameRef.current) return
    const t = clock.elapsedTime
    const flicker = 0.88 + Math.sin(t * 11.4) * 0.11 + Math.sin(t * 23.1) * 0.06
    flameRef.current.scale.set(0.95 + Math.sin(t * 8.2) * 0.08, flicker, 0.95)
    flameRef.current.rotation.z = Math.sin(t * 6.8) * 0.09
    flameRef.current.rotation.x = Math.cos(t * 5.9) * 0.06
  })

  if (!isLit) return null

  return (
    <group ref={flameRef} position={[0.05, 0.078, 0.02]}>
      <mesh geometry={candleFlameOuterGeo} material={candleFlameOuterMat} />
      <mesh position={[0, -0.002, 0]} geometry={candleFlameCoreGeo} material={candleFlameCoreMat} />
      <mesh geometry={candleHaloGeo} material={candleHaloMat} />
    </group>
  )
}

function Cabinet() {
  const oakColor = '#b38455'
  const brassColor = '#d4af37'
  const cabinetDrawerOpen = useStore((state) => state.cabinetDrawerOpen)
  const drawerRefs = useRef([])
  const springsRef = useRef([
    { p: 0, v: 0 },
    { p: 0, v: 0 },
    { p: 0, v: 0 },
  ])

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05)
    const openState = useStore.getState().cabinetDrawerOpen
    const stiffness = 140
    const damping = 16

    for (let i = 0; i < 3; i++) {
      const grp = drawerRefs.current[i]
      if (!grp) continue
      const s = springsRef.current[i]
      const target = openState[i] ? 0.24 : 0
      if (Math.abs(s.p - target) < 0.0005 && Math.abs(s.v) < 0.0005) {
        if (s.p !== target) {
          s.p = target
          s.v = 0
          grp.position.z = 0.262 + target
        }
        continue
      }
      const accel = (target - s.p) * stiffness - s.v * damping
      s.v += accel * dt
      s.p += s.v * dt
      grp.position.z = 0.262 + s.p
    }
  })

  return (
    <group position={[3.2, 0, -3.2]}>
      {/* ── 1. Khung tủ chính (Main Body) ── */}
      <RoundedBox
        args={[0.88, 0.96, 0.52]}
        radius={0.02}
        smoothness={4}
        position={[0, 0.58, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial
          color={oakColor}
          map={cabinetWoodMaps?.map || null}
          bumpMap={cabinetWoodMaps?.bumpMap || null}
          bumpScale={0.007}
          roughness={0.62}
          metalness={0.04}
        />
      </RoundedBox>

      {/* Mặt trên tủ (Beveled Top Surface) */}
      <RoundedBox
        args={[0.92, 0.025, 0.56]}
        radius={0.01}
        smoothness={4}
        position={[0, 1.07, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial
          color={oakColor}
          map={cabinetWoodMaps?.map || null}
          bumpMap={cabinetWoodMaps?.bumpMap || null}
          bumpScale={0.007}
          roughness={0.55}
          metalness={0.05}
        />
      </RoundedBox>

      {/* ── 2. Chân tủ côn bọc đồng (Mid-century Tapered Legs - Flyweight) ── */}
      {[
        [-0.36, -0.19, 0.08, -0.08],
        [0.36, -0.19, 0.08, 0.08],
        [-0.36, 0.19, -0.08, -0.08],
        [0.36, 0.19, -0.08, 0.08],
      ].map(([x, z, rx, rz], i) => (
        <group key={i} position={[x, 0, z]}>
          {/* Chân gỗ côn */}
          <mesh position={[0, 0.06, 0]} rotation={[rx, 0, rz]} castShadow geometry={cabinetLegGeo} material={cabinetLegMat} />
          {/* Chụp đồng đáy chân (Brass Ferrule) */}
          <mesh position={[0, 0.015, 0]} rotation={[rx, 0, rz]} castShadow geometry={cabinetFerruleGeo} material={cabinetBrassMat} />
        </group>
      ))}

      {/* ── 3. Các ngăn kéo nan sọc (Fluted Tambour Drawers - Spring Physics + Flyweight) ── */}
      {[
        { y: 0.26, h: 0.26 },
        { y: 0.56, h: 0.26 },
        { y: 0.86, h: 0.26 },
      ].map(({ y, h }, i) => (
        <group
          key={i}
          ref={(el) => (drawerRefs.current[i] = el)}
          position={[0, y, 0.262]}
          onClick={(e) => {
            e.stopPropagation()
            useStore.getState().toggleCabinetDrawer(i)
          }}
        >
          {/* Khoang hộp gỗ ngăn kéo (Solid Drawer Box) */}
          <mesh position={[-0.37, -0.02, -0.12]} geometry={drawerSideGeo} material={drawerBoxMat} castShadow />
          <mesh position={[0.37, -0.02, -0.12]} geometry={drawerSideGeo} material={drawerBoxMat} castShadow />
          <mesh position={[0, -0.02, -0.23]} geometry={drawerBackGeo} material={drawerBoxMat} />
          <mesh position={[0, -0.095, -0.12]} geometry={drawerBottomGeo} material={drawerBoxMat} receiveShadow />

          {/* Kỷ vật bên trong ngăn kéo trên cùng: Băng Cassette Vàng & Ghi chú */}
          {i === 2 && (
            <group position={[0, -0.075, -0.11]}>
              <group position={[-0.12, 0, 0.01]} rotation={[0, 0.24, 0]}>
                <mesh geometry={cassetteBodyGeo} material={cassetteGoldMat} castShadow />
                <mesh position={[0, 0.012, 0]} geometry={cassetteLabelGeo} material={noteMat} />
                <mesh position={[-0.03, 0.002, 0]} geometry={cassetteReelGeo} material={cassetteReelMat} />
                <mesh position={[0.03, 0.002, 0]} geometry={cassetteReelGeo} material={cassetteReelMat} />
              </group>
              <mesh position={[0.14, -0.004, -0.01]} rotation={[0, -0.18, 0]} geometry={noteGeo} material={noteMat} />
              <Text
                position={[0.14, 0.002, -0.01]}
                rotation={[-Math.PI / 2, 0, -0.18]}
                fontSize={0.036}
                color="#0f172a"
                anchorX="center"
                anchorY="middle"
              >
                ② VA
              </Text>
            </group>
          )}

          {/* Mặt ngăn kéo nền */}
          <RoundedBox args={[0.82, h - 0.02, 0.015]} radius={0.008} smoothness={4} castShadow>
            <meshStandardMaterial color={cabinetDrawerOpen[i] ? '#cca073' : '#c29465'} roughness={0.65} />
          </RoundedBox>

          {/* Các rãnh nan gỗ dọc (Instanced Tambour Slats - 1 Draw Call per Drawer) */}
          <DrawerTambourSlats />

          {/* Tay nắm thanh đồng thau dài sang trọng (Brushed Brass Bar Pull) */}
          <group position={[0, 0, 0.024]}>
            <RoundedBox args={[0.22, 0.014, 0.014]} radius={0.004} smoothness={4} castShadow>
              <meshStandardMaterial color={brassColor} metalness={0.9} roughness={0.22} />
            </RoundedBox>
            {/* 2 chốt chân gắn tay nắm */}
            {[-0.08, 0.08].map((px, idx) => (
              <mesh
                key={idx}
                position={[px, 0, -0.008]}
                rotation={[Math.PI / 2, 0, 0]}
                geometry={handlePinGeo}
                material={cabinetBrassMat}
              />
            ))}
          </group>
        </group>
      ))}

      {/* ── 4. Đồ decor tinh xảo trên mặt tủ ── */}
      <group position={[0, 1.085, 0]}>
        <ArcadeTrophies position={[0, 0.002, 0.195]} />
        {/* A. Bình gốm nghệ thuật + Cành khuynh diệp (Eucalyptus Vase) */}
        <group position={[-0.26, 0, 0.06]}>
          {/* Thân bình gốm mờ dáng tròn hồ lô */}
          <mesh position={[0, 0.07, 0]} castShadow>
            <sphereGeometry args={[0.068, 16, 16]} />
            <meshStandardMaterial color="#e8ded1" roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.13, 0]} castShadow>
            <cylinderGeometry args={[0.024, 0.045, 0.07, 14]} />
            <meshStandardMaterial color="#e8ded1" roughness={0.85} />
          </mesh>
          {/* Cành cắm hoa */}
          {[
            { rot: [0.2, 0, -0.2], h: 0.22, matIdx: 0 },
            { rot: [-0.1, 0.3, 0.15], h: 0.26, matIdx: 1 },
            { rot: [0.05, -0.4, 0.28], h: 0.19, matIdx: 2 },
          ].map((stem, idx) => (
            <group key={idx} position={[0, 0.14, 0]} rotation={stem.rot}>
              {/* Nhánh cây */}
              <mesh position={[0, stem.h / 2, 0]} material={eucalyptusStemMat}>
                <cylinderGeometry args={[0.003, 0.003, stem.h, 6]} />
              </mesh>
              {/* Các phiến lá tròn dẹt đặc trưng của bạch đàn */}
              {[0.06, 0.11, 0.16, 0.21].map((ly, lidx) => (
                <mesh
                  key={lidx}
                  position={[0, ly, 0.015]}
                  rotation={[0.3, lidx * 0.8, 0.2]}
                  geometry={eucalyptusLeafGeo}
                  material={eucalyptusLeafMats[stem.matIdx]}
                  castShadow
                />
              ))}
            </group>
          ))}
        </group>

        {/* B. Khay đá Marble + Lọ tinh dầu khuếch tán (Reed Diffuser) */}
        <group position={[0.06, 0, -0.06]}>
          {/* Khay đá cẩm thạch vát cạnh */}
          <RoundedBox args={[0.22, 0.012, 0.16]} radius={0.005} smoothness={4} position={[0, 0.006, 0]} receiveShadow>
            <meshStandardMaterial color="#f0ece6" roughness={0.25} metalness={0.1} />
          </RoundedBox>
          {/* Lọ thủy tinh màu hổ phách */}
          <mesh position={[-0.05, 0.045, 0]} castShadow>
            <cylinderGeometry args={[0.026, 0.026, 0.065, 12]} />
            <meshStandardMaterial
              color="#d97706"
              roughness={0.15}
              metalness={0.1}
              transparent
              opacity={0.8}
              depthWrite={false}
            />
          </mesh>
          {/* Nắp chai kim loại */}
          <mesh position={[-0.05, 0.08, 0]}>
            <cylinderGeometry args={[0.014, 0.014, 0.01, 10]} />
            <meshStandardMaterial color={brassColor} metalness={0.9} roughness={0.25} />
          </mesh>
          {/* Que khuếch tán gỗ xòe góc */}
          {[-0.3, -0.1, 0.1, 0.25].map((angle, qIdx) => (
            <mesh key={qIdx} position={[-0.05, 0.12, 0]} rotation={[0.1, 0, angle]}>
              <cylinderGeometry args={[0.002, 0.002, 0.14, 6]} />
              <meshStandardMaterial color="#d4b996" roughness={0.7} />
            </mesh>
          ))}

          {/* Cốc nến thơm sáp đậu nành */}
          <mesh position={[0.05, 0.035, 0.02]} castShadow>
            <cylinderGeometry args={[0.028, 0.026, 0.055, 12]} />
            <meshStandardMaterial color="#fdfbf7" roughness={0.8} />
          </mesh>
          {/* Sáp nến bên trong */}
          <mesh position={[0.05, 0.055, 0.02]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.024, 12]} />
            <meshStandardMaterial color="#fef3c7" roughness={0.4} />
          </mesh>
          {/* Bấc nến */}
          <mesh position={[0.05, 0.065, 0.02]}>
            <cylinderGeometry args={[0.0015, 0.0015, 0.015, 6]} />
            <meshBasicMaterial color="#111" />
          </mesh>
          <CandleFlame />
        </group>

        {/* C. Khung tranh kỷ niệm mặt kính phản chiếu (Framed Art) */}
        <group position={[0.26, 0, 0.04]} rotation={[0, -0.18, 0]}>
          {/* Khung gỗ óc chó vát góc */}
          <RoundedBox args={[0.15, 0.2, 0.018]} radius={0.004} smoothness={4} position={[0, 0.1, 0]} castShadow>
            <meshStandardMaterial color="#4a3525" roughness={0.5} />
          </RoundedBox>
          {/* Bo viền giấy trắng (Passe-partout) */}
          <mesh position={[0, 0.1, 0.01]}>
            <planeGeometry args={[0.125, 0.17]} />
            <meshStandardMaterial color="#fdfbf7" roughness={0.9} />
          </mesh>
          {/* Tranh phong cảnh núi non nghệ thuật */}
          <mesh position={[0, 0.1, 0.011]}>
            <planeGeometry args={[0.095, 0.135]} />
            <meshStandardMaterial color="#557571" roughness={0.7} />
          </mesh>
          {/* Mặt trời mọc trong tranh */}
          <mesh position={[0.02, 0.13, 0.012]}>
            <circleGeometry args={[0.02, 16]} />
            <meshBasicMaterial color="#d4a373" />
          </mesh>
          {/* Lớp kính bảo vệ phản chiếu (Glass reflection) */}
          <mesh position={[0, 0.1, 0.013]}>
            <planeGeometry args={[0.13, 0.175]} />
            <meshStandardMaterial
              color="#ffffff"
              roughness={0.08}
              metalness={0.1}
              transparent
              opacity={0.2}
              depthWrite={false}
            />
          </mesh>
          {/* Chân chống khung tranh phía sau */}
          <mesh position={[0, 0.08, -0.03]} rotation={[-0.35, 0, 0]}>
            <boxGeometry args={[0.02, 0.14, 0.006]} />
            <meshStandardMaterial color="#332418" roughness={0.6} />
          </mesh>
        </group>
      </group>
    </group>
  )
}

export default React.memo(Cabinet)
