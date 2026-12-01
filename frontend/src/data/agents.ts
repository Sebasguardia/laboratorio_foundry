import type { AgentProfile } from '../types/agent'

export const agents: Record<AgentProfile['id'], AgentProfile> = {
  nova: {
    id: 'nova',
    name: 'NOVA',
    role: 'Recursos Humanos',
    accent: '#A78BFA',
    greeting: 'Hola, soy NOVA. Puedo orientarte sobre personas, talento y cultura organizacional.',
    suggestedPrompts: ['¿Cómo solicito vacaciones?', '¿Qué debo hacer para pedir un permiso?', 'Necesito apoyo con mi equipo'],
  },
  mia: {
    id: 'mia',
    name: 'MIA',
    role: 'Apoyo Académico',
    accent: '#22D3EE',
    greeting: 'Hola, soy MIA. Apoyo a instructores y practicantes a revisar tareas, avances y proyectos.',
    suggestedPrompts: ['¿Qué tecnologías usa ROSVER?', '¿Qué módulos tiene ERP MTA?', '¿Cuántas tareas tiene Carlos Yamacacho?'],
  },
}

