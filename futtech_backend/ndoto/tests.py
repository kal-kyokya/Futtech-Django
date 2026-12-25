from django.test import SimpleTestCase
from rest_framework.test import APIClient
from .agents import ChiefAnalystAgent, ContentStrategistAgent, ResearcherAgent, TacticalAnalystAgent
from .orchestrator import NdotoOrchestrator, WorkflowError


class NdotoTests(SimpleTestCase):
    def setUp(self):
        self.client = APIClient()

    def test_agents_are_constructible(self):
        self.assertEqual(ResearcherAgent().name, "researcher")
        self.assertEqual(TacticalAnalystAgent().name, "tactician")
        self.assertEqual(ContentStrategistAgent().name, "content-strategist")
        self.assertEqual(ChiefAnalystAgent().name, "chief-analyst")

    def test_research_output_is_evidence_aware(self):
        result = ResearcherAgent().run("Analyze Barcelona's attack")

        self.assertTrue(result.findings)
        self.assertEqual(len(result.findings), len(result.evidence))
        self.assertTrue(result.limitations)

    def test_tactical_and_content_execution(self):
        research = ResearcherAgent().run("Barcelona attack")
        tactical = TacticalAnalystAgent().run(research)
        content = ContentStrategistAgent().run(research, tactical)

        self.assertTrue(tactical.interpretations)
        self.assertEqual(4, len(content.ideas))
        self.assertEqual(3, len([x for x in content.ideas if x.format == "short-form"]))

    def test_chief_removes_unsupported_findings(self):
        research = ResearcherAgent().run("Barcelona attack")
        research.findings.append("Unsupported live claim")
        tactical = TacticalAnalystAgent().run(research)
        content = ContentStrategistAgent().run(research, tactical)
        report = ChiefAnalystAgent().run(research, tactical, content)

        self.assertNotIn("Unsupported live claim", report.key_findings)

    def test_complete_workflow(self):
        outcome = NdotoOrchestrator().analyze("Analyze Barcelona's attacking strengths and suggest three content ideas.")

        self.assertEqual(outcome["status"], "completed")
        self.assertEqual(len(outcome["agents"]), 4)
        self.assertIn("confidence", outcome["report"])

    def test_health_check(self):
        self.assertEqual(self.client.get("/healthz").status_code, 200)

    def test_api_validation_and_demo(self):
        self.assertEqual(400, self.client.post("/api/v2/ndoto-ai/analyze", {}, format="json").status_code)

        response = self.client.post("/api/v2/ndoto-ai/analyze", {"query": "Analyze Barcelona's attacking strengths."}, format="json")

        self.assertEqual(200, response.status_code)
        self.assertEqual("completed", response.data["status"])

        payload = response.json()
        self.assertEqual(payload["report"]["match"], "FC Barcelona (curated demonstration profile)")

    def test_agent_failure_is_safe(self):
        class Broken:
            name = "researcher"

            def run(self, query):
                raise ValueError("do not leak")

        with self.assertRaises(WorkflowError):
            NdotoOrchestrator(researcher=Broken()).analyze("Analyze Barcelona")


class NdotoConversationTests(SimpleTestCase):
    endpoint = "/api/v2/ndoto-ai/conversation"

    def test_chat_uses_jarviscore_and_keeps_follow_up_context(self):
        from unittest.mock import AsyncMock, patch

        model = AsyncMock()
        model.generate.return_value = {"content": "Time your run for the passer's touch."}
        messages = [
            {"role": "user", "content": "How do I attack space behind the line?"},
            {"role": "assistant", "content": "Start with a curved run."},
            {"role": "user", "content": "When should I accelerate?"},
        ]
        with patch("ndoto.ndoto.UnifiedLLMClient", return_value=model):
            response = APIClient().post(self.endpoint, {"mode": "chat", "messages": messages}, format="json")
        self.assertEqual(response.status_code, 200)
        self.assertIn("passer's touch", response.data["answer"])
        self.assertEqual(model.generate.await_args.kwargs["messages"][1:], messages)

    def test_research_checks_all_handoffs_and_returns_source_links(self):
        from unittest.mock import AsyncMock, MagicMock, patch

        model = AsyncMock()
        model.generate.side_effect = [
            {"content": output}
            for output in ("Barcelona pressing", "tactical findings", "video treatment", "checked report")
        ]
        search = MagicMock()
        search.return_value.__aenter__.return_value.search = AsyncMock(return_value=[{
            "title": "Match report", "url": "https://example.com/match", "snippet": "pressing evidence",
        }])
        messages = [{"role": "user", "content": "How did Barcelona press in that match?"}]
        with (
            patch("ndoto.ndoto.UnifiedLLMClient", return_value=model),
            patch("ndoto.ndoto.InternetSearch", search),
        ):
            response = APIClient().post(self.endpoint, {"mode": "research", "messages": messages}, format="json")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["answer"], "checked report")
        self.assertEqual(response.data["sources"], [{"title": "Match report", "url": "https://example.com/match"}])
        calls = model.generate.await_args_list
        self.assertIn("pressing evidence", calls[1].kwargs["messages"][-1]["content"])
        self.assertIn("tactical findings", calls[2].kwargs["messages"][-1]["content"])
        self.assertIn("video treatment", calls[3].kwargs["messages"][-1]["content"])

    def test_rejects_history_ending_in_an_assistant_message(self):
        data = {"mode": "chat", "messages": [
            {"role": "user", "content": "What is a curved run?"},
            {"role": "assistant", "content": "What position do you play?"},
        ]}
        self.assertEqual(APIClient().post(self.endpoint, data, format="json").status_code, 400)
