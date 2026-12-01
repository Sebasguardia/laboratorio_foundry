from __future__ import annotations

import os
import logging
from pathlib import Path
from typing import Literal

from azure.ai.projects import AIProjectClient
from azure.core.exceptions import AzureError
from azure.identity import DefaultAzureCredential
from openai import OpenAIError

from config import Config

AgentId = Literal["nova", "mia"]
LOGGER = logging.getLogger(__name__)


def _create_credential() -> DefaultAzureCredential:
    """Devuelve la identidad local o administrada sin almacenar secretos.

    El instalador de Azure CLI puede actualizar el PATH después de que Flask ya
    fue abierto. En Windows se agrega su ubicación conocida al proceso actual
    para que DefaultAzureCredential pueda reutilizar la sesión de ``az login``.
    En Azure no altera el flujo: DefaultAzureCredential usa Managed Identity.
    """

    if os.name == "nt":
        azure_cli_directory = Path(r"C:\Program Files\Microsoft SDKs\Azure\CLI2\wbin")
        if (azure_cli_directory / "az.cmd").exists():
            path_entries = os.environ.get("PATH", "").split(os.pathsep)
            if str(azure_cli_directory) not in path_entries:
                os.environ["PATH"] = os.pathsep.join([str(azure_cli_directory), *path_entries])

    return DefaultAzureCredential()


class FoundryConfigurationError(RuntimeError):
    """La configuración local no contiene los valores requeridos de Foundry."""


class FoundryServiceError(RuntimeError):
    """La consulta al agente remoto no pudo completarse."""


class FoundryService:
    """Adaptador de Microsoft Foundry sin memoria conversacional local."""

    def __init__(self) -> None:
        self._endpoint = Config.FOUNDRY_PROJECT_ENDPOINT
        self._agents: dict[AgentId, str] = {
            "nova": Config.FOUNDRY_NOVA_AGENT,
            "mia": Config.FOUNDRY_MIA_AGENT,
        }

    def ask(self, agent_id: AgentId, message: str) -> str:
        """Envía una única consulta a NOVA o MIA y devuelve solo el texto generado."""
        prompt = message.strip()
        if not prompt:
            raise ValueError("El mensaje no puede estar vacío.")

        agent_reference = self._agents.get(agent_id)
        if not agent_reference:
            raise FoundryConfigurationError(f"No se configuró el agente '{agent_id}'.")
        if not self._endpoint:
            raise FoundryConfigurationError("No se configuró FOUNDRY_PROJECT_ENDPOINT.")

        try:
            # No se envía previous_response_id ni conversation_id: cada consulta es independiente.
            with AIProjectClient(
                endpoint=self._endpoint,
                credential=_create_credential(),
                # El enrutamiento por nombre hacia un agente de Foundry usa el
                # protocolo de vista previa del SDK actual.
                allow_preview=True,
            ) as project_client:
                with project_client.get_openai_client(agent_name=agent_reference) as openai_client:
                    response = openai_client.responses.create(input=prompt)
        except (AzureError, OpenAIError) as error:
            LOGGER.warning(
                "Foundry request failed [type=%s, status=%s]",
                type(error).__name__,
                getattr(error, "status_code", "n/a"),
            )
            raise FoundryServiceError("No fue posible comunicarse con Microsoft Foundry.") from error

        reply = (response.output_text or "").strip()
        if not reply:
            raise FoundryServiceError("El agente no devolvió contenido de texto.")

        return reply
