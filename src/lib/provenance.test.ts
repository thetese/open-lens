import { describe, expect, it } from 'vitest';
import { OBSERVATORY_SITES, SEED_ANNOTATIONS, SENSOR_PROFILES } from '../data/observatoryData';
import { CACHED_STAC_SCENES, computeBlindnessSummary } from './stacClient';
import {
  EPISTEMIC_STAC_EXTENSION_URI,
  applyGovernanceReview,
  buildSensorGridGeoJSON,
  createAnnotationRecord,
  estimatePlotsCollapsedPerPixel,
  exportAnnotationsToGeoJSON,
  exportEpistemicStacBundle,
  flushOfflineQueue,
  validateAnnotationInput,
} from './provenance';

describe('Open Lens provenance and sensing utilities', () => {
  it('rejects incomplete provenance submissions', () => {
    const res = validateAnnotationInput({
      siteId: 'buhanga_rwanda',
      tier: 'situated_knowledge',
      title: 'Hi',
      body: 'Short',
      whatViewCannotSee: '',
      coordinates: [29.62, -1.5],
      spatialUncertaintyMeters: -5,
      author: '',
      role: '',
      methodology: '',
      confidenceNote: '',
    });
    expect(res.valid).toBe(false);
    expect(res.errors.length).toBeGreaterThanOrEqual(5);
  });

  it('queues offline observations and records audit transitions when flushed', () => {
    const rec = createAnnotationRecord(
      {
        siteId: 'buhanga_rwanda',
        tier: 'situated_knowledge',
        title: 'Terrace intercropping observation',
        body: 'Farmers combine climbing beans, potatoes, and boundary trees inside one 10m pixel.',
        whatViewCannotSee: 'Sub-pixel crop diversity and soil tenure.',
        linkedStacItemId: 'S2C_35MQU_20261217_0_L2A',
        coordinates: [29.63, -1.505],
        spatialUncertaintyMeters: 12,
        author: 'Musanze Cooperative Member',
        role: 'Local Farmer',
        methodology: 'Direct field walk',
        confidenceNote: 'Observed on-site during wet season.',
      },
      { isOffline: true, now: '2026-12-17T01:00:00Z' },
    );

    expect(rec.syncState).toBe('pending_sync');
    expect(rec.governanceStatus).toBe('community_review');
    expect(rec.linkedStacItemId).toBe('S2C_35MQU_20261217_0_L2A');
    expect(rec.auditTrail[0]?.action).toBe('queued_offline');

    const { updated, syncedCount } = flushOfflineQueue([rec], '2026-12-17T01:15:00Z');
    expect(syncedCount).toBe(1);
    expect(updated[0]?.syncState).toBe('synced');
    expect(updated[0]?.auditTrail).toHaveLength(2);
  });

  it('appends governance deliberation notes without mutating prior audit history', () => {
    const original = SEED_ANNOTATIONS[2];
    const reviewed = applyGovernanceReview(
      original,
      'published',
      'LAS Community Steward',
      'Confirmed local stewardship context and provenance metadata.',
      '2026-12-17T02:00:00Z',
    );
    expect(reviewed.governanceStatus).toBe('published');
    expect(reviewed.auditTrail.length).toBe(original.auditTrail.length + 1);
    expect(original.governanceStatus).toBe('community_review');
  });

  it('builds a valid GeoJSON grid and estimates collapsed micro-plots per pixel', () => {
    const grid = buildSensorGridGeoJSON(OBSERVATORY_SITES[0], SENSOR_PROFILES[2], 3);
    expect(grid.type).toBe('FeatureCollection');
    expect(grid.features).toHaveLength(36);
    expect(estimatePlotsCollapsedPerPixel(250, 15)).toBeCloseTo(277.78, 1);
    expect(estimatePlotsCollapsedPerPixel(10, 15)).toBeCloseTo(0.44, 2);
  });

  it('exports annotations as valid RFC 7946 GeoJSON with epistemic provenance', () => {
    const fc = exportAnnotationsToGeoJSON(SEED_ANNOTATIONS);
    expect(fc.type).toBe('FeatureCollection');
    expect(fc.features).toHaveLength(SEED_ANNOTATIONS.length);
    expect(fc.features[0]?.properties?.epistemicTier).toBe('sensor_measurement');
    expect(fc.features[0]?.properties?.whatViewCannotSee).toBeTruthy();
  });

  it('exports a STAC-compatible epistemic provenance extension bundle', () => {
    const site = OBSERVATORY_SITES[0];
    const siteAnns = SEED_ANNOTATIONS.filter((a) => a.siteId === site.id);
    const summary = computeBlindnessSummary(CACHED_STAC_SCENES.buhanga_rwanda);

    const bundle = exportEpistemicStacBundle({
      site,
      annotations: siteAnns,
      stacSummary: summary,
      exportedAt: '2026-12-17T19:00:00Z',
    });

    expect(bundle.stac_version).toBe('1.0.0');
    expect(bundle.stac_extensions).toContain(EPISTEMIC_STAC_EXTENSION_URI);
    expect(bundle.observatory_absence_summary?.longestBlindGapDays).toBe(15);
    expect(bundle.features).toHaveLength(siteAnns.length);
    expect(bundle.features[0]?.properties['epistemic:tier']).toBe('sensor_measurement');
    expect(bundle.features[0]?.properties['epistemic:linked_stac_item_id']).toBe(
      'S2C_35MQU_20261217_0_L2A',
    );
  });
});
