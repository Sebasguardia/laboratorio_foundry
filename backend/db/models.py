from datetime import datetime

from flask_sqlalchemy import SQLAlchemy
from sqlalchemy import Boolean, DateTime, Numeric, String, func
from sqlalchemy.orm import Mapped, mapped_column

db = SQLAlchemy()


class TareaPracticante(db.Model):
    __tablename__ = "tareas_practicantes"

    id: Mapped[str] = mapped_column(String(16), primary_key=True)
    grupo_proyecto: Mapped[str] = mapped_column(String(32), nullable=False)
    practicante: Mapped[str] = mapped_column(String(80), nullable=False)
    especialidad: Mapped[str] = mapped_column(String(8), nullable=False)
    tipo_tarea: Mapped[str] = mapped_column(String(120), nullable=False)
    prioridad: Mapped[str] = mapped_column(String(16), nullable=False)
    estado: Mapped[str] = mapped_column(String(24), nullable=False)
    horas_estimadas: Mapped[float] = mapped_column(Numeric(5, 2), nullable=False)
    horas_reales: Mapped[float | None] = mapped_column(Numeric(5, 2), nullable=True)
    retraso: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    actualizado_en: Mapped[datetime] = mapped_column(DateTime, nullable=False, server_default=func.now())

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "grupo_proyecto": self.grupo_proyecto,
            "practicante": self.practicante,
            "especialidad": self.especialidad,
            "tipo_tarea": self.tipo_tarea,
            "prioridad": self.prioridad,
            "estado": self.estado,
            "horas_estimadas": float(self.horas_estimadas),
            "horas_reales": float(self.horas_reales) if self.horas_reales is not None else None,
            "retraso": self.retraso,
        }
