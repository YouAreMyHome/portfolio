import React from 'react'
import { RoundedBox } from '@react-three/drei'
import * as THREE from 'three'
import { COLORS } from './colors'
import { geometryPool } from './pools/GeometryPool'
import { materialPool } from './pools/MaterialPool'

/**
 * FloorDetails - Các chi tiết phụ kiện sàn nhà chân thực & tinh xảo
 * - Đôi dép bông đi trong nhà êm ái
 * - Tay cầm chơi game thế hệ mới DualSense (Analog sticks, D-pad, LED)
 * - Cuốn tạp chí thiết kế mở trang đôi
 * - Balo vải canvas có ngăn khóa kéo
 * - Ván trượt Skateboard gỗ phong đậm chất Streetwear / Developer
 */
// ── Flyweight Assets cho FloorDetails & Ván trượt Skateboard ──
const skateBaseTruckGeo = geometryPool.getBox(0.05, 0.012, 0.04)
const skateAxleGeo = geometryPool.getCylinder(0.005, 0.005, 0.15, 8)
const skateWheelGeo = geometryPool.getCylinder(0.022, 0.022, 0.02, 14)
const skateTruckMat = materialPool.getStandard({ color: '#94a3b8', metalness: 0.9, roughness: 0.25 })
const skateAxleMat = materialPool.getStandard({ color: '#cbd5e1', metalness: 0.92, roughness: 0.2 })
const skateWheelMat = materialPool.getStandard({ color: '#f97316', roughness: 0.3 })

const magPageGeo = geometryPool.getBox(0.2, 0.006, 0.28)
const magPageMat = materialPool.getStandard({ color: '#faf8f5', roughness: 0.7 })
const padBtnGeo = geometryPool.getCylinder(0.0035, 0.0035, 0.006, 8)
const padStickStemGeo = geometryPool.getCylinder(0.009, 0.007, 0.008, 12)
const padStickCapGeo = geometryPool.getSphere(0.008, 10, 8)
const padTriggerGeo = geometryPool.getBox(0.024, 0.012, 0.014)
const padDarkMat = materialPool.getStandard({ color: '#0f172a', roughness: 0.5 })
const padStickDarkMat = materialPool.getStandard({ color: '#0f172a', roughness: 0.9 })
const padCapMat = materialPool.getStandard({ color: '#334155', roughness: 0.8 })
const padTriggerMat = materialPool.getStandard({ color: '#334155', roughness: 0.5 })
const slipperSoleLinerGeo = geometryPool.getPlane(0.08, 0.2)
const slipperSoleLinerMat = materialPool.getStandard({ color: '#f7f5f0', roughness: 0.95 })
const backpackStrapGeo = geometryPool.getBox(0.034, 0.28, 0.015)
const backpackStrapMat = materialPool.getStandard({ color: '#1a2620', roughness: 0.9 })

