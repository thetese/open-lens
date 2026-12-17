import { describe, expect, it } from 'vitest';
import {
  CACHED_STAC_SCENES,
  buildCustomBbox,
  computeBlindnessSummary,
  computeSarComparisonSummary,
  parseStacFeatures,
} from './stacClient';

describe('STAC telemetry parser, SAR comparison, and blindness summary', () => {
  it('parses STAC features, preserves geometry & HTTPS thumbnails, and rejects s3:// thumbnails', () => {
    const parsed = parseStacFeatures(
      [
        {
          id: 'S2C_NEW',
          collection: 'sentinel-2-l2a',
          geometry: {
            type: 'Polygon',
            coordinates: [
              [
                [29.5, -1.6],
                [29.7, -1.6],
                [29.7, -1.4],
                [29.5, -1.4],
                [29.5, -1.6],
              ],
            ],
          },
          properties: {
            datetime: '2026-12-17T08:30:00Z',
            'eo:cloud_cover': 98.76,
            platform: 'sentinel-2c',
          },
          assets: {
            thumbnail: { href: 'https://example.org/preview.jpg' },
          },
        },
        {
          id: 'S1C_RADAR',
          collection: 'sentinel-1-grd',
          properties: {
            datetime: '2026-12-16T03:44:00Z',
            'sar:instrument_mode': 'IW',
            'sar:polarizations': ['VV', 'VH'],
            platform: 'sentinel-1c',
          },
          assets: {
            thumbnail: { href: 's3://sentinel-s1-l1c/preview.png' },
          },
        },
      ],
      'sentinel-2-l2a',
    );

    expect(parsed).toHaveLength(2);
    expect(parsed[0]?.id).toBe('S2C_NEW');
    expect(parsed[0]?.geometry?.type).toBe('Polygon');
    expect(parsed[0]?.thumbnailUrl).toBe('https://example.org/preview.jpg');
    expect(parsed[1]?.id).toBe('S1C_RADAR');
    expect(parsed[1]?.thumbnailUrl).toBeUndefined();
    expect(parsed[1]?.sarPolarizations).toEqual(['VV', 'VH']);
  });

  it('computes full window as blind gap when zero passes are clear (<20%)', () => {
    const summary = computeBlindnessSummary(CACHED_STAC_SCENES.buhanga_rwanda);
    expect(summary.sceneCount).toBe(5);
    expect(summary.usableClearCount).toBe(0);
    expect(summary.heavilyObscuredCount).toBe(5);
    expect(summary.avgCloudCoverPct).toBeGreaterThan(85);
    expect(summary.longestBlindGapDays).toBe(15);
  });

  it('computes SAR comparison median revisit cadence and clamped custom bounding boxes', () => {
    const sar = computeSarComparisonSummary(
      [
        {
          id: 'S1_1',
          collection: 'sentinel-1-grd',
          platform: 'sentinel-1c',
          datetime: '2026-12-10T03:44:00Z',
          cloudCoverPct: 0,
          sarMode: 'IW',
          sarPolarizations: ['VV', 'VH'],
          itemUrl: 'https://example.org/1',
        },
        {
          id: 'S1_2',
          collection: 'sentinel-1-grd',
          platform: 'sentinel-1c',
          datetime: '2026-12-14T16:20:00Z',
          cloudCoverPct: 0,
          sarMode: 'IW',
          sarPolarizations: ['VV', 'VH'],
          itemUrl: 'https://example.org/2',
        },
        {
          id: 'S1_3',
          collection: 'sentinel-1-grd',
          platform: 'sentinel-1c',
          datetime: '2026-12-16T03:44:00Z',
          cloudCoverPct: 0,
          sarMode: 'IW',
          sarPolarizations: ['VV', 'VH'],
          itemUrl: 'https://example.org/3',
        },
      ],
      'live',
    );

    expect(sar.sceneCount).toBe(3);
    expect(sar.medianRevisitDays).toBeGreaterThan(1);
    expect(sar.polarizations).toEqual(['VV', 'VH']);

    const bbox = buildCustomBbox(29.256, -1.703, 0.035);
    expect(bbox).toEqual([29.221, -1.738, 29.291, -1.668]);
  });
});
