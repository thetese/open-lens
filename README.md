# Open Lens

Live demo: https://thetese.github.io/open-lens/  
Provenance schema: https://thetese.github.io/open-lens/schemas/epistemic-provenance/v0.2.json  
License: MIT

Open Lens is an open-source planetary observatory prototype I am building in Kigali, Rwanda. Most satellite portals present Earth observation data as clean, finished maps. This tool focuses on the parts that usually get hidden: pixel resolution limits, cloud cover gaps, model disagreements, and local ground observations that sensors cannot pick up.

## What works right now

- **Live STAC overpass checks:** Queries Element 84 Earth Search directly from the browser (no API key needed) for recent `sentinel-2-l2a`, `landsat-c2-l2`, and `sentinel-1-grd` passes. Shows average cloud cover, heavily clouded passes, and how many days went by without a clear (<20% cloud) optical scene.
- **Scene footprints & quicklooks:** Selecting a pass in the timeline draws its actual GeoJSON footprint on the map and loads the Copernicus quicklook image when available.
- **Optical vs. Sentinel-1 SAR comparison:** Compares optical cloud gaps against C-band radar revisit cadence, alongside radar's own limits (speckle noise, slope shadow on steep terrain, no color/species data).
- **Classifier & scale blend:** Overlay 10m AI land cover (Impact Observatory / Esri) or coarse 250m NASA MODIS NDVI on top of Sentinel-2 imagery with an opacity slider to see where automated classifiers flatten local land use.
- **4-tier annotations:** Notes are kept in separate layers (`Sensor Measurement`, `Scientific Interpretation`, `Situated Knowledge`, `Artistic & Speculative Inquiry`). Every entry requires a "what this view cannot see" field, spatial uncertainty radius, and method.
- **Offline queue & review workflow:** Works offline using browser storage with a sync queue, a governance review drawer (`published`, `community_review`, `contested`) backed by an append-only audit log, and exports to GeoJSON or STAC-style JSON.
- **Any coordinates:** Includes presets for Buhanga/Musanze, Kigali Nyabugogo Wetland, and Berlin Tempelhofer Feld, plus an `Any Coords` modal to query live STAC data anywhere on Earth.
- **Optional self-hosted backend (`backend/`):** FastAPI service + PostGIS migration with Row-Level Security (`backend/migrations/001_init_observatory.sql`) and an idempotent `/api/v1/annotations/batch-sync` endpoint.

## Known limitations / next work

- The hosted GitHub Pages build runs client-only by default (annotations stay in `localStorage` unless connected to a running FastAPI instance via the `API` button or `VITE_API_URL`).
- The FastAPI backend currently defaults to an in-memory store for fast local testing; wiring `asyncpg` directly to the PostGIS migration in `backend/migrations/001_init_observatory.sql` is next.
- Seed annotations are starting examples to demonstrate the provenance schema ahead of real community field workshops.

## Running locally

### Frontend
```bash
npm install
npm run dev
```

Tests and production build:
```bash
npm test
npm run build
```

### Backend (FastAPI + PostGIS)
```bash
docker compose up --build
```
The API listens on `http://localhost:8000` (docs at `/docs`).

To run backend tests directly:
```bash
cd backend
pip install -r requirements.txt
pytest
```
