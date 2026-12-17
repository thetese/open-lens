import type {
  SiteId,
  StacBlindnessSummary,
  StacCollectionId,
  StacScene,
  StacTelemetryState,
} from '../types/observatory';

export const EARTH_SEARCH_STAC_URL = 'https://earth-search.aws.element84.com/v1/search';

interface RawStacFeature {
  id?: string;
  collection?: string;
  properties?: {
    datetime?: string;
    'eo:cloud_cover'?: number;
    's2:nodata_pixel_percentage'?: number;
    'view:sun_elevation'?: number;
    platform?: string;
  };
  links?: Array<{ rel?: string; href?: string }>;
  assets?: {
    thumbnail?: { href?: string };
  };
}

/**
 * Verified December 2026 STAC snapshot used ONLY when Offline Field Mode is enabled
 * or when the browser cannot reach Element 84 Earth Search.
 */
export const CACHED_STAC_SCENES: Record<SiteId, StacScene[]> = {
  buhanga_rwanda: [
    {
      id: 'S2C_35MQU_20261217_0_L2A',
      collection: 'sentinel-2-l2a',
      platform: 'sentinel-2c',
      datetime: '2026-12-17T08:30:37Z',
      cloudCoverPct: 60.6,
      itemUrl: 'https://earth-search.aws.element84.com/v1/collections/sentinel-2-l2a/items/S2C_35MQU_20261217_0_L2A',
    },
    {
      id: 'S2B_35MQU_20261212_0_L2A',
      collection: 'sentinel-2-l2a',
      platform: 'sentinel-2b',
      datetime: '2026-12-12T08:30:39Z',
      cloudCoverPct: 98.5,
      itemUrl: 'https://earth-search.aws.element84.com/v1/collections/sentinel-2-l2a/items/S2B_35MQU_20261212_0_L2A',
    },
    {
      id: 'S2A_35MQU_20261209_0_L2A',
      collection: 'sentinel-2-l2a',
      platform: 'sentinel-2a',
      datetime: '2026-12-09T08:30:39Z',
      cloudCoverPct: 94.9,
      itemUrl: 'https://earth-search.aws.element84.com/v1/collections/sentinel-2-l2a/items/S2A_35MQU_20261209_0_L2A',
    },
    {
      id: 'S2C_35MQU_20261207_0_L2A',
      collection: 'sentinel-2-l2a',
      platform: 'sentinel-2c',
      datetime: '2026-12-07T08:30:36Z',
      cloudCoverPct: 98.4,
      itemUrl: 'https://earth-search.aws.element84.com/v1/collections/sentinel-2-l2a/items/S2C_35MQU_20261207_0_L2A',
    },
    {
      id: 'S2B_35MQU_20261202_0_L2A',
      collection: 'sentinel-2-l2a',
      platform: 'sentinel-2b',
      datetime: '2026-12-02T08:30:40Z',
      cloudCoverPct: 99.7,
      itemUrl: 'https://earth-search.aws.element84.com/v1/collections/sentinel-2-l2a/items/S2B_35MQU_20261202_0_L2A',
    },
  ],
  kigali_nyabugogo: [
    {
      id: 'S2C_35MRT_20261217_0_L2A',
      collection: 'sentinel-2-l2a',
      platform: 'sentinel-2c',
      datetime: '2026-12-17T08:30:45Z',
      cloudCoverPct: 72.1,
      itemUrl: 'https://earth-search.aws.element84.com/v1/collections/sentinel-2-l2a/items/S2C_35MRT_20261217_0_L2A',
    },
    {
      id: 'S2B_35MRT_20261212_0_L2A',
      collection: 'sentinel-2-l2a',
      platform: 'sentinel-2b',
      datetime: '2026-12-12T08:30:42Z',
      cloudCoverPct: 88.4,
      itemUrl: 'https://earth-search.aws.element84.com/v1/collections/sentinel-2-l2a/items/S2B_35MRT_20261212_0_L2A',
    },
    {
      id: 'S2A_35MRT_20261207_0_L2A',
      collection: 'sentinel-2-l2a',
      platform: 'sentinel-2a',
      datetime: '2026-12-07T08:30:41Z',
      cloudCoverPct: 41.2,
      itemUrl: 'https://earth-search.aws.element84.com/v1/collections/sentinel-2-l2a/items/S2A_35MRT_20261207_0_L2A',
    },
    {
      id: 'S2B_35MRT_20261202_0_L2A',
      collection: 'sentinel-2-l2a',
      platform: 'sentinel-2b',
      datetime: '2026-12-02T08:30:44Z',
      cloudCoverPct: 18.6,
      itemUrl: 'https://earth-search.aws.element84.com/v1/collections/sentinel-2-l2a/items/S2B_35MRT_20261202_0_L2A',
    },
  ],
  tempelhof_berlin: [
    {
      id: 'S2B_33UUU_20261216_0_L2A',
      collection: 'sentinel-2-l2a',
      platform: 'sentinel-2b',
      datetime: '2026-12-16T10:23:19Z',
      cloudCoverPct: 84.3,
      itemUrl: 'https://earth-search.aws.element84.com/v1/collections/sentinel-2-l2a/items/S2B_33UUU_20261216_0_L2A',
    },
    {
      id: 'S2C_33UUU_20261211_0_L2A',
      collection: 'sentinel-2-l2a',
      platform: 'sentinel-2c',
      datetime: '2026-12-11T10:23:21Z',
      cloudCoverPct: 33.8,
      itemUrl: 'https://earth-search.aws.element84.com/v1/collections/sentinel-2-l2a/items/S2C_33UUU_20261211_0_L2A',
    },
    {
      id: 'S2A_33UUU_20261206_0_L2A',
      collection: 'sentinel-2-l2a',
      platform: 'sentinel-2a',
      datetime: '2026-12-06T10:23:17Z',
      cloudCoverPct: 14.2,
      itemUrl: 'https://earth-search.aws.element84.com/v1/collections/sentinel-2-l2a/items/S2A_33UUU_20261206_0_L2A',
    },
  ],
};

