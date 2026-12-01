interface AudioWaveProps {
  accent: string
  isActive: boolean
  level: number
}

const bars = [0.38, 0.58, 0.82, 0.52, 0.95, 0.62, 0.42, 0.75, 0.5, 0.68, 0.38]

export const AudioWave = ({ accent, isActive, level }: AudioWaveProps) => (
  <div aria-label={isActive ? 'Nivel de audio activo' : 'Nivel de audio inactivo'} className="flex h-7 items-center gap-0.5" role="img">
    {bars.map((baseHeight, index) => {
      const amplitude = isActive ? Math.max(0.24, baseHeight * (0.48 + level * 0.95)) : 0.16
      return <span className="w-0.5 rounded-full transition-[height] duration-100" key={index} style={{ background: accent, height: `${amplitude * 24}px`, opacity: isActive ? 0.95 : 0.32 }} />
    })}
  </div>
)
