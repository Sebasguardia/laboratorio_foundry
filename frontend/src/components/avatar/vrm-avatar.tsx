import { useFrame } from '@react-three/fiber'
import { VRMLoaderPlugin, VRMUtils, type VRM } from '@pixiv/three-vrm'
import { useEffect, useRef, useState } from 'react'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import * as THREE from 'three'
import type { AvatarExpression } from './robot-avatar'
import type { AgentProfile } from '../../types/agent'

interface VrmAvatarProps {
  agent: AgentProfile
  expression: AvatarExpression
  onError: () => void
}

const AVATAR_URLS: Record<AgentProfile['id'], string> = {
  nova: '/avatars/nova.vrm',
  mia: '/avatars/miav2.vrm',
}

const FLOOR_Y = -2.28
const TARGET_HEIGHT = 4.2

interface CachedAvatar {
  transform: { position: THREE.Vector3; scale: number }
  vrm: VRM
}

// Mantiene los VRM ya analizados para que alternar NOVA/MIA no vuelva a cargar
// ni reconstruir la escena 3D desde cero.
const avatarCache = new Map<AgentProfile['id'], CachedAvatar>()
THREE.Cache.enabled = true

/**
 * Avatar humanoide VRM: usa huesos, expresiones faciales y mirada nativos del
 * formato. El modelo es un ejemplo de VRoid permitido y se sirve localmente.
 */
