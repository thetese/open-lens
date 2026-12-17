from fastapi.testclient import TestClient
from app.main import _ANNOTATIONS, app

client = TestClient(app)


def test_health() -> None:
    res = client.get("/health")
    assert res.status_code == 200
    assert res.json()["status"] == "ok"


def test_annotation_lifecycle_and_stac_export() -> None:
    _ANNOTATIONS.clear()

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
