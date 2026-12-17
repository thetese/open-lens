import { useEffect, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import { Crosshair, Layers, SlidersHorizontal } from 'lucide-react';
import { EPISTEMIC_META } from '../data/observatoryData';
import { buildSensorGridGeoJSON, estimatePlotsCollapsedPerPixel } from '../lib/provenance';
import type {
  ObservatoryAnnotation,
  ObservatorySite,
  SensorProfile,
  StacScene,
} from '../types/observatory';

export type ComparisonOverlayId = 'none' | 'landcover_10m' | 'modis_ndvi';

interface ObservatoryMapProps {
  site: ObservatorySite;
  sensor: SensorProfile;
  annotations: ObservatoryAnnotation[];
  selectedAnnotationId: string | null;
  selectedStacScene: StacScene | null;
  showSensorGrid: boolean;
  showAbsenceLayer: boolean;
  showUncertaintyLayer: boolean;
  isPlacingPin: boolean;
  onSelectAnnotation: (id: string) => void;
  onPickCoordinate: (coords: [number, number]) => void;
}

type BasemapId = 'sentinel2' | 'osm';

const LANDCOVER_LEGEND = [
  { label: 'Trees', color: '#358221' },
  { label: 'Crops', color: '#FFDB5C' },
  { label: 'Built', color: '#ED022A' },
  { label: 'Rangeland', color: '#EECFA8' },
  { label: 'Flooded Veg', color: '#87D19E' },
  { label: 'Water', color: '#1A5BAB' },
];

export function ObservatoryMap({
  site,
  sensor,
  annotations,
  selectedAnnotationId,
  selectedStacScene,
  showSensorGrid,
  showAbsenceLayer,
  showUncertaintyLayer,
  isPlacingPin,
  onSelectAnnotation,
  onPickCoordinate,
}: ObservatoryMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<maplibregl.Marker[]>([]);
  const isPlacingRef = useRef(isPlacingPin);
  const onPickRef = useRef(onPickCoordinate);

  const [mapReady, setMapReady] = useState(false);
  const [basemap, setBasemap] = useState<BasemapId>('sentinel2');
  const [comparisonOverlay, setComparisonOverlay] = useState<ComparisonOverlayId>('none');
  const [comparisonOpacity, setComparisonOpacity] = useState<number>(62);
  const [cursorCoords, setCursorCoords] = useState<[number, number]>(site.center);

  useEffect(() => {
    isPlacingRef.current = isPlacingPin;
  }, [isPlacingPin]);

  useEffect(() => {
    onPickRef.current = onPickCoordinate;
  }, [onPickCoordinate]);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = new maplibregl.Map({
      container: containerRef.current,
      center: site.center,
      zoom: site.zoom,
      attributionControl: { compact: true },
      style: {
        version: 8,
        sources: {
          sentinel2: {
            type: 'raster',
            tiles: [
              'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2021_3857/default/g/{z}/{y}/{x}.jpg',
            ],
            tileSize: 256,
            attribution: 'Sentinel-2 cloudless by EOX (CC BY 4.0)',
          },
          osm: {
            type: 'raster',
            tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
            tileSize: 256,
            attribution: '© OpenStreetMap contributors',
          },
          landcover_10m: {
            type: 'raster',
            tiles: [
              'https://ic.imagery1.arcgis.com/arcgis/rest/services/Sentinel2_10m_LandCover/ImageServer/exportImage?bbox={bbox-epsg-3857}&bboxSR=3857&size=256,256&imageSR=3857&format=png32&f=image',
            ],
            tileSize: 256,
            attribution: 'Sentinel-2 10m Land Cover (Impact Observatory / Esri, CC BY 4.0)',
          },
          modis_ndvi: {
            type: 'raster',
            tiles: [
              'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/MODIS_Terra_NDVI_8Day/default/2026-11-01/GoogleMapsCompatible_Level9/{z}/{y}/{x}.png',
            ],
            tileSize: 256,
            maxzoom: 9,
            attribution: 'NASA GIBS MODIS Terra 8-Day NDVI (250m)',
          },
        },
        layers: [
          {
            id: 'basemap-sentinel2',
            type: 'raster',
            source: 'sentinel2',
            paint: { 'raster-opacity': 0.92, 'raster-saturation': -0.1 },
          },
          {
            id: 'basemap-osm',
            type: 'raster',
            source: 'osm',
            layout: { visibility: 'none' },
            paint: { 'raster-opacity': 0.82 },
          },
          {
            id: 'overlay-landcover-10m',
            type: 'raster',
            source: 'landcover_10m',
            layout: { visibility: 'none' },
            paint: { 'raster-opacity': 0.62 },
          },
          {
            id: 'overlay-modis-ndvi',
            type: 'raster',
            source: 'modis_ndvi',
            layout: { visibility: 'none' },
            paint: { 'raster-opacity': 0.62, 'raster-resampling': 'nearest' },
          },
        ],
      },
    });

    map.addControl(new maplibregl.NavigationControl({ showCompass: true }), 'top-right');

    map.on('load', () => {
      map.addSource('stac-footprint', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      });
      map.addLayer({
        id: 'stac-footprint-fill',
        type: 'fill',
        source: 'stac-footprint',
        paint: {
          'fill-color': '#38BDF8',
          'fill-opacity': 0.06,
        },
      });
      map.addLayer({
        id: 'stac-footprint-line',
        type: 'line',
        source: 'stac-footprint',
        paint: {
          'line-color': '#C084FC',
          'line-width': 2,
          'line-dasharray': [4, 2],
          'line-opacity': 0.85,
        },
      });

      map.addSource('sensor-grid', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      });
      map.addLayer({
        id: 'sensor-grid-line',
        type: 'line',
        source: 'sensor-grid',
        paint: {
          'line-color': '#38BDF8',
          'line-width': 1,
          'line-opacity': 0.42,
        },
      });

      map.addSource('absence-zones', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      });
      map.addLayer({
        id: 'absence-fill',
        type: 'fill',
        source: 'absence-zones',
        paint: {
          'fill-color': '#F43F5E',
          'fill-opacity': 0.24,
        },
      });
      map.addLayer({
        id: 'absence-outline',
        type: 'line',
        source: 'absence-zones',
        paint: {
          'line-color': '#FB7185',
          'line-width': 2,
          'line-dasharray': [3, 2],
          'line-opacity': 0.9,
        },
      });

      map.addSource('uncertainty-zones', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      });
      map.addLayer({
        id: 'uncertainty-fill',
        type: 'fill',
        source: 'uncertainty-zones',
        paint: {
          'fill-color': '#F59E0B',
          'fill-opacity': 0.18,
        },
      });
      map.addLayer({
        id: 'uncertainty-outline',
        type: 'line',
        source: 'uncertainty-zones',
        paint: {
          'line-color': '#FBBF24',
          'line-width': 1.75,
          'line-dasharray': [6, 3],
          'line-opacity': 0.85,
        },
      });

      setMapReady(true);
    });

    map.on('mousemove', (e) => {
      setCursorCoords([
        Number(e.lngLat.lng.toFixed(4)),
        Number(e.lngLat.lat.toFixed(4)),
      ]);
    });

    map.on('click', (e) => {
      if (isPlacingRef.current) {
        onPickRef.current([
          Number(e.lngLat.lng.toFixed(4)),
          Number(e.lngLat.lat.toFixed(4)),
        ]);
      }
    });

    mapRef.current = map;

    return () => {
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Fly to active site when changed
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    map.flyTo({
      center: site.center,
      zoom: site.zoom,
      duration: 900,
    });
    setCursorCoords(site.center);
  }, [site]);

  // Toggle basemap visibility
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    map.setLayoutProperty(
      'basemap-sentinel2',
      'visibility',
      basemap === 'sentinel2' ? 'visible' : 'none',
    );
    map.setLayoutProperty(
      'basemap-osm',
      'visibility',
      basemap === 'osm' ? 'visible' : 'none',
    );
  }, [basemap, mapReady]);

  // Toggle & blend planetary classifier / coarse NDVI comparison overlays
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    const opacity = comparisonOpacity / 100;

    map.setLayoutProperty(
      'overlay-landcover-10m',
      'visibility',
      comparisonOverlay === 'landcover_10m' ? 'visible' : 'none',
    );
    map.setPaintProperty('overlay-landcover-10m', 'raster-opacity', opacity);

    map.setLayoutProperty(
      'overlay-modis-ndvi',
      'visibility',
      comparisonOverlay === 'modis_ndvi' ? 'visible' : 'none',
    );
    map.setPaintProperty('overlay-modis-ndvi', 'raster-opacity', opacity);
  }, [comparisonOverlay, comparisonOpacity, mapReady]);

  // Update GeoJSON analytical layers + live STAC swath footprint
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;

    const fpSrc = map.getSource('stac-footprint') as maplibregl.GeoJSONSource | undefined;
    if (fpSrc) {
      fpSrc.setData(
        selectedStacScene?.geometry
          ? {
              type: 'FeatureCollection',
              features: [
                {
                  type: 'Feature',
                  properties: { id: selectedStacScene.id },
                  geometry: selectedStacScene.geometry,
                },
              ],
            }
          : { type: 'FeatureCollection', features: [] },
      );
    }

    const gridSrc = map.getSource('sensor-grid') as maplibregl.GeoJSONSource | undefined;
    if (gridSrc) {
      gridSrc.setData(
        showSensorGrid
          ? buildSensorGridGeoJSON(site, sensor, 6)
          : { type: 'FeatureCollection', features: [] },
      );
    }

    const absSrc = map.getSource('absence-zones') as maplibregl.GeoJSONSource | undefined;
    if (absSrc) {
      absSrc.setData({
        type: 'FeatureCollection',
        features: showAbsenceLayer
          ? site.absenceZones.map((z) => ({
              type: 'Feature',
              properties: { id: z.id, label: z.label, missingPixelsPct: z.missingPixelsPct },
              geometry: { type: 'Polygon', coordinates: z.coordinates },
            }))
          : [],
      });
    }

    const uncSrc = map.getSource('uncertainty-zones') as maplibregl.GeoJSONSource | undefined;
    if (uncSrc) {
      uncSrc.setData({
        type: 'FeatureCollection',
        features: showUncertaintyLayer
          ? site.uncertaintyZones.map((z) => ({
              type: 'Feature',
              properties: { id: z.id, label: z.label, confidencePct: z.confidencePct },
              geometry: { type: 'Polygon', coordinates: z.coordinates },
            }))
          : [],
      });
    }
  }, [
    site,
    sensor,
    selectedStacScene,
    showSensorGrid,
    showAbsenceLayer,
    showUncertaintyLayer,
    mapReady,
  ]);

  // Render epistemic markers
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;

    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    annotations.forEach((ann) => {
      const meta = EPISTEMIC_META[ann.tier];
      const isSelected = ann.id === selectedAnnotationId;

      const el = document.createElement('button');
      el.type = 'button';
      el.title = `${meta.label}: ${ann.title}`;
      el.setAttribute('aria-label', `${meta.label}: ${ann.title}`);
      el.style.width = isSelected ? '26px' : '20px';
      el.style.height = isSelected ? '26px' : '20px';
      el.style.borderRadius = '9999px';
      el.style.cursor = 'pointer';
      el.style.display = 'flex';
      el.style.alignItems = 'center';
      el.style.justifyContent = 'center';
      el.style.transition = 'transform 120ms ease';
      el.style.background =
        ann.tier === 'artistic_speculation' ? 'rgba(11,15,20,0.85)' : meta.color;
      el.style.border =
        ann.tier === 'scientific_interpretation'
          ? `2px dashed #0B0F14`
          : ann.tier === 'artistic_speculation'
            ? `2.5px solid ${meta.color}`
            : `2px solid #0B0F14`;
      el.style.boxShadow = isSelected
        ? `0 0 0 4px rgba(241,239,234,0.35), 0 0 18px ${meta.color}`
        : `0 2px 8px rgba(0,0,0,0.65)`;

      if (ann.syncState === 'pending_sync') {
        const dot = document.createElement('span');
        dot.style.width = '7px';
        dot.style.height = '7px';
        dot.style.borderRadius = '9999px';
        dot.style.background = '#FFFFFF';
        el.appendChild(dot);
      }

      el.addEventListener('click', (ev) => {
        ev.stopPropagation();
        onSelectAnnotation(ann.id);
      });

      const marker = new maplibregl.Marker({ element: el })
        .setLngLat(ann.coordinates)
        .addTo(map);
      markersRef.current.push(marker);
    });
  }, [annotations, selectedAnnotationId, onSelectAnnotation, mapReady]);

  const plotsPerPixel = estimatePlotsCollapsedPerPixel(sensor.spatialResolutionMeters, 15);

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#0B0F14]">
      <div
        ref={containerRef}
        className={`h-full w-full ${isPlacingPin ? 'cursor-crosshair' : ''}`}
      />

      {/* Top-left basemap + live AI Classifier / Coarse Scale Comparison Control */}
      <div className="pointer-events-none absolute top-3 left-3 z-10 flex max-w-md flex-col gap-2">
        <div className="pointer-events-auto inline-flex w-fit items-center gap-1 rounded-lg border border-slate-700/80 bg-[#0B0F14]/90 p-1 backdrop-blur">
          <Layers className="ml-1.5 h-3.5 w-3.5 text-slate-400" />
          <button
            type="button"
            onClick={() => setBasemap('sentinel2')}
            className={`rounded px-2.5 py-1 text-xs font-medium transition ${
              basemap === 'sentinel2'
                ? 'border border-sky-400/40 bg-sky-500/20 text-sky-200'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Sentinel-2 Cloudless
          </button>
          <button
            type="button"
            onClick={() => setBasemap('osm')}
            className={`rounded px-2.5 py-1 text-xs font-medium transition ${
              basemap === 'osm'
                ? 'border border-sky-400/40 bg-sky-500/20 text-sky-200'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            OpenStreetMap
          </button>
        </div>

        {/* Live Classifier & Coarse Scale Blend Control */}
        <div className="pointer-events-auto rounded-lg border border-slate-700/80 bg-[#0B0F14]/92 p-2 text-[11px] backdrop-blur">
          <div className="flex flex-wrap items-center gap-1.5">
            <SlidersHorizontal className="h-3.5 w-3.5 text-emerald-400" />
            <span className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
              Compare:
            </span>
            <button
              type="button"
              onClick={() => setComparisonOverlay('none')}
              className={`rounded px-2 py-0.5 text-[11px] transition ${
                comparisonOverlay === 'none'
                  ? 'bg-slate-700 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Raw
            </button>
            <button
              type="button"
              onClick={() => setComparisonOverlay('landcover_10m')}
              className={`rounded px-2 py-0.5 text-[11px] transition ${
                comparisonOverlay === 'landcover_10m'
                  ? 'border border-emerald-400/50 bg-emerald-500/20 text-emerald-200'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              10m AI Land Cover
            </button>
            <button
              type="button"
              onClick={() => setComparisonOverlay('modis_ndvi')}
              className={`rounded px-2 py-0.5 text-[11px] transition ${
                comparisonOverlay === 'modis_ndvi'
                  ? 'border border-amber-400/50 bg-amber-500/20 text-amber-200'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              NASA MODIS 250m NDVI
            </button>
          </div>

          {comparisonOverlay !== 'none' && (
            <div className="mt-2 space-y-1.5 border-t border-slate-800 pt-2">
              <div className="flex items-center gap-2">
                <span className="font-mono text-[10px] text-slate-400">Blend</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={comparisonOpacity}
                  onChange={(e) => setComparisonOpacity(Number(e.target.value))}
                  aria-label="Comparison layer opacity"
                  className="h-1.5 flex-1 cursor-pointer accent-emerald-400"
                />
                <span className="w-8 text-right font-mono text-[10px] text-slate-200">
                  {comparisonOpacity}%
                </span>
              </div>

              {comparisonOverlay === 'landcover_10m' ? (
                <div className="flex flex-wrap gap-x-2.5 gap-y-1 text-[10px] text-slate-300">
                  {LANDCOVER_LEGEND.map((item) => (
                    <span key={item.label} className="inline-flex items-center gap-1">
                      <span
                        className="inline-block h-2 w-2 rounded-xs"
                        style={{ backgroundColor: item.color }}
                      />
                      {item.label}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-[10px] leading-snug text-amber-200/90">
                  Nearest-neighbor 250m MODIS NDVI shows how coarse planetary greenness smears
                  sacred forests and smallholder mosaics into giant blocks.
                </p>
              )}
            </div>
          )}
        </div>

        {isPlacingPin && (
          <div className="pointer-events-auto flex items-center gap-2 rounded-lg border border-amber-400/60 bg-amber-500/20 px-3 py-2 text-xs font-medium text-amber-100 backdrop-blur">
            <Crosshair className="h-4 w-4 animate-pulse text-amber-300" />
            Click anywhere on the map to place your observation or blind-spot flag
          </div>
        )}
      </div>

      {/* Bottom telemetry bar */}
      <div className="pointer-events-none absolute bottom-3 left-3 right-14 z-10 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800 bg-[#0B0F14]/90 px-3 py-2 font-mono text-[11px] text-slate-300 backdrop-blur">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span>
            <span className="text-slate-500">CURSOR </span>
            {cursorCoords[1].toFixed(4)}°, {cursorCoords[0].toFixed(4)}°
          </span>
          {site.elevationMeters > 0 && (
            <span>
              <span className="text-slate-500">ELEV </span>
              {site.elevationMeters}m
            </span>
          )}
          <span>
            <span className="text-slate-500">SENSOR </span>
            <span className="text-sky-300">{sensor.resolutionLabel}</span>
          </span>
          <span>
            <span className="text-slate-500">15m PLOTS/PIXEL </span>
            <span className="text-amber-300">
              {sensor.spatialResolutionMeters <= 1
                ? 'Sub-plot (<1m)'
                : `~${plotsPerPixel} plots`}
            </span>
          </span>
        </div>
        <div className="flex items-center gap-3 text-[10px]">
          {selectedStacScene?.geometry && (
            <span className="flex items-center gap-1.5 text-purple-300">
              <span className="inline-block h-2.5 w-2.5 rounded-sm border border-dashed border-purple-400" />
              STAC Footprint
            </span>
          )}
          {showAbsenceLayer && site.absenceZones.length > 0 && (
            <span className="flex items-center gap-1.5 text-rose-300">
              <span className="inline-block h-2.5 w-2.5 rounded-sm border border-dashed border-rose-400 bg-rose-500/30" />
              Data Absence
            </span>
          )}
          {showUncertaintyLayer && site.uncertaintyZones.length > 0 && (
            <span className="flex items-center gap-1.5 text-amber-300">
              <span className="inline-block h-2.5 w-2.5 rounded-sm border border-dashed border-amber-400 bg-amber-500/25" />
              Model Disagreement
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
