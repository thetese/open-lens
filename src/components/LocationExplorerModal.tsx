import { useState } from 'react';
import { Globe2, MapPin, X } from 'lucide-react';
import { buildCustomBbox } from '../lib/stacClient';
import type { ObservatorySite } from '../types/observatory';

interface LocationExplorerModalProps {
  onClose: () => void;
  onSelectCustomSite: (site: ObservatorySite) => void;
}

const PRESETS: Array<{
  name: string;
  region: string;
  country: string;
  lat: number;
  lng: number;
  elevation: number;
  tension: string;
}> = [
  {
    name: 'Lake Kivu Methane Basin',
    region: 'Rubavu / Western Province',
    country: 'Rwanda / DRC',
    lat: -1.703,
    lng: 29.256,
    elevation: 1460,
    tension:
      'Optical satellites sense only surface water clarity, missing deep dissolved methane/CO2 stratification and artisanal shoreline fishing knowledge.',
  },
  {
    name: 'Yanomami Forest Edge',
    region: 'Roraima Basin',
    country: 'Brazil',
    lat: 2.823,
    lng: -63.485,
    elevation: 310,
    tension:
      'Persistent equatorial cloud cover masks illegal river-edge mining plumes between optical passes, requiring radar + Indigenous ground monitoring.',
  },
  {
    name: 'Venice Lagoon Tidal Flats',
    region: 'Veneto',
    country: 'Italy',
    lat: 45.434,
    lng: 12.339,
    elevation: 2,
    tension:
      'Coarse tide-averaged satellite composites miss hourly acqua alta surges, salt-marsh erosion, and lagoon fishers’ sediment observations.',
  },
  {
    name: 'Kibera & Nairobi River Corridor',
    region: 'Nairobi',
    country: 'Kenya',
    lat: -1.3125,
    lng: 36.787,
    elevation: 1690,
    tension:
      '10m–30m global urban masks collapse dense corrugated roofs, community gardens, and informal drainage pathways into homogeneous "built-up" cells.',
  },
];

export function LocationExplorerModal({
  onClose,
  onSelectCustomSite,
}: LocationExplorerModalProps) {
  const [label, setLabel] = useState('Custom Earth Observation Site');
  const [latStr, setLatStr] = useState('-1.703');
  const [lngStr, setLngStr] = useState('29.256');
  const [error, setError] = useState<string | null>(null);

  const launchSite = (params: {
    name: string;
    region: string;
    country: string;
    lat: number;
    lng: number;
    elevation: number;
    tension: string;
  }) => {
    const site: ObservatorySite = {
      id: 'custom_explorer',
      name: params.name,
      shortLabel: `Explore: ${params.name.slice(0, 14)}`,
      region: params.region,
      country: params.country,
      center: [params.lng, params.lat],
      bbox: buildCustomBbox(params.lng, params.lat, 0.035),
      zoom: 12.2,
      elevationMeters: params.elevation,
      wetSeasonCloudMaskPct: 50,
      overview: `Live custom coordinate exploration at ${params.lat.toFixed(4)}°, ${params.lng.toFixed(4)}° querying Element 84 Earth Search STAC (Sentinel-2 optical + Sentinel-1 SAR).`,
      coreTension: params.tension,
      absenceZones: [],
      uncertaintyZones: [],
    };
    onSelectCustomSite(site);
  };

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const lat = Number(latStr);
    const lng = Number(lngStr);
    if (!Number.isFinite(lat) || lat < -85 || lat > 85) {
      setError('Latitude must be between -85 and 85.');
      return;
    }
    if (!Number.isFinite(lng) || lng < -180 || lng > 180) {
      setError('Longitude must be between -180 and 180.');
      return;
    }
    setError(null);
    launchSite({
      name: label.trim() || `Site (${lat.toFixed(2)}, ${lng.toFixed(2)})`,
      region: `${lat.toFixed(4)}°, ${lng.toFixed(4)}°`,
      country: 'Custom Coordinates',
      lat,
      lng,
      elevation: 0,
      tension:
        'Live STAC interrogation for user-selected coordinates: compare Sentinel-2 optical cloud blindness against Sentinel-1 SAR radar cadence and log local blind spots.',
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-xl border border-slate-700 bg-[#111722] shadow-2xl">
        <div className="flex items-start justify-between border-b border-slate-800 px-5 py-4">
          <div className="flex items-center gap-2">
            <Globe2 className="h-4 w-4 text-sky-400" />
            <div>
              <h2 className="text-sm font-semibold text-[#F1EFEA]">
                Explore Any Coordinate Worldwide
              </h2>
              <p className="text-[11px] text-slate-400">
                Query live Sentinel-2 optical cloud blindness & Sentinel-1 SAR radar passes anywhere on Earth
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
            aria-label="Close coordinate explorer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 p-5">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
              Quick Global Presets
            </p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {PRESETS.map((p) => (
                <button
                  key={p.name}
                  type="button"
                  onClick={() => launchSite(p)}
                  className="rounded-lg border border-slate-800 bg-[#0B0F14] p-2.5 text-left transition hover:border-sky-400/60"
                >
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-100">
                    <MapPin className="h-3 w-3 shrink-0 text-sky-400" />
                    <span className="truncate">{p.name}</span>
                  </div>
                  <p className="mt-0.5 font-mono text-[10px] text-slate-400">
                    {p.country} · {p.lat.toFixed(2)}°, {p.lng.toFixed(2)}°
                  </p>
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleCustomSubmit} className="space-y-3 border-t border-slate-800 pt-4">
            <p className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
              Or Enter Any Coordinates (WGS84)
            </p>

            {error && (
              <div className="rounded border border-rose-500/50 bg-rose-500/10 px-3 py-1.5 text-xs text-rose-200">
                {error}
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs text-slate-300">Site Label</label>
              <input
                type="text"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-[#0B0F14] px-3 py-1.5 text-xs text-slate-100 focus:border-sky-500 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs text-slate-300">Latitude (-85 to 85)</label>
                <input
                  type="text"
                  value={latStr}
                  onChange={(e) => setLatStr(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-[#0B0F14] px-3 py-1.5 font-mono text-xs text-slate-100 focus:border-sky-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-300">Longitude (-180 to 180)</label>
                <input
                  type="text"
                  value={lngStr}
                  onChange={(e) => setLngStr(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-[#0B0F14] px-3 py-1.5 font-mono text-xs text-slate-100 focus:border-sky-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs text-slate-300 hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-sky-500 px-4 py-1.5 text-xs font-semibold text-slate-950 hover:bg-sky-400"
              >
                Query Live STAC Here
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
