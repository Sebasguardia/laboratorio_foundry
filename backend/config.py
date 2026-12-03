import os


def _origins_from_environment() -> tuple[str, ...]:
    raw_origins = os.getenv("FRONTEND_ORIGINS") or os.getenv("FRONTEND_ORIGIN", "http://localhost:5173")
    return tuple(origin.strip() for origin in raw_origins.split(",") if origin.strip())


class Config:
    """Configuración no sensible, cargada desde variables de entorno."""

    DEBUG = os.getenv("FLASK_DEBUG", "false").lower() == "true"
    SECRET_KEY = os.getenv("FLASK_SECRET_KEY")
    FRONTEND_ORIGINS = _origins_from_environment()
    MAX_CONTENT_LENGTH = int(os.getenv("MAX_REQUEST_BYTES", "16384"))
    FOUNDRY_PROJECT_ENDPOINT = os.getenv("FOUNDRY_PROJECT_ENDPOINT", "")
    # Foundry SDK 2.x enruta las consultas mediante la referencia o nombre del agente.
    # Se conserva el sufijo _ID como alternativa para compatibilidad con la configuración inicial.
    FOUNDRY_NOVA_AGENT = os.getenv("FOUNDRY_NOVA_AGENT_NAME") or os.getenv("FOUNDRY_NOVA_AGENT_ID", "")
    FOUNDRY_MIA_AGENT = os.getenv("FOUNDRY_MIA_AGENT_NAME") or os.getenv("FOUNDRY_MIA_AGENT_ID", "")
    DATABASE_URL = os.getenv("DATABASE_URL", "")
    AZURE_SPEECH_KEY = os.getenv("AZURE_SPEECH_KEY", "")
    AZURE_SPEECH_REGION = os.getenv("AZURE_SPEECH_REGION", "")
    AZURE_SPEECH_NOVA_VOICE = os.getenv("AZURE_SPEECH_NOVA_VOICE", "es-PE-CamilaNeural")
    AZURE_SPEECH_MIA_VOICE = os.getenv("AZURE_SPEECH_MIA_VOICE", "es-PE-AlexNeural")
