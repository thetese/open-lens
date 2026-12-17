import { useEffect, useState } from 'react';
import { Cloud, ExternalLink, Flag, Radio, RefreshCw, Satellite } from 'lucide-react';
import type {
  SarComparisonSummary,
  StacScene,
  StacTelemetryState,
} from '../types/observatory';

interface StacTimelinePanelProps {
  telemetry: StacTelemetryState;
  sarComparison: SarComparisonSummary;
  selectedSceneId: string | null;
  onSelectScene: (scene: StacScene | null) => void;
  onRefresh: () => void;
  onFlagScene: (scene: StacScene) => void;
}

function formatShortDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
}

export function StacTimelinePanel({
  telemetry,
  sarComparison,
  selectedSceneId,
  onSelectScene,
  onRefresh,
  onFlagScene,
}: StacTimelinePanelProps) {
  const [thumbFailed, setThumbFailed] = useState(false);

  const scenesChrono = [...telemetry.scenes].reverse();
  const activeScene =
    telemetry.scenes.find((s) => s.id === selectedSceneId) ?? telemetry.scenes[0] ?? null;

  useEffect(() => {
    setThumbFailed(false);
  }, [activeScene?.id]);

  const { summary } = telemetry;
  const isSarActive = telemetry.collection === 'sentinel-1-grd';

  return (
    <section className="border-b border-slate-800 py-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Satellite className="h-3.5 w-3.5 text-sky-400" />
          <p className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
            Live STAC Overpasses
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <span
            className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 font-mono text-[9px] uppercase ${
              telemetry.status === 'live'
                ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-300'
                : telemetry.status === 'loading'
                  ? 'border-sky-400/40 bg-sky-500/15 text-sky-300'
                  : 'border-amber-400/40 bg-amber-500/15 text-amber-200'
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                telemetry.status === 'live'
                  ? 'bg-emerald-400'
                  : telemetry.status === 'loading'
                    ? 'animate-pulse bg-sky-400'
                    : 'bg-amber-400'
              }`}
            />
            {telemetry.status === 'live'
              ? 'LIVE STAC'
              : telemetry.status === 'loading'
                ? 'QUERYING'
                : 'CACHE'}
          </span>

          <button
            type="button"
            onClick={onRefresh}
            className="rounded border border-slate-800 p-1 text-slate-400 hover:border-slate-600 hover:text-slate-100"
            title="Refresh live Element 84 Earth Search STAC telemetry"
            aria-label="Refresh STAC telemetry"
          >
            <RefreshCw
              className={`h-3 w-3 ${telemetry.status === 'loading' ? 'animate-spin' : ''}`}
            />
          </button>
        </div>
      </div>

      {/* Summary KPI strip */}
      <div className="mt-2.5 grid grid-cols-3 gap-1.5 font-mono">
        <div className="rounded-md border border-slate-800 bg-[#0B0F14] p-2">
          <div className="text-[9px] uppercase text-slate-500">
            {isSarActive ? 'Cloud Block' : 'Mean Cloud'}
          </div>
          <div
            className={`mt-0.5 text-xs font-semibold ${
              isSarActive
                ? 'text-emerald-300'
                : summary.avgCloudCoverPct >= 60
                  ? 'text-rose-300'
                  : summary.avgCloudCoverPct >= 30
                    ? 'text-amber-300'
                    : 'text-emerald-300'
            }`}
          >
            {isSarActive ? '0% (SAR)' : `${summary.avgCloudCoverPct}%`}
          </div>
        </div>

        <div className="rounded-md border border-slate-800 bg-[#0B0F14] p-2">
          <div className="text-[9px] uppercase text-slate-500">
            {isSarActive ? 'SAR Passes' : '≥50% Cloud'}
          </div>
          <div className="mt-0.5 text-xs font-semibold text-amber-200">
            {isSarActive
              ? `${summary.sceneCount} scenes`
              : `${summary.heavilyObscuredCount}/${summary.sceneCount}`}
          </div>
        </div>

        <div className="rounded-md border border-slate-800 bg-[#0B0F14] p-2">
          <div className="text-[9px] uppercase text-slate-500">Blind Gap</div>
          <div className="mt-0.5 text-xs font-semibold text-rose-300">
            {isSarActive ? 'Slope shadow' : `${summary.longestBlindGapDays}d`}
          </div>
        </div>
      </div>

      {/* Cloud occlusion timeline bars + quicklook preview */}
      {scenesChrono.length > 0 && (
        <div className="mt-2.5 rounded-lg border border-slate-800 bg-[#0B0F14] p-2.5">
          <div className="flex items-center justify-between text-[10px] text-slate-500">
            <span className="font-mono uppercase">{telemetry.collection}</span>
            <span>Click pass for footprint</span>
          </div>

          <div className="mt-2 flex h-14 items-end gap-1">
            {scenesChrono.map((scene) => {
              const isSelected = activeScene?.id === scene.id;
              const barColor = isSarActive
                ? 'bg-emerald-400/80'
                : scene.cloudCoverPct >= 70
                  ? 'bg-rose-500/80'
                  : scene.cloudCoverPct >= 30
                    ? 'bg-amber-400/80'
                    : 'bg-sky-400/85';
              const heightPct = isSarActive ? 55 : Math.max(10, Math.round(scene.cloudCoverPct));

              return (
                <button
                  key={scene.id}
                  type="button"
                  onClick={() => onSelectScene(scene)}
                  title={
                    isSarActive
                      ? `${formatShortDate(scene.datetime)} — SAR ${scene.sarMode ?? 'IW'} (${scene.id})`
                      : `${formatShortDate(scene.datetime)} — ${scene.cloudCoverPct}% cloud (${scene.id})`
                  }
                  className={`group relative flex h-full flex-1 items-end rounded-t transition ${
                    isSelected ? 'ring-1 ring-white/80' : 'opacity-80 hover:opacity-100'
                  }`}
                >
                  <span
                    className={`w-full rounded-t ${barColor}`}
                    style={{ height: `${heightPct}%` }}
                  />
                </button>
              );
            })}
          </div>

          <div className="mt-1 flex justify-between font-mono text-[9px] text-slate-500">
            <span>{formatShortDate(scenesChrono[0].datetime)}</span>
            <span>{formatShortDate(scenesChrono[scenesChrono.length - 1].datetime)}</span>
          </div>

          {activeScene && (
            <div className="mt-2.5 border-t border-slate-800 pt-2 text-[11px]">
              <div className="flex items-center justify-between gap-1 font-mono text-[10px]">
                <span className="truncate text-slate-200" title={activeScene.id}>
                  {activeScene.id}
                </span>
                <span className="flex shrink-0 items-center gap-1 text-rose-300">
                  {isSarActive ? (
                    <>
                      <Radio className="h-3 w-3 text-emerald-300" />
                      <span className="text-emerald-300">
                        {activeScene.sarPolarizations?.join('/') ?? 'VV/VH'}
                      </span>
                    </>
                  ) : (
                    <>
                      <Cloud className="h-3 w-3" />
                      {activeScene.cloudCoverPct}%
                    </>
                  )}
                </span>
              </div>

              {/* Live Quicklook Satellite Preview (Optical scenes with HTTPS preview) */}
              {activeScene.thumbnailUrl && !thumbFailed && (
                <div className="mt-2 overflow-hidden rounded-md border border-slate-800 bg-black">
                  <img
                    src={activeScene.thumbnailUrl}
                    alt={`Quicklook satellite preview for ${activeScene.id}`}
                    onError={() => setThumbFailed(true)}
                    className="h-28 w-full object-cover opacity-90"
                  />
                  <div className="flex items-center justify-between bg-[#0B0F14] px-2 py-1 font-mono text-[9px] text-slate-400">
                    <span>Live STAC quicklook</span>
                    <span>{formatShortDate(activeScene.datetime)}</span>
                  </div>
                </div>
              )}

              <div className="mt-1.5 flex items-center justify-between text-[10px] text-slate-400">
                <span>
                  {formatShortDate(activeScene.datetime)} · {activeScene.platform}
                </span>
                <a
                  href={activeScene.itemUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-sky-400 hover:underline"
                >
                  STAC JSON
                  <ExternalLink className="h-2.5 w-2.5" />
                </a>
              </div>
              <button
                type="button"
                onClick={() => onFlagScene(activeScene)}
                className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded border border-rose-400/40 bg-rose-500/10 px-2 py-1 text-[10px] font-medium text-rose-200 hover:bg-rose-500/20"
              >
                <Flag className="h-3 w-3" />
                Flag Blind Spot on This Pass
              </button>
            </div>
          )}
        </div>
      )}

      {/* Optical vs. Sentinel-1 SAR Radar Tradeoff Card */}
      <div className="mt-2.5 rounded-lg border border-emerald-500/25 bg-emerald-500/5 p-2.5 text-[10px]">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1 font-mono uppercase tracking-wider text-emerald-300">
            <Radio className="h-3 w-3" />
            Optical vs. Radar (Sentinel-1 SAR)
          </span>
          <span className="font-mono text-[9px] text-emerald-400/90">
            {sarComparison.status === 'live' ? 'LIVE' : sarComparison.status === 'loading' ? '…' : 'CACHE'}
          </span>
        </div>
        <p className="mt-1 leading-relaxed text-slate-300">
          <strong className="text-emerald-200">
            {sarComparison.sceneCount} recent SAR passes
          </strong>{' '}
          ({sarComparison.instrumentMode} · {sarComparison.polarizations.join('/')})
          {sarComparison.medianRevisitDays
            ? `, ~${sarComparison.medianRevisitDays}d cadence`
            : ''}{' '}
          penetrate clouds—but trade cloud blindness for speckle noise, steep-slope terrain shadow,
          and non-optical roughness readings.
        </p>
      </div>

      {telemetry.notice && (
        <p className="mt-1.5 text-[10px] leading-snug text-amber-300/80">{telemetry.notice}</p>
      )}
    </section>
  );
}
