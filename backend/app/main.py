from uuid import uuid4
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware

from .models import (
    AnnotationCreate,
    AnnotationRecord,
    AuditEntry,
    EpistemicTier,
    GovernanceReviewRequest,
    GovernanceStatus,
    utc_now_iso,
)

EPISTEMIC_EXTENSION_URI = (
    "https://thetese.github.io/open-lens/schemas/epistemic-provenance/v0.2.json"
)

app = FastAPI(
    title="Open Lens Observatory API",
    version="0.3.0",
    description=(
        "Self-hostable participatory planetary observatory API with 4-tier epistemic "
        "provenance separation, append-only governance audit trails, and STAC/GeoJSON export."
    ),
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# In-memory store for lightweight local runs and tests; wire asyncpg/PostGIS via DATABASE_URL
_ANNOTATIONS: dict[str, AnnotationRecord] = {}


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok", "service": "open-lens-api", "version": "0.3.0"}


def _filter_annotations(
    site_id: str | None = None,
    tier: EpistemicTier | None = None,
    governance_status: GovernanceStatus | None = None,
) -> list[AnnotationRecord]:
    items = list(_ANNOTATIONS.values())
    if site_id:
        items = [i for i in items if i.site_id == site_id]
    if tier:
        items = [i for i in items if i.tier == tier]
    if governance_status:
        items = [i for i in items if i.governance_status == governance_status]
    return sorted(items, key=lambda x: x.created_at, reverse=True)


@app.get("/api/v1/annotations", response_model=list[AnnotationRecord])
def list_annotations(
    site_id: str | None = Query(default=None),
    tier: EpistemicTier | None = Query(default=None),
    governance_status: GovernanceStatus | None = Query(default=None),
) -> list[AnnotationRecord]:
    return _filter_annotations(
        site_id=site_id, tier=tier, governance_status=governance_status
    )


@app.post("/api/v1/annotations", response_model=AnnotationRecord, status_code=201)
def create_annotation(payload: AnnotationCreate) -> AnnotationRecord:
    now = utc_now_iso()
    initial_status: GovernanceStatus = (
        "contested" if payload.tier == "artistic_speculation" else "community_review"
    )
    record = AnnotationRecord(
        id=str(uuid4()),
        governance_status=initial_status,
        created_at=now,
        audit_trail=[
            AuditEntry(
                timestamp=now,
                actor=payload.author.strip(),
                action="submitted",
                note=(
                    f"Submitted under {payload.tier} into {initial_status}"
                    + (
                        f" linked to STAC item {payload.linked_stac_item_id}."
                        if payload.linked_stac_item_id
                        else "."
                    )
                ),
            )
        ],
        **payload.model_dump(),
    )
    _ANNOTATIONS[record.id] = record
    return record


@app.post("/api/v1/annotations/{annotation_id}/review", response_model=AnnotationRecord)
def review_annotation(
    annotation_id: str, review: GovernanceReviewRequest
) -> AnnotationRecord:
    existing = _ANNOTATIONS.get(annotation_id)
    if not existing:
        raise HTTPException(status_code=404, detail="Annotation not found")

    now = utc_now_iso()
    updated = existing.model_copy(
        update={
            "governance_status": review.decision,
            "audit_trail": [
                *existing.audit_trail,
                AuditEntry(
                    timestamp=now,
                    actor=review.reviewer.strip(),
                    action=f"status:{review.decision}",
                    note=review.note.strip(),
                ),
            ],
        }
    )
    _ANNOTATIONS[annotation_id] = updated
    return updated


@app.get("/api/v1/annotations/export/stac")
def export_stac_bundle(site_id: str | None = Query(default=None)) -> dict:
    items = _filter_annotations(site_id=site_id)
    return {
        "type": "FeatureCollection",
        "stac_version": "1.0.0",
        "stac_extensions": [EPISTEMIC_EXTENSION_URI],
        "exported_at": utc_now_iso(),
        "features": [
            {
                "type": "Feature",
                "stac_version": "1.0.0",
                "stac_extensions": [EPISTEMIC_EXTENSION_URI],
                "id": item.id,
                "geometry": {
                    "type": "Point",
                    "coordinates": [item.longitude, item.latitude],
                },
                "properties": {
                    "datetime": item.created_at,
                    "title": item.title,
                    "description": item.body,
                    "epistemic:tier": item.tier,
                    "epistemic:what_view_cannot_see": item.what_view_cannot_see,
                    "epistemic:alternative_question": item.alternative_question,
                    "epistemic:spatial_uncertainty_m": item.spatial_uncertainty_m,
                    "epistemic:methodology": item.methodology,
                    "epistemic:confidence_note": item.confidence_note,
                    "epistemic:contributor": item.author,
                    "epistemic:role": item.role,
                    "epistemic:governance_status": item.governance_status,
                    "epistemic:linked_stac_item_id": item.linked_stac_item_id,
                    "epistemic:audit_trail": [e.model_dump() for e in item.audit_trail],
                },
            }
            for item in items
        ],
    }
