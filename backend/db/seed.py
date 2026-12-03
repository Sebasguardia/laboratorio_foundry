import os
from pathlib import Path

import psycopg
from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parents[1] / ".env")

SAMPLE_TASKS = [
    ("T-1001", "PRY-001-FN", "Sebastian Guardia", "FN", "Diseño responsive", "Alta", "Finalizada", 10.0, 9.2, False),
    ("T-1002", "PRY-001-FN", "Taylor Aguirre", "FN", "Integración frontend API", "Alta", "Finalizada", 6.5, 7.1, False),
    ("T-1003", "PRY-001-FN", "Carlos Yamacacho", "FN", "Gestión de estado", "Media", "Finalizada", 12.0, 11.4, False),
    ("T-1004", "PRY-001-FN", "Yasumy Pastor", "FN", "Componentes React", "Media", "Pendiente", 8.0, None, False),
    ("T-1005", "PRY-002-FN", "Sebastian Guardia", "FN", "Dashboard frontend", "Alta", "Finalizada", 9.0, 10.5, True),
    ("T-1006", "PRY-002-FN", "Carlos Yamacacho", "FN", "Formulario y validaciones", "Media", "Pendiente", 7.5, None, False),
    ("T-1007", "PRY-002-FN", "Taylor Aguirre", "FN", "Pruebas UI", "Baja", "Finalizada", 5.0, 4.8, False),
    ("T-1008", "PRY-002-FN", "Yasumy Pastor", "FN", "Catálogo de productos UI", "Alta", "En progreso", 11.0, None, False),
    ("T-1009", "PRY-003-FN", "Carlos Yamacacho", "FN", "Maquetación UI", "Media", "Finalizada", 8.5, 9.0, False),
    ("T-1010", "PRY-003-FN", "Sebastian Guardia", "FN", "Pruebas UI", "Media", "Pendiente", 6.0, None, False),
    ("T-1011", "PRY-003-FN", "Taylor Aguirre", "FN", "Dashboard frontend", "Alta", "Finalizada", 10.0, 12.2, True),
    ("T-1012", "PRY-003-FN", "Yasumy Pastor", "FN", "Diseño responsive", "Media", "Finalizada", 7.0, 6.5, False),
    ("T-1013", "PRY-004-BK", "Deivyd Saul", "BK", "Autenticación", "Alta", "Finalizada", 12.0, 13.5, True),
    ("T-1014", "PRY-004-BK", "Janeth Saca", "BK", "Diseño de base de datos", "Alta", "Finalizada", 14.0, 11.8, False),
    ("T-1015", "PRY-004-BK", "Alfredo Gonzales", "BK", "Pruebas API", "Media", "Pendiente", 8.0, None, False),
    ("T-1016", "PRY-004-BK", "Diego Galarza", "BK", "API REST", "Alta", "Finalizada", 10.5, 11.0, False),
    ("T-1017", "PRY-004-BK", "Maurice Chavez", "BK", "CRUD backend", "Media", "En progreso", 9.0, None, False),
    ("T-1018", "PRY-005-BK", "Deivyd Saul", "BK", "Validaciones servidor", "Alta", "Finalizada", 7.5, 7.2, False),
    ("T-1019", "PRY-005-BK", "Janeth Saca", "BK", "Reportes backend", "Media", "Pendiente", 10.0, None, False),
    ("T-1020", "PRY-005-BK", "Alfredo Gonzales", "BK", "Integración de servicios", "Alta", "Finalizada", 9.5, 11.4, True),
    ("T-1021", "PRY-005-BK", "Diego Galarza", "BK", "Diseño de base de datos", "Media", "Pendiente", 6.5, None, False),
    ("T-1022", "PRY-005-BK", "Maurice Chavez", "BK", "Reglas de negocio", "Baja", "Finalizada", 5.5, 5.1, False),
    ("T-1023", "PRY-005-FN", "Carlos Yamacacho", "FN", "Componentes React", "Alta", "Pendiente", 8.0, None, False),
    ("T-1024", "PRY-005-FN", "Yasumy Pastor", "FN", "Integración frontend API", "Alta", "Finalizada", 9.0, 8.7, False),
]


def seed_database() -> None:
    database_url = os.getenv("DATABASE_URL") or "postgresql://mta_user:mta_pass_local@127.0.0.1:5432/mta_foundry"
    with psycopg.connect(database_url) as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                CREATE TABLE IF NOT EXISTS tareas_practicantes (
                    id VARCHAR(16) PRIMARY KEY,
                    grupo_proyecto VARCHAR(32) NOT NULL,
                    practicante VARCHAR(80) NOT NULL,
                    especialidad VARCHAR(8) NOT NULL,
                    tipo_tarea VARCHAR(120) NOT NULL,
                    prioridad VARCHAR(16) NOT NULL,
                    estado VARCHAR(24) NOT NULL,
                    horas_estimadas NUMERIC(5,2) NOT NULL,
                    horas_reales NUMERIC(5,2),
                    retraso BOOLEAN NOT NULL DEFAULT FALSE,
                    actualizado_en TIMESTAMP NOT NULL DEFAULT NOW()
                );
                """
            )
            cur.executemany(
                """
                INSERT INTO tareas_practicantes (
                    id, grupo_proyecto, practicante, especialidad,
                    tipo_tarea, prioridad, estado, horas_estimadas, horas_reales, retraso
                )
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                ON CONFLICT (id) DO NOTHING;
                """,
                SAMPLE_TASKS,
            )
        conn.commit()
    print(f"Base de datos lista con {len(SAMPLE_TASKS)} registros semilla.")


if __name__ == "__main__":
    seed_database()
