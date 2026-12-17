export type EpistemicTier =
  | 'sensor_measurement'
  | 'scientific_interpretation'
  | 'situated_knowledge'
  | 'artistic_speculation';

export type GovernanceStatus =
  | 'published'
  | 'community_review'
  | 'contested';

export type SyncState = 'synced' | 'pending_sync';

export type SensorId = 'sentinel2' | 'sentinel1_sar' | 'landsat9' | 'modis' | 'field';

export type SiteId =
  | 'buhanga_rwanda'
  | 'kigali_nyabugogo'
  | 'tempelhof_berlin'
  | 'custom_explorer';

export type StacCollectionId = 'sentinel-2-l2a' | 'sentinel-1-grd' | 'landsat-c2-l2';

export interface SensorProfile {
  id: SensorId;
  name: string;
  agency: string;
  spatialResolutionMeters: number;
  resolutionLabel: string;
  revisitCadence: string;
  spectralScope: string;
  gridCellDegrees: number;
  stacCollection?: StacCollectionId;
  assumptions: string[];
  blindSpots: string[];
  sourceUrl: string;
}

export interface StacScene {
  id: string;
  collection: StacCollectionId;
  platform: string;
  datetime: string;
  cloudCoverPct: number;
  nodataPct?: number;
  sunElevation?: number;
  sarMode?: string;
  sarPolarizations?: string[];
  itemUrl: string;
  thumbnailUrl?: string;
  geometry?: GeoJSON.Polygon | GeoJSON.MultiPolygon;
}

export interface StacBlindnessSummary {
  sceneCount: number;
  avgCloudCoverPct: number;
  heavilyObscuredCount: number;
  usableClearCount: number;
  longestBlindGapDays: number;
  latestPassDate: string | null;
}

export interface SarComparisonSummary {
  status: 'loading' | 'live' | 'cached_offline';
  sceneCount: number;
  latestPassDate: string | null;
  medianRevisitDays: number | null;
  polarizations: string[];
  instrumentMode: string;
}

export interface StacTelemetryState {
  status: 'loading' | 'live' | 'cached_offline';
  collection: StacCollectionId;
  scenes: StacScene[];
  summary: StacBlindnessSummary;
  fetchedAt: string;
  notice?: string;
}

export interface AbsenceZone {
  id: string;
  siteId: SiteId;
  label: string;
  cause: string;
  missingPixelsPct: number;
  seasonWindow: string;
  coordinates: [number, number][][];
}

export interface UncertaintyZone {
  id: string;
  siteId: SiteId;
  label: string;
  modelA: string;
  modelB: string;
  confidencePct: number;
  marginPct: number;
  disagreementSummary: string;
  coordinates: [number, number][][];
}

export interface ObservatorySite {
  id: SiteId;
  name: string;
  shortLabel: string;
  region: string;
  country: string;
  center: [number, number]; // [lng, lat]
  bbox: [number, number, number, number]; // [minLng, minLat, maxLng, maxLat]
  zoom: number;
  elevationMeters: number;
  wetSeasonCloudMaskPct: number;
  overview: string;
  coreTension: string;
  absenceZones: AbsenceZone[];
  uncertaintyZones: UncertaintyZone[];
}

export interface AuditEntry {
  timestamp: string;
  actor: string;
  action: string;
  note: string;
}

export interface ObservatoryAnnotation {
  id: string;
  siteId: SiteId;
  tier: EpistemicTier;
  title: string;
  body: string;
  whatViewCannotSee: string;
  alternativeQuestion?: string;
  linkedStacItemId?: string;
  coordinates: [number, number]; // [lng, lat]
  spatialUncertaintyMeters: number;
  author: string;
  role: string;
  methodology: string;
  confidenceNote: string;
  createdAt: string;
  governanceStatus: GovernanceStatus;
  syncState: SyncState;
  isSeedExample?: boolean;
  auditTrail: AuditEntry[];
}

export interface NewAnnotationInput {
  siteId: SiteId;
  tier: EpistemicTier;
  title: string;
  body: string;
  whatViewCannotSee: string;
  alternativeQuestion?: string;
  linkedStacItemId?: string;
  coordinates: [number, number];
  spatialUncertaintyMeters: number;
  author: string;
  role: string;
  methodology: string;
  confidenceNote: string;
}
