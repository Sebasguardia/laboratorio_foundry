import { RoundedBox } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import * as THREE from 'three'
import type { AgentProfile } from '../../types/agent'

export type AvatarExpression = 'idle' | 'thinking' | 'speaking'

interface RobotAvatarProps {
  agent: AgentProfile
  expression: AvatarExpression
}

const VOICE_BAR_X = [-0.22, -0.11, 0, 0.11, 0.22]

export const RobotAvatar = ({ agent, expression }: RobotAvatarProps) => {
  const robot = useRef<THREE.Group>(null)
  const head = useRef<THREE.Group>(null)
  const torso = useRef<THREE.Group>(null)
  const leftArm = useRef<THREE.Group>(null)
  const rightArm = useRef<THREE.Group>(null)
  const coreRing = useRef<THREE.Mesh>(null)
  const hoverRing = useRef<THREE.Mesh>(null)
  const eyeLeft = useRef<THREE.Mesh>(null)
  const eyeRight = useRef<THREE.Mesh>(null)
  const voiceBars = useRef<Array<THREE.Mesh | null>>([])

  const isNova = agent.id === 'nova'
  const accent = isNova ? '#b79aff' : '#2ae4f2'
  const accentSoft = isNova ? '#d8c7ff' : '#8ef5ff'
  const armor = isNova ? '#eef1f8' : '#1e2432'
  const armorSecondary = isNova ? '#cfd6e4' : '#323c52'
  const frameDark = isNova ? '#232836' : '#0d111a'
  const visorColor = '#070b12'

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime
    if (!robot.current || !head.current) return

    // El cuerpo combina levitación, respiración y una inclinación mínima.
    // Todo se amortigua para no sentirse robótico ni reaccionar de forma brusca al cursor.
    const floatY = Math.sin(t * 0.92) * 0.045 + Math.sin(t * 1.7) * 0.012
    robot.current.position.y = THREE.MathUtils.damp(robot.current.position.y, -0.95 + floatY, 3.2, delta)
    robot.current.rotation.z = THREE.MathUtils.damp(robot.current.rotation.z, Math.sin(t * 0.62) * 0.012, 2.8, delta)

    // Cursor tracking on head
    const targetRotY = state.pointer.x * 0.28 + Math.sin(t * 0.38) * 0.018
    const targetRotX = -state.pointer.y * 0.11 + (expression === 'thinking' ? -0.075 : 0)
    const targetRotZ = expression === 'thinking' ? 0.055 : state.pointer.x * -0.026
    head.current.rotation.y = THREE.MathUtils.damp(head.current.rotation.y, targetRotY, 3.6, delta)
    head.current.rotation.x = THREE.MathUtils.damp(head.current.rotation.x, targetRotX, 3.6, delta)
    head.current.rotation.z = THREE.MathUtils.damp(head.current.rotation.z, targetRotZ, 3.4, delta)

    if (torso.current) {
      const breathing = 1 + Math.sin(t * 1.2) * 0.012
      torso.current.scale.y = THREE.MathUtils.damp(torso.current.scale.y, breathing, 3, delta)
      torso.current.rotation.y = THREE.MathUtils.damp(torso.current.rotation.y, state.pointer.x * 0.035, 2.8, delta)
    }

    // Subtle articulated arm sway
    if (leftArm.current && rightArm.current) {
      const sway = Math.sin(t * 1.1 + 0.6) * 0.045
      const speakLift = expression === 'speaking' ? Math.sin(t * 3.6) * 0.06 : 0
      leftArm.current.rotation.x = THREE.MathUtils.damp(leftArm.current.rotation.x, sway + speakLift, 3.6, delta)
      rightArm.current.rotation.x = THREE.MathUtils.damp(rightArm.current.rotation.x, -sway + speakLift * 0.82, 3.6, delta)
      leftArm.current.rotation.z = THREE.MathUtils.damp(leftArm.current.rotation.z, -0.12 + Math.sin(t * 0.8) * 0.025, 3, delta)
      rightArm.current.rotation.z = THREE.MathUtils.damp(rightArm.current.rotation.z, 0.12 - Math.sin(t * 0.8) * 0.025, 3, delta)
    }

    // Core & levitation gyro rotation
    if (coreRing.current) {
      const speed = expression === 'thinking' ? 1.8 : expression === 'speaking' ? 1.1 : 0.45
      coreRing.current.rotation.z += delta * speed
      const pulse = expression === 'speaking' ? 1 + Math.sin(t * 5.6) * 0.08 : 1 + Math.sin(t * 1.8) * 0.025
      coreRing.current.scale.setScalar(THREE.MathUtils.damp(coreRing.current.scale.x, pulse, 6, delta))
    }
    if (hoverRing.current) {
      hoverRing.current.rotation.z -= delta * 0.65
    }

    // Natural blink + expression eye scaling
    const blinkCycle = t % 4.8
    const blinkDistance = Math.abs(blinkCycle - 4.62)
    const blinkAmount = blinkDistance < 0.12 ? 1 - blinkDistance / 0.12 : 0
    const idleEyeHeight = 1 - blinkAmount * 0.88
    const baseEyeY = expression === 'thinking' ? 0.58 : idleEyeHeight
    if (eyeLeft.current && eyeRight.current) {
      eyeLeft.current.scale.y = THREE.MathUtils.damp(eyeLeft.current.scale.y, baseEyeY, 18, delta)
      eyeRight.current.scale.y = THREE.MathUtils.damp(eyeRight.current.scale.y, baseEyeY, 18, delta)
    }

    // El ecualizador hace que el rostro parezca responder al diálogo.
    voiceBars.current.forEach((bar, i) => {
      if (!bar) return
      let targetScaleY = 0.28
      if (expression === 'speaking') {
        const wave = Math.abs(Math.sin(t * 11 + i * 1.15))
        targetScaleY = 0.45 + wave * 1.55
      } else if (expression === 'thinking') {
        targetScaleY = 0.32 + Math.sin(t * 4 + i * 0.8) * 0.18
      }
      bar.scale.y = THREE.MathUtils.damp(bar.scale.y, targetScaleY, 14, delta)
    })
  })

  const eyeIntensity = expression === 'thinking' ? 2.4 : expression === 'speaking' ? 2.1 : 1.55

  return (
    <group ref={robot} position={[0, -0.95, 0]}>
        {/* HEAD */}
        <group ref={head} position={[0, 1.72, 0]}>
          {/* Outer cranial armor */}
          <RoundedBox args={[2.16, 1.48, 1.38]} castShadow radius={0.34} receiveShadow smoothness={5}>
            <meshPhysicalMaterial
              clearcoat={0.75}
              clearcoatRoughness={0.16}
              color={armor}
              metalness={0.72}
              roughness={0.22}
            />
          </RoundedBox>

          {/* Crown crest / top sensor plate */}
          <RoundedBox args={[1.28, 0.18, 1.12]} position={[0, 0.72, -0.02]} radius={0.07} smoothness={3}>
            <meshStandardMaterial color={armorSecondary} metalness={0.85} roughness={0.24} />
          </RoundedBox>
          <mesh position={[0, 0.83, 0.12]}>
            <boxGeometry args={[0.48, 0.045, 0.08]} />
            <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={1.2} />
          </mesh>

          {/* Back cranial vent */}
          <RoundedBox args={[1.2, 0.62, 0.14]} position={[0, 0.05, -0.68]} radius={0.05} smoothness={2}>
            <meshStandardMaterial color={frameDark} metalness={0.7} roughness={0.35} />
          </RoundedBox>

          {/* Glossy dark glass visor */}
          <RoundedBox args={[1.82, 0.88, 0.2]} position={[0, -0.03, 0.64]} radius={0.18} smoothness={4}>
            <meshPhysicalMaterial
              clearcoat={1}
              clearcoatRoughness={0.06}
              color={visorColor}
              metalness={0.25}
              roughness={0.08}
            />
          </RoundedBox>

          {/* Visor metallic bezel */}
          <RoundedBox args={[1.9, 0.96, 0.08]} position={[0, -0.03, 0.59]} radius={0.2} smoothness={4}>
            <meshStandardMaterial color={armorSecondary} metalness={0.9} roughness={0.2} />
          </RoundedBox>

          {/* Optical eyes with metallic iris rings */}
          {[-0.46, 0.46].map((x, idx) => (
            <group key={x} position={[x, 0.09, 0.75]}>
              <mesh>
                <torusGeometry args={[0.19, 0.022, 16, 32]} />
                <meshStandardMaterial color={armorSecondary} metalness={0.9} roughness={0.2} />
              </mesh>
              <mesh ref={idx === 0 ? eyeLeft : eyeRight}>
                <capsuleGeometry args={[0.11, 0.09, 8, 16]} />
                <meshStandardMaterial
                  color={accentSoft}
                  emissive={accent}
                  emissiveIntensity={eyeIntensity}
                  roughness={0.15}
                />
              </mesh>
            </group>
          ))}

          {/* Voice equalizer bars */}
          <group position={[0, -0.26, 0.75]}>
            {VOICE_BAR_X.map((x, i) => (
              <mesh
                key={x}
                position={[x, 0, 0]}
                ref={(el) => {
                  voiceBars.current[i] = el
                }}
              >
                <boxGeometry args={[0.06, 0.11, 0.03]} />
                <meshStandardMaterial
                  color={accentSoft}
                  emissive={accent}
                  emissiveIntensity={expression === 'speaking' ? 2.0 : 0.9}
                />
              </mesh>
            ))}
          </group>

          {/* Left & Right Audio Sensor Ear-Pods */}
          {[-1.12, 1.12].map((x) => {
            const side = x < 0 ? -1 : 1
            return (
              <group key={x} position={[x, 0.02, 0]}>
                <mesh rotation={[0, 0, Math.PI / 2]}>
                  <cylinderGeometry args={[0.3, 0.34, 0.16, 28]} />
                  <meshStandardMaterial color={frameDark} metalness={0.82} roughness={0.26} />
                </mesh>
                <mesh position={[side * 0.09, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
                  <torusGeometry args={[0.2, 0.024, 16, 32]} />
                  <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={1.05} />
                </mesh>
                {/* Sleek side antenna fin */}
                <mesh position={[side * 0.05, 0.42, -0.06]} rotation={[0, 0, side * -0.14]}>
                  <boxGeometry args={[0.045, 0.56, 0.12]} />
                  <meshStandardMaterial color={armorSecondary} metalness={0.88} roughness={0.22} />
                </mesh>
                <mesh position={[side * 0.09, 0.68, -0.06]}>
                  <sphereGeometry args={[0.04, 16, 16]} />
                  <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={1.6} />
                </mesh>
              </group>
            )
          })}
        </group>

        {/* ARTICULATED NECK */}
        <group position={[0, 0.9, 0]}>
          <mesh>
            <cylinderGeometry args={[0.3, 0.36, 0.36, 24]} />
            <meshStandardMaterial color={frameDark} metalness={0.85} roughness={0.3} />
          </mesh>
          {[-0.07, 0.07].map((y) => (
            <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.34, 0.028, 12, 32]} />
              <meshStandardMaterial color={armorSecondary} metalness={0.9} roughness={0.22} />
            </mesh>
          ))}
        </group>

        {/* TORSO & CHEST CORE */}
        <group position={[0, 0.06, 0]} ref={torso}>
          {/* Inner chassis */}
          <mesh castShadow>
            <cylinderGeometry args={[0.74, 0.56, 1.38, 24]} />
            <meshStandardMaterial color={frameDark} metalness={0.78} roughness={0.32} />
          </mesh>

          {/* Upper chest armor plate */}
          <RoundedBox args={[1.66, 0.92, 1.04]} castShadow position={[0, 0.24, 0.02]} radius={0.22} smoothness={4}>
            <meshPhysicalMaterial
              clearcoat={0.7}
              clearcoatRoughness={0.18}
              color={armor}
              metalness={0.75}
              roughness={0.22}
            />
          </RoundedBox>

          {/* Shoulder collar trim */}
          <RoundedBox args={[1.82, 0.16, 0.86]} position={[0, 0.66, 0]} radius={0.06} smoothness={3}>
            <meshStandardMaterial color={armorSecondary} metalness={0.86} roughness={0.24} />
          </RoundedBox>

          {/* Chest Arc-Reactor Core */}
          <group position={[0, 0.25, 0.55]}>
            <mesh>
              <torusGeometry args={[0.29, 0.04, 16, 36]} />
              <meshStandardMaterial color={armorSecondary} metalness={0.92} roughness={0.18} />
            </mesh>
            <mesh ref={coreRing}>
              <torusGeometry args={[0.21, 0.018, 12, 6]} />
              <meshStandardMaterial color={accentSoft} emissive={accent} emissiveIntensity={1.6} />
            </mesh>
            <mesh>
              <circleGeometry args={[0.17, 32]} />
              <meshStandardMaterial
                color={accentSoft}
                emissive={accent}
                emissiveIntensity={expression === 'speaking' ? 2.1 : 1.4}
              />
            </mesh>
          </group>

          {/* Segmented abdomen / waist rings */}
          {[-0.36, -0.52].map((y, i) => (
            <mesh key={y} position={[0, y, 0]}>
              <cylinderGeometry args={[0.62 - i * 0.06, 0.58 - i * 0.06, 0.12, 24]} />
              <meshStandardMaterial color={armorSecondary} metalness={0.84} roughness={0.26} />
            </mesh>
          ))}
        </group>

        {/* ARTICULATED ARMS */}
        {[-1.12, 1.12].map((x, idx) => {
          const side = x < 0 ? -1 : 1
          return (
            <group
              key={x}
              position={[x, 0.46, 0]}
              ref={idx === 0 ? leftArm : rightArm}
              rotation={[0, 0, side * -0.12]}
            >
              {/* Shoulder pauldron & ball joint */}
              <mesh castShadow>
                <sphereGeometry args={[0.25, 24, 20]} />
                <meshStandardMaterial color={armorSecondary} metalness={0.86} roughness={0.22} />
              </mesh>
              <RoundedBox args={[0.42, 0.34, 0.48]} position={[side * 0.06, 0.08, 0]} radius={0.1} smoothness={3}>
                <meshPhysicalMaterial
                  clearcoat={0.7}
                  clearcoatRoughness={0.18}
                  color={armor}
                  metalness={0.76}
                  roughness={0.22}
                />
              </RoundedBox>

              {/* Upper arm */}
              <mesh castShadow position={[side * 0.04, -0.32, 0]}>
                <cylinderGeometry args={[0.14, 0.13, 0.46, 20]} />
                <meshStandardMaterial color={frameDark} metalness={0.8} roughness={0.3} />
              </mesh>

              {/* Elbow joint */}
              <mesh position={[side * 0.04, -0.58, 0]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.14, 0.14, 0.24, 20]} />
                <meshStandardMaterial color={armorSecondary} metalness={0.88} roughness={0.22} />
              </mesh>

              {/* Forearm armor */}
              <RoundedBox
                args={[0.28, 0.48, 0.3]}
                castShadow
                position={[side * 0.04, -0.88, 0.04]}
                radius={0.09}
                smoothness={3}
              >
                <meshPhysicalMaterial
                  clearcoat={0.7}
                  clearcoatRoughness={0.18}
                  color={armor}
                  metalness={0.76}
                  roughness={0.22}
                />
              </RoundedBox>

              {/* Wrist accent ring & articulated hand */}
              <mesh position={[side * 0.04, -1.14, 0.04]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.11, 0.016, 12, 24]} />
                <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={1.1} />
              </mesh>
              <RoundedBox args={[0.18, 0.22, 0.22]} position={[side * 0.04, -1.28, 0.05]} radius={0.06} smoothness={2}>
                <meshStandardMaterial color={frameDark} metalness={0.82} roughness={0.28} />
              </RoundedBox>
            </group>
          )
        })}

        {/* HOVER THRUSTER / LEVITATION BASE */}
        <group position={[0, -0.82, 0]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.56, 0.72, 0.24, 36]} />
            <meshStandardMaterial color={frameDark} metalness={0.84} roughness={0.26} />
          </mesh>
          <mesh position={[0, -0.14, 0]} ref={hoverRing} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.64, 0.032, 16, 48]} />
            <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={1.25} />
          </mesh>
          <mesh position={[0, -0.18, 0]}>
            <cylinderGeometry args={[0.38, 0.48, 0.1, 36]} />
            <meshStandardMaterial color={accentSoft} emissive={accent} emissiveIntensity={0.95} />
          </mesh>
        </group>
      </group>
  )
}
