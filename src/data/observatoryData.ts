import type {
  EpistemicTier,
  ObservatoryAnnotation,
  ObservatorySite,
  SensorProfile,
} from '../types/observatory';

export const EPISTEMIC_META: Record<
  EpistemicTier,
  {
    label: string;
    shortLabel: string;
    color: string;
    bgClass: string;
    borderClass: string;
    textClass: string;
    badgeClass: string;
    description: string;
    lineStyle: string;
  }
> = {
  sensor_measurement: {
    label: 'Sensor Measurement',
    shortLabel: 'Measurement',
    color: '#38BDF8',
    bgClass: 'bg-sky-500/15',
    borderClass: 'border-sky-400/50',
    textClass: 'text-sky-300',
    badgeClass: 'bg-sky-500/20 text-sky-200 border-sky-400/40',
    description:
      'Calibrated telemetry or direct instrument readings with documented sensor resolution, revisit window, and physical limits.',
    lineStyle: 'Solid calibrated frame',
  },
  scientific_interpretation: {
    label: 'Scientific Interpretation',
    shortLabel: 'Interpretation',
    color: '#34D399',
    bgClass: 'bg-emerald-500/15',
    borderClass: 'border-emerald-400/50',
    textClass: 'text-emerald-300',
    badgeClass: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40',
    description:
      'Derived indices, land-cover classifications, or ecological models carrying explicit assumptions and confidence intervals.',
    lineStyle: 'Dashed model envelope',
  },
  situated_knowledge: {
    label: 'Situated Knowledge',
    shortLabel: 'Situated',
    color: '#F59E0B',
    bgClass: 'bg-amber-500/15',
    borderClass: 'border-amber-400/50',
    textClass: 'text-amber-300',
    badgeClass: 'bg-amber-500/20 text-amber-200 border-amber-400/40',
    description:
      'Ground-truth observations contributed by residents, farmers, stewards, or local field researchers living inside the pixels.',
    lineStyle: 'Organic grounded ring',
  },
  artistic_speculation: {
    label: 'Artistic & Speculative Inquiry',
    shortLabel: 'Speculation',
    color: '#C084FC',
    bgClass: 'bg-purple-500/15',
    borderClass: 'border-purple-400/50',
    textClass: 'text-purple-300',
    badgeClass: 'bg-purple-500/20 text-purple-200 border-purple-400/40',
    description:
      'Counter-questions, sensory prompts, and proposals for what planetary instruments refuse or fail to observe.',
    lineStyle: 'Open speculative halo',
  },
};