function FloorDetails() {
  return (
    <group>
      {/* ── 1. Cáp bện chống rối từ bàn làm việc (Braided Cables) ── */}
      <group position={[-2.1, 0.015, -1.6]}>
        <mesh rotation={[-Math.PI / 2, 0, 0.25]} receiveShadow>
          <cylinderGeometry args={[0.006, 0.006, 0.75, 8]} />
          <meshStandardMaterial color="#1e293b" roughness={0.8} />
        </mesh>
        <mesh position={[0.12, 0, 0.08]} rotation={[-Math.PI / 2, 0, -0.15]} receiveShadow>
          <cylinderGeometry args={[0.005, 0.005, 0.55, 8]} />
          <meshStandardMaterial color="#334155" roughness={0.8} />
        </mesh>
      </group>

      {/* ── 2. Cuốn tạp chí thiết kế mở đôi trên thảm (Open Magazine) ── */}
      <group position={[0.65, 0.007, 0.28]} rotation={[0, 0.35, 0]}>
        {/* Trang bên trái hơi cong nhẹ */}
        <group position={[-0.11, 0.004, 0]} rotation={[0, 0, 0.05]}>
          <mesh castShadow receiveShadow geometry={magPageGeo} material={magPageMat} />
          {/* Layout ảnh trên trang trái */}
          <mesh position={[0, 0.004, -0.04]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.16, 0.14]} />
            <meshStandardMaterial color="#2d3748" roughness={0.4} />
          </mesh>
          {/* Các dòng text tượng trưng */}
          {[-0.04, 0.02, 0.08].map((tz, ti) => (
            <mesh key={ti} position={[0, 0.004, 0.05 + tz * 0.5]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[0.15, 0.01]} />
              <meshBasicMaterial color="#a0aec0" />
            </mesh>
          ))}
        </group>

        {/* Trang bên phải */}
        <group position={[0.11, 0.004, 0]} rotation={[0, 0, -0.05]}>
          <mesh castShadow receiveShadow geometry={magPageGeo} material={magPageMat} />
          {/* Layout ảnh nghệ thuật trang phải */}
          <mesh position={[0, 0.004, 0.02]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.16, 0.2]} />
            <meshStandardMaterial color="#dd6b20" roughness={0.5} />
          </mesh>
        </group>

        {/* Gáy tạp chí ở giữa */}
        <mesh position={[0, 0.003, 0]}>
          <boxGeometry args={[0.018, 0.008, 0.282]} />
          <meshStandardMaterial color="#1a202c" roughness={0.6} />
        </mesh>
      </group>

      {/* ── 3. Tay cầm chơi game công thái học thế hệ mới (Next-Gen Game Controller) ── */}
      <group position={[0.15, 0.022, 0.92]} rotation={[0, -0.4, 0]}>
        {/* Thân chính bo cong (Main Shell) */}
        <RoundedBox args={[0.14, 0.03, 0.09]} radius={0.012} smoothness={2} castShadow>
          <meshStandardMaterial color="#f1f5f9" roughness={0.3} metalness={0.1} />
        </RoundedBox>

        {/* 2 tay nắm vát công thái học (Grip Handles) */}
        {[-0.055, 0.055].map((gx, gi) => (
          <mesh key={gi} position={[gx, -0.004, 0.03]} rotation={[0.2, 0, gi === 0 ? 0.25 : -0.25]}>
            <cylinderGeometry args={[0.016, 0.02, 0.06, 12]} />
            <meshStandardMaterial color="#1e293b" roughness={0.7} />
          </mesh>
        ))}

        {/* Bàn di cảm ứng trung tâm (Touchpad) */}
        <RoundedBox args={[0.045, 0.004, 0.03]} radius={0.002} smoothness={2} position={[0, 0.016, -0.01]}>
          <meshStandardMaterial color="#334155" roughness={0.4} />
        </RoundedBox>

        {/* Dải LED phát quang xanh quanh touchpad */}
        <mesh position={[0, 0.017, -0.026]}>
          <boxGeometry args={[0.04, 0.002, 0.003]} />
          <meshBasicMaterial color="#38bdf8" />
        </mesh>

        {/* Cụm phím D-Pad chữ thập bên trái */}
        <group position={[-0.038, 0.016, 0.005]}>
          <mesh material={padDarkMat}>
            <boxGeometry args={[0.018, 0.006, 0.006]} />
          </mesh>
          <mesh material={padDarkMat}>
            <boxGeometry args={[0.006, 0.006, 0.018]} />
          </mesh>
        </group>

        {/* 4 nút bấm tròn bên phải (ABXY / Circle, Cross, Square, Triangle) */}
        <group position={[0.038, 0.016, 0.005]}>
          {[
            [-0.007, 0],
            [0.007, 0],
            [0, -0.007],
            [0, 0.007],
          ].map(([bx, bz], bi) => (
            <mesh key={bi} position={[bx, 0, bz]} geometry={padBtnGeo} material={padDarkMat} />
          ))}
        </group>

        {/* 2 cần xoay Analog Thumbsticks (L3 / R3) */}
        {[-0.022, 0.022].map((sx, si) => (
          <group key={si} position={[sx, 0.018, 0.022]}>
            <mesh position={[0, 0.004, 0]} geometry={padStickStemGeo} material={padStickDarkMat} />
            <mesh position={[0, 0.008, 0]} geometry={padStickCapGeo} material={padCapMat} />
          </group>
        ))}

        {/* Phím vai Trigger L1/R1, L2/R2 */}
        {[-0.045, 0.045].map((tx, ti) => (
          <mesh key={ti} position={[tx, 0.004, -0.042]} rotation={[-0.4, 0, 0]} geometry={padTriggerGeo} material={padTriggerMat} />
        ))}
      </group>

      {/* ── 4. Đôi dép bông mềm mại bên cạnh giường (Cozy Slippers) ── */}
      <group position={[-2.3, 0.018, 2.7]}>
        {[
          { x: -0.06, rot: 0.18 },
          { x: 0.06, rot: 0.32 },
        ].map((s, idx) => (
          <group key={idx} position={[s.x, 0, 0]} rotation={[0, s.rot, 0]}>
            {/* Đế dép cao su chống trượt */}
            <RoundedBox args={[0.09, 0.014, 0.22]} radius={0.018} smoothness={2}>
              <meshStandardMaterial color="#d4c8b8" roughness={0.8} />
            </RoundedBox>
            {/* Lớp lót lông cừu bên trong */}
            <mesh position={[0, 0.008, 0]} rotation={[-Math.PI / 2, 0, 0]} geometry={slipperSoleLinerGeo} material={slipperSoleLinerMat} />
            {/* Quai vòm bọc lông mềm phía trên (Fleece Upper) */}
            <group position={[0, 0.032, -0.03]} rotation={[0.4, 0, 0]}>
              <mesh rotation={[0, 0, -Math.PI / 2]}>
                <cylinderGeometry args={[0.048, 0.052, 0.12, 14, 1, false, 0, Math.PI]} />
                <meshStandardMaterial color="#e5d0be" roughness={0.95} side={2} />
              </mesh>
            </group>
          </group>
        ))}
      </group>

      {/* ── 5. Balo Canvas cá nhân gần bàn làm việc (Canvas Backpack) ── */}
      <group position={[-3.25, 0, -1.85]} rotation={[0, 0.45, 0]}>
        {/* Thân balo vải canvas dày dặn */}
        <RoundedBox args={[0.26, 0.36, 0.18]} radius={0.035} smoothness={2} position={[0, 0.18, 0]} castShadow>
          <meshStandardMaterial color="#2c3e35" roughness={0.85} />
        </RoundedBox>

        {/* Ngăn phụ khóa kéo phía trước */}
        <RoundedBox args={[0.22, 0.16, 0.06]} radius={0.02} smoothness={2} position={[0, 0.12, 0.11]}>
          <meshStandardMaterial color="#384f44" roughness={0.85} />
        </RoundedBox>
        {/* Khóa kéo đồng */}
        <mesh position={[0, 0.19, 0.14]}>
          <boxGeometry args={[0.18, 0.005, 0.004]} />
          <meshStandardMaterial color="#d4af37" metalness={0.9} roughness={0.3} />
        </mesh>

        {/* Quai xách đỉnh balo */}
        <mesh position={[0, 0.375, 0]} rotation={[0, 0, 0]}>
          <torusGeometry args={[0.035, 0.008, 6, 12, Math.PI]} />
          <meshStandardMaterial color="#1a2620" roughness={0.9} />
        </mesh>

        {/* Hai dây đeo lưng phía sau có khóa cài */}
        {[-0.08, 0.08].map((sx, si) => (
          <mesh key={si} position={[sx, 0.18, -0.095]} geometry={backpackStrapGeo} material={backpackStrapMat} />
        ))}
      </group>

      {/* ── 6. Ván trượt Skateboard gỗ phong tựa nghiêng tinh tế vào hông tủ ngăn kéo (Leaning Maple Skateboard - Flyweight) ── */}
      <group position={[2.67, 0.355, -3.18]} rotation={[0, 0, -0.22]}>
        <group rotation={[0, Math.PI / 2, 0]}>
          <group rotation={[Math.PI / 2, 0, 0]}>
            {/* Mặt ván gỗ phong bo cong (Nose & Tail Kick) */}
            <RoundedBox args={[0.18, 0.014, 0.72]} radius={0.01} smoothness={2} position={[0, 0, 0]} castShadow receiveShadow>
              <meshStandardMaterial color="#d4a373" roughness={0.6} />
            </RoundedBox>

            {/* Lớp giấy ráp bám màu đen nhám mặt trên (Grip Tape) */}
            <mesh position={[0, 0.008, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
              <planeGeometry args={[0.16, 0.68]} />
              <meshStandardMaterial color="#18181b" roughness={0.98} />
            </mesh>

            {/* Hai trục xe kim loại hợp kim (Trucks - Flyweight) */}
            {[-0.2, 0.2].map((tz, ti) => (
              <group key={ti} position={[0, -0.024, tz]}>
                {/* Đế trục gắn vào ván */}
                <mesh position={[0, 0.01, 0]} geometry={skateBaseTruckGeo} material={skateTruckMat} />
                {/* Trục ngang */}
                <mesh position={[0, 0, 0]} rotation={[0, 0, Math.PI / 2]} geometry={skateAxleGeo} material={skateAxleMat} />
                {/* 2 bánh xe Urethane vàng cam */}
                {[-0.075, 0.075].map((wx, wi) => (
                  <mesh key={wi} position={[wx, 0, 0]} rotation={[0, 0, Math.PI / 2]} geometry={skateWheelGeo} material={skateWheelMat} />
                ))}
              </group>
            ))}
          </group>
        </group>
      </group>
    </group>
  )
}

export default React.memo(FloorDetails)
