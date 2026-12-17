import type {
  GovernanceStatus,
  NewAnnotationInput,
  ObservatoryAnnotation,
  ObservatorySite,
  SensorProfile,
  StacBlindnessSummary,
} from '../types/observatory';

export const EPISTEMIC_STAC_EXTENSION_URI =
  'https://thetese.github.io/open-lens/schemas/epistemic-provenance/v0.2.json';

export interface ValidationResult {
  valid: boolean;
  errors: string[];
}

export function validateAnnotationInput(input: NewAnnotationInput): ValidationResult {
  const errors: string[] = [];

  if (!input.title.trim() || input.title.trim().length < 4) {
    errors.push('Title must be at least 4 characters.');
  }
  if (!input.body.trim() || input.body.trim().length < 15) {
    errors.push('Observation body must be at least 15 characters.');
  }
  if (!input.whatViewCannotSee.trim() || input.whatViewCannotSee.trim().length < 8) {
    errors.push('Please state what this vantage point or sensor cannot see.');
  }
  if (!input.author.trim()) {
    errors.push('Author or source attribution is required for provenance.');
  }
  if (!input.methodology.trim()) {
    errors.push('Methodology or lived basis is required to separate epistemic tiers.');
  }
  const [lng, lat] = input.coordinates;
  if (!Number.isFinite(lng) || lng < -180 || lng > 180) {
    errors.push('Longitude must be between -180 and 180.');
  }
  if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
    errors.push('Latitude must be between -90 and 90.');
  }
  if (!Number.isFinite(input.spatialUncertaintyMeters) || input.spatialUncertaintyMeters < 0) {
    errors.push('Spatial uncertainty must be a non-negative number in meters.');
  }

  return { valid: errors.length === 0, errors };
}

