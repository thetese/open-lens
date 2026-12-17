import { describe, expect, it } from 'vitest';
import {
  CACHED_STAC_SCENES,
  computeBlindnessSummary,
  parseStacFeatures,
} from './stacClient';

describe('STAC telemetry parser and blindness summary', () => {
  it('parses STAC features, deduplicates IDs, and sorts newest first', () => {
    const parsed = parseStacFeatures(
      [
        {
          id: 'S2A_OLD',
          collection: 'sentinel-2-l2a',
          properties: {
            datetime: '2026-12-01T08:30:00Z',
            'eo:cloud_cover': 15.24,
            platform: 'sentinel-2a',
          },
        },
        {
          id: 'S2C_NEW',
          collection: 'sentinel-2-l2a',
          properties: {
            datetime: '2026-12-17T08:30:00Z',
            'eo:cloud_cover': 98.76,
            platform: 'sentinel-2c',
          },
        },
        {
          id: 'S2C_NEW',
          collection: 'sentinel-2-l2a',
          properties: {
            datetime: '2026-12-17T08:30:00Z',
            'eo:cloud_cover': 98.76,
          },
        },
      ],
      'sentinel-2-l2a',
    );

    expect(parsed).toHaveLength(2);
    expect(parsed[0]?.id).toBe('S2C_NEW');
    expect(parsed[0]?.cloudCoverPct).toBe(98.8);
    expect(parsed[1]?.cloudCoverPct).toBe(15.2);
  });

  it('computes full window as blind gap when zero passes are clear (<20%)', () => {
    const summary = computeBlindnessSummary(CACHED_STAC_SCENES.buhanga_rwanda);
    expect(summary.sceneCount).toBe(5);
    expect(summary.usableClearCount).toBe(0);
    expect(summary.heavilyObscuredCount).toBe(5);
    expect(summary.avgCloudCoverPct).toBeGreaterThan(85);
    expect(summary.longestBlindGapDays).toBe(15);
  });

  it('computes longest clear-scene gap accurately when some passes are clear', () => {
    const summary = computeBlindnessSummary(CACHED_STAC_SCENES.kigali_nyabugogo);
    expect(summary.sceneCount).toBe(4);
    expect(summary.usableClearCount).toBe(1);
    expect(summary.longestBlindGapDays).toBe(15);
  });
});
