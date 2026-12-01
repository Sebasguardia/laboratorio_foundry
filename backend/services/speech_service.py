from __future__ import annotations

import html
import logging
from typing import Literal
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

from config import Config

AgentId = Literal["nova", "mia"]
LOGGER = logging.getLogger(__name__)


class SpeechConfigurationError(RuntimeError):
    """Azure Speech no tiene las variables requeridas."""


class SpeechServiceError(RuntimeError):
    """No fue posible generar el audio neuronal."""


class SpeechService:
    """Sintetiza respuestas con Azure Speech sin exponer la clave al navegador."""

    def __init__(self) -> None:
        self._key = Config.AZURE_SPEECH_KEY
        self._region = Config.AZURE_SPEECH_REGION.lower().replace(" ", "")
        self._voices: dict[AgentId, str] = {
            "nova": Config.AZURE_SPEECH_NOVA_VOICE,
            "mia": Config.AZURE_SPEECH_MIA_VOICE,
        }

    def synthesize(self, agent_id: AgentId, text: str) -> bytes:
        content = text.strip()
        if not content:
            raise ValueError("El texto no puede estar vacío.")
        if not self._key or not self._region:
            raise SpeechConfigurationError("Azure Speech no está configurado.")

        voice = self._voices.get(agent_id)
        if not voice:
            raise SpeechConfigurationError(f"No se configuró una voz para '{agent_id}'.")

        # SSML evita que caracteres de la respuesta del agente modifiquen el marcado XML.
        safe_content = html.escape(content)
        ssml = (
            '<speak version="1.0" xml:lang="es-PE">'
            f'<voice name="{html.escape(voice, quote=True)}">{safe_content}</voice>'
            "</speak>"
        ).encode("utf-8")
        request = Request(
            f"https://{self._region}.tts.speech.microsoft.com/cognitiveservices/v1",
            data=ssml,
            headers={
                "Ocp-Apim-Subscription-Key": self._key,
                "Content-Type": "application/ssml+xml",
                "X-Microsoft-OutputFormat": "audio-24khz-48kbitrate-mono-mp3",
                "User-Agent": "mta-intelligence-foundry",
            },
            method="POST",
        )

        try:
            with urlopen(request, timeout=20) as response:
                audio = response.read()
        except HTTPError as error:
            LOGGER.warning("Azure Speech request failed [status=%s]", error.code)
            raise SpeechServiceError("No fue posible generar la voz neuronal.") from error
        except URLError as error:
            LOGGER.warning("Azure Speech connection failed [reason=%s]", error.reason)
            raise SpeechServiceError("No fue posible conectar con Azure Speech.") from error

        if not audio:
            raise SpeechServiceError("Azure Speech no devolvió audio.")
        return audio
