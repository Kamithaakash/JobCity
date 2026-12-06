from __future__ import annotations

from abc import ABC, abstractmethod
from typing import Iterator

from jobcity_scraper.models import RawVacancy


class BaseCollector(ABC):
    """Strategy interface for permitted job-source collectors (AGENTS.md §2)."""

    source_type: str

    @abstractmethod
    def collect(self, source_name: str, feed_url: str, raw_document: str) -> Iterator[RawVacancy]:
        """Yield vacancies one by one using a generator to minimize memory usage."""


class CollectorRegistry:
    """Factory / Registry pattern for instantiating collectors by source_type."""

    def __init__(self) -> None:
        self._registry: dict[str, type[BaseCollector]] = {}

    def register(self, collector_cls: type[BaseCollector]) -> None:
        self._registry[collector_cls.source_type.upper()] = collector_cls

    def create(self, source_type: str) -> BaseCollector:
        key = source_type.upper()
        cls = self._registry.get(key)
        if cls is None:
            raise KeyError(f"Unsupported collector source_type: {source_type}")
        return cls()