export const SENSOR_PROFILES: SensorProfile[] = [
  {
    id: 'sentinel2',
    name: 'Sentinel-2 MSI',
    agency: 'ESA Copernicus (Open)',
    spatialResolutionMeters: 10,
    resolutionLabel: '10m × 10m',
    revisitCadence: '5 days (cloud-dependent)',
    spectralScope: '13 optical bands (VNIR / SWIR)',
    gridCellDegrees: 0.0018,
    stacCollection: 'sentinel-2-l2a',
    assumptions: [
      'Surface reflectance assumes cloud-free atmospheric transmission and accurate topographic slope correction.',
      'Downstream land-cover products (e.g. ESA WorldCover) assign one dominant class per 10m pixel.',
    ],
    blindSpots: [
      'Optical bands cannot penetrate dense wet-season cloud decks over highland tropics (68–99% occlusion).',
      'Intercropped smallholder plots (<10m wide) and under-canopy biodiversity collapse into mixed spectral signatures.',
    ],
    sourceUrl: 'https://dataspace.copernicus.eu/',
  },
  {
    id: 'sentinel1_sar',
    name: 'Sentinel-1 GRD (SAR)',
    agency: 'ESA Copernicus (Open Radar)',
    spatialResolutionMeters: 10,
    resolutionLabel: '10m C-band SAR (VV/VH)',
    revisitCadence: '2–6 days (all-weather)',
    spectralScope: 'C-band Microwave Backscatter (5.4 GHz)',
    gridCellDegrees: 0.0022,
    stacCollection: 'sentinel-1-grd',
    assumptions: [
      'Active radar penetrates dense clouds and night darkness, measuring surface roughness and dielectric moisture rather than color.',
      'Requires terrain-flattening radiometric calibration to compare backscatter across steep hills.',
    ],
    blindSpots: [
      'Steep volcanic slopes (e.g. Virunga) produce severe radar layover, foreshortening, and geometric shadow.',
      'Speckle noise and absence of optical color make SAR unreadable to non-specialists without careful co-interpretation.',
    ],
    sourceUrl: 'https://dataspace.copernicus.eu/',
  },
  {
    id: 'landsat9',
    name: 'Landsat 8/9 OLI + TIRS',
    agency: 'USGS / NASA (Open)',
    spatialResolutionMeters: 30,
    resolutionLabel: '30m optical · 100m thermal',
    revisitCadence: '8 days combined',
    spectralScope: 'Optical, SWIR, and Thermal IR',
    gridCellDegrees: 0.0045,
    stacCollection: 'landsat-c2-l2',
    assumptions: [
      'Thermal emissivity assumes homogenous surface material inside each 100m thermal footprint.',
      'Historical continuity favors large-parcel temperate landscapes over fragmented agro-ecological mosaics.',
    ],
    blindSpots: [
      'At 30m–100m scale, community corridors, urban micro-habitats, and household terraces vanish into single averaged cells.',
      'Mid-morning overpass (~10:00 local) misses late-afternoon heat peaks and nocturnal moisture dynamics.',
    ],
    sourceUrl: 'https://www.usgs.gov/landsat-missions',
  },
  {
    id: 'modis',
    name: 'MODIS Terra / Aqua',
    agency: 'NASA EOSDIS (Open)',
    spatialResolutionMeters: 250,
    resolutionLabel: '250m – 1,000m',
    revisitCadence: '1–2 days',
    spectralScope: '36 coarse spectral bands',
    gridCellDegrees: 0.012,
    assumptions: [
      'Prioritizes global daily continuity over local spatial fidelity.',
      '8-day and 16-day compositing selects the "clearest" pixel, smoothing away short-lived floods or smoke events.',
    ],
    blindSpots: [
      'Entire sacred forests like Buhanga (~31 ha) occupy fewer than 5 coarse pixels.',
      'Cannot distinguish urban greenspace governance, wetland buffers, or rapid local agricultural shifts.',
    ],
    sourceUrl: 'https://modis.gsfc.nasa.gov/',
  },
  {
    id: 'field',
    name: 'Situated Field Cadence',
    agency: 'Local Communities & Ecologists',
    spatialResolutionMeters: 1,
    resolutionLabel: '<1m · human & ecological scale',
    revisitCadence: 'Seasonal, acoustic & lived time',
    spectralScope: 'Soil texture, soundscape, oral history, water smell',
    gridCellDegrees: 0.0007,
    assumptions: [
      'Observations are explicitly positional, relational, and shaped by the observer’s stewardship context.',
      'Non-uniform spatial coverage reflects human care and access rather than orbital geometry.',
    ],
    blindSpots: [
      'Cannot independently measure regional atmospheric chemistry or continental albedo without remote sensing.',
      'Requires ethical consent, local benefit-sharing, and clear provenance to prevent extractive reuse.',
    ],
    sourceUrl: 'https://www.mozillafoundation.org/',
  },
];