export function parseStacFeatures(
  features: RawStacFeature[],
  fallbackCollection: StacCollectionId,
): StacScene[] {
  const seen = new Set<string>();
  const scenes: StacScene[] = [];

  for (const f of features) {
    if (!f.id || !f.properties?.datetime) continue;
    if (seen.has(f.id)) continue;
    seen.add(f.id);

    const collection =
      f.collection === 'landsat-c2-l2' || f.collection === 'sentinel-2-l2a'
        ? f.collection
        : fallbackCollection;

    const selfLink = f.links?.find((l) => l.rel === 'self')?.href;
    const rawCloud = f.properties['eo:cloud_cover'];
    const cloudCoverPct =
      typeof rawCloud === 'number' && Number.isFinite(rawCloud)
        ? Number(Math.max(0, Math.min(100, rawCloud)).toFixed(1))
        : 0;

    scenes.push({
      id: f.id,
      collection,
      platform: f.properties.platform ?? collection,
      datetime: f.properties.datetime,
      cloudCoverPct,
      nodataPct:
        typeof f.properties['s2:nodata_pixel_percentage'] === 'number'
          ? Number(f.properties['s2:nodata_pixel_percentage'].toFixed(1))
          : undefined,
      sunElevation:
        typeof f.properties['view:sun_elevation'] === 'number'
          ? Number(f.properties['view:sun_elevation'].toFixed(1))
          : undefined,
      itemUrl:
        selfLink ??
        `https://earth-search.aws.element84.com/v1/collections/${collection}/items/${f.id}`,
      thumbnailUrl: f.assets?.thumbnail?.href,
    });
  }

  return scenes.sort(
    (a, b) => new Date(b.datetime).getTime() - new Date(a.datetime).getTime(),
  );
}

/**
 * Computes summary statistics highlighting orbital blindness:
 * average cloud cover, heavily obscured scenes (>=50%), clear passes (<20%),
 * and the longest calendar-day gap without a usable (<20% cloud) overpass.
 */