export function createAnnotationRecord(
  input: NewAnnotationInput,
  options: { isOffline: boolean; now?: string },
): ObservatoryAnnotation {
  const timestamp = options.now ?? new Date().toISOString();
  const initialStatus: GovernanceStatus =
    input.tier === 'artistic_speculation' ? 'contested' : 'community_review';

  return {
    id: `ann-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    siteId: input.siteId,
    tier: input.tier,
    title: input.title.trim(),
    body: input.body.trim(),
    whatViewCannotSee: input.whatViewCannotSee.trim(),
    alternativeQuestion: input.alternativeQuestion?.trim() || undefined,
    linkedStacItemId: input.linkedStacItemId?.trim() || undefined,
    coordinates: input.coordinates,
    spatialUncertaintyMeters: input.spatialUncertaintyMeters,
    author: input.author.trim(),
    role: input.role.trim() || 'Community Contributor',
    methodology: input.methodology.trim(),
    confidenceNote: input.confidenceNote.trim() || 'Contributor-declared provenance.',
    createdAt: timestamp,
    governanceStatus: initialStatus,
    syncState: options.isOffline ? 'pending_sync' : 'synced',
    auditTrail: [
      {
        timestamp,
        actor: input.author.trim(),
        action: options.isOffline ? 'queued_offline' : 'submitted',
        note: options.isOffline
          ? 'Saved to local offline queue pending connectivity.'
          : input.linkedStacItemId
            ? `Submitted under ${input.tier} linked to STAC item ${input.linkedStacItemId}.`
            : `Submitted under ${input.tier} into ${initialStatus}.`,
      },
    ],
  };
}

export function applyGovernanceReview(
  annotation: ObservatoryAnnotation,
  decision: GovernanceStatus,
  reviewer: string,
  note: string,
  now = new Date().toISOString(),
): ObservatoryAnnotation {
  return {
    ...annotation,
    governanceStatus: decision,
    auditTrail: [
      ...annotation.auditTrail,
      {
        timestamp: now,
        actor: reviewer.trim() || 'Community Reviewer',
        action: `status:${decision}`,
        note: note.trim() || `Updated governance status to ${decision}.`,
      },
    ],
  };
}

export function flushOfflineQueue(
  annotations: ObservatoryAnnotation[],
  now = new Date().toISOString(),
): { updated: ObservatoryAnnotation[]; syncedCount: number } {
  let syncedCount = 0;
  const updated = annotations.map((ann) => {
    if (ann.syncState !== 'pending_sync') {
      return ann;
    }
    syncedCount += 1;
    return {
      ...ann,
      syncState: 'synced' as const,
      auditTrail: [
        ...ann.auditTrail,
        {
          timestamp: now,
          actor: 'Offline Sync Engine',
          action: 'synced',
          note: 'Flushed queued local observation after connectivity resumed.',
        },
      ],
    };
  });
  return { updated, syncedCount };
}

export function buildSensorGridGeoJSON(
  site: ObservatorySite,
  sensor: SensorProfile,
  gridHalfCount = 5,
): GeoJSON.FeatureCollection<GeoJSON.Polygon> {
  const [centerLng, centerLat] = site.center;
  const step = sensor.gridCellDegrees;
  const features: GeoJSON.Feature<GeoJSON.Polygon>[] = [];

  for (let gx = -gridHalfCount; gx < gridHalfCount; gx++) {
    for (let gy = -gridHalfCount; gy < gridHalfCount; gy++) {
      const minLng = centerLng + gx * step;
      const maxLng = minLng + step;
      const minLat = centerLat + gy * step;
      const maxLat = minLat + step;

      features.push({
        type: 'Feature',
        properties: {
          sensorId: sensor.id,
          resolutionMeters: sensor.spatialResolutionMeters,
          cellId: `${gx}_${gy}`,
        },
        geometry: {
          type: 'Polygon',
          coordinates: [
            [
              [minLng, minLat],
              [maxLng, minLat],
              [maxLng, maxLat],
              [minLng, maxLat],
              [minLng, minLat],
            ],
          ],
        },
      });
    }
  }

  return {
    type: 'FeatureCollection',
    features,
  };
}

export function estimatePlotsCollapsedPerPixel(
  resolutionMeters: number,
  referencePlotSideMeters = 15,
): number {
  if (resolutionMeters <= 0 || referencePlotSideMeters <= 0) return 0;
  const pixelArea = resolutionMeters * resolutionMeters;
  const plotArea = referencePlotSideMeters * referencePlotSideMeters;
  return Number((pixelArea / plotArea).toFixed(2));
}

export function exportAnnotationsToGeoJSON(
  annotations: ObservatoryAnnotation[],
): GeoJSON.FeatureCollection<GeoJSON.Point> {
  return {
    type: 'FeatureCollection',
    features: annotations.map((ann) => ({
      type: 'Feature',
      id: ann.id,
      geometry: {
        type: 'Point',
        coordinates: ann.coordinates,
      },
      properties: {
        siteId: ann.siteId,
        epistemicTier: ann.tier,
        title: ann.title,
        body: ann.body,
        whatViewCannotSee: ann.whatViewCannotSee,
        alternativeQuestion: ann.alternativeQuestion ?? null,
        linkedStacItemId: ann.linkedStacItemId ?? null,
        spatialUncertaintyMeters: ann.spatialUncertaintyMeters,
        author: ann.author,
        role: ann.role,
        methodology: ann.methodology,
        confidenceNote: ann.confidenceNote,
        governanceStatus: ann.governanceStatus,
        syncState: ann.syncState,
        createdAt: ann.createdAt,
        auditTrailCount: ann.auditTrail.length,
      },
    })),
  };
}

/**
 * Exports a draft STAC-compatible FeatureCollection implementing the
 * Open Lens Epistemic Provenance Extension (`epistemic:*` fields).
 */
export function exportEpistemicStacBundle(params: {
  site: ObservatorySite;
  annotations: ObservatoryAnnotation[];
  stacSummary?: StacBlindnessSummary;
  exportedAt?: string;
}) {
  const { site, annotations, stacSummary, exportedAt = new Date().toISOString() } = params;

  return {
    type: 'FeatureCollection',
    stac_version: '1.0.0',
    stac_extensions: [EPISTEMIC_STAC_EXTENSION_URI],
    id: `open-lens-${site.id}`,
    title: `Open Lens Epistemic Provenance Bundle — ${site.name}`,
    exported_at: exportedAt,
    bbox: site.bbox,
    observatory_absence_summary: stacSummary ?? null,
    features: annotations.map((ann) => ({
      type: 'Feature',
      stac_version: '1.0.0',
      stac_extensions: [EPISTEMIC_STAC_EXTENSION_URI],
      id: ann.id,
      geometry: {
        type: 'Point',
        coordinates: ann.coordinates,
      },
      properties: {
        datetime: ann.createdAt,
        title: ann.title,
        description: ann.body,
        'epistemic:tier': ann.tier,
        'epistemic:what_view_cannot_see': ann.whatViewCannotSee,
        'epistemic:alternative_question': ann.alternativeQuestion ?? null,
        'epistemic:spatial_uncertainty_m': ann.spatialUncertaintyMeters,
        'epistemic:methodology': ann.methodology,
        'epistemic:confidence_note': ann.confidenceNote,
        'epistemic:contributor': ann.author,
        'epistemic:role': ann.role,
        'epistemic:governance_status': ann.governanceStatus,
        'epistemic:sync_state': ann.syncState,
        'epistemic:linked_stac_item_id': ann.linkedStacItemId ?? null,
        'epistemic:audit_trail': ann.auditTrail,
      },
    })),
  };
}
