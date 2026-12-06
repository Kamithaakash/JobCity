from __future__ import annotations

import html
import re
import xml.etree.ElementTree as ET
from typing import Iterator

from jobcity_scraper.collectors.base import BaseCollector
from jobcity_scraper.models import RawVacancy

MAX_DOCUMENT_BYTES = 2 * 1024 * 1024  # 2 MB cap (SRS FR-SRC-05, SEC-12)
TAG_RE = re.compile(r"<[^>]+>")


def strip_html(text: str) -> str:
    return re.sub(r"\s+", " ", html.unescape(TAG_RE.sub(" ", text))).strip()


class RssCollector(BaseCollector):
    """Permitted RSS feed collector using streaming generator output."""

    source_type = "RSS"

    def collect(self, source_name: str, feed_url: str, raw_document: str) -> Iterator[RawVacancy]:
        if len(raw_document.encode("utf-8")) > MAX_DOCUMENT_BYTES:
            raise ValueError("RSS document exceeds maximum allowed size")

        root = ET.fromstring(raw_document)
        for item in root.findall(".//item"):
            title = (item.findtext("title") or "").strip()
            link = (item.findtext("link") or "").strip()
            desc = strip_html(item.findtext("description") or "")
            if not title or not (link.startswith("https://") or link.startswith("http://")):
                continue
            yield RawVacancy(
                source_name=source_name,
                source_url=link,
                raw_title=title,
                raw_text=desc[:12000],
            )
