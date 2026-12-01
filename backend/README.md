# Backend — MTA Intelligence

## Preparación local

```powershell
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
```

Completa en `.env` únicamente los tres valores de Foundry: el endpoint del
proyecto y los nombres exactos de NOVA y MIA. No agregues API keys para los
agentes.

Después inicia sesión con la cuenta de Azure que tiene acceso al proyecto:

```powershell
az login
az account show
python app.py
```

La aplicación se expone en `http://127.0.0.1:5000`.

## API actual

- `GET /api/health`
- `POST /api/chat` con el cuerpo JSON `{ "agentId": "nova" | "mia", "message": "..." }`

Ejecuta las pruebas locales con:

```powershell
.\.venv\Scripts\python.exe -m unittest discover -s tests -v
```

## Autenticación con Microsoft Foundry

Flask utiliza `DefaultAzureCredential`, que toma la sesión creada por `az login`.
La cuenta debe tener el rol **Foundry Agent Consumer** (o un rol superior con
permiso de invocación) en el proyecto. No guardes credenciales de Azure en
`.env` ni en el frontend.
