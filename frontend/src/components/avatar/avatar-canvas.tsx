import { ContactShadows, OrbitControls, Sparkles } from '@react-three/drei'
import { Canvas } from '@react-three/fiber'
import type { AgentProfile } from '../../types/agent'
import type { Theme } from '../../types/theme'
import { RobotAvatar, type AvatarExpression } from './robot-avatar'

interface AvatarCanvasProps {
  agent: AgentProfile
  expression: AvatarExpression
  theme: Theme
}

export const AvatarCanvas = ({ agent, expression, theme }: AvatarCanvasProps) => {
  const isNova = agent.id === 'nova'
  const accent = isNova ? '#b79aff' : '#2ae4f2'
  const background = theme === 'dark' ? '#080a10' : '#eef0f7'

  return (
    <Canvas camera={{ position: [0, 0.35, 7.2], fov: 37 }} dpr={[1, 1.5]} gl={{ antialias: true, alpha: false }} shadows>
      <color attach="background" args={[background]} />
      <fog attach="fog" args={[background, 7, 15]} />
      <ambientLight intensity={theme === 'dark' ? 0.75 : 1.15} />
      <hemisphereLight args={[theme === 'dark' ? '#c8d6ff' : '#ffffff', '#17202f', 1.25]} />
      <directionalLight color="#ffffff" intensity={theme === 'dark' ? 1.45 : 1.8} position={[4, 6, 5]} />
      <spotLight castShadow color={accent} intensity={32} angle={0.35} penumbra={0.75} position={[3.8, 5.5, 4]} shadow-bias={-0.0001} />
      <pointLight color={isNova ? '#8057ff' : '#00bcd4'} intensity={20} position={[-3.5, 1.4, -2.2]} />
      <pointLight color={accent} intensity={12} position={[2.8, -0.6, -2.5]} />
      <RobotAvatar agent={agent} expression={expression} />
      <Sparkles color={accent} count={42} noise={1.2} opacity={0.6} position={[0, 0.5, -1.5]} scale={[6.5, 5, 3]} size={1.5} speed={0.22} />
      <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]} position={[0, -2.32, 0]}>
        <circleGeometry args={[3.35, 64]} />
        <meshStandardMaterial color={theme === 'dark' ? '#0e1420' : '#dfe4f2'} metalness={0.45} roughness={0.58} />
      </mesh>
      <ContactShadows color={theme === 'dark' ? '#000000' : '#556080'} far={6} opacity={0.46} position={[0, -2.3, 0]} resolution={256} scale={7} blur={2.4} />
      <OrbitControls enablePan={false} enableZoom={false} maxPolarAngle={Math.PI / 2.04} minPolarAngle={Math.PI / 3.3} rotateSpeed={0.42} target={[0, 0.1, 0]} />
    </Canvas>
  )
}
