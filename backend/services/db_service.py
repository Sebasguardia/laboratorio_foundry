from __future__ import annotations

import logging
from typing import Any

from flask import has_app_context
from sqlalchemy import create_engine, func, select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from config import Config
from db.models import TareaPracticante, db

LOGGER = logging.getLogger(__name__)


class DatabaseUnavailableError(RuntimeError):
    """La base de datos externa no está disponible."""


def _sqlalchemy_uri() -> str:
    if not Config.DATABASE_URL:
        raise DatabaseUnavailableError("DATABASE_URL no está configurada.")
    if Config.DATABASE_URL.startswith("postgresql://"):
        return Config.DATABASE_URL.replace("postgresql://", "postgresql+psycopg://", 1)
    return Config.DATABASE_URL


def query_tasks(
    practicante: str | None = None,
    grupo_proyecto: str | None = None,
    estado: str | None = None,
    limit: int = 15,
) -> dict[str, Any]:
    """Consulta parametrizada de solo lectura usando Flask-SQLAlchemy + Psycopg 3."""
    stmt = select(TareaPracticante)
    count_stmt = select(func.count()).select_from(TareaPracticante)

    if practicante and practicante.strip():
        pattern = f"%{practicante.strip()}%"
        stmt = stmt.where(TareaPracticante.practicante.ilike(pattern))
        count_stmt = count_stmt.where(TareaPracticante.practicante.ilike(pattern))
    if grupo_proyecto and grupo_proyecto.strip():
        pattern = f"%{grupo_proyecto.strip()}%"
        stmt = stmt.where(TareaPracticante.grupo_proyecto.ilike(pattern))
        count_stmt = count_stmt.where(TareaPracticante.grupo_proyecto.ilike(pattern))
    if estado and estado.strip():
        pattern = f"%{estado.strip()}%"
        stmt = stmt.where(TareaPracticante.estado.ilike(pattern))
        count_stmt = count_stmt.where(TareaPracticante.estado.ilike(pattern))

    safe_limit = max(1, min(int(limit), 50))
    stmt = stmt.order_by(TareaPracticante.id.asc()).limit(safe_limit)

    try:
        if has_app_context():
            rows = db.session.execute(stmt).scalars().all()
            total = db.session.execute(count_stmt).scalar_one()
        else:
            engine = create_engine(_sqlalchemy_uri(), connect_args={"connect_timeout": 4})
            with Session(engine) as session:
                rows = session.execute(stmt).scalars().all()
                total = session.execute(count_stmt).scalar_one()
    except SQLAlchemyError as error:
        LOGGER.warning("Error al consultar PostgreSQL con SQLAlchemy: %s", type(error).__name__)
        raise DatabaseUnavailableError("Error al consultar la base de datos.") from error

    return {
        "total_coincidencias": int(total),
        "mostrados": len(rows),
        "registros": [row.to_dict() for row in rows],
    }
