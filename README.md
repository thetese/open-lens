# Open Lens — Experimental Planetary Observatory (`v0.4`)

**Live observatory:** https://thetese.github.io/open-lens/  
**Published STAC Epistemic Provenance Schema:** https://thetese.github.io/open-lens/schemas/epistemic-provenance/v0.2.json  
**License:** MIT  
**Author:** Justice Mugisha Rukundo (Kigali, Rwanda)

Open Lens is an open-source, self-hostable participatory planetary observatory that makes **sensor resolution limits, live optical cloud blindness, radar vs. optical sensing tradeoffs, classifier disagreement, and epistemic provenance** first-class interface elements.

## What's Live in `v0.4`
- **Live Planetary Classifier & Coarse-Scale Comparison Overlay:** Blend raw **Sentinel-2 Cloudless** imagery directly against live **10m AI Land Cover (Impact Observatory / Esri, CC BY 4.0)** with an official class legend (*Trees, Crops, Built, Rangeland, Flooded Veg, Water*) or **NASA GIBS MODIS 250m 8-Day NDVI** (nearest-neighbor rendered to expose coarse pixel smearing) using an interactive **0%–100% Blend Slider**.
- **Optional Self-Hosted Backend Sync (`API` Modal + `VITE_API_URL` + Idempotent `batch-sync`):** Connect the browser observatory to a self-hosted **FastAPI + PostGIS** instance with live `/health` verification and atomic, deduplicated offline queue flushing (`POST /api/v1/annotations/batch-sync`).

## Also Included (`v0.1`–`v0.3`)
- **Live STAC Scene Footprints & Satellite Quicklook Previews:** Clicking any overpass in the timeline renders the scene's actual orbital GeoJSON footprint on the MapLibre canvas and loads the live Copernicus quicklook preview (`preview.jpg`) so users can visually inspect the clouds obscuring the landscape on that exact date.
- **Optical vs. Radar (`Sentinel-1 GRD SAR`) Live Comparison:** Queries both live `sentinel-2-l2a` optical passes and `sentinel-1-grd` C-band radar passes from Element 84 Earth Search—contrasting optical cloud-blindness gaps against radar's all-weather cadence and its own tradeoffs (speckle noise, steep-slope terrain shadow, non-optical roughness readings).
- **Explore Any Coordinate Worldwide (`Any Coords`):** Jump to global presets (*Lake Kivu*, *Yanomami Forest Edge*, *Venice Lagoon*, *Kibera Nairobi*) or enter any WGS84 Latitude/Longitude to interrogate live Sentinel-2 + Sentinel-1 STAC telemetry anywhere on Earth.
- **Published JSON Schema + Self-Hostable Backend (`backend/` + `docker-compose.yml`):**
  - Formal JSON Schema draft-07 at `public/schemas/epistemic-provenance/v0.2.json`
  - Python **FastAPI** API (`backend/app/main.py`) with Pydantic validation, shared-governance review endpoints, and STAC Epistemic bundle export
  - **PostgreSQL 16 + PostGIS + Row-Level Security (RLS)** migration (`backend/migrations/001_init_observatory.sql`) featuring `GIST` spatial indexing, initPlan-optimized RLS policies, and an append-only database trigger preventing mutation of `governance_audit_log`

## Contrasting Observatory Sites
1. **Buhanga Eco-Park & Virunga Foothills (Musanze, Rwanda):** Persistent highland orographic cloud occlusion and 10m smallholder polyculture flattening.
2. **Nyabugogo Urban Wetland & Floodplain (Kigali, Rwanda):** 4-hour flash-flood temporal aliasing between 5-day optical passes and wetland restoration vs. built-up classifier conflict.
3. **Tempelhofer Feld & Spree Urban Commons (Berlin, Germany):** Mid-morning sun-synchronous thermal bias missing nocturnal cooling and seasonal civic-ecological stewardship.
4. **Any Custom Coordinates Worldwide:** On-demand live STAC interrogation for any user-specified site.

## Local Development & Self-Hosting

### Frontend (Browser Observatory)
```bash
npm install
npm run dev
npm test
npm run build
```

### Self-Hosted Backend (PostGIS + FastAPI via Docker Compose)
```bash
docker compose up --build
```
The FastAPI service starts on `http://localhost:8000` (interactive OpenAPI docs at `/docs`) with PostGIS initialized from `backend/migrations/001_init_observatory.sql`.

### Backend Tests
```bash
cd backend
pip install -r requirements.txt
pytest
```