export const OBSERVATORY_SITES: ObservatorySite[] = [
  {
    id: 'buhanga_rwanda',
    name: 'Buhanga Eco-Park & Virunga Foothills',
    shortLabel: 'Rwanda: Buhanga',
    region: 'Musanze District, Northern Province',
    country: 'Rwanda',
    center: [29.622, -1.505],
    bbox: [29.59, -1.53, 29.66, -1.48],
    zoom: 12.6,
    elevationMeters: 1850,
    wetSeasonCloudMaskPct: 76,
    overview:
      'A volcanic highland mosaic combining Buhanga’s 31-hectare sacred forest remnant, terraced smallholder polyculture, and mist-shrouded watersheds below the Virunga massif.',
    coreTension:
      'Optical satellites lose up to 76%–98% of rainy-season observations to orographic cloud cover and flatten complex intercropped farms and sacred forest understories into single-class pixels.',
    absenceZones: [
      {
        id: 'abs-rw-1',
        siteId: 'buhanga_rwanda',
        label: 'Wet-Season Orographic Cloud Void',
        cause: 'Persistent cloud & mist deck over Virunga slope (>80% SCL cloud probability)',
        missingPixelsPct: 82,
        seasonWindow: 'Mar–May & Oct–Dec',
        coordinates: [
          [
            [29.595, -1.492],
            [29.626, -1.488],
            [29.634, -1.506],
            [29.605, -1.512],
            [29.595, -1.492],
          ],
        ],
      },
      {
        id: 'abs-rw-2',
        siteId: 'buhanga_rwanda',
        label: 'Under-Canopy Spectral Occlusion',
        cause: 'Dense multi-story canopy blocks passive optical sensing of understory medicinal flora & springs',
        missingPixelsPct: 94,
        seasonWindow: 'Year-round optical blind spot',
        coordinates: [
          [
            [29.616, -1.516],
            [29.631, -1.515],
            [29.632, -1.525],
            [29.617, -1.526],
            [29.616, -1.516],
          ],
        ],
      },
    ],
    uncertaintyZones: [
      {
        id: 'unc-rw-1',
        siteId: 'buhanga_rwanda',
        label: 'Smallholder Polyculture Misclassification',
        modelA: 'ESA WorldCover 10m (Cropland)',
        modelB: 'Dynamic World (Shrub / Bare / Trees)',
        confidencePct: 54,
        marginPct: 26,
        disagreementSummary:
          'Intercropped potatoes, climbing beans, and boundary agroforestry trees trigger conflicting 10m class labels every 4–6 weeks.',
        coordinates: [
          [
            [29.627, -1.497],
            [29.651, -1.496],
            [29.654, -1.515],
            [29.631, -1.514],
            [29.627, -1.497],
          ],
        ],
      },
    ],
  },
  {
    id: 'kigali_nyabugogo',
    name: 'Nyabugogo Urban Wetland & Floodplain',
    shortLabel: 'Rwanda: Kigali Wetland',
    region: 'Nyarugenge / Gasabo, Kigali',
    country: 'Rwanda',
    center: [30.0445, -1.9415],
    bbox: [30.02, -1.965, 30.07, -1.915],
    zoom: 13.0,
    elevationMeters: 1385,
    wetSeasonCloudMaskPct: 64,
    overview:
      'Kigali’s primary valley wetland and transport confluence where ecological restoration, rapid urbanization, and short-lived flash floods collide.',
    coreTension:
      'Five-day optical revisit cycles miss 4-hour flash-flood peaks beneath storm clouds, while automated urban masks misread wetland restoration buffers and hillside drainage channels.',
    absenceZones: [
      {
        id: 'abs-kg-1',
        siteId: 'kigali_nyabugogo',
        label: 'Flash-Flood Temporal Blind Window',
        cause: 'Storm-driven floods rise and recede within 3–6 hours under 100% cloud cover between 5-day optical passes',
        missingPixelsPct: 91,
        seasonWindow: 'Peak rainfall surges (Apr & Nov)',
        coordinates: [
          [
            [30.036, -1.936],
            [30.052, -1.936],
            [30.055, -1.948],
            [30.038, -1.949],
            [30.036, -1.936],
          ],
        ],
      },
    ],
    uncertaintyZones: [
      {
        id: 'unc-kg-1',
        siteId: 'kigali_nyabugogo',
        label: 'Wetland Restoration vs. Impervious Edge Conflict',
        modelA: 'ESA WorldCover 10m (Built-up)',
        modelB: 'Dynamic World (Flooded Vegetation / Grass)',
        confidencePct: 58,
        marginPct: 24,
        disagreementSummary:
          'Active wetland rehabilitation zones and newly cleared floodplain buffers oscillate between "built-up", "bare", and "wetland" across global classifiers.',
        coordinates: [
          [
            [30.047, -1.931],
            [30.063, -1.932],
            [30.064, -1.943],
            [30.049, -1.944],
            [30.047, -1.931],
          ],
        ],
      },
    ],
  },
  {
    id: 'tempelhof_berlin',
    name: 'Tempelhofer Feld & Spree Urban Commons',
    shortLabel: 'Germany: Berlin',
    region: 'Tempelhof-Schöneberg / Neukölln',
    country: 'Germany',
    center: [13.4035, 52.473],
    bbox: [13.37, 52.455, 13.435, 52.49],
    zoom: 13.0,
    elevationMeters: 48,
    wetSeasonCloudMaskPct: 49,
    overview:
      'A 300-hectare former airfield transformed by public referendum into an open urban meadow, cold-air corridor, and contested civic-ecological commons in Berlin.',
    coreTension:
      'High-resolution imagery is abundant, yet automated thermal and land-cover pipelines obscure nocturnal cooling dynamics, ground-nesting bird habitats, and social stewardship boundaries.',
    absenceZones: [
      {
        id: 'abs-de-1',
        siteId: 'tempelhof_berlin',
        label: 'Nocturnal Cold-Air Flow Gap',
        cause: 'Sun-synchronous optical/thermal satellites pass at ~10:30 CET, missing night radiative cooling peaks',
        missingPixelsPct: 100,
        seasonWindow: 'Nighttime heat-island window (22:00–05:00)',
        coordinates: [
          [
            [13.392, 52.478],
            [13.418, 52.479],
            [13.421, 52.467],
            [13.394, 52.466],
            [13.392, 52.478],
          ],
        ],
      },
    ],
    uncertaintyZones: [
      {
        id: 'unc-de-1',
        siteId: 'tempelhof_berlin',
        label: 'Meadow vs. Impervious Runway Edge Mix',
        modelA: 'Landsat 9 TIRS (100m Thermal)',
        modelB: 'Sentinel-2 NDVI (10m Vegetation)',
        confidencePct: 61,
        marginPct: 21,
        disagreementSummary:
          'Coarse 100m thermal cells blend concrete runway aprons with dry steppe grassland, understating fine-scale soil moisture stress.',
        coordinates: [
          [
            [13.386, 52.474],
            [13.409, 52.475],
            [13.411, 52.469],
            [13.387, 52.468],
            [13.386, 52.474],
          ],
        ],
      },
    ],
  },
];

