# Despliegue gratuito en Render

## Qué se despliega

Render construye el `Dockerfile` de este repositorio. El contenedor compila React y ejecuta Flask con Gunicorn. La misma URL pública entrega la interfaz y `/api`, por lo que no hay CORS adicional ni claves en el navegador.

El plan Free es apropiado para demostraciones académicas. Se suspende después de 15 minutos sin tráfico; la primera visita posterior puede tardar aproximadamente un minuto.

## 1. Crear una identidad de aplicación para Render

Render no es un recurso Azure, por lo que no puede usar Managed Identity. Debe autenticarse como una aplicación de Microsoft Entra. Ejecuta estos comandos localmente con la cuenta de Azure que administra el proyecto Foundry:

```powershell
$foundryResourceId = "/subscriptions/<suscripcion>/resourceGroups/<grupo-foundry>/providers/Microsoft.CognitiveServices/accounts/<recurso-foundry>"

$servicePrincipal = az ad sp create-for-rbac `
  --name "sp-mta-intelligence-render" `
  --skip-assignment | ConvertFrom-Json

az role assignment create `
  --assignee $servicePrincipal.appId `
  --role "Foundry Agent Consumer" `
  --scope $foundryResourceId
```

Conserva temporalmente estos tres valores del resultado, porque el secreto no se puede consultar de nuevo:

- `tenant` → `AZURE_TENANT_ID`
- `appId` → `AZURE_CLIENT_ID`
- `password` → `AZURE_CLIENT_SECRET`

La aplicación de Render usa el rol mínimo **Foundry Agent Consumer**: puede consultar NOVA y MIA, pero no administrar agentes.

## 2. Subir el repositorio a GitHub

Antes de conectarlo a Render, confirma que `.env` no figura entre los archivos que subirás. El repositorio ya incluye reglas para ignorarlo.

## 3. Crear el servicio en Render

1. Ingresa a [Render](https://render.com) y conecta tu cuenta de GitHub.
2. Selecciona **New +** → **Blueprint**.
3. Selecciona el repositorio `laboratorio_foundry`.
4. Render detectará `render.yaml` y propondrá el servicio **mta-intelligence**.
5. Durante la creación, completa las cuatro variables solicitadas:
   - `FOUNDRY_PROJECT_ENDPOINT`
   - `AZURE_TENANT_ID`
   - `AZURE_CLIENT_ID`
   - `AZURE_CLIENT_SECRET`
6. Confirma el plan **Free** y crea el Blueprint.

Los valores se guardan en el panel seguro de Render; el archivo `render.yaml` no contiene ninguno.

## 4. Verificar

Al terminar el despliegue, Render mostrará una URL similar a `https://mta-intelligence.onrender.com`.

1. Abre la URL y espera a que cargue la interfaz.
2. Consulta NOVA y MIA.
3. Prueba el micrófono. Render usa HTTPS, por lo que el navegador puede solicitar el permiso de micrófono de forma segura.
4. Comprueba la salud en `https://<tu-url>/api/health`.

## Seguridad y límites

- Nunca agregues el secreto de cliente de Entra a `.env.example`, GitHub, Vite ni al frontend.
- Si se expone el secreto, elimínalo en Microsoft Entra y genera uno nuevo antes de volver a desplegar.
- El hosting de Render puede ser gratuito, pero cada consulta sigue invocando Microsoft Foundry y usa la cuota o créditos del recurso Azure.
- El plan Free de Render puede detenerse tras inactividad y no está pensado para producción comercial.
