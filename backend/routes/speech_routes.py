from io import BytesIO
from typing import Protocol, cast

from flask import Blueprint, jsonify, request, send_file

from services.speech_service import AgentId, SpeechConfigurationError, SpeechService, SpeechServiceError


class SpeechSynthesisService(Protocol):
    def synthesize(self, agent_id: AgentId, text: str) -> bytes: ...


def create_speech_blueprint(speech_service: SpeechSynthesisService | None = None) -> Blueprint:
    """Crea una ruta que entrega MP3 sin revelar la clave de Azure Speech."""
    speech = Blueprint("speech", __name__, url_prefix="/api")
    service = speech_service or SpeechService()

    @speech.post("/speech")
    def synthesize_speech():
        if not request.is_json:
            return jsonify({"error": "Content-Type debe ser application/json."}), 415

        payload = request.get_json(silent=True)
        if not isinstance(payload, dict):
            return jsonify({"error": "El cuerpo debe ser JSON."}), 400

        agent_id = payload.get("agentId")
        text = payload.get("text")
        if not isinstance(agent_id, str) or agent_id.lower() not in {"nova", "mia"}:
            return jsonify({"error": "agentId debe ser 'nova' o 'mia'."}), 400
        if not isinstance(text, str) or not text.strip():
            return jsonify({"error": "text no puede estar vacío."}), 400
        if len(text) > 4_000:
            return jsonify({"error": "text excede el máximo de 4000 caracteres."}), 400

        try:
            audio = service.synthesize(cast(AgentId, agent_id.lower()), text)
        except ValueError as error:
            return jsonify({"error": str(error)}), 400
        except SpeechConfigurationError:
            return jsonify({"error": "La voz neuronal no está configurada."}), 503
        except SpeechServiceError:
            return jsonify({"error": "La voz neuronal no está disponible temporalmente."}), 502

        return send_file(BytesIO(audio), mimetype="audio/mpeg", download_name="respuesta.mp3", max_age=0)

    return speech
