from __future__ import annotations

import json
import os
import sys
import time
from dataclasses import dataclass
from pathlib import Path
from typing import Callable

import httpx

from jobcity_scraper.clients.ingestion_client import IngestionClient
from jobcity_scraper.collectors.base import CollectorRegistry
from jobcity_scraper.collectors.rss_collector import MAX_DOCUMENT_BYTES, RssCollector
from jobcity_scraper.extractors.gemini_extractor import GeminiExtractor
from jobcity_scraper.extractors.gemini_http_client import GeminiHttpClient
from jobcity_scraper.models import IngestCandidatePayload, compute_content_hash


@dataclass
class RunMetrics:
    found: int = 0
    created: int = 0
    skipped: int = 0
    failed: int = 0


def build_default_registry() -> CollectorRegistry:
    registry = CollectorRegistry()
    registry.register(RssCollector)
    return registry


def run_source(
    *,
    source: dict,
    registry: CollectorRegistry,
    extractor: GeminiExtractor,
    ingestion: IngestionClient,
    fetch_fn: Callable[[str], str],
    max_items: int = 30,
    delay_seconds: float = 0.5,
) -> RunMetrics:
    metrics = RunMetrics()
    if not source.get("is_active", False):
        return metrics

    source_name = str(source["name"])
    source_type = str(source["source_type"])
    feed_url = str(source["feed_url"])

    raw_doc = fetch_fn(feed_url)
    collector = registry.create(source_type)

    seen_hashes: set[str] = set()
    for vacancy in collector.collect(source_name, feed_url, raw_doc):
        if metrics.found >= max_items:
            break
        metrics.found += 1

        content_hash = compute_content_hash(vacancy.raw_title, vacancy.raw_text)
        if content_hash in seen_hashes:
            metrics.skipped += 1
            continue
        seen_hashes.add(content_hash)

        extracted, err = extractor.extract(vacancy)
        if err or extracted is None:
            metrics.failed += 1
            continue

        candidate = IngestCandidatePayload(
            **extracted.model_dump(),
            source_url=vacancy.source_url,
            source_name=vacancy.source_name,
            content_hash=content_hash,
            raw_content=vacancy.raw_text[:20000],
        )

        try:
            res = ingestion.submit(candidate)
            action = (res.get("data") or {}).get("action")
            if action == "created":
                metrics.created += 1
            else:
                metrics.skipped += 1
        except Exception:  # noqa: BLE001
            metrics.failed += 1

        if delay_seconds > 0:
            time.sleep(delay_seconds)

    return metrics


def _default_fetch(url: str, user_agent: str) -> str:
    if not (url.startswith("https://") or url.startswith("http://")):
        raise ValueError("Source URL must use http or https")
    with httpx.Client(timeout=20.0, follow_redirects=True) as client:
        resp = client.get(url, headers={"User-Agent": user_agent})
        resp.raise_for_status()
        if len(resp.content) > MAX_DOCUMENT_BYTES:
            raise ValueError("Feed response exceeds 2 MB safety limit")
        return resp.text


def main() -> int:
    sources_path = Path(os.environ.get("SCRAPER_SOURCES_FILE", "sources.json"))
    if not sources_path.exists():
        print(f"No {sources_path} found — copy sources.example.json and enable approved sources.")
        return 0

    ingest_url = os.environ.get("JOBCITY_INGEST_URL", "").strip()
    hmac_secret = os.environ.get("INGESTION_HMAC_SECRET", "").strip()
    gemini_key = os.environ.get("GEMINI_API_KEY", "").strip()
    gemini_model = os.environ.get("GEMINI_MODEL", "gemini-2.5-flash").strip()
    user_agent = os.environ.get("SCRAPER_USER_AGENT", "JobCityBot/1.0 (+https://jobcity.com.lk/about)")

    if not ingest_url or not hmac_secret or not gemini_key:
        print("Missing required env vars (JOBCITY_INGEST_URL, INGESTION_HMAC_SECRET, GEMINI_API_KEY).")
        return 1

    sources = json.loads(sources_path.read_text(encoding="utf-8"))
    registry = build_default_registry()
    extractor = GeminiExtractor(GeminiHttpClient(gemini_key, model=gemini_model))
    ingestion = IngestionClient(ingest_url, hmac_secret)

    for src in sources:
        if not src.get("is_active", False):
            continue
        metrics = run_source(
            source=src,
            registry=registry,
            extractor=extractor,
            ingestion=ingestion,
            fetch_fn=lambda u: _default_fetch(u, user_agent),
        )
        print(
            json.dumps(
                {
                    "source": src.get("name"),
                    "found": metrics.found,
                    "created": metrics.created,
                    "skipped": metrics.skipped,
                    "failed": metrics.failed,
                }
            )
        )
    return 0


if __name__ == "__main__":
    sys.exit(main())
