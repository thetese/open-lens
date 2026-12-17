import type {
  GovernanceStatus,
  ObservatoryAnnotation,
  SiteId,
} from '../types/observatory';

export interface BackendHealthResult {
  reachable: boolean;
  version?: string;
  error?: string;
}

export interface BatchSyncResponse {
  synced_count: number;
  skipped_duplicates: number;
}

export function normalizeApiUrl(raw: string): string {
  return raw.trim().replace(/\/+$/, '');
}

export function getDefaultApiUrl(): string {
  const envUrl = import.meta.env.VITE_API_URL as string | undefined;
  return envUrl ? normalizeApiUrl(envUrl) : '';
}

export function toBackendAnnotationPayload(ann: ObservatoryAnnotation) {
  return {
    client_id: ann.id,
    site_id: ann.siteId,
    tier: ann.tier,
    title: ann.title,
    body: ann.body,
    what_view_cannot_see: ann.whatViewCannotSee,
    alternative_question: ann.alternativeQuestion ?? null,
    linked_stac_item_id: ann.linkedStacItemId ?? null,
    longitude: ann.coordinates[0],
    latitude: ann.coordinates[1],
    spatial_uncertainty_m: ann.spatialUncertaintyMeters,
    author: ann.author,
    role: ann.role,
    methodology: ann.methodology,
    confidence_note: ann.confidenceNote,
  };
}

export async function pingBackendHealth(rawUrl: string): Promise<BackendHealthResult> {
  const base = normalizeApiUrl(rawUrl);
  if (!base) return { reachable: false, error: 'No API URL configured.' };

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(`${base}/health`, { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) return { reachable: false, error: `HTTP ${res.status}` };
    const data = (await res.json()) as { status?: string; version?: string };
    return {
      reachable: data.status === 'ok',
      version: data.version,
      error: data.status === 'ok' ? undefined : 'Unexpected health payload',
    };
  } catch (err) {
    return {
      reachable: false,
      error: err instanceof Error ? err.message : 'Unable to reach backend API',
    };
  }
}

export async function syncOfflineBatchToBackend(
  rawUrl: string,
  annotations: ObservatoryAnnotation[],
): Promise<BatchSyncResponse> {
  const base = normalizeApiUrl(rawUrl);
  const res = await fetch(`${base}/api/v1/annotations/batch-sync`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      annotations: annotations.map(toBackendAnnotationPayload),
    }),
  });
  if (!res.ok) {
    throw new Error(`Batch sync failed (HTTP ${res.status})`);
  }
  return (await res.json()) as BatchSyncResponse;
}

export async function fetchBackendAnnotations(
  rawUrl: string,
  siteId?: SiteId,
): Promise<ObservatoryAnnotation[]> {
  const base = normalizeApiUrl(rawUrl);
  const query = siteId ? `?site_id=${encodeURIComponent(siteId)}` : '';
  const res = await fetch(`${base}/api/v1/annotations${query}`);
  if (!res.ok) throw new Error(`Fetch annotations failed (HTTP ${res.status})`);

  const rows = (await res.json()) as Array<{
    id: string;
    site_id: SiteId;
    tier: ObservatoryAnnotation['tier'];
    title: string;
    body: string;
    what_view_cannot_see: string;
    alternative_question?: string | null;
    linked_stac_item_id?: string | null;
    longitude: number;
    latitude: number;
    spatial_uncertainty_m: number;
    author: string;
    role: string;
    methodology: string;
    confidence_note: string;
    created_at: string;
    governance_status: GovernanceStatus;
    audit_trail: ObservatoryAnnotation['auditTrail'];
  }>;

  return rows.map((r) => ({
    id: r.id,
    siteId: r.site_id,
    tier: r.tier,
    title: r.title,
    body: r.body,
    whatViewCannotSee: r.what_view_cannot_see,
    alternativeQuestion: r.alternative_question ?? undefined,
    linkedStacItemId: r.linked_stac_item_id ?? undefined,
    coordinates: [r.longitude, r.latitude],
    spatialUncertaintyMeters: r.spatial_uncertainty_m,
    author: r.author,
    role: r.role,
    methodology: r.methodology,
    confidenceNote: r.confidence_note,
    createdAt: r.created_at,
    governanceStatus: r.governance_status,
    syncState: 'synced',
    auditTrail: r.audit_trail,
  }));
}

export async function postGovernanceReviewToBackend(
  rawUrl: string,
  annotationId: string,
  decision: GovernanceStatus,
  reviewer: string,
  note: string,
): Promise<void> {
  const base = normalizeApiUrl(rawUrl);
  const res = await fetch(`${base}/api/v1/annotations/${encodeURIComponent(annotationId)}/review`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ decision, reviewer, note }),
  });
  if (!res.ok) {
    throw new Error(`Governance review sync failed (HTTP ${res.status})`);
  }
}
