import unittest

from app import create_app
from services.foundry_service import FoundryConfigurationError, FoundryServiceError


class FakeFoundryService:
    def ask(self, agent_id: str, message: str) -> str:
        if message == "config-error":
            raise FoundryConfigurationError()
        if message == "service-error":
            raise FoundryServiceError()
        return f"{agent_id}: {message.strip()}"


class ApiTestCase(unittest.TestCase):
    def setUp(self) -> None:
        self.client = create_app(FakeFoundryService()).test_client()

    def test_health(self) -> None:
        response = self.client.get("/api/health")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json["status"], "ok")

    def test_chat_returns_reply(self) -> None:
        response = self.client.post("/api/chat", json={"agentId": "nova", "message": "Necesito vacaciones"})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json, {"reply": "nova: Necesito vacaciones"})

    def test_chat_rejects_invalid_agent(self) -> None:
        response = self.client.post("/api/chat", json={"agentId": "otro", "message": "Hola"})
        self.assertEqual(response.status_code, 400)

    def test_chat_requires_json(self) -> None:
        response = self.client.post("/api/chat", data="mensaje", content_type="text/plain")
        self.assertEqual(response.status_code, 415)

    def test_cors_rejects_unknown_origin_and_allows_frontend(self) -> None:
        allowed = self.client.get("/api/health", headers={"Origin": "http://localhost:5173"})
        blocked = self.client.get("/api/health", headers={"Origin": "https://example.invalid"})
        self.assertEqual(allowed.headers.get("Access-Control-Allow-Origin"), "http://localhost:5173")
        self.assertIsNone(blocked.headers.get("Access-Control-Allow-Origin"))

    def test_security_headers_are_sent(self) -> None:
        response = self.client.get("/api/health")
        self.assertEqual(response.headers["X-Content-Type-Options"], "nosniff")
        self.assertEqual(response.headers["X-Frame-Options"], "DENY")

    def test_chat_maps_foundry_errors(self) -> None:
        unavailable = self.client.post("/api/chat", json={"agentId": "mia", "message": "service-error"})
        not_configured = self.client.post("/api/chat", json={"agentId": "mia", "message": "config-error"})
        self.assertEqual(unavailable.status_code, 502)
        self.assertEqual(not_configured.status_code, 503)


if __name__ == "__main__":
    unittest.main()
