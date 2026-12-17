from datetime import datetime, timezone
from typing import Literal
from pydantic import BaseModel, Field

EpistemicTier = Literal[
    "sensor_measurement",
    "scientific_interpretation",
    "situated_knowledge",
    "artistic_speculation",
]

GovernanceStatus = Literal["published", "community_review", "contested"]


class AuditEntry(BaseModel):
    timestamp: str
    actor: str
    action: str
    note: str


class AnnotationCreate(BaseModel):
    client_id: str | None = Field(default=None, max_length=128)
    site_id: str = Field(..., min_length=2, max_length=64)
    tier: EpistemicTier
    title: str = Field(..., min_length=4, max_length=160)
    body: str = Field(..., min_length=15, max_length=4000)
    what_view_cannot_see: str = Field(..., min_length=8, max_length=1000)
    alternative_question: str | None = Field(default=None, max_length=1000)
    linked_stac_item_id: str | None = Field(default=None, max_length=128)
    longitude: float = Field(..., ge=-180.0, le=180.0)
    latitude: float = Field(..., ge=-90.0, le=90.0)
    spatial_uncertainty_m: float = Field(default=15.0, ge=0.0)
    author: str = Field(..., min_length=1, max_length=120)
    role: str = Field(default="Community Contributor", max_length=120)
    methodology: str = Field(..., min_length=2, max_length=500)
    confidence_note: str = Field(
        default="Contributor-declared provenance.", max_length=500
    )


class AnnotationRecord(AnnotationCreate):
    id: str
    governance_status: GovernanceStatus
    created_at: str
    audit_trail: list[AuditEntry]


class GovernanceReviewRequest(BaseModel):
    decision: GovernanceStatus
    reviewer: str = Field(..., min_length=1, max_length=120)
    note: str = Field(..., min_length=4, max_length=1000)


class BatchSyncRequest(BaseModel):
    annotations: list[AnnotationCreate] = Field(..., max_length=200)


class BatchSyncResponse(BaseModel):
    synced_count: int
    skipped_duplicates: int
    records: list[AnnotationRecord]


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")