export const SEED_ANNOTATIONS: ObservatoryAnnotation[] = [
  {
    id: 'ann-rw-sensor-1',
    siteId: 'buhanga_rwanda',
    tier: 'sensor_measurement',
    title: 'Sentinel-2 L2A Scene Cloud-Mask Saturation',
    body: 'Copernicus Scene Classification Layer (SCL) flags 60%–99.7% of December overpasses as cloud, cirrus, or cloud-shadow across the Musanze foothills, forcing gap-filling composites that blur phenological timing.',
    whatViewCannotSee:
      'Short-duration flash runoff, planting-week soil disturbance, and beneath-cloud canopy moisture shifts.',
    linkedStacItemId: 'S2C_35MQU_20261217_0_L2A',
    coordinates: [29.612, -1.499],
    spatialUncertaintyMeters: 10,
    author: 'Copernicus STAC Ingest (Seed)',
    role: 'Automated Sensor Metadata',
    methodology: 'Live Element 84 Earth Search STAC query (sentinel-2-l2a)',
    confidenceNote: 'Calibrated radiometric product; 10m spatial footprint (±4m geolocation).',
    createdAt: '2026-12-17T08:35:00Z',
    governanceStatus: 'published',
    syncState: 'synced',
    isSeedExample: true,
    auditTrail: [
      {
        timestamp: '2026-12-17T08:35:00Z',
        actor: 'STAC Adapter v0.2',
        action: 'ingested',
        note: 'Linked directly to Sentinel-2 L2A item S2C_35MQU_20261217_0_L2A.',
      },
    ],
  },
  {
    id: 'ann-rw-sci-1',
    siteId: 'buhanga_rwanda',
    tier: 'scientific_interpretation',
    title: 'ESA WorldCover vs. Dynamic World Class Divergence',
    body: 'Two leading global 10m land-cover models disagree across 41% of terraced plots east of Buhanga: one labels plots as permanent cropland while the other oscillates between bare ground and shrubland after harvest.',
    whatViewCannotSee:
      'Crop rotation cycles, soil fertility amendments, and intentional fallow strips maintained by cooperatives.',
    alternativeQuestion:
      'How should a land-cover interface render rotational agro-ecology instead of forcing static single-class labels?',
    coordinates: [29.641, -1.506],
    spatialUncertaintyMeters: 25,
    author: 'Observatory Model Audit (Seed)',
    role: 'Remote Sensing Analysis',
    methodology: 'Cross-comparison of 10m categorical probability rasters',
    confidenceNote: 'Model agreement 54% ± 26% across terraced slope cells.',
    createdAt: '2026-12-11T10:40:00Z',
    governanceStatus: 'published',
    syncState: 'synced',
    isSeedExample: true,
    auditTrail: [
      {
        timestamp: '2026-12-11T10:40:00Z',
        actor: 'Model Audit Worker',
        action: 'classified',
        note: 'Published under Scientific Interpretation with disagreement margin attached.',
      },
    ],
  },
  {
    id: 'ann-rw-sit-1',
    siteId: 'buhanga_rwanda',
    tier: 'situated_knowledge',
    title: 'Buhanga Spring Canopy & Seasonal Mist Rhythm',
    body: 'Local guides and neighbors around Buhanga note that sacred fig groves and natural springs sustain cool, humid micro-climates even when regional satellite NDVI dips during dry spells—an ecological refuge invisible at 30m–250m scale.',
    whatViewCannotSee:
      'Cultural protection rules that preserved the 31-hectare forest, spring recharge sounds, and understory medicinal plants.',
    alternativeQuestion:
      'What happens when environmental dashboards quantify carbon stocks without recording the community stewardship that kept the forest alive?',
    coordinates: [29.6235, -1.5205],
    spatialUncertaintyMeters: 15,
    author: 'Musanze Field Note (Seed Example)',
    role: 'Local Ecological Context',
    methodology: 'Situated site observation & community stewardship documentation',
    confidenceNote: 'Qualitative ground-truth observation; requires community co-review in pilot.',
    createdAt: '2026-12-12T14:20:00Z',
    governanceStatus: 'community_review',
    syncState: 'synced',
    isSeedExample: true,
    auditTrail: [
      {
        timestamp: '2026-12-12T14:20:00Z',
        actor: 'Field Contributor',
        action: 'submitted',
        note: 'Logged offline in Musanze and synced to Community Review queue.',
      },
    ],
  },
  {
    id: 'ann-rw-art-1',
    siteId: 'buhanga_rwanda',
    tier: 'artistic_speculation',
    title: 'Proposal: Map the Clouds as an Ecological Actor, Not Noise',
    body: 'Remote-sensing pipelines aggressively delete clouds as "corrupted pixels." Around Virunga, mist and cloud cover *are* the hydrology that feeds highland agriculture. What if the observatory inverted its filter to archive cloud presence itself?',
    whatViewCannotSee:
      'Sensory moisture, highland mist corridors, and non-visual ways farmers read impending rain.',
    alternativeQuestion:
      'What instruments would we build if clouds were treated as vital data rather than an obstacle to planetary visibility?',
    coordinates: [29.604, -1.496],
    spatialUncertaintyMeters: 500,
    author: 'Speculative Prompt (Seed Example)',
    role: 'Art-Science Inquiry',
    methodology: 'Critical cartography & counter-sensing prompt',
    confidenceNote: 'Intentional speculative framing—distinct from empirical telemetry.',
    createdAt: '2026-12-13T17:05:00Z',
    governanceStatus: 'contested',
    syncState: 'synced',
    isSeedExample: true,
    auditTrail: [
      {
        timestamp: '2026-12-13T17:05:00Z',
        actor: 'Curatorial Prompt',
        action: 'opened_question',
        note: 'Flagged as Contested / Alternative Question to invite scientist-artist dialogue.',
      },
    ],
  },
  {
    id: 'ann-kg-sensor-1',
    siteId: 'kigali_nyabugogo',
    tier: 'sensor_measurement',
    title: 'Optical Revisit Misses 4-Hour Flash-Flood Surge',
    body: 'Between 5-day Sentinel-2 passes, intense Kigali downpours flood Nyabugogo culverts and recede within hours beneath opaque storm clouds—leaving standard optical flood archives nearly empty.',
    whatViewCannotSee:
      'Peak water depth at street junctions, culvert blockage locations, and commuter disruption timelines.',
    coordinates: [30.0445, -1.942],
    spatialUncertaintyMeters: 15,
    author: 'Kigali STAC Monitor (Seed)',
    role: 'Automated Sensor Metadata',
    methodology: 'Comparison of 5-day optical pass intervals vs. storm duration',
    confidenceNote: 'Temporal aliasing confirmed; SAR (Sentinel-1) or ground gauges required.',
    createdAt: '2026-12-15T09:10:00Z',
    governanceStatus: 'published',
    syncState: 'synced',
    isSeedExample: true,
    auditTrail: [
      {
        timestamp: '2026-12-15T09:10:00Z',
        actor: 'STAC Adapter v0.2',
        action: 'ingested',
        note: 'Flagged temporal aliasing blind spot over Nyabugogo basin.',
      },
    ],
  },
  {
    id: 'ann-kg-sit-1',
    siteId: 'kigali_nyabugogo',
    tier: 'situated_knowledge',
    title: 'Commuter & Trader High-Water Marks Along Nyabugogo',
    body: 'Transport operators and stallholders around Nyabugogo track exact curb lines where hill runoff pools within 20 minutes of rain—granular flood memory that city-scale 10m maps flatten into uniform risk polygons.',
    whatViewCannotSee:
      'Micro-topography of drainage grates, informal pedestrian detours, and recovery costs borne by small traders.',
    alternativeQuestion:
      'How could community-logged high-water marks govern urban wetland restoration priorities alongside satellite flood models?',
    coordinates: [30.049, -1.9385],
    spatialUncertaintyMeters: 10,
    author: 'Kigali Field Note (Seed Example)',
    role: 'Urban Resident / Developer',
    methodology: 'On-site urban hydrology observation in Kigali',
    confidenceNote: 'Situated local observation queued for multi-stakeholder review.',
    createdAt: '2026-12-16T12:00:00Z',
    governanceStatus: 'community_review',
    syncState: 'synced',
    isSeedExample: true,
    auditTrail: [
      {
        timestamp: '2026-12-16T12:00:00Z',
        actor: 'Kigali Contributor',
        action: 'submitted',
        note: 'Submitted situated urban flood note for Community Review.',
      },
    ],
  },
  {
    id: 'ann-de-sensor-1',
    siteId: 'tempelhof_berlin',
    tier: 'sensor_measurement',
    title: 'Landsat 9 Thermal Overpass Timing Bias',
    body: 'Landsat 9 TIRS captures Tempelhofer Feld around 10:30 local solar time at 100m native resolution (resampled to 30m), missing late-afternoon peak asphalt heat and midnight cold-air drainage into Neukölln.',
    whatViewCannotSee:
      'Diurnal cooling curves between 20:00 and 05:00 that determine neighborhood sleep heat stress.',
    coordinates: [13.405, 52.4735],
    spatialUncertaintyMeters: 100,
    author: 'USGS TIRS Metadata (Seed)',
    role: 'Automated Sensor Metadata',
    methodology: 'Orbital overpass ephemeris + 100m native pixel footprint',
    confidenceNote: 'Calibrated thermal radiance; native resolution 100m despite 30m delivery.',
    createdAt: '2026-12-10T11:00:00Z',
    governanceStatus: 'published',
    syncState: 'synced',
    isSeedExample: true,
    auditTrail: [
      {
        timestamp: '2026-12-10T11:00:00Z',
        actor: 'STAC Adapter v0.2',
        action: 'ingested',
        note: 'Logged native resolution discrepancy (100m vs. resampled 30m).',
      },
    ],
  },
  {
    id: 'ann-de-sit-1',
    siteId: 'tempelhof_berlin',
    tier: 'situated_knowledge',
    title: 'Skylark Nesting Exclusion & Informal Civic Care',
    body: 'During spring breeding months, meadow strips across the inner field are roped off for ground-nesting skylarks while community gardens along the eastern edge track pollinator decline—ecological negotiations absent from satellite greenery indices.',
    whatViewCannotSee:
      'Seasonal bird-protection zones, community garden stewardship, and wind-chill microclimates experienced on foot.',
    alternativeQuestion:
      'How can civic land-use debates weigh acoustic biodiversity and nocturnal cooling equally alongside density metrics?',
    coordinates: [13.413, 52.471],
    spatialUncertaintyMeters: 30,
    author: 'Berlin Commons Note (Seed Example)',
    role: 'Civic Ecologist',
    methodology: 'Seasonal participatory field walk & biodiversity log',
    confidenceNote: 'Localized seasonal knowledge; tagged for community review.',
    createdAt: '2026-12-12T09:30:00Z',
    governanceStatus: 'community_review',
    syncState: 'synced',
    isSeedExample: true,
    auditTrail: [
      {
        timestamp: '2026-12-12T09:30:00Z',
        actor: 'Civic Ecologist',
        action: 'submitted',
        note: 'Submitted with spatial radius and seasonal visibility note.',
      },
    ],
  },
  {
    id: 'ann-de-art-1',
    siteId: 'tempelhof_berlin',
    tier: 'artistic_speculation',
    title: 'Counter-Observatory: Sensing Below the Runway Concrete',
    body: 'Satellite sensors stop at the top millimeter of tarmac. What would an observatory look like if it paired orbital imagery with acoustic soil probes and oral histories of the ground buried beneath the 1930s concrete?',
    whatViewCannotSee:
      'Subsurface soil compaction, buried hydrological pathways, and historical memory embedded in urban ground.',
    alternativeQuestion:
      'Where does "the surface" begin when a city’s ecology is layered vertically?',
    coordinates: [13.394, 52.4705],
    spatialUncertaintyMeters: 50,
    author: 'LAS Speculative Prompt (Seed Example)',
    role: 'Artist / Researcher',
    methodology: 'Speculative sensing architecture prompt',
    confidenceNote: 'Open curatorial inquiry; intentionally non-metric.',
    createdAt: '2026-12-14T16:15:00Z',
    governanceStatus: 'published',
    syncState: 'synced',
    isSeedExample: true,
    auditTrail: [
      {
        timestamp: '2026-12-14T16:15:00Z',
        actor: 'Curatorial Prompt',
        action: 'published',
        note: 'Published under Artistic & Speculative Inquiry.',
      },
    ],
  },
];
