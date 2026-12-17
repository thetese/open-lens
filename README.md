# Open Lens — Experimental Planetary Observatory (`v0.2`)

**Live observatory:** https://thetese.github.io/open-lens/  
**License:** MIT  
**Author:** Justice Mugisha Rukundo (Kigali, Rwanda)

Open Lens is an open-source participatory planetary observatory that makes **sensor resolution limits, live satellite cloud blindness, classifier disagreement, and epistemic provenance** first-class interface elements.

## What's New in `v0.2`
- **Live Element 84 Earth Search STAC Integration:** Queries real, live Copernicus `sentinel-2-l2a` and USGS `landsat-c2-l2` scenes directly in the browser (zero API keys) for the active site's bounding box, computing **Mean Cloud Cover %**, **≥50% Obscured Passes**, and **Longest Blind Gap (days without a clear <20% cloud overpass)**—with transparent automatic fallback to cached telemetry in **Offline Field Mode**.
- **Scene-Linked Blind-Spot Flagging:** Inspect individual real STAC overpasses in the timeline sparkline, open the raw STAC item JSON, and flag blind spots directly linked to a specific `stac:item_id`.
- **Three Contrasting Observatory Sites:**
  1. **Buhanga Eco-Park & Virunga Foothills (Musanze, Rwanda):** Persistent highland orographic cloud occlusion and 10m smallholder polyculture flattening.
  2. **Nyabugogo Urban Wetland & Floodplain (Kigali, Rwanda):** 4-hour flash-flood temporal aliasing between 5-day optical passes and wetland restoration vs. built-up classifier conflict.
  3. **Tempelhofer Feld & Spree Urban Commons (Berlin, Germany):** Mid-morning sun-synchronous thermal bias missing nocturnal cooling and seasonal civic-ecological stewardship.
- **Draft STAC Epistemic Provenance Extension (`v0.2`) Export:** Export both **RFC 7946 GeoJSON** and a **STAC-compatible Epistemic Provenance bundle** (`epistemic:tier`, `epistemic:what_view_cannot_see`, `epistemic:spatial_uncertainty_m`, `epistemic:governance_status`, `epistemic:audit_trail`, `epistemic:linked_stac_item_id`).

## Core Design Principles

1. **Make Scale & Assumptions Legible:** Switch between `Sentinel-2 MSI (10m)`, `Landsat 8/9 (30m optical / 100m thermal)`, `MODIS (250m)`, and `Situated Field Cadence (<1m)` with live spatial sampling grids, plots-collapsed-per-pixel metrics, and explicit sensor assumption/blind-spot dossiers.
2. **Represent Absence as Presence:** Render wet-season optical cloud-mask voids, flash-flood blind windows, under-canopy occlusion, and nocturnal thermal timing gaps explicitly rather than smoothing them away.
3. **4-Tier Epistemic Separation:** Every observation is strictly tagged and visually differentiated across four non-interchangeable tiers:
   - **Sensor Measurement** (calibrated telemetry & live STAC metadata)
   - **Scientific Interpretation** (derived models & classifier disagreement margins)
   - **Situated Knowledge** (local farmer, resident, and ecologist ground-truth observations)
   - **Artistic & Speculative Inquiry** (counter-questions and proposals for what to observe differently)
4. **Offline-First Field Collection & Shared Governance:** Toggle **Offline Field Mode** to store geo-referenced observations locally with an auditable `pending_sync -> synced` queue and deliberate contributions in the **Shared Governance Queue** without erasing dissent (`published` / `community_review` / `contested`).

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite (manual chunk splitting), Tailwind CSS v4, MapLibre GL JS (open EOX Sentinel-2 Cloudless & OpenStreetMap raster tiles)
- **Live Data & Open Standards:** Element 84 Earth Search STAC API (`v1/search`), RFC 7946 GeoJSON, draft STAC Epistemic Provenance Extension (`v0.2`)
- **Testing & CI:** Vitest unit tests + GitHub Actions static deployment to GitHub Pages

## Local Development & Verification

```bash
npm install
npm run dev
npm test
npm run build
```
