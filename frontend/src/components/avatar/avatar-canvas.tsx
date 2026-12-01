import { OrbitControls } from '@react-three/drei'
import { Canvas } from '@react-three/fiber'
import { useCallback, useEffect, useState } from 'react'
import * as THREE from 'three'
import type { AgentProfile } from '../../types/agent'
import type { Theme } from '../../types/theme'
import { RobotAvatar, type AvatarExpression } from './robot-avatar'
import { VrmAvatar } from './vrm-avatar'

export type AvatarScene = 'studio' | 'cyber' | 'warm'

interface AvatarCanvasProps {
  agent: AgentProfile
  expression: AvatarExpression
  scene?: AvatarScene
  theme: Theme
}

export const AvatarCanvas = ({ agent, expression, scene = 'studio', theme }: AvatarCanvasProps) => {
  const isNova = agent.id === 'nova'
  const isMia = agent.id === 'mia'
  const accent = isNova ? '#b79aff' : '#2ae4f2'
  const background =
    scene === 'cyber'
      ? theme === 'dark' ? '#050814' : '#e0e7ff'
      : scene === 'warm'
        ? theme === 'dark' ? '#140c08' : '#f7efe6'
        : theme === 'dark' ? '#080a10' : '#eef0f7'
  const [vrmFailed, setVrmFailed] = useState(false)
  const handleVrmError = useCallback(() => setVrmFailed(true), [])

  useEffect(() => setVrmFailed(false), [agent.id])

  return (
    <Canvas
      camera={{ position: isMia ? [0, 0.85, 5.6] : [0, 0.1, 10.6], fov: 36 }}
      dpr={[0.75, 1]}
      gl={{ antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: false, stencil: false }}
      performance={{ min: 0.6 }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping
        gl.toneMappingExposure = theme === 'dark' ? 1.08 : 1.22
      }}
    >
      <color attach="background" args={[background]} />
      <fog attach="fog" args={[background, 7, 15]} />
      <ambientLight intensity={theme === 'dark' ? 0.38 : 0.68} />
      <hemisphereLight args={[theme === 'dark' ? '#c8d6ff' : '#ffffff', '#17202f', 1.05]} />
      <directionalLight color="#ffffff" intensity={theme === 'dark' ? 1.25 : 1.55} position={[4, 6, 5]} />
      <spotLight color={accent} decay={1.5} distance={12} intensity={22} angle={0.38} penumbra={0.72} position={[3.8, 5.5, 4]} />
      <pointLight color={isNova ? '#8057ff' : '#00bcd4'} decay={1.7} distance={8} intensity={10} position={[-3.5, 1.4, -2.2]} />
      {vrmFailed ? <RobotAvatar agent={agent} expression={expression} /> : <VrmAvatar agent={agent} expression={expression} onError={handleVrmError} />}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -2.32, 0]}>
        <circleGeometry args={[3.35, 32]} />
        <meshStandardMaterial color={theme === 'dark' ? '#0e1420' : '#dfe4f2'} metalness={0.45} roughness={0.58} />
      </mesh>
      <OrbitControls enableDamping={false} enablePan={false} enableZoom={false} maxPolarAngle={Math.PI / 2.04} minPolarAngle={Math.PI / 3.3} rotateSpeed={0.38} target={isMia ? [0, 0.92, 0] : [0, 0.05, 0]} />
    </Canvas>
  )
}
