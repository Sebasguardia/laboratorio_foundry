# Despliegue en Azure Container Apps

## Arquitectura de producción

Un único contenedor compila React y ejecuta Flask con Gunicorn en el puerto `8000`.
Flask entrega la interfaz compilada y la ruta `/api`, por lo que el navegador nunca recibe credenciales ni necesita una URL de API diferente.

Microsoft Foundry se autentica con la identidad administrada de la Container App. No se usan API keys, `az login` ni un archivo `.env` dentro del contenedor.

## Requisitos

- Azure CLI autenticada con una cuenta que pueda crear recursos y asignar roles.
- Extensión actualizada de Azure Container Apps.
- Un proyecto Foundry con NOVA y `mta-knowledge-assistant` publicados.
- El endpoint del proyecto Foundry y los nombres técnicos de los agentes.

## 1. Preparar Azure CLI

Ejecuta desde PowerShell:

```powershell
az login
az extension add --name containerapp --upgrade --allow-preview true
az provider register --namespace Microsoft.App
az provider register --namespace Microsoft.OperationalInsights
```

## 2. Definir valores del despliegue

Sustituye los valores de ejemplo antes de ejecutar los comandos:

```powershell
$resourceGroup = "rg-mta-intelligence"
$location = "eastus"
$environment = "mta-foundry-env"
$appName = "mta-intelligence"
$foundryEndpoint = "https://<recurso>.services.ai.azure.com/api/projects/<proyecto>"
$foundryResourceId = "/subscriptions/<suscripcion>/resourceGroups/<grupo-foundry>/providers/Microsoft.CognitiveServices/accounts/<recurso>"
```

El nombre de la Container App debe estar en minúsculas, empezar por una letra y contener solo letras, números o guiones.

## 3. Crear y publicar el contenedor

Desde la raíz de `laboratorio_foundry`, ejecuta:

```powershell
az group create --name $resourceGroup --location $location

az containerapp up `
  --name $appName `
  --resource-group $resourceGroup `
  --location $location `
  --environment $environment `
  --source . `
  --ingress external `
  --target-port 8000
```

El comando detecta el `Dockerfile`, crea o usa los recursos de Container Apps necesarios, compila la imagen y la publica.

## 4. Dar acceso de solo consulta a Foundry

Asigna una identidad del sistema a la aplicación y otórgale el rol mínimo **Foundry Agent Consumer** sobre el recurso Foundry:

```powershell
az containerapp identity assign `
  --name $appName `
  --resource-group $resourceGroup `
  --system-assigned

$principalId = az containerapp identity show `
  --name $appName `
  --resource-group $resourceGroup `
  --query principalId --output tsv

az role assignment create `
  --assignee-object-id $principalId `
  --assignee-principal-type ServicePrincipal `
  --role "Foundry Agent Consumer" `
  --scope $foundryResourceId
```

La propagación del rol puede tardar algunos minutos.

## 5. Configurar variables y secreto de Flask

Configura el endpoint y las referencias de los agentes. Genera la clave de Flask como secreto de Container Apps, sin copiarla a `.env` ni al repositorio:

```powershell
$fqdn = az containerapp show `
  --name $appName `
  --resource-group $resourceGroup `
  --query properties.configuration.ingress.fqdn --output tsv

$flaskSecret = [guid]::NewGuid().ToString("N")
az containerapp secret set `
  --name $appName `
  --resource-group $resourceGroup `
  --secrets "flask-secret=$flaskSecret"
```

Después configura los valores no sensibles y la referencia al secreto:

```powershell
az containerapp update `
  --name $appName `
  --resource-group $resourceGroup `
  --set-env-vars `
    FLASK_ENV=production `
    FLASK_DEBUG=false `
    FLASK_SECRET_KEY=secretref:flask-secret `
    FRONTEND_ORIGINS="https://$fqdn" `
    MAX_REQUEST_BYTES=16384 `
    FOUNDRY_PROJECT_ENDPOINT=$foundryEndpoint `
    FOUNDRY_NOVA_AGENT_NAME=NOVA `
    FOUNDRY_MIA_AGENT_NAME=mta-knowledge-assistant
```

No incluyas archivos `.env` ni credenciales en la imagen, Git o el frontend.

## 6. Verificar

Obtén la dirección pública:

```powershell
Invoke-WebRequest "https://$fqdn/api/health"
```

Abre `https://$fqdn` y consulta NOVA y MIA. Para ver registros si una consulta falla:

```powershell
az containerapp logs show --name $appName --resource-group $resourceGroup --tail 100
```

## Actualizar una revisión

Después de modificar el código, vuelve a ejecutar el comando `az containerapp up` de la sección 3. Para cambios de configuración sin recompilar la imagen, usa `az containerapp update --set-env-vars`.
