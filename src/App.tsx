import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CloudOff,
  Compass,
  Database,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileJson2,
  Globe2,
  Grid,
  MapPin,
  Plus,
  RefreshCw,
  ShieldCheck,
  Wifi,
  WifiOff,
} from 'lucide-react';
import {
  EPISTEMIC_META,
  OBSERVATORY_SITES,
  SEED_ANNOTATIONS,
  SENSOR_PROFILES,
} from './data/observatoryData';
import {
  applyGovernanceReview,
  createAnnotationRecord,
  exportAnnotationsToGeoJSON,
  exportEpistemicStacBundle,
  flushOfflineQueue,
} from './lib/provenance';
import {
  CACHED_STAC_SCENES,
  computeBlindnessSummary,
  fetchSarComparison,
  fetchSiteStacTelemetry,
} from './lib/stacClient';
import { ObservatoryMap } from './components/ObservatoryMap';
import { AnnotationModal } from './components/AnnotationModal';
import { GovernanceDrawer } from './components/GovernanceDrawer';
import { StacTimelinePanel } from './components/StacTimelinePanel';
import { LocationExplorerModal } from './components/LocationExplorerModal';
import { BackendSyncModal } from './components/BackendSyncModal';
import {
  getDefaultApiUrl,
  postGovernanceReviewToBackend,
  syncOfflineBatchToBackend,
} from './lib/backendApi';
import type {
  EpistemicTier,
  GovernanceStatus,
  NewAnnotationInput,
  ObservatoryAnnotation,
  ObservatorySite,
  SarComparisonSummary,
  SensorId,
  SiteId,
  StacScene,
  StacTelemetryState,
} from './types/observatory';

const STORAGE_KEY = 'open-lens-annotations-v3';

const ALL_TIERS: EpistemicTier[] = [
  'sensor_measurement',
  'scientific_interpretation',
  'situated_knowledge',
  'artistic_speculation',
];

function loadInitialAnnotations(): ObservatoryAnnotation[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return SEED_ANNOTATIONS;
    const parsed = JSON.parse(raw) as ObservatoryAnnotation[];
    if (Array.isArray(parsed) && parsed.length > 0) return parsed;
  } catch {
    // Fall back to curated seed annotations
  }
  return SEED_ANNOTATIONS;
}

