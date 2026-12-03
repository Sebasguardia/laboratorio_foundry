from pathlib import Path

from dotenv import load_dotenv
from flask import Flask, abort, jsonify, send_from_directory
from flask_cors import CORS
from werkzeug.exceptions import HTTPException, RequestEntityTooLarge

load_dotenv(Path(__file__).with_name(".env"))

FRONTEND_DIST = Path(__file__).resolve().parents[1] / "frontend" / "dist"

from config import Config
from db.models import db
from routes.chat_routes import create_chat_blueprint
from routes.speech_routes import create_speech_blueprint
from services.foundry_service import FoundryService


def _sqlalchemy_uri(raw_url: str) -> str:
    if raw_url.startswith("postgresql://"):
        return raw_url.replace("postgresql://", "postgresql+psycopg://", 1)
    return raw_url


def create_app(foundry_service: FoundryService | None = None) -> Flask:
    """Crea la aplicación Flask y registra sus rutas HTTP."""
    app = Flask(__name__)
    app.config.from_object(Config)
    if Config.DATABASE_URL:
        app.config["SQLALCHEMY_DATABASE_URI"] = _sqlalchemy_uri(Config.DATABASE_URL)
        app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False
        db.init_app(app)
        with app.app_context():
            try:
                from db.models import TareaPracticante
                from db.seed import seed_database

                db.create_all()
                if db.session.query(TareaPracticante).count() == 0:
                    seed_database()
            except Exception as error:
                app.logger.warning("No se pudo inicializar/poblar la BD al iniciar: %s", error)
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
    app.register_blueprint(create_speech_blueprint())

    if FRONTEND_DIST.is_dir():
        @app.get("/")
        def serve_frontend():
            return send_from_directory(FRONTEND_DIST, "index.html")

        @app.get("/<path:asset_path>")
        def serve_frontend_asset(asset_path: str):
            if asset_path.startswith("api/"):
                abort(404)
            asset_file = FRONTEND_DIST / asset_path
            if asset_file.is_file():
                return send_from_directory(FRONTEND_DIST, asset_path)
            return send_from_directory(FRONTEND_DIST, "index.html")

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
