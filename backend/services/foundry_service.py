from __future__ import annotations

import json
import os
import logging
from pathlib import Path
from typing import Any, Iterator, Literal

from azure.ai.projects import AIProjectClient
from azure.core.exceptions import AzureError
from azure.identity import DefaultAzureCredential
from openai import OpenAIError

from config import Config
from services.db_service import DatabaseUnavailableError, query_tasks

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


def _build_mia_db_context(prompt: str) -> str:
    """Consulta PostgreSQL de forma parametrizada para enriquecer la consulta de MIA."""
    lowered = prompt.lower()
    practicante = None
    for name in (
        "alfredo gonzales", "carlos yamacacho", "deivyd saul", "diego galarza",
        "janeth saca", "maurice chavez", "sebastian guardia", "taylor aguirre", "yasumy pastor",
    ):
        if name in lowered:
            practicante = name
            break

    estado = None
    if "pendiente" in lowered:
        estado = "Pendiente"
    elif "finalizada" in lowered:
        estado = "Finalizada"
    elif "progreso" in lowered:
        estado = "En progreso"

    try:
        data = query_tasks(practicante=practicante, estado=estado, limit=24)
        return (
            f"{prompt}\n\n"
            "[CONTEXTO EN VIVO DE BASE DE DATOS POSTGRESQL (solo lectura)]\n"
            f"{json.dumps(data, ensure_ascii=False)}"
        )
    except DatabaseUnavailableError:
        return (
            f"{prompt}\n\n"
            "[CONTEXTO EN VIVO DE BASE DE DATOS POSTGRESQL]\n"
            "Base de datos externa no disponible en este momento. No inventes datos."
        )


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

    def ask(self, agent_id: AgentId, message: str, previous_response_id: str | None = None) -> str:
        """Envía una única consulta a NOVA o MIA y devuelve solo el texto generado."""
        reply, _ = self.ask_with_context(agent_id, message, previous_response_id=previous_response_id)
        return reply

    def ask_with_context(
        self,
        agent_id: AgentId,
        message: str,
        previous_response_id: str | None = None,
    ) -> tuple[str, str | None]:
        """Envía una consulta a NOVA o MIA y devuelve (texto, response_id)."""
        prompt = message.strip()
        if not prompt:
            raise ValueError("El mensaje no puede estar vacío.")

        agent_reference = self._agents.get(agent_id)
        if not agent_reference:
            raise FoundryConfigurationError(f"No se configuró el agente '{agent_id}'.")
        if not self._endpoint:
            raise FoundryConfigurationError("No se configuró FOUNDRY_PROJECT_ENDPOINT.")

        effective_prompt = _build_mia_db_context(prompt) if agent_id == "mia" and Config.DATABASE_URL else prompt
        kwargs: dict[str, object] = {"input": effective_prompt}
        if previous_response_id:
            kwargs["previous_response_id"] = previous_response_id

        try:
            with AIProjectClient(
                endpoint=self._endpoint,
                credential=_create_credential(),
                allow_preview=True,
            ) as project_client:
                with project_client.get_openai_client(agent_name=agent_reference) as openai_client:
                    response = openai_client.responses.create(**kwargs)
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

        return reply, getattr(response, "id", None)

    def stream_ask(
        self,
        agent_id: AgentId,
        message: str,
        previous_response_id: str | None = None,
    ) -> Iterator[tuple[str, str | None]]:
        """Transmite fragmentos de texto desde NOVA o MIA y al final entrega el response_id."""
        prompt = message.strip()
        if not prompt:
            raise ValueError("El mensaje no puede estar vacío.")

        agent_reference = self._agents.get(agent_id)
        if not agent_reference:
            raise FoundryConfigurationError(f"No se configuró el agente '{agent_id}'.")
        if not self._endpoint:
            raise FoundryConfigurationError("No se configuró FOUNDRY_PROJECT_ENDPOINT.")

        if agent_id == "mia" and Config.DATABASE_URL:
            reply, response_id = self.ask_with_context(agent_id, prompt, previous_response_id=previous_response_id)
            yield reply, response_id
            return

        kwargs: dict[str, object] = {"input": prompt, "stream": True}
        if previous_response_id:
            kwargs["previous_response_id"] = previous_response_id

        try:
            with AIProjectClient(
                endpoint=self._endpoint,
                credential=_create_credential(),
                allow_preview=True,
            ) as project_client:
                with project_client.get_openai_client(agent_name=agent_reference) as openai_client:
                    stream = openai_client.responses.create(**kwargs)
                    response_id: str | None = None
                    for event in stream:
                        event_type = getattr(event, "type", "")
                        if event_type == "response.output_text.delta":
                            delta = getattr(event, "delta", "")
                            if delta:
                                yield delta, None
                        elif event_type == "response.completed":
                            resp = getattr(event, "response", None)
                            response_id = getattr(resp, "id", None)
                    yield "", response_id
        except (AzureError, OpenAIError) as error:
            LOGGER.warning(
                "Foundry stream failed [type=%s, status=%s]",
                type(error).__name__,
                getattr(error, "status_code", "n/a"),
            )
            raise FoundryServiceError("No fue posible comunicarse con Microsoft Foundry.") from error