export function computeBlindnessSummary(
  scenes: StacScene[],
  clearThresholdPct = 20,
): StacBlindnessSummary {
  if (scenes.length === 0) {
    return {
      sceneCount: 0,
      avgCloudCoverPct: 0,
      heavilyObscuredCount: 0,
      usableClearCount: 0,
      longestBlindGapDays: 0,
      latestPassDate: null,
    };
  }

  const sortedDesc = [...scenes].sort(
    (a, b) => new Date(b.datetime).getTime() - new Date(a.datetime).getTime(),
  );
  const totalCloud = sortedDesc.reduce((sum, s) => sum + s.cloudCoverPct, 0);
  const heavilyObscuredCount = sortedDesc.filter((s) => s.cloudCoverPct >= 50).length;
  const clearScenes = sortedDesc.filter((s) => s.cloudCoverPct < clearThresholdPct);

  const msPerDay = 86_400_000;
  const newestMs = new Date(sortedDesc[0].datetime).getTime();
  const oldestMs = new Date(sortedDesc[sortedDesc.length - 1].datetime).getTime();

  let longestBlindGapDays = 0;

  if (clearScenes.length === 0) {
    longestBlindGapDays = Math.max(1, Math.round((newestMs - oldestMs) / msPerDay));
  } else {
    // Anchor chronological timeline from oldest to newest
    const clearAsc = [...clearScenes].reverse();
    const firstClearMs = new Date(clearAsc[0].datetime).getTime();
    const lastClearMs = new Date(clearAsc[clearAsc.length - 1].datetime).getTime();

    longestBlindGapDays = Math.max(
      Math.round((firstClearMs - oldestMs) / msPerDay),
      Math.round((newestMs - lastClearMs) / msPerDay),
    );

    for (let i = 1; i < clearAsc.length; i++) {
      const prevMs = new Date(clearAsc[i - 1].datetime).getTime();
      const currMs = new Date(clearAsc[i].datetime).getTime();
      const gap = Math.round((currMs - prevMs) / msPerDay);
      if (gap > longestBlindGapDays) {
        longestBlindGapDays = gap;
      }
    }
  }

  return {
    sceneCount: sortedDesc.length,
    avgCloudCoverPct: Number((totalCloud / sortedDesc.length).toFixed(1)),
    heavilyObscuredCount,
    usableClearCount: clearScenes.length,
    longestBlindGapDays,
    latestPassDate: sortedDesc[0].datetime,
  };
}

export async function fetchSiteStacTelemetry(params: {
  siteId: SiteId;
  bbox: [number, number, number, number];
  collection: StacCollectionId;
  isOffline: boolean;
  limit?: number;
}): Promise<StacTelemetryState> {
  const { siteId, bbox, collection, isOffline, limit = 12 } = params;
  const fetchedAt = new Date().toISOString();

  if (isOffline) {
    const cached = CACHED_STAC_SCENES[siteId] ?? [];
    return {
      status: 'cached_offline',
      collection: 'sentinel-2-l2a',
      scenes: cached,
      summary: computeBlindnessSummary(cached),
      fetchedAt,
      notice: 'Offline Field Mode active — showing verified Dec 2026 STAC cache.',
    };
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8500);

    const response = await fetch(EARTH_SEARCH_STAC_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        collections: [collection],
        bbox,
        limit,
        sortby: [{ field: 'properties.datetime', direction: 'desc' }],
      }),
    });

    clearTimeout(timeout);

    if (!response.ok) {
      throw new Error(`STAC HTTP ${response.status}`);
    }

    const payload = (await response.json()) as { features?: RawStacFeature[] };
    const scenes = parseStacFeatures(payload.features ?? [], collection);

    if (scenes.length === 0) {
      throw new Error('No STAC scenes returned for bounding box');
    }

    return {
      status: 'live',
      collection,
      scenes,
      summary: computeBlindnessSummary(scenes),
      fetchedAt,
    };
  } catch {
    const cached = CACHED_STAC_SCENES[siteId] ?? [];
    return {
      status: 'cached_offline',
      collection: 'sentinel-2-l2a',
      scenes: cached,
      summary: computeBlindnessSummary(cached),
      fetchedAt,
      notice: 'Live STAC endpoint unreachable — displaying cached Dec 2026 telemetry.',
    };
  }
}
