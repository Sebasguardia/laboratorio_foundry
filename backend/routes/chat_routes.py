from typing import Protocol, cast

from flask import Blueprint, jsonify, request

from services.foundry_service import (
    AgentId,
    FoundryConfigurationError,
    FoundryService,
    FoundryServiceError,
)


class ChatService(Protocol):
    def ask(self, agent_id: AgentId, message: str) -> str: ...


def create_chat_blueprint(foundry_service: ChatService | None = None) -> Blueprint:
    """Crea rutas de chat con un servicio inyectable para pruebas locales."""
    chat = Blueprint("chat", __name__, url_prefix="/api")
    service = foundry_service or FoundryService()

    @chat.post("/chat")
    def chat_with_agent():
        if not request.is_json:
            return jsonify({"error": "Content-Type debe ser application/json."}), 415

        payload = request.get_json(silent=True)
        if not isinstance(payload, dict):
            return jsonify({"error": "El cuerpo debe ser JSON."}), 400

        agent_id = payload.get("agentId")
        message = payload.get("message")
        if not isinstance(agent_id, str) or agent_id.lower() not in {"nova", "mia"}:
            return jsonify({"error": "agentId debe ser 'nova' o 'mia'."}), 400
        if not isinstance(message, str) or not message.strip():
            return jsonify({"error": "message no puede estar vacío."}), 400
        if len(message) > 4_000:
            return jsonify({"error": "message excede el máximo de 4000 caracteres."}), 400

        try:
            reply = service.ask(cast(AgentId, agent_id.lower()), message)
        except ValueError as error:
            return jsonify({"error": str(error)}), 400
        except FoundryConfigurationError:
            return jsonify({"error": "El servicio de agentes no está configurado."}), 503
        except FoundryServiceError:
            return jsonify({"error": "El agente no está disponible temporalmente."}), 502

        return jsonify({"reply": reply}), 200

    return chat
