import { describe, expect, it } from 'vitest';
import { SEED_ANNOTATIONS } from '../data/observatoryData';
import { normalizeApiUrl, toBackendAnnotationPayload } from './backendApi';

describe('Backend API sync client helpers', () => {
  it('normalizes trailing slashes from API URLs', () => {
    expect(normalizeApiUrl('http://localhost:8000///')).toBe('http://localhost:8000');
    expect(normalizeApiUrl('  https://api.open-lens.org/ ')).toBe('https://api.open-lens.org');
  });

  it('maps observatory annotations cleanly to FastAPI batch-sync schema', () => {
    const sample = SEED_ANNOTATIONS[0];
    const payload = toBackendAnnotationPayload(sample);
    expect(payload.client_id).toBe(sample.id);
    expect(payload.site_id).toBe(sample.siteId);
    expect(payload.longitude).toBe(sample.coordinates[0]);
    expect(payload.latitude).toBe(sample.coordinates[1]);
    expect(payload.linked_stac_item_id).toBe('S2C_35MQU_20261217_0_L2A');
    expect(payload.what_view_cannot_see).toBe(sample.whatViewCannotSee);
  });
});
