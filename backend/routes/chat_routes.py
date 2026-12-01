import json
import time
from collections import defaultdict, deque
from typing import Protocol, cast

from flask import Blueprint, Response, jsonify, request, stream_with_context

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
    request_log: dict[str, deque[float]] = defaultdict(deque)
    rate_limit_max = 30
    rate_limit_window = 60.0

    def _is_rate_limited() -> bool:
        client_ip = request.headers.get("X-Forwarded-For", request.remote_addr or "local").split(",")[0].strip()
        now = time.monotonic()
        bucket = request_log[client_ip]
        while bucket and now - bucket[0] > rate_limit_window:
            bucket.popleft()
        if len(bucket) >= rate_limit_max:
            return True
        bucket.append(now)
        return False

    def _validate_chat_payload():
        if not request.is_json:
            return None, (jsonify({"error": "Content-Type debe ser application/json."}), 415)

        payload = request.get_json(silent=True)
        if not isinstance(payload, dict):
            return None, (jsonify({"error": "El cuerpo debe ser JSON."}), 400)

        agent_id = payload.get("agentId")
        message = payload.get("message")
        previous_response_id = payload.get("previousResponseId")
        if not isinstance(agent_id, str) or agent_id.lower() not in {"nova", "mia"}:
            return None, (jsonify({"error": "agentId debe ser 'nova' o 'mia'."}), 400)
        if not isinstance(message, str) or not message.strip():
            return None, (jsonify({"error": "message no puede estar vacío."}), 400)
        if len(message) > 4_000:
            return None, (jsonify({"error": "message excede el máximo de 4000 caracteres."}), 400)
        if previous_response_id is not None and not isinstance(previous_response_id, str):
            return None, (jsonify({"error": "previousResponseId debe ser texto."}), 400)

        return (cast(AgentId, agent_id.lower()), message, previous_response_id), None

    @chat.post("/chat")
    def chat_with_agent():
        if _is_rate_limited():
            return jsonify({"error": "Demasiadas solicitudes. Intenta de nuevo en unos segundos."}), 429

        parsed, error_response = _validate_chat_payload()
        if error_response is not None or parsed is None:
            return error_response

        agent_id, message, previous_response_id = parsed

        try:
            if previous_response_id and hasattr(service, "ask_with_context"):
                reply, response_id = service.ask_with_context(agent_id, message, previous_response_id=previous_response_id)
                return jsonify({"reply": reply, "responseId": response_id}), 200
            reply = service.ask(agent_id, message)
        except ValueError as error:
            return jsonify({"error": str(error)}), 400
        except FoundryConfigurationError:
            return jsonify({"error": "El servicio de agentes no está configurado."}), 503
        except FoundryServiceError:
            return jsonify({"error": "El agente no está disponible temporalmente."}), 502

        return jsonify({"reply": reply}), 200

    @chat.post("/chat/stream")
    def stream_chat_with_agent():
        if _is_rate_limited():
            return jsonify({"error": "Demasiadas solicitudes. Intenta de nuevo en unos segundos."}), 429

        parsed, error_response = _validate_chat_payload()
        if error_response is not None or parsed is None:
            return error_response

        agent_id, message, previous_response_id = parsed

        def generate():
            try:
                if hasattr(service, "stream_ask"):
                    last_response_id: str | None = None
                    for delta, response_id in service.stream_ask(agent_id, message, previous_response_id=previous_response_id):
                        if delta:
                            yield f"data: {json.dumps({'delta': delta})}\n\n"
                        if response_id:
                            last_response_id = response_id
                    yield f"data: {json.dumps({'done': True, 'responseId': last_response_id})}\n\n"
                else:
                    reply = service.ask(agent_id, message)
                    yield f"data: {json.dumps({'delta': reply})}\n\n"
                    yield f"data: {json.dumps({'done': True, 'responseId': None})}\n\n"
            except ValueError as error:
                yield f"data: {json.dumps({'error': str(error)})}\n\n"
            except FoundryConfigurationError:
                yield f"data: {json.dumps({'error': 'El servicio de agentes no está configurado.'})}\n\n"
            except FoundryServiceError:
                yield f"data: {json.dumps({'error': 'El agente no está disponible temporalmente.'})}\n\n"

        return Response(stream_with_context(generate()), mimetype="text/event-stream")

    return chat