export function App() {
  const [siteId, setSiteId] = useState<SiteId>('buhanga_rwanda');
  const [customSite, setCustomSite] = useState<ObservatorySite | null>(null);
  const [showExplorerModal, setShowExplorerModal] = useState(false);
  const [showBackendModal, setShowBackendModal] = useState(false);
  const [apiUrl, setApiUrl] = useState<string>(() => {
    try {
      return localStorage.getItem('open-lens-api-url') ?? getDefaultApiUrl();
    } catch {
      return getDefaultApiUrl();
    }
  });
  const [backendConnected, setBackendConnected] = useState(false);
  const [backendVersion, setBackendVersion] = useState<string | undefined>(undefined);

  const [sensorId, setSensorId] = useState<SensorId>('sentinel2');
  const [annotations, setAnnotations] = useState<ObservatoryAnnotation[]>(loadInitialAnnotations);
  const [activeTiers, setActiveTiers] = useState<Record<EpistemicTier, boolean>>({
    sensor_measurement: true,
    scientific_interpretation: true,
    situated_knowledge: true,
    artistic_speculation: true,
  });

  const [showSensorGrid, setShowSensorGrid] = useState(true);
  const [showAbsenceLayer, setShowAbsenceLayer] = useState(true);
  const [showUncertaintyLayer, setShowUncertaintyLayer] = useState(true);

  const [isOffline, setIsOffline] = useState(false);
  const [isPlacingPin, setIsPlacingPin] = useState(false);
  const [draftCoords, setDraftCoords] = useState<[number, number] | null>(null);
  const [linkedStacScene, setLinkedStacScene] = useState<StacScene | null>(null);
  const [selectedStacScene, setSelectedStacScene] = useState<StacScene | null>(null);
  const [showGovernance, setShowGovernance] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(SEED_ANNOTATIONS[0]?.id ?? null);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);

  const activeSite = useMemo(() => {
    if (siteId === 'custom_explorer' && customSite) return customSite;
    return OBSERVATORY_SITES.find((s) => s.id === siteId) ?? OBSERVATORY_SITES[0];
  }, [siteId, customSite]);

  const activeSensor = useMemo(
    () => SENSOR_PROFILES.find((s) => s.id === sensorId) ?? SENSOR_PROFILES[0],
    [sensorId],
  );

  const activeStacCollection = activeSensor.stacCollection ?? 'sentinel-2-l2a';

  const [stacTelemetry, setStacTelemetry] = useState<StacTelemetryState>(() => ({
    status: 'loading',
    collection: 'sentinel-2-l2a',
    scenes: CACHED_STAC_SCENES.buhanga_rwanda,
    summary: computeBlindnessSummary(CACHED_STAC_SCENES.buhanga_rwanda),
    fetchedAt: new Date().toISOString(),
  }));

  const [sarComparison, setSarComparison] = useState<SarComparisonSummary>({
    status: 'loading',
    sceneCount: 0,
    latestPassDate: null,
    medianRevisitDays: null,
    polarizations: ['VV', 'VH'],
    instrumentMode: 'IW',
  });

  const refreshStac = useCallback(async () => {
    setStacTelemetry((prev) => ({ ...prev, status: 'loading', collection: activeStacCollection }));
    setSarComparison((prev) => ({ ...prev, status: 'loading' }));

    const [nextStac, nextSar] = await Promise.all([
      fetchSiteStacTelemetry({
        siteId: activeSite.id,
        bbox: activeSite.bbox,
        collection: activeStacCollection,
        isOffline,
        limit: 12,
      }),
      fetchSarComparison({
        bbox: activeSite.bbox,
        isOffline,
        limit: 8,
      }),
    ]);

    setStacTelemetry(nextStac);
    setSelectedStacScene(nextStac.scenes[0] ?? null);
    setSarComparison(nextSar);
  }, [activeSite.id, activeSite.bbox, activeStacCollection, isOffline]);

  useEffect(() => {
    void refreshStac();
  }, [refreshStac]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(annotations));
    } catch {
      // Ignore storage quota issues in private browsing
    }
  }, [annotations]);

  const siteAnnotations = useMemo(
    () => annotations.filter((a) => a.siteId === siteId),
    [annotations, siteId],
  );

  const visibleAnnotations = useMemo(
    () => siteAnnotations.filter((a) => activeTiers[a.tier]),
    [siteAnnotations, activeTiers],
  );

  const selectedAnnotation = useMemo(
    () =>
      visibleAnnotations.find((a) => a.id === selectedId) ??
      visibleAnnotations[0] ??
      null,
    [visibleAnnotations, selectedId],
  );

  const pendingSyncCount = useMemo(
    () => annotations.filter((a) => a.syncState === 'pending_sync').length,
    [annotations],
  );

  const reviewQueueCount = useMemo(
    () => siteAnnotations.filter((a) => a.governanceStatus !== 'published').length,
    [siteAnnotations],
  );

  const handleSwitchSite = (nextSite: SiteId) => {
    setSiteId(nextSite);
    setIsPlacingPin(false);
    setLinkedStacScene(null);
    const first = annotations.find((a) => a.siteId === nextSite);
    setSelectedId(first?.id ?? null);
  };

  const handleSelectCustomSite = (site: ObservatorySite) => {
    setCustomSite(site);
    setSiteId('custom_explorer');
    setShowExplorerModal(false);
    setIsPlacingPin(false);
    setLinkedStacScene(null);
    setSelectedId(null);
    setStatusBanner(
      `Exploring ${site.name} (${site.center[1].toFixed(3)}°, ${site.center[0].toFixed(3)}°) — querying live Sentinel-2 + Sentinel-1 SAR STAC.`,
    );
  };

  const toggleTier = (tier: EpistemicTier) => {
    setActiveTiers((prev) => ({ ...prev, [tier]: !prev[tier] }));
  };

  const handleAddAnnotation = (input: NewAnnotationInput) => {
    const rec = createAnnotationRecord(input, { isOffline });
    setAnnotations((prev) => [rec, ...prev]);
    setSelectedId(rec.id);
    setDraftCoords(null);
    setLinkedStacScene(null);
    setIsPlacingPin(false);

    if (!isOffline && backendConnected && apiUrl) {
      void syncOfflineBatchToBackend(apiUrl, [rec])
        .then(() => {
          setStatusBanner('Synced contribution to self-hosted FastAPI + PostGIS observatory.');
        })
        .catch(() => {
          setStatusBanner('Saved locally (backend sync unreachable; queued in browser).');
        });
    } else {
      setStatusBanner(
        isOffline
          ? 'Saved locally to Offline Sync Queue with provenance audit log.'
          : 'Contribution added to Community Review Queue.',
      );
    }
  };

  const handleGovernanceReview = (
    id: string,
    status: GovernanceStatus,
    reviewer: string,
    note: string,
  ) => {
    setAnnotations((prev) =>
      prev.map((a) => (a.id === id ? applyGovernanceReview(a, status, reviewer, note) : a)),
    );
    if (backendConnected && apiUrl) {
      void postGovernanceReviewToBackend(apiUrl, id, status, reviewer, note).catch(() => {
        // Keep local audit entry even if remote server rejects seed IDs
      });
    }
    setStatusBanner(`Governance audit logged (${status.replace('_', ' ')}).`);
  };

  const handleSyncOfflineQueue = async () => {
    if (isOffline) {
      setIsOffline(false);
    }
    const pending = annotations.filter((a) => a.syncState === 'pending_sync');
    if (backendConnected && apiUrl && pending.length > 0) {
      try {
        const res = await syncOfflineBatchToBackend(apiUrl, pending);
        const { updated } = flushOfflineQueue(annotations);
        setAnnotations(updated);
        setStatusBanner(
          `Batch-synced ${res.synced_count} offline observation(s) to FastAPI (${res.skipped_duplicates} deduplicated).`,
        );
        return;
      } catch {
        setStatusBanner('Backend unreachable — flushed local offline queue in browser only.');
      }
    }

    const { updated, syncedCount } = flushOfflineQueue(annotations);
    setAnnotations(updated);
    setStatusBanner(
      syncedCount > 0
        ? `Synced ${syncedCount} offline observation${syncedCount === 1 ? '' : 's'} to the observatory.`
        : 'No pending offline observations to sync.',
    );
  };

  const triggerDownload = (filename: string, mime: string, data: unknown) => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportGeoJSON = () => {
    const fc = exportAnnotationsToGeoJSON(visibleAnnotations);
    triggerDownload(`open-lens-${siteId}.geojson`, 'application/geo+json', fc);
    setStatusBanner(
      `Exported ${visibleAnnotations.length} provenance-tagged features as RFC 7946 GeoJSON.`,
    );
  };

  const handleExportStacBundle = () => {
    const bundle = exportEpistemicStacBundle({
      site: activeSite,
      annotations: visibleAnnotations,
      stacSummary: stacTelemetry.summary,
    });
    triggerDownload(`open-lens-${siteId}-stac-epistemic.json`, 'application/json', bundle);
    setStatusBanner(
      `Exported STAC Epistemic Provenance bundle (${visibleAnnotations.length} features + live cloud-blindness summary).`,
    );
  };

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[#0B0F14] text-[#F1EFEA]">
      {/* Top Observatory Instrument Header */}
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-[#0E141D] px-4 py-2.5">
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-sky-400/40 bg-sky-500/15">
            <Compass className="h-4 w-4 text-sky-300" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-sm font-semibold tracking-tight text-[#F1EFEA]">
                OPEN LENS
              </h1>
              <span className="rounded border border-sky-400/40 bg-sky-500/15 px-1.5 py-0.5 font-mono text-[10px] text-sky-200">
                v0.4 · COMPARE + SYNC
              </span>
            </div>
            <p className="text-[11px] text-slate-400">
              Participatory Planetary Observatory · Scale, Absence & Epistemic Provenance
            </p>
          </div>
        </div>

        {/* Site Switcher + Any-Location Explorer */}
        <div className="flex flex-wrap items-center gap-1 rounded-lg border border-slate-800 bg-[#0B0F14] p-1">
          {OBSERVATORY_SITES.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => handleSwitchSite(s.id)}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${
                s.id === siteId
                  ? 'bg-slate-800 text-[#F1EFEA] shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {s.shortLabel}
            </button>
          ))}
          {customSite && (
            <button
              type="button"
              onClick={() => handleSwitchSite('custom_explorer')}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${
                siteId === 'custom_explorer'
                  ? 'bg-purple-500/25 text-purple-100 border border-purple-400/40'
                  : 'text-purple-300 hover:text-purple-100'
              }`}
            >
              {customSite.shortLabel}
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowExplorerModal(true)}
            className="inline-flex items-center gap-1 rounded-md border border-slate-700/80 px-2 py-1 text-xs font-medium text-sky-300 hover:border-sky-400/60 hover:bg-sky-500/10"
            title="Query live STAC telemetry for any coordinate on Earth"
          >
            <Globe2 className="h-3.5 w-3.5" />
            Any Coords
          </button>
        </div>

        {/* Utility Actions */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowBackendModal(true)}
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
              backendConnected
                ? 'border-emerald-400/60 bg-emerald-500/15 text-emerald-200'
                : 'border-slate-700 bg-[#0B0F14] text-slate-300 hover:border-slate-500'
            }`}
            title="Configure optional self-hosted FastAPI + PostGIS sync"
          >
            <Database className="h-3.5 w-3.5" />
            {backendConnected ? 'API Live' : 'API'}
          </button>

          <button
            type="button"
            onClick={() => setIsOffline((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
              isOffline
                ? 'border-amber-400/60 bg-amber-500/20 text-amber-200'
                : 'border-slate-700 bg-[#0B0F14] text-slate-300 hover:border-slate-600'
            }`}
            title="Toggle simulated offline field collection mode"
          >
            {isOffline ? (
              <WifiOff className="h-3.5 w-3.5" />
            ) : (
              <Wifi className="h-3.5 w-3.5 text-emerald-400" />
            )}
            {isOffline ? 'Offline' : 'Online'}
          </button>

          {pendingSyncCount > 0 && (
            <button
              type="button"
              onClick={handleSyncOfflineQueue}
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/50 bg-amber-500/15 px-2.5 py-1.5 text-xs font-medium text-amber-200 hover:bg-amber-500/25"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Sync ({pendingSyncCount})
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowGovernance(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#0B0F14] px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:border-emerald-400/50"
          >
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
            Governance
            {reviewQueueCount > 0 && (
              <span className="rounded-full bg-emerald-500/25 px-1.5 py-0.2 font-mono text-[10px] text-emerald-200">
                {reviewQueueCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={handleExportGeoJSON}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-[#0B0F14] px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:border-slate-500"
            title="Download visible annotations as RFC 7946 GeoJSON"
          >
            <Download className="h-3.5 w-3.5" />
            GeoJSON
          </button>

          <button
            type="button"
            onClick={handleExportStacBundle}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-[#0B0F14] px-2.5 py-1.5 text-xs font-medium text-sky-300 hover:border-sky-400/50"
            title="Download draft STAC Epistemic Provenance JSON bundle"
          >
            <FileJson2 className="h-3.5 w-3.5" />
            STAC
          </button>

          <button
            type="button"
            onClick={() => {
              setLinkedStacScene(null);
              setIsPlacingPin((v) => !v);
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              isPlacingPin
                ? 'bg-amber-400 text-slate-950'
                : 'bg-sky-500 text-slate-950 hover:bg-sky-400'
            }`}
          >
            <Plus className="h-3.5 w-3.5" />
            {isPlacingPin ? 'Click Map…' : 'Contribute'}
          </button>
        </div>
      </header>

      {statusBanner && (
        <div className="flex items-center justify-between border-b border-sky-500/20 bg-sky-500/10 px-4 py-1.5 text-xs text-sky-200">
          <span>{statusBanner}</span>
          <button
            type="button"
            onClick={() => setStatusBanner(null)}
            className="text-[11px] text-sky-300 hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Main 3-Column Observatory Workspace */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {/* LEFT PANEL */}
        <aside className="flex w-80 shrink-0 flex-col overflow-y-auto border-r border-slate-800 bg-[#0D131C] p-4">
          <section className="border-b border-slate-800 pb-4">
            <p className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
              Active Observatory Site
            </p>
            <h2 className="mt-1 text-sm font-semibold text-[#F1EFEA]">{activeSite.name}</h2>
            <p className="mt-0.5 text-[11px] text-slate-400">
              {activeSite.region}, {activeSite.country}
            </p>
            <p className="mt-2 text-xs leading-relaxed text-slate-300">
              {activeSite.coreTension}
            </p>
          </section>

          <StacTimelinePanel
            telemetry={stacTelemetry}
            sarComparison={sarComparison}
            selectedSceneId={selectedStacScene?.id ?? null}
            onSelectScene={(scene) => setSelectedStacScene(scene)}
            onRefresh={() => void refreshStac()}
            onFlagScene={(scene) => {
              setLinkedStacScene(scene);
              setDraftCoords(activeSite.center);
            }}
          />

          <section className="border-b border-slate-800 py-4">
            <div className="flex items-center justify-between">
              <p className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
                Sensing Scale & Assumptions
              </p>
              <span className="font-mono text-[10px] text-sky-300">
                {activeSensor.resolutionLabel}
              </span>
            </div>

            <div className="mt-2.5 grid grid-cols-2 gap-1.5">
              {SENSOR_PROFILES.map((sp) => (
                <button
                  key={sp.id}
                  type="button"
                  onClick={() => setSensorId(sp.id)}
                  className={`rounded-md border px-2.5 py-2 text-left transition ${
                    sp.id === sensorId
                      ? 'border-sky-400/60 bg-sky-500/15 text-sky-100'
                      : 'border-slate-800 bg-[#0B0F14] text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <div className="text-[11px] font-semibold leading-tight">{sp.name}</div>
                  <div className="mt-0.5 font-mono text-[10px] text-slate-400">
                    {sp.spatialResolutionMeters <= 1 ? '<1m' : `${sp.spatialResolutionMeters}m`}
                  </div>
                </button>
              ))}
            </div>

            <div className="mt-3 rounded-lg border border-slate-800 bg-[#0B0F14] p-3 text-[11px]">
              <div className="flex justify-between text-slate-400">
                <span>Cadence:</span>
                <span className="font-mono text-slate-200">{activeSensor.revisitCadence}</span>
              </div>
              <div className="mt-2">
                <span className="font-semibold text-sky-300">Built-in Assumption:</span>
                <p className="mt-0.5 leading-relaxed text-slate-300">
                  {activeSensor.assumptions[0]}
                </p>
              </div>
              <div className="mt-2">
                <span className="font-semibold text-rose-300">Known Blind Spot:</span>
                <p className="mt-0.5 leading-relaxed text-slate-300">
                  {activeSensor.blindSpots[0]}
                </p>
              </div>
            </div>
          </section>

          <section className="border-b border-slate-800 py-4">
            <p className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
              Representing Absence & Uncertainty
            </p>
            <div className="mt-2.5 space-y-2">
              <button
                type="button"
                onClick={() => setShowSensorGrid((v) => !v)}
                className={`flex w-full items-center justify-between rounded-md border px-2.5 py-2 text-xs transition ${
                  showSensorGrid
                    ? 'border-sky-400/50 bg-sky-500/10 text-sky-200'
                    : 'border-slate-800 bg-[#0B0F14] text-slate-400'
                }`}
              >
                <span className="flex items-center gap-2">
                  <Grid className="h-3.5 w-3.5" />
                  Sensor Resolution Grid
                </span>
                {showSensorGrid ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
              </button>

              <button
                type="button"
                onClick={() => setShowAbsenceLayer((v) => !v)}
                className={`flex w-full items-center justify-between rounded-md border px-2.5 py-2 text-xs transition ${
                  showAbsenceLayer
                    ? 'border-rose-400/50 bg-rose-500/10 text-rose-200'
                    : 'border-slate-800 bg-[#0B0F14] text-slate-400'
                }`}
              >
                <span className="flex items-center gap-2">
                  <CloudOff className="h-3.5 w-3.5" />
                  Cloud / Occlusion Absence
                </span>
                {showAbsenceLayer ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
              </button>

              <button
                type="button"
                onClick={() => setShowUncertaintyLayer((v) => !v)}
                className={`flex w-full items-center justify-between rounded-md border px-2.5 py-2 text-xs transition ${
                  showUncertaintyLayer
                    ? 'border-amber-400/50 bg-amber-500/10 text-amber-200'
                    : 'border-slate-800 bg-[#0B0F14] text-slate-400'
                }`}
              >
                <span className="flex items-center gap-2">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  Classifier Disagreement
                </span>
                {showUncertaintyLayer ? (
                  <Eye className="h-3.5 w-3.5" />
                ) : (
                  <EyeOff className="h-3.5 w-3.5" />
                )}
              </button>
            </div>
          </section>

          <section className="pt-4">
            <p className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
              Epistemic Separation Layers
            </p>
            <div className="mt-2.5 space-y-1.5">
              {ALL_TIERS.map((tier) => {
                const meta = EPISTEMIC_META[tier];
                const count = siteAnnotations.filter((a) => a.tier === tier).length;
                const on = activeTiers[tier];
                return (
                  <button
                    key={tier}
                    type="button"
                    onClick={() => toggleTier(tier)}
                    className={`flex w-full items-center justify-between rounded-md border px-2.5 py-2 text-left text-xs transition ${
                      on
                        ? `${meta.bgClass} ${meta.borderClass} text-slate-100`
                        : 'border-slate-800 bg-[#0B0F14] text-slate-500'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{
                          backgroundColor: on ? meta.color : '#475569',
                        }}
                      />
                      <span className="font-medium">{meta.label}</span>
                    </span>
                    <span className="font-mono text-[10px]">{count}</span>
                  </button>
                );
              })}
            </div>
          </section>
        </aside>

        {/* CENTER MAP */}
        <main className="relative min-w-0 flex-1">
          <ObservatoryMap
            site={activeSite}
            sensor={activeSensor}
            annotations={visibleAnnotations}
            selectedAnnotationId={selectedAnnotation?.id ?? null}
            selectedStacScene={selectedStacScene}
            showSensorGrid={showSensorGrid}
            showAbsenceLayer={showAbsenceLayer}
            showUncertaintyLayer={showUncertaintyLayer}
            isPlacingPin={isPlacingPin}
            onSelectAnnotation={(id) => setSelectedId(id)}
            onPickCoordinate={(coords) => setDraftCoords(coords)}
          />
        </main>

        {/* RIGHT PANEL */}
        <aside className="flex w-96 shrink-0 flex-col overflow-y-auto border-l border-slate-800 bg-[#0D131C]">
          {selectedAnnotation ? (
            <div className="border-b border-slate-800 p-4">
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`rounded border px-2 py-0.5 text-[10px] font-semibold ${
                    EPISTEMIC_META[selectedAnnotation.tier].badgeClass
                  }`}
                >
                  {EPISTEMIC_META[selectedAnnotation.tier].label}
                </span>
                <span className="font-mono text-[10px] uppercase text-slate-400">
                  {selectedAnnotation.governanceStatus.replace('_', ' ')}
                </span>
              </div>

              <h3 className="mt-2.5 text-sm font-semibold leading-snug text-[#F1EFEA]">
                {selectedAnnotation.title}
              </h3>

              <p className="mt-2 text-xs leading-relaxed text-slate-300">
                {selectedAnnotation.body}
              </p>

              <div className="mt-3 rounded-lg border border-rose-500/30 bg-rose-500/10 p-2.5 text-xs">
                <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-rose-300">
                  What This View Cannot See
                </p>
                <p className="mt-1 leading-relaxed text-rose-100/90">
                  {selectedAnnotation.whatViewCannotSee}
                </p>
              </div>

              {selectedAnnotation.alternativeQuestion && (
                <div className="mt-2.5 rounded-lg border border-purple-500/30 bg-purple-500/10 p-2.5 text-xs">
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-purple-300">
                    Alternative Question Proposed
                  </p>
                  <p className="mt-1 italic leading-relaxed text-purple-100/90">
                    “{selectedAnnotation.alternativeQuestion}”
                  </p>
                </div>
              )}

              <dl className="mt-3 space-y-1.5 rounded-lg border border-slate-800 bg-[#0B0F14] p-3 text-[11px]">
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Contributor</dt>
                  <dd className="text-right text-slate-200">{selectedAnnotation.author}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Basis / Method</dt>
                  <dd className="text-right text-slate-300">{selectedAnnotation.methodology}</dd>
                </div>
                {selectedAnnotation.linkedStacItemId && (
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-500">Linked STAC</dt>
                    <dd className="text-right font-mono text-[10px] text-sky-300">
                      <a
                        href={`https://earth-search.aws.element84.com/v1/collections/${activeStacCollection}/items/${selectedAnnotation.linkedStacItemId}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 hover:underline"
                      >
                        {selectedAnnotation.linkedStacItemId}
                        <ExternalLink className="h-2.5 w-2.5" />
                      </a>
                    </dd>
                  </div>
                )}
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Spatial Radius</dt>
                  <dd className="font-mono text-slate-200">
                    ±{selectedAnnotation.spatialUncertaintyMeters}m
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Confidence</dt>
                  <dd className="text-right text-slate-300">{selectedAnnotation.confidenceNote}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Sync State</dt>
                  <dd className="font-mono text-amber-300">
                    {selectedAnnotation.syncState === 'pending_sync'
                      ? 'Pending offline sync'
                      : 'Synced'}
                  </dd>
                </div>
              </dl>

              <div className="mt-3">
                <p className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
                  Provenance Audit Log ({selectedAnnotation.auditTrail.length})
                </p>
                <div className="mt-1.5 space-y-1.5">
                  {selectedAnnotation.auditTrail.map((entry, idx) => (
                    <div
                      key={`${entry.timestamp}-${idx}`}
                      className="rounded border border-slate-800/80 bg-[#0B0F14] px-2.5 py-1.5 text-[11px]"
                    >
                      <div className="flex items-center justify-between font-mono text-[10px] text-slate-400">
                        <span className="text-sky-300">{entry.action}</span>
                        <span>{entry.actor}</span>
                      </div>
                      <p className="mt-0.5 text-slate-300">{entry.note}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="border-b border-slate-800 p-4 text-xs text-slate-400">
              No annotations yet for this site. Click <strong>Contribute</strong> or{' '}
              <strong>Flag Blind Spot on This Pass</strong> to log the first provenance-tagged entry.
            </div>
          )}

          <div className="flex-1 p-4">
            <div className="flex items-center justify-between">
              <p className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
                Site Annotations ({visibleAnnotations.length})
              </p>
              <span className="font-mono text-[10px] text-slate-500">Seed + Local</span>
            </div>
            <div className="mt-2 space-y-2">
              {visibleAnnotations.map((ann) => {
                const meta = EPISTEMIC_META[ann.tier];
                const isSelected = selectedAnnotation?.id === ann.id;
                return (
                  <button
                    key={ann.id}
                    type="button"
                    onClick={() => setSelectedId(ann.id)}
                    className={`w-full rounded-lg border p-2.5 text-left transition ${
                      isSelected
                        ? 'border-sky-400/60 bg-slate-800/60'
                        : 'border-slate-800 bg-[#0B0F14] hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 text-[10px] font-semibold">
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: meta.color }}
                        />
                        <span className={meta.textClass}>{meta.shortLabel}</span>
                      </span>
                      <span className="flex items-center gap-1 font-mono text-[10px] text-slate-500">
                        <MapPin className="h-2.5 w-2.5" />
                        {ann.coordinates[1].toFixed(3)}, {ann.coordinates[0].toFixed(3)}
                      </span>
                    </div>
                    <p className="mt-1 text-xs font-medium text-slate-100">{ann.title}</p>
                  </button>
                );
              })}
            </div>
          </div>
        </aside>
      </div>

      {draftCoords && (
        <AnnotationModal
          siteId={siteId}
          siteName={activeSite.name}
          coordinates={draftCoords}
          isOffline={isOffline}
          linkedStacScene={linkedStacScene}
          onClose={() => {
            setDraftCoords(null);
            setLinkedStacScene(null);
            setIsPlacingPin(false);
          }}
          onSubmit={handleAddAnnotation}
        />
      )}

      {showGovernance && (
        <GovernanceDrawer
          annotations={siteAnnotations}
          onReview={handleGovernanceReview}
          onSelectAnnotation={(id) => {
            setSelectedId(id);
            setShowGovernance(false);
          }}
          onClose={() => setShowGovernance(false)}
        />
      )}

      {showExplorerModal && (
        <LocationExplorerModal
          onClose={() => setShowExplorerModal(false)}
          onSelectCustomSite={handleSelectCustomSite}
        />
      )}

      {showBackendModal && (
        <BackendSyncModal
          apiUrl={apiUrl}
          isConnected={backendConnected}
          backendVersion={backendVersion}
          onConnect={(url, version) => {
            setApiUrl(url);
            setBackendConnected(true);
            setBackendVersion(version);
            try {
              localStorage.setItem('open-lens-api-url', url);
            } catch {
              // Ignore storage errors
            }
            setStatusBanner(`Connected to Open Lens FastAPI v${version ?? '0.4'} (${url}).`);
          }}
          onDisconnect={() => {
            setBackendConnected(false);
            setBackendVersion(undefined);
            setStatusBanner('Switched to Browser Local / Offline Queue mode.');
          }}
          onClose={() => setShowBackendModal(false)}
        />
      )}
    </div>
  );
}

export default App;
