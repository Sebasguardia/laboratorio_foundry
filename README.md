# MTA Intelligence — laboratorio Foundry

Laboratorio principal de la Semana 14 de SENATI. Incluye una experiencia conversacional con NOVA (Recursos Humanos) y MIA (consulta documental de MTA Software), Flask y Microsoft Foundry.

## Estructura

```text
laboratorio_foundry/
├── frontend/     # React, Vite, TypeScript y experiencia visual
├── backend/      # Flask y conexión con Microsoft Foundry (fase posterior)
├── documents/    # Materiales y entregables del laboratorio
└── docs/         # Documentación técnica
```

## Inicio del frontend

Cuando las dependencias estén instaladas:

```powershell
cd frontend
npm install
npm run dev
```

## Despliegue

El proyecto puede desplegarse como un único contenedor en Azure Container Apps o, para demostraciones académicas, en Render.

- [Azure Container Apps](docs/deployment-azure-container-apps.md): usa Managed Identity.
- [Render](docs/deployment-render.md): plan gratuito, con Service Principal de Microsoft Entra.
