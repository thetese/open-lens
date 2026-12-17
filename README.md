# Open Lens — Experimental Planetary Observatory

**Live prototype:** https://thetese.github.io/open-lens/  
**License:** MIT  
**Author:** Justice Mugisha Rukundo (Kigali, Rwanda)

Open Lens is an open-source working prototype for a participatory planetary observatory. Rather than presenting satellite and environmental data as smooth, authoritative maps, Open Lens makes **sensor resolution limits, data absence (cloud/canopy occlusion), model disagreement, and epistemic provenance** first-class interface elements.

## Core Design Principles

1. **Make Scale & Assumptions Legible:** Switch between `Sentinel-2 MSI (10m)`, `Landsat 8/9 (30m optical / 100m thermal)`, `MODIS (250m)`, and `Situated Field Cadence (<1m)` with live spatial sampling grids, plots-collapsed-per-pixel metrics, and explicit sensor assumption/blind-spot dossiers.
2. **Represent Absence as Presence:** Render wet-season optical cloud-mask voids, under-canopy occlusion, and nocturnal thermal timing gaps explicitly rather than silently gap-filling them away.
3. **4-Tier Epistemic Separation:** Every observation is strictly tagged and visually differentiated across four non-interchangeable tiers:
   - **Sensor Measurement** (calibrated telemetry & STAC metadata)
   - **Scientific Interpretation** (derived models & classifier disagreement margins)
   - **Situated Knowledge** (local farmer, resident, and ecologist ground-truth observations)
   - **Artistic & Speculative Inquiry** (counter-questions and proposals for what to observe differently)
4. **Offline-First Field Collection & Shared Governance:** Toggle **Offline Field Mode** to store geo-referenced observations locally with an auditable `pending_sync -> synced` queue, review contributions in the **Shared Governance Queue** without erasing dissent (`published` / `community_review` / `contested`), and export visible layers as valid **RFC 7946 GeoJSON**.

## Contrasting Pilot Sites in This Prototype

- **Buhanga Eco-Park & Virunga Foothills (Musanze, Rwanda):** Optical Sentinel-2 suffers up to 76% wet-season orographic cloud occlusion, while 10m–250m global classifiers flatten sacred forest understories and intercropped smallholder terraces.
- **Tempelhofer Feld & Spree Urban Commons (Berlin, Germany):** High-frequency imagery exists, yet sun-synchronous mid-morning thermal overpasses miss nocturnal urban cooling dynamics and seasonal civic-ecological stewardship.

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, MapLibre GL JS (open EOX Sentinel-2 Cloudless & OpenStreetMap raster tiles, zero proprietary API keys)
- **Data & Provenance:** Typed epistemic schema, RFC 7946 GeoJSON export, local offline queue with immutable audit log
- **Testing & CI:** Vitest unit tests + GitHub Actions static deployment to GitHub Pages

## Local Development

```bash
npm install
npm run dev
```

## Verification

```bash
npm test
npm run build
```

## Roadmap (Full Observatory Architecture)

- Pluggable Python FastAPI + STAC/COG tile ingestion adapters (Sentinel-2 L2A, Landsat Collection 2, ESA WorldCover, Dynamic World)
- PostgreSQL/PostGIS + Row-Level Security (RLS) multi-community governance roles
- Co-designed blind-spot taxonomy and field workshops across East Africa and Europe
