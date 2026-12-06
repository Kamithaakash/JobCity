from __future__ import annotations

import json
import types
import httpx
import pytest

from jobcity_scraper.collectors.base import CollectorRegistry
from jobcity_scraper.collectors.rss_collector import RssCollector
from jobcity_scraper.extractors.gemini_extractor import GeminiExtractor
from jobcity_scraper.clients.ingestion_client import IngestionClient, sign_payload
from jobcity_scraper.extractors.gemini_http_client import GeminiHttpClient
from jobcity_scraper.models import IngestCandidatePayload, RawVacancy, compute_content_hash
from jobcity_scraper.runner import build_default_registry, run_source

SAMPLE_RSS = """<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>Example LK Careers</title>
    <item>
      <title>Software Engineer - Colombo</title>
      <link>https://example.lk/jobs/se-1</link>
      <description>&lt;p&gt;We are hiring a Software Engineer in Colombo.&lt;/p&gt;</description>
    </item>
    <item>
      <title>Invalid JS Scheme</title>
      <link>javascript:alert(1)</link>
      <description>Should be skipped</description>
    </item>
  </channel>
</rss>
"""


def test_rss_collector_streams_generator_and_filters_unsafe_urls():
    registry = CollectorRegistry()
    registry.register(RssCollector)
    collector = registry.create("RSS")

    stream = collector.collect("Example Careers", "https://example.lk/rss", SAMPLE_RSS)
    assert isinstance(stream, types.GeneratorType)

    items = list(stream)
    assert len(items) == 1
    assert items[0].raw_title == "Software Engineer - Colombo"
    assert items[0].source_url == "https://example.lk/jobs/se-1"
    assert "<p>" not in items[0].raw_text


class FakeGeminiClient:
    def __init__(self, response: str) -> None:
        self._response = response

    def generate_json(self, system_prompt: str, user_text: str) -> str:
        assert "NEVER fabricate" in system_prompt
        return self._response


def test_gemini_extractor_rejects_malformed_json_safely():
    """SRS Acceptance #9: malformed Gemini output fails safely without raising or publishing."""
    extractor = GeminiExtractor(FakeGeminiClient("{not valid json"))
    vacancy = RawVacancy("Example", "https://example.lk/jobs/1", "Dev", "Hiring dev in Colombo.")
    extracted, err = extractor.extract(vacancy)
    assert extracted is None
    assert err is not None and "Invalid model output" in err


def test_gemini_extractor_accepts_valid_schema_with_null_unknowns():
    valid_json = json.dumps(
        {
            "title": "Software Engineer",
            "company_name": "LankaTech",
            "location": "Colombo",
            "district": "Colombo",
            "job_type": "FULL_TIME",
            "description": "Build web applications for Sri Lankan enterprise customers.",
            "salary_min": None,
            "salary_max": None,
            "deadline": None,
        }
    )
    extractor = GeminiExtractor(FakeGeminiClient(valid_json))
    vacancy = RawVacancy("Example", "https://example.lk/jobs/1", "Software Engineer", "Details")
    extracted, err = extractor.extract(vacancy)
    assert err is None
    assert extracted is not None
    assert extracted.salary_min is None
    assert extracted.deadline is None


def test_ingestion_client_signs_hmac_and_opens_circuit_breaker_on_outage():
    seen_headers: dict[str, str] = {}

    def ok_handler(request: httpx.Request) -> httpx.Response:
        seen_headers.update(dict(request.headers))
        return httpx.Response(201, json={"data": {"action": "created", "jobId": "123"}})

    payload = IngestCandidatePayload(
        title="Software Engineer",
        description="Build web services in Colombo.",
        source_url="https://example.lk/jobs/se-1",
        source_name="Example Careers",
        content_hash=compute_content_hash("Software Engineer", "Build web services in Colombo."),
    )

    secret = "s" * 64
    client = IngestionClient(
        "https://jobcity.com.lk/api/v1/internal/ingest",
        secret,
        sleep_fn=lambda _: None,
        http_client=httpx.Client(transport=httpx.MockTransport(ok_handler)),
    )
    res = client.submit(payload)
    assert res["data"]["action"] == "created"
    assert seen_headers["x-signature"].startswith("sha256=")
    expected = sign_payload(secret, seen_headers["x-timestamp"], payload.model_dump_json())
    assert seen_headers["x-signature"] == f"sha256={expected}"

    # Circuit breaker opens after 3 consecutive 503 failures
    fail_client = IngestionClient(
        "https://jobcity.com.lk/api/v1/internal/ingest",
        secret,
        max_retries=3,
        sleep_fn=lambda _: None,
        http_client=httpx.Client(
            transport=httpx.MockTransport(lambda _: httpx.Response(503))
        ),
    )
    with pytest.raises(RuntimeError):
        fail_client.submit(payload)
    assert fail_client.breaker.is_open is True


def test_gemini_http_client_and_runner_end_to_end_with_mocks():
    gemini_reply = {
        "candidates": [
            {
                "content": {
                    "parts": [
                        {
                            "text": json.dumps(
                                {
                                    "title": "Software Engineer",
                                    "company_name": "LankaTech",
                                    "location": "Colombo",
                                    "district": "Colombo",
                                    "job_type": "FULL_TIME",
                                    "description": "Hiring a Software Engineer in Colombo.",
                                }
                            )
                        }
                    ]
                }
            }
        ]
    }

    def gemini_handler(request: httpx.Request) -> httpx.Response:
        assert request.headers["x-goog-api-key"] == "fake-key"
        assert "fake-key" not in str(request.url)
        return httpx.Response(200, json=gemini_reply)

    gemini_client = GeminiHttpClient(
        "fake-key",
        http_client=httpx.Client(transport=httpx.MockTransport(gemini_handler)),
    )
    extractor = GeminiExtractor(gemini_client)
    ingestion = IngestionClient(
        "https://jobcity.com.lk/api/v1/internal/ingest",
        "s" * 64,
        sleep_fn=lambda _: None,
        http_client=httpx.Client(
            transport=httpx.MockTransport(
                lambda _: httpx.Response(201, json={"data": {"action": "created", "jobId": "j1"}})
            )
        ),
    )

    metrics = run_source(
        source={
            "name": "Example Careers",
            "source_type": "RSS",
            "feed_url": "https://example.lk/rss",
            "is_active": True,
        },
        registry=build_default_registry(),
        extractor=extractor,
        ingestion=ingestion,
        fetch_fn=lambda _: SAMPLE_RSS,
        delay_seconds=0,
    )
    assert metrics.found == 1
    assert metrics.created == 1
    assert metrics.failed == 0
