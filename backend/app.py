from pathlib import Path

from dotenv import load_dotenv
from flask import Flask, jsonify
from flask_cors import CORS
from werkzeug.exceptions import HTTPException, RequestEntityTooLarge

load_dotenv(Path(__file__).with_name(".env"))

from config import Config
from routes.chat_routes import create_chat_blueprint
from services.foundry_service import FoundryService


def create_app(foundry_service: FoundryService | None = None) -> Flask:
    """Crea la aplicación Flask y registra sus rutas HTTP."""
    app = Flask(__name__)
    app.config.from_object(Config)
    CORS(
        app,
        resources={r"/api/*": {"origins": app.config["FRONTEND_ORIGINS"]}},
        methods=["GET", "POST"],
        allow_headers=["Content-Type"],
        supports_credentials=False,
        max_age=600,
        vary_header=True,
    )
    app.register_blueprint(create_chat_blueprint(foundry_service))

    @app.after_request
    def add_security_headers(response):
        response.headers["Cache-Control"] = "no-store"
        response.headers["Referrer-Policy"] = "no-referrer"
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        return response

    @app.errorhandler(RequestEntityTooLarge)
    def request_too_large(_error):
        return jsonify({"error": "La solicitud excede el tamaño permitido."}), 413

    @app.errorhandler(HTTPException)
    def http_error(error):
        return jsonify({"error": error.description}), error.code

    @app.errorhandler(Exception)
    def unexpected_error(error):
        app.logger.exception("Error no controlado en la API", exc_info=error)
        return jsonify({"error": "Ocurrió un error interno."}), 500

    @app.get("/api/health")
    def health_check():
        return jsonify({"status": "ok", "service": "mta-intelligence-backend"})

    return app


if __name__ == "__main__":
    create_app().run(host="127.0.0.1", port=5000, debug=Config.DEBUG)