export const VrmAvatar = ({ agent, expression, onError }: VrmAvatarProps) => {
  const [vrm, setVrm] = useState<VRM | null>(null)
  const [transform, setTransform] = useState({ position: new THREE.Vector3(0, FLOOR_Y, 0), scale: 1 })
  const avatarRoot = useRef<THREE.Group>(null)
  const gazeTarget = useRef<THREE.Object3D>(null)
  const expressionWeight = useRef(0)
  const greetingStartedAt = useRef<number | null>(null)
  const previousPointer = useRef(new THREE.Vector2())
  const lastPointerMoveAt = useRef(0)
  const displayedAgentId = useRef<AgentProfile['id'] | null>(null)
  const isExiting = useRef(false)
  const verticalTransition = useRef(0)
  const avatarUrl = AVATAR_URLS[agent.id]

  useEffect(() => {
    let disposed = false
    let transitionTimer: number | undefined

    const loadNextAvatar = () => {
      const cachedAvatar = avatarCache.get(agent.id)
      if (cachedAvatar) {
        verticalTransition.current = -4.6
        displayedAgentId.current = agent.id
        setTransform(cachedAvatar.transform)
        setVrm(cachedAvatar.vrm)
        return
      }

      const loader = new GLTFLoader()
      loader.register((parser) => new VRMLoaderPlugin(parser))

      loader.load(
        avatarUrl,
        (gltf) => {
          const loadedVrm = gltf.userData.vrm as VRM | undefined
          if (!loadedVrm || disposed) {
            if (loadedVrm) VRMUtils.deepDispose(loadedVrm.scene)
            return
          }

        // Los VRM 0.x usan la orientación histórica del estándar; el helper
        // mantiene ambos formatos mirando correctamente a la cámara.
        VRMUtils.rotateVRM0(loadedVrm)
        // Un avatar humano suele traer muchos esqueletos y morph targets
        // repetidos. Agruparlos reduce las llamadas de dibujo de cada frame
        // sin degradar la silueta, la mirada ni las expresiones.
        VRMUtils.combineSkeletons(loadedVrm.scene)
        VRMUtils.combineMorphs(loadedVrm)
        // El cabello largo de MIA contiene muchas simulaciones físicas. Para
        // que la rotación sea fluida se conserva su pose, pero se detiene esa
        // física secundaria: cabeza, mirada, boca y expresiones siguen vivas.
        loadedVrm.springBoneManager?.joints.clear()
        loadedVrm.scene.traverse((object) => {
          if (object instanceof THREE.Mesh) {
            // Las sombras por malla son costosas en VRM de alta densidad.
            // La iluminación ambiental mantiene el volumen sin ese coste.
            object.castShadow = false
            object.receiveShadow = false
            object.frustumCulled = true
            // Evita que cada movimiento del cursor pruebe intersección contra
            // miles de triángulos del VRM. La interacción se hace con un
            // único plano ligero colocado delante del avatar.
            object.raycast = () => undefined
            const materials = Array.isArray(object.material) ? object.material : [object.material]
            materials.forEach((material) => {
              const vrmMaterial = material as THREE.Material & { isOutline?: boolean }
              // Algunos VRM anime dibujan una segunda silueta de contorno por
              // cada malla. Es el efecto más caro al girar y no afecta rostro,
              // labios ni mirada, por eso se desactiva en este escenario.
              if (vrmMaterial.isOutline) vrmMaterial.visible = false
            })
          }
        })
        // Cada VRM puede tener una altura y punto de origen distinto. Calculamos
        // el encuadre para apoyarlo en el escenario y mantenerlo centrado.
        const bounds = new THREE.Box3().setFromObject(loadedVrm.scene)
        const size = bounds.getSize(new THREE.Vector3())
        const center = bounds.getCenter(new THREE.Vector3())
        const scale = size.y > 0 ? TARGET_HEIGHT / size.y : 1
        const nextTransform = {
          position: new THREE.Vector3(-center.x * scale, FLOOR_Y - bounds.min.y * scale, -center.z * scale),
          scale,
        }
          avatarCache.set(agent.id, { transform: nextTransform, vrm: loadedVrm })
          verticalTransition.current = -4.6
          displayedAgentId.current = agent.id
          setTransform(nextTransform)
          setVrm(loadedVrm)
        },
        undefined,
        () => onError(),
      )
    }

    // Conserva el avatar anterior durante un instante para que salga hacia
    // abajo; luego el nuevo aparece desde abajo con la misma escena WebGL.
    if (vrm && displayedAgentId.current && displayedAgentId.current !== agent.id) {
      isExiting.current = true
      transitionTimer = window.setTimeout(() => {
        if (disposed) return
        isExiting.current = false
        setVrm(null)
        loadNextAvatar()
      }, 260)
    } else {
      loadNextAvatar()
    }

    return () => {
      disposed = true
      if (transitionTimer) window.clearTimeout(transitionTimer)
    }
  }, [agent.id, avatarUrl, onError])

  useFrame((state, delta) => {
    if (!vrm) return
    const t = state.clock.elapsedTime
    const pointerChanged = Math.abs(state.pointer.x - previousPointer.current.x) > 0.006
      || Math.abs(state.pointer.y - previousPointer.current.y) > 0.006
    if (pointerChanged) {
      previousPointer.current.set(state.pointer.x, state.pointer.y)
      lastPointerMoveAt.current = t
    }
    const userIsGuidingGaze = t - lastPointerMoveAt.current < 1.8
    const target = gazeTarget.current
    if (target) {
      // Si el usuario no mueve el cursor, el avatar desvía la mirada de forma
      // leve y vuelve al frente; al moverlo, el seguimiento toma prioridad.
      const idleGazeX = Math.sin(t * 0.42) * 0.27 + Math.sin(t * 0.17) * 0.08
      const idleGazeY = 0.83 + Math.sin(t * 0.63) * 0.035
      target.position.set(
        userIsGuidingGaze ? state.pointer.x * 1.15 : idleGazeX,
        userIsGuidingGaze ? 0.82 - state.pointer.y * 0.34 : idleGazeY,
        2.1,
      )
      if (vrm.lookAt) vrm.lookAt.target = target
    }

    const root = avatarRoot.current
    if (root) {
      // Respiración y un balanceo corporal casi imperceptible, para evitar
      // una pose rígida sin desplazar el avatar fuera del encuadre.
      root.position.copy(transform.position)
      const transitionTarget = isExiting.current ? -4.8 : 0
      verticalTransition.current = THREE.MathUtils.damp(verticalTransition.current, transitionTarget, isExiting.current ? 10 : 5.8, delta)
      root.position.y += verticalTransition.current + Math.sin(t * 1.18) * 0.012
      root.rotation.y = Math.sin(t * 0.31) * 0.024
      root.rotation.z = Math.sin(t * 0.56) * 0.005
    }

    const head = vrm.humanoid?.getNormalizedBoneNode('head')
    const neck = vrm.humanoid?.getNormalizedBoneNode('neck')
    const chest = vrm.humanoid?.getNormalizedBoneNode('chest')
    const leftShoulder = vrm.humanoid?.getNormalizedBoneNode('leftShoulder')
    const rightShoulder = vrm.humanoid?.getNormalizedBoneNode('rightShoulder')
    const leftUpperArm = vrm.humanoid?.getNormalizedBoneNode('leftUpperArm')
    const rightUpperArm = vrm.humanoid?.getNormalizedBoneNode('rightUpperArm')
    const leftLowerArm = vrm.humanoid?.getNormalizedBoneNode('leftLowerArm')
    const rightLowerArm = vrm.humanoid?.getNormalizedBoneNode('rightLowerArm')
    const rightHand = vrm.humanoid?.getNormalizedBoneNode('rightHand')
    const greetingElapsed = greetingStartedAt.current === null ? Number.POSITIVE_INFINITY : (performance.now() - greetingStartedAt.current) / 1000
    const greetingIsActive = greetingElapsed < 2.15
    if (!greetingIsActive) greetingStartedAt.current = null
    // Entrada y salida suaves; la mano se mueve solo tres veces, no en bucle.
    const greetingEnvelope = greetingIsActive
      ? Math.min(1, greetingElapsed / 0.28) * Math.min(1, Math.max(0, (2.15 - greetingElapsed) / 0.42))
      : 0
    const handWave = greetingIsActive && greetingElapsed > 0.42
      ? Math.sin((greetingElapsed - 0.42) * 10.5) * greetingEnvelope
      : 0
    if (head) {
      const tilt = expression === 'thinking' ? 0.07 : Math.sin(t * 0.72) * 0.018
      head.rotation.x = THREE.MathUtils.damp(head.rotation.x, tilt - (userIsGuidingGaze ? state.pointer.y * 0.035 : 0), 5, delta)
      head.rotation.z = THREE.MathUtils.damp(head.rotation.z, expression === 'thinking' ? -0.045 : Math.sin(t * 0.48) * 0.018 - greetingEnvelope * 0.055, 5, delta)
    }
    if (neck) {
      neck.rotation.y = THREE.MathUtils.damp(neck.rotation.y, expression === 'thinking' ? 0.075 : Math.sin(t * 0.35) * 0.05, 3.5, delta)
    }
    if (chest) {
      const sway = Math.sin(t * 1.25) * 0.027
      chest.rotation.z = THREE.MathUtils.damp(chest.rotation.z, sway, 3.5, delta)
      chest.rotation.y = THREE.MathUtils.damp(chest.rotation.y, Math.sin(t * 0.36) * 0.028 + (userIsGuidingGaze ? state.pointer.x * 0.025 : 0), 3.5, delta)
    }
    // El modelo de muestra llega en pose T. Bajamos los brazos con una pose
    // de reposo y añadimos un gesto discreto al hablar.
    const gesture = expression === 'speaking' ? Math.sin(t * 3.4) * 0.09 : Math.sin(t * 0.8) * 0.015
    if (leftShoulder) leftShoulder.rotation.z = THREE.MathUtils.damp(leftShoulder.rotation.z, 0.045 + Math.sin(t * 1.18) * 0.018, 4, delta)
    if (rightShoulder) rightShoulder.rotation.z = THREE.MathUtils.damp(rightShoulder.rotation.z, -0.045 - Math.sin(t * 1.18) * 0.018, 4, delta)
    if (leftUpperArm) leftUpperArm.rotation.z = THREE.MathUtils.damp(leftUpperArm.rotation.z, 1.25 + gesture, 5, delta)
    if (rightUpperArm) rightUpperArm.rotation.z = THREE.MathUtils.damp(rightUpperArm.rotation.z, -1.25 - gesture * 0.8 + greetingEnvelope * 1.5, 6, delta)
    if (leftLowerArm) leftLowerArm.rotation.z = THREE.MathUtils.damp(leftLowerArm.rotation.z, 0.12, 5, delta)
    if (rightLowerArm) {
      rightLowerArm.rotation.z = THREE.MathUtils.damp(rightLowerArm.rotation.z, -0.12 + greetingEnvelope * 0.64, 6, delta)
      rightLowerArm.rotation.y = THREE.MathUtils.damp(rightLowerArm.rotation.y, handWave * 0.42, 8, delta)
    }
    if (rightHand) rightHand.rotation.z = THREE.MathUtils.damp(rightHand.rotation.z, handWave * 0.52, 9, delta)

    const manager = vrm.expressionManager
    if (manager) {
      const blinkCycle = t % 4.4
      const blinkDistance = Math.abs(blinkCycle - 4.16)
      const blink = blinkDistance < 0.115 ? 1 - blinkDistance / 0.115 : 0
      const targetMouth = expression === 'speaking'
        ? 0.22 + Math.abs(Math.sin(t * 9.5)) * 0.68
        : 0
      expressionWeight.current = THREE.MathUtils.damp(expressionWeight.current, targetMouth, 11, delta)
      manager.setValue('blink', blink)
      manager.setValue('aa', expressionWeight.current)
      manager.setValue('oh', expressionWeight.current * 0.28)
      manager.setValue('happy', Math.max(expression === 'speaking' ? 0.12 : 0, greetingEnvelope * 0.6))
      manager.setValue('surprised', expression === 'thinking' ? 0.07 : 0)
    }
    vrm.update(delta)
  })

  if (!vrm) return <object3D ref={gazeTarget} />

  return (
    <>
      <object3D ref={gazeTarget} />
      <mesh
        onClick={(event) => {
          event.stopPropagation()
          // Ignora clics adicionales mientras el saludo actual está en curso.
          if (greetingStartedAt.current === null) greetingStartedAt.current = performance.now()
        }}
        onPointerOut={() => { document.body.style.cursor = 'default' }}
        onPointerOver={(event) => {
          event.stopPropagation()
          document.body.style.cursor = 'pointer'
        }}
        position={[0, -0.12, 0.7]}
      >
        <planeGeometry args={[3.2, 4.7]} />
        <meshBasicMaterial depthWrite={false} opacity={0} transparent />
      </mesh>
      <group
        ref={avatarRoot}
        position={transform.position}
        scale={transform.scale}
      >
        <primitive dispose={null} object={vrm.scene} />
      </group>
    </>
  )
}
