import { useState } from 'react';
import { CheckCircle2, HelpCircle, ShieldCheck, X } from 'lucide-react';
import { EPISTEMIC_META } from '../data/observatoryData';
import type { GovernanceStatus, ObservatoryAnnotation } from '../types/observatory';

interface GovernanceDrawerProps {
  annotations: ObservatoryAnnotation[];
  onReview: (id: string, status: GovernanceStatus, reviewer: string, note: string) => void;
  onSelectAnnotation: (id: string) => void;
  onClose: () => void;
}

export function GovernanceDrawer({
  annotations,
  onReview,
  onSelectAnnotation,
  onClose,
}: GovernanceDrawerProps) {
  const [reviewer, setReviewer] = useState('Community Steward');
  const [notesById, setNotesById] = useState<Record<string, string>>({});

  const queue = annotations.filter((a) => a.governanceStatus !== 'published');

  return (
    <div className="fixed inset-y-0 right-0 z-40 flex w-full max-w-md flex-col border-l border-slate-800 bg-[#0F1520] shadow-2xl">
      <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-emerald-400" />
          <div>
            <h2 className="text-sm font-semibold text-[#F1EFEA]">
              Shared Governance & Review Queue
            </h2>
            <p className="text-[11px] text-slate-400">
              Review provenance while keeping local context and open questions intact
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
          aria-label="Close governance drawer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="border-b border-slate-800 px-5 py-3">
        <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-slate-400">
          Acting Reviewer Identity (Logged to Audit Trail)
        </label>
        <input
          type="text"
          value={reviewer}
          onChange={(e) => setReviewer(e.target.value)}
          className="w-full rounded-md border border-slate-700 bg-[#0B0F14] px-2.5 py-1.5 text-xs text-slate-100 focus:border-emerald-400 focus:outline-none"
        />
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto p-5">
        {queue.length === 0 ? (
          <div className="rounded-lg border border-slate-800 bg-[#0B0F14] p-5 text-center text-xs text-slate-400">
            All contributions for this site have completed review. Click any point on the map to add a new situated observation or speculative question.
          </div>
        ) : (
          queue.map((ann) => {
            const meta = EPISTEMIC_META[ann.tier];
            return (
              <div
                key={ann.id}
                className="rounded-lg border border-slate-800 bg-[#0B0F14] p-3.5 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`rounded border px-2 py-0.5 text-[10px] font-medium ${meta.badgeClass}`}
                  >
                    {meta.label}
                  </span>
                  <span className="font-mono text-[10px] uppercase text-amber-300">
                    {ann.governanceStatus.replace('_', ' ')}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectAnnotation(ann.id)}
                  className="mt-2 block text-left text-sm font-semibold text-slate-100 hover:text-sky-300"
                >
                  {ann.title}
                </button>
                <p className="mt-1 leading-relaxed text-slate-400">{ann.body}</p>

                <div className="mt-2 rounded bg-slate-900/90 p-2 text-[11px] text-slate-300">
                  <span className="font-semibold text-rose-300">Blind spot noted: </span>
                  {ann.whatViewCannotSee}
                </div>

                <div className="mt-2.5">
                  <input
                    type="text"
                    value={notesById[ann.id] ?? ''}
                    onChange={(e) =>
                      setNotesById((prev) => ({ ...prev, [ann.id]: e.target.value }))
                    }
                    placeholder="Add deliberation note for immutable audit trail..."
                    className="w-full rounded border border-slate-700 bg-[#111722] px-2.5 py-1.5 text-xs text-slate-100 placeholder-slate-500 focus:border-sky-500 focus:outline-none"
                  />
                </div>

                <div className="mt-2.5 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onReview(
                        ann.id,
                        'published',
                        reviewer,
                        notesById[ann.id] || 'Confirmed provenance and epistemic tier.',
                      )
                    }
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded bg-emerald-500/20 border border-emerald-400/40 px-2.5 py-1.5 text-[11px] font-medium text-emerald-200 hover:bg-emerald-500/30"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Approve Provenance
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onReview(
                        ann.id,
                        'contested',
                        reviewer,
                        notesById[ann.id] || 'Preserved as active contested / alternative question.',
                      )
                    }
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded bg-purple-500/20 border border-purple-400/40 px-2.5 py-1.5 text-[11px] font-medium text-purple-200 hover:bg-purple-500/30"
                  >
                    <HelpCircle className="h-3.5 w-3.5" />
                    Keep Contested
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
