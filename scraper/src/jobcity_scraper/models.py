from __future__ import annotations

import hashlib
import re
from dataclasses import dataclass
from typing import Literal
from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

JobType = Literal[
    "FULL_TIME",
    "PART_TIME",
    "CONTRACT",
    "TEMPORARY",
    "INTERNSHIP",
    "VOLUNTEER",
    "OTHER",
]
ExperienceLevel = Literal["ENTRY", "MID", "SENIOR", "LEAD", "EXECUTIVE", "INTERN"]
SalaryPeriod = Literal["HOUR", "DAY", "WEEK", "MONTH", "YEAR"]


@dataclass(frozen=True, slots=True)
class RawVacancy:
    """Memory-efficient slotted record yielded by collectors."""

    source_name: str
    source_url: str
    raw_title: str
    raw_text: str


def compute_content_hash(title: str, text: str) -> str:
    """Normalizes whitespace/case and computes SHA-256 fingerprint (FR-AI-06)."""
    normalized = re.sub(r"\s+", " ", f"{title} {text}".strip().lower())
    return hashlib.sha256(normalized.encode("utf-8")).hexdigest()


class ExtractedVacancy(BaseModel):
    """Strict schema for Gemini extraction output (SRS §9.2, FR-AI-02/03)."""

    model_config = ConfigDict(extra="forbid")

    title: str = Field(min_length=3, max_length=200)
    company_name: str | None = Field(default=None, max_length=160)
    category_slug: str | None = Field(default=None, max_length=80)
    location: str | None = Field(default=None, max_length=160)
    district: str | None = Field(default=None, max_length=80)
    job_type: JobType | None = None
    experience_level: ExperienceLevel | None = None
    description: str = Field(min_length=10, max_length=15000)
    requirements: list[str] = Field(default_factory=list, max_length=50)
    salary_min: float | None = Field(default=None, ge=0)
    salary_max: float | None = Field(default=None, ge=0)
    currency: str | None = Field(default=None, min_length=3, max_length=3)
    salary_period: SalaryPeriod | None = None
    deadline: str | None = Field(default=None, pattern=r"^\d{4}-\d{2}-\d{2}$")
    application_url: str | None = None
    application_email: str | None = None
    is_remote: bool = False
    extraction_warnings: list[str] = Field(default_factory=list, max_length=20)

    @field_validator("application_url")
    @classmethod
    def validate_app_url(cls, v: str | None) -> str | None:
        if v is None:
            return None
        if not (v.startswith("https://") or v.startswith("http://")):
            raise ValueError("application_url must use http or https")
        return v

    @model_validator(mode="after")
    def check_salary_order(self) -> ExtractedVacancy:
        if (
            self.salary_min is not None
            and self.salary_max is not None
            and self.salary_max < self.salary_min
        ):
            raise ValueError("salary_max must be >= salary_min")
        return self


class IngestCandidatePayload(ExtractedVacancy):
    """Payload sent to POST /api/v1/internal/ingest (always stored as PENDING)."""

    source_url: str
    source_name: str = Field(min_length=1, max_length=120)
    content_hash: str = Field(pattern=r"^[a-f0-9]{64}$")
    raw_content: str | None = Field(default=None, max_length=40000)
