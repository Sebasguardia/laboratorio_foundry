import { motion, useMotionValue, useReducedMotion, useSpring } from 'motion/react'
import { useEffect } from 'react'

interface AmbientFieldProps {
  accent: string
}

const particles = [
  ['9%', '14%', 0.9, 0.2], ['23%', '7%', 1.5, 1.2], ['76%', '10%', 1.2, 0.5], ['91%', '26%', 0.8, 1.6],
  ['6%', '72%', 1.4, 1.8], ['19%', '89%', 0.75, 0.7], ['69%', '84%', 1.35, 1.4], ['87%', '67%', 1, 0.1],
] as const

export const AmbientField = ({ accent }: AmbientFieldProps) => {
  const reducedMotion = useReducedMotion()
  const pointerX = useMotionValue(-160)
  const pointerY = useMotionValue(-160)
  const smoothX = useSpring(pointerX, { damping: 28, stiffness: 170, mass: 0.55 })
  const smoothY = useSpring(pointerY, { damping: 28, stiffness: 170, mass: 0.55 })

  useEffect(() => {
    const moveLight = (event: PointerEvent) => {
      pointerX.set(event.clientX - 220)
      pointerY.set(event.clientY - 220)
    }
    window.addEventListener('pointermove', moveLight, { passive: true })
    return () => window.removeEventListener('pointermove', moveLight)
  }, [pointerX, pointerY])

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      <motion.div className="absolute size-[440px] rounded-full blur-[110px]" style={{ background: accent, opacity: 0.15, x: smoothX, y: smoothY }} />
      <motion.div
        animate={reducedMotion ? undefined : { rotate: [0, 18, -8, 0], scale: [1, 1.13, 0.96, 1], x: [0, 70, 25, 0], y: [0, -55, 18, 0] }}
        className="absolute -left-52 top-[14%] size-[420px] rounded-full bg-[var(--glow-nova)] opacity-60 blur-[120px]"
        transition={{ duration: 15, ease: 'easeInOut', repeat: Infinity }}
      />
      <motion.div
        animate={reducedMotion ? undefined : { rotate: [0, -16, 9, 0], scale: [1, 0.93, 1.12, 1], x: [0, -55, -12, 0], y: [0, 42, -20, 0] }}
        className="absolute -right-52 bottom-[4%] size-[470px] rounded-full bg-[var(--glow-mia)] opacity-58 blur-[130px]"
        transition={{ duration: 18, ease: 'easeInOut', repeat: Infinity }}
      />
      {particles.map(([left, top, scale, delay], index) => (
        <motion.span
          animate={reducedMotion ? undefined : { opacity: [0.12, 0.58, 0.12], y: [0, -28 * scale, 0] }}
          className="absolute size-1 rounded-full"
          initial={{ opacity: 0.12 }}
          key={index}
          style={{ background: index % 2 ? 'var(--cyan)' : 'var(--violet)', left, top }}
          transition={{ delay, duration: 4.8 + scale, ease: 'easeInOut', repeat: Infinity }}
        />
      ))}
    </div>
  )
}
