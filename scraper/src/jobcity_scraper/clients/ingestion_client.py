from __future__ import annotations

import hashlib
import hmac
import time
from dataclasses import dataclass
from typing import Callable

import httpx

from jobcity_scraper.models import IngestCandidatePayload


def sign_payload(secret: str, timestamp: str, raw_body: str) -> str:
    """Computes HMAC-SHA256 matching apps/web/src/lib/security/hmac.ts."""
    msg = f"{timestamp}.{raw_body}".encode("utf-8")
    return hmac.new(secret.encode("utf-8"), msg, hashlib.sha256).hexdigest()


@dataclass
class CircuitBreaker:
    """Simple circuit breaker to halt calls during sustained outages (NFR-02, NFR-08)."""

    failure_threshold: int = 3
    consecutive_failures: int = 0
    is_open: bool = False

    def record_success(self) -> None:
        self.consecutive_failures = 0
        self.is_open = False

    def record_failure(self) -> None:
        self.consecutive_failures += 1
        if self.consecutive_failures >= self.failure_threshold:
            self.is_open = True


class IngestionClient:
    """Signed HTTP client with bounded retries + exponential backoff + circuit breaker."""

    def __init__(
        self,
        ingest_url: str,
        hmac_secret: str,
        *,
        max_retries: int = 3,
        timeout_seconds: float = 15.0,
        sleep_fn: Callable[[float], None] = time.sleep,
        http_client: httpx.Client | None = None,
    ) -> None:
        self._ingest_url = ingest_url
        self._hmac_secret = hmac_secret
        self._max_retries = max_retries
        self._timeout = timeout_seconds
        self._sleep = sleep_fn
        self._http = http_client
        self.breaker = CircuitBreaker()

    def submit(self, payload: IngestCandidatePayload) -> dict:
        if self.breaker.is_open:
            raise RuntimeError("Ingestion circuit breaker is open")

        raw_body = payload.model_dump_json()
        timestamp = str(int(time.time()))
        signature = sign_payload(self._hmac_secret, timestamp, raw_body)
        headers = {
            "Content-Type": "application/json",
            "X-Timestamp": timestamp,
            "X-Signature": f"sha256={signature}",
            "Idempotency-Key": payload.content_hash,
        }

        last_error: Exception | None = None
        for attempt in range(self._max_retries):
            try:
                if self._http is not None:
                    resp = self._http.post(
                        self._ingest_url, content=raw_body, headers=headers, timeout=self._timeout
                    )
                else:
                    with httpx.Client(timeout=self._timeout) as client:
                        resp = client.post(self._ingest_url, content=raw_body, headers=headers)

                if resp.status_code in (200, 201):
                    self.breaker.record_success()
                    return resp.json()
                if 400 <= resp.status_code < 500:
                    # Do not retry client/auth/validation errors
                    raise ValueError(f"Ingestion rejected ({resp.status_code})")
                raise RuntimeError(f"Ingestion server error ({resp.status_code})")
            except ValueError:
                raise
            except Exception as exc:  # noqa: BLE001
                last_error = exc
                self.breaker.record_failure()
                if attempt < self._max_retries - 1 and not self.breaker.is_open:
                    self._sleep(0.5 * (2**attempt))

        raise RuntimeError(f"Ingestion failed after {self._max_retries} attempts") from last_error
