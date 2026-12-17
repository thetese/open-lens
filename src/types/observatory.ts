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

export type SensorId = 'sentinel2' | 'landsat9' | 'modis' | 'field';

export type SiteId = 'buhanga_rwanda' | 'tempelhof_berlin';

export interface SensorProfile {
  id: SensorId;
  name: string;
  agency: string;
  spatialResolutionMeters: number;
  resolutionLabel: string;
  revisitCadence: string;
  spectralScope: string;
  gridCellDegrees: number;
  assumptions: string[];
  blindSpots: string[];
  sourceUrl: string;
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
  region: string;
  country: string;
  center: [number, number]; // [lng, lat]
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
  coordinates: [number, number];
  spatialUncertaintyMeters: number;
  author: string;
  role: string;
  methodology: string;
  confidenceNote: string;
}
