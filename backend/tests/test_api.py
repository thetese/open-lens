from fastapi.testclient import TestClient
from app.main import _ANNOTATIONS, _CLIENT_ID_INDEX, app

client = TestClient(app)


def test_health() -> None:
    res = client.get("/health")
    assert res.status_code == 200
    assert res.json()["status"] == "ok"
    assert res.json()["version"] == "0.4.0"


def test_annotation_lifecycle_and_stac_export() -> None:
    _ANNOTATIONS.clear()
    _CLIENT_ID_INDEX.clear()

    create_res = client.post(
        "/api/v1/annotations",
        json={
            "site_id": "buhanga_rwanda",
            "tier": "situated_knowledge",
            "title": "Buhanga canopy mist recharge",
            "body": "Spring flow persists beneath fig canopy during dry spells despite coarse NDVI drop.",
            "what_view_cannot_see": "Sub-canopy spring hydrology and community protection rules.",
            "linked_stac_item_id": "S2C_35MQU_20261217_0_L2A",
            "longitude": 29.6235,
            "latitude": -1.5205,
            "spatial_uncertainty_m": 15,
            "author": "Musanze Field Steward",
            "role": "Local Observer",
            "methodology": "On-site walk",
            "confidence_note": "Direct dry-season observation.",
        },
    )
    assert create_res.status_code == 201
    created = create_res.json()
    assert created["governance_status"] == "community_review"
    assert len(created["audit_trail"]) == 1

    review_res = client.post(
        f"/api/v1/annotations/{created['id']}/review",
        json={
            "decision": "published",
            "reviewer": "LAS Steward",
            "note": "Verified provenance and linked STAC item.",
        },
    )
    assert review_res.status_code == 200
    reviewed = review_res.json()
    assert reviewed["governance_status"] == "published"
    assert len(reviewed["audit_trail"]) == 2

    export_res = client.get("/api/v1/annotations/export/stac?site_id=buhanga_rwanda")
    assert export_res.status_code == 200
    bundle = export_res.json()
    assert bundle["stac_version"] == "1.0.0"
    assert len(bundle["features"]) == 1
    assert (
        bundle["features"][0]["properties"]["epistemic:linked_stac_item_id"]
        == "S2C_35MQU_20261217_0_L2A"
    )


def test_idempotent_offline_batch_sync() -> None:
    _ANNOTATIONS.clear()
    _CLIENT_ID_INDEX.clear()

    batch_payload = {
        "annotations": [
            {
                "client_id": "offline-item-001",
                "site_id": "kigali_nyabugogo",
                "tier": "situated_knowledge",
                "title": "Nyabugogo culvert flash flood",
                "body": "Heavy downpour submerged the main drainage culvert for 3 hours before clearing.",
                "what_view_cannot_see": "Short-duration flood depth between 5-day optical satellite passes.",
                "longitude": 30.0445,
                "latitude": -1.9415,
                "spatial_uncertainty_m": 10,
                "author": "Kigali Commuter",
                "role": "Resident",
                "methodology": "Direct visual log",
                "confidence_note": "Observed during afternoon rainstorm.",
            }
        ]
    }

    first = client.post("/api/v1/annotations/batch-sync", json=batch_payload)
    assert first.status_code == 200
    assert first.json()["synced_count"] == 1
    assert first.json()["skipped_duplicates"] == 0

    second = client.post("/api/v1/annotations/batch-sync", json=batch_payload)
    assert second.status_code == 200
    assert second.json()["synced_count"] == 0
    assert second.json()["skipped_duplicates"] == 1
