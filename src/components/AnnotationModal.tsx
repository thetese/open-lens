import { useState } from 'react';
import { Satellite, WifiOff, X } from 'lucide-react';
import { EPISTEMIC_META } from '../data/observatoryData';
import { validateAnnotationInput } from '../lib/provenance';
import type {
  EpistemicTier,
  NewAnnotationInput,
  SiteId,
  StacScene,
} from '../types/observatory';

interface AnnotationModalProps {
  siteId: SiteId;
  siteName: string;
  coordinates: [number, number];
  isOffline: boolean;
  linkedStacScene?: StacScene | null;
  onClose: () => void;
  onSubmit: (input: NewAnnotationInput) => void;
}

const TIERS: EpistemicTier[] = [
  'situated_knowledge',
  'scientific_interpretation',
  'artistic_speculation',
  'sensor_measurement',
];

export function AnnotationModal({
  siteId,
  siteName,
  coordinates,
  isOffline,
  linkedStacScene,
  onClose,
  onSubmit,
}: AnnotationModalProps) {
  const [tier, setTier] = useState<EpistemicTier>(
    linkedStacScene ? 'situated_knowledge' : 'situated_knowledge',
  );
  const [title, setTitle] = useState(
    linkedStacScene
      ? `Blind spot on ${linkedStacScene.platform} pass (${linkedStacScene.cloudCoverPct}% cloud)`
      : '',
  );
  const [body, setBody] = useState('');
  const [whatViewCannotSee, setWhatViewCannotSee] = useState(
    linkedStacScene
      ? `Cloud-obscured surface activity (${linkedStacScene.cloudCoverPct}% cloud cover on ${linkedStacScene.datetime.slice(0, 10)})`
      : '',
  );
  const [alternativeQuestion, setAlternativeQuestion] = useState('');
  const [author, setAuthor] = useState('');
  const [role, setRole] = useState('');
  const [methodology, setMethodology] = useState(
    linkedStacScene
      ? `Ground observation cross-checked against STAC item ${linkedStacScene.id}`
      : '',
  );
  const [confidenceNote, setConfidenceNote] = useState('');
  const [uncertaintyMeters, setUncertaintyMeters] = useState('25');
  const [errors, setErrors] = useState<string[]>([]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const input: NewAnnotationInput = {
      siteId,
      tier,
      title,
      body,
      whatViewCannotSee,
      alternativeQuestion,
      linkedStacItemId: linkedStacScene?.id,
      coordinates,
      spatialUncertaintyMeters: Number(uncertaintyMeters) || 0,
      author,
      role,
      methodology,
      confidenceNote,
    };

    const result = validateAnnotationInput(input);
    if (!result.valid) {
      setErrors(result.errors);
      return;
    }

    onSubmit(input);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-xl border border-slate-700 bg-[#111722] shadow-2xl">
        <div className="flex items-start justify-between border-b border-slate-800 px-5 py-4">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-wider text-sky-400">
              New Provenance-Tagged Entry · {siteName}
            </p>
            <h2 className="mt-0.5 text-base font-semibold text-[#F1EFEA]">
              Contribute Observation or Blind-Spot Flag
            </h2>
            <p className="mt-1 font-mono text-xs text-slate-400">
              Coordinates: {coordinates[1].toFixed(4)}°, {coordinates[0].toFixed(4)}°
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5 text-sm">
          {linkedStacScene && (
            <div className="flex items-center gap-2 rounded-lg border border-sky-500/40 bg-sky-500/10 px-3 py-2 text-xs text-sky-200">
              <Satellite className="h-4 w-4 shrink-0 text-sky-300" />
              <span>
                Linked STAC Scene: <strong className="font-mono">{linkedStacScene.id}</strong> (
                {linkedStacScene.cloudCoverPct}% cloud)
              </span>
            </div>
          )}

          {isOffline && (
            <div className="flex items-center gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
              <WifiOff className="h-4 w-4 shrink-0 text-amber-400" />
              Offline Field Mode is active: this contribution will be stored locally and queued for sync with an audit entry.
            </div>
          )}

          {errors.length > 0 && (
            <div className="rounded-lg border border-rose-500/50 bg-rose-500/10 p-3 text-xs text-rose-200">
              <ul className="list-disc space-y-1 pl-4">
                {errors.map((err) => (
                  <li key={err}>{err}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Epistemic Tier */}
          <div>
            <label className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-slate-400">
              Epistemic Tier (Required for Provenance Separation)
            </label>
            <div className="grid grid-cols-2 gap-2">
              {TIERS.map((t) => {
                const meta = EPISTEMIC_META[t];
                const active = tier === t;
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTier(t)}
                    className={`rounded-lg border p-2.5 text-left transition ${
                      active
                        ? `${meta.bgClass} ${meta.borderClass} text-white`
                        : 'border-slate-800 bg-[#0B0F14] text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-2 text-xs font-semibold">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: meta.color }}
                      />
                      {meta.shortLabel}
                    </div>
                    <p className="mt-1 text-[11px] leading-snug text-slate-400">
                      {meta.lineStyle}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">
              Title *
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Intercropped hillside terraces misread as bare soil"
              className="w-full rounded-lg border border-slate-700 bg-[#0B0F14] px-3 py-2 text-sm text-slate-100 placeholder-slate-500 focus:border-sky-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">
              Observation / Evidence *
            </label>
            <textarea
              rows={3}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Describe what is happening here, what the satellite layer misses, or what you observed on-site..."
              className="w-full rounded-lg border border-slate-700 bg-[#0B0F14] px-3 py-2 text-sm text-slate-100 placeholder-slate-500 focus:border-sky-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-rose-300">
              What This View Cannot See (Explicit Blind-Spot Field) *
            </label>
            <input
              type="text"
              value={whatViewCannotSee}
              onChange={(e) => setWhatViewCannotSee(e.target.value)}
              placeholder="e.g., Seasonal stream recharge beneath canopy, land tenure, or post-harvest fallow strips"
              className="w-full rounded-lg border border-slate-700 bg-[#0B0F14] px-3 py-2 text-sm text-slate-100 placeholder-slate-500 focus:border-rose-400 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-purple-300">
              Alternative Question (Optional — What Should Be Observed Differently?)
            </label>
            <input
              type="text"
              value={alternativeQuestion}
              onChange={(e) => setAlternativeQuestion(e.target.value)}
              placeholder="e.g., How could seasonal mist be mapped as water stewardship rather than sensor noise?"
              className="w-full rounded-lg border border-slate-700 bg-[#0B0F14] px-3 py-2 text-sm text-slate-100 placeholder-slate-500 focus:border-purple-400 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Contributor / Source *
              </label>
              <input
                type="text"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder="Your name or collective"
                className="w-full rounded-lg border border-slate-700 bg-[#0B0F14] px-3 py-2 text-sm text-slate-100 placeholder-slate-500 focus:border-sky-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Role / Positionality
              </label>
              <input
                type="text"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="e.g., Local farmer, ecologist, artist"
                className="w-full rounded-lg border border-slate-700 bg-[#0B0F14] px-3 py-2 text-sm text-slate-100 placeholder-slate-500 focus:border-sky-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Methodology / Lived Basis *
              </label>
              <input
                type="text"
                value={methodology}
                onChange={(e) => setMethodology(e.target.value)}
                placeholder="e.g., On-foot transect, acoustic log, Sentinel-2 L2A"
                className="w-full rounded-lg border border-slate-700 bg-[#0B0F14] px-3 py-2 text-sm text-slate-100 placeholder-slate-500 focus:border-sky-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Spatial Uncertainty (± meters)
              </label>
              <input
                type="number"
                min={0}
                value={uncertaintyMeters}
                onChange={(e) => setUncertaintyMeters(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-[#0B0F14] px-3 py-2 text-sm text-slate-100 focus:border-sky-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">
              Confidence / Caveat Statement
            </label>
            <input
              type="text"
              value={confidenceNote}
              onChange={(e) => setConfidenceNote(e.target.value)}
              placeholder="e.g., Single dry-season walk; verify with cooperative members"
              className="w-full rounded-lg border border-slate-700 bg-[#0B0F14] px-3 py-2 text-sm text-slate-100 placeholder-slate-500 focus:border-sky-500 focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-slate-800 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-700 px-4 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-400"
            >
              {isOffline ? 'Save to Offline Queue' : 'Submit to Review Queue'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
