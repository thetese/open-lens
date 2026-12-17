import { useState } from 'react';
import { CheckCircle2, Database, Plug, RefreshCw, Unplug, X } from 'lucide-react';
import { normalizeApiUrl, pingBackendHealth } from '../lib/backendApi';

interface BackendSyncModalProps {
  apiUrl: string;
  isConnected: boolean;
  backendVersion?: string;
  onConnect: (url: string, version?: string) => void;
  onDisconnect: () => void;
  onClose: () => void;
}

export function BackendSyncModal({
  apiUrl,
  isConnected,
  backendVersion,
  onConnect,
  onDisconnect,
  onClose,
}: BackendSyncModalProps) {
  const [draftUrl, setDraftUrl] = useState(apiUrl || 'http://localhost:8000');
  const [testing, setTesting] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);

  const handleTestAndConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    const normalized = normalizeApiUrl(draftUrl);
    setTesting(true);
    setFeedback(null);

    const res = await pingBackendHealth(normalized);
    setTesting(false);

    if (res.reachable) {
      setFeedback({
        ok: true,
        message: `Connected to Open Lens FastAPI v${res.version ?? '0.4'} (${normalized})`,
      });
      onConnect(normalized, res.version);
    } else {
      setFeedback({
        ok: false,
        message: `Could not reach ${normalized}/health (${res.error ?? 'connection failed'}). Start the self-hosted stack with docker compose up --build.`,
      });
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-xl border border-slate-700 bg-[#111722] shadow-2xl">
        <div className="flex items-start justify-between border-b border-slate-800 px-5 py-4">
          <div className="flex items-center gap-2">
            <Database className="h-4 w-4 text-emerald-400" />
            <div>
              <h2 className="text-sm font-semibold text-[#F1EFEA]">
                Self-Hosted Backend Sync (FastAPI + PostGIS)
              </h2>
              <p className="text-[11px] text-slate-400">
                Optional server sync via <code className="text-sky-300">VITE_API_URL</code> or runtime URL
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
            aria-label="Close backend sync modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleTestAndConnect} className="space-y-4 p-5 text-xs">
          <div className="rounded-lg border border-slate-800 bg-[#0B0F14] p-3">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] uppercase text-slate-400">
                Active Storage Mode
              </span>
              {isConnected ? (
                <span className="inline-flex items-center gap-1 rounded border border-emerald-400/40 bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] text-emerald-300">
                  <CheckCircle2 className="h-3 w-3" />
                  API Synced (v{backendVersion ?? '0.4'})
                </span>
              ) : (
                <span className="rounded border border-slate-700 bg-slate-800/80 px-2 py-0.5 font-mono text-[10px] text-slate-300">
                  Browser Local / Offline Queue
                </span>
              )}
            </div>
            <p className="mt-1.5 leading-relaxed text-slate-400">
              In default static mode, contributions persist locally in your browser and export to
              RFC 7946 GeoJSON or STAC JSON. Connect a self-hosted FastAPI + PostGIS server to
              flush offline queues via <code className="text-sky-300">/api/v1/annotations/batch-sync</code>.
            </p>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">
              Observatory API Base URL
            </label>
            <input
              type="url"
              value={draftUrl}
              onChange={(e) => setDraftUrl(e.target.value)}
              placeholder="http://localhost:8000"
              className="w-full rounded-lg border border-slate-700 bg-[#0B0F14] px-3 py-2 font-mono text-xs text-slate-100 focus:border-emerald-400 focus:outline-none"
            />
          </div>

          {feedback && (
            <div
              className={`rounded-lg border p-2.5 text-[11px] ${
                feedback.ok
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                  : 'border-rose-500/40 bg-rose-500/10 text-rose-200'
              }`}
            >
              {feedback.message}
            </div>
          )}

          <div className="rounded-lg border border-slate-800 bg-[#0B0F14] p-3 font-mono text-[10px] text-slate-400">
            <div className="text-slate-300">Self-host locally in one command:</div>
            <div className="mt-1 text-sky-300">docker compose up --build</div>
          </div>

          <div className="flex items-center justify-between gap-2 border-t border-slate-800 pt-3">
            {isConnected ? (
              <button
                type="button"
                onClick={() => {
                  onDisconnect();
                  setFeedback({ ok: true, message: 'Switched back to Browser Local / Offline mode.' });
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-1.5 text-xs font-medium text-amber-200 hover:bg-amber-500/20"
              >
                <Unplug className="h-3.5 w-3.5" />
                Use Local Mode
              </button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs text-slate-300 hover:bg-slate-800"
              >
                Close
              </button>
              <button
                type="submit"
                disabled={testing}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-1.5 text-xs font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-60"
              >
                {testing ? (
                  <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Plug className="h-3.5 w-3.5" />
                )}
                {testing ? 'Checking /health…' : 'Test & Connect'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
