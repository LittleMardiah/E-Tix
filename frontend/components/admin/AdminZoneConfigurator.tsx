'use client';

import { useCallback, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import Image from 'next/image';
import { formatRupiah } from '@/lib/format';
import {
  DEFAULT_VIEWBOX_HEIGHT,
  DEFAULT_VIEWBOX_WIDTH,
  SAMPLE_CONCERT_MAP_IMAGE_URL,
  SAMPLE_CONCERT_ZONES,
  SIGHTLINE_PRESETS,
  getZoneCenter,
  validateInteractiveZone,
  type InteractiveZone,
  type ZoneRect,
  type ZoneShapeType,
} from '@/lib/seat-map/zones';
import { InteractiveZoneMap } from '@/components/seat-map/InteractiveZoneMap';
import { ZoneInspectorPanel } from '@/components/seat-map/ZoneInspectorPanel';

interface Point {
  x: number;
  y: number;
}

interface AdminZoneConfiguratorProps {
  imageUrl: string;
  viewBoxWidth: number;
  viewBoxHeight: number;
  zones: InteractiveZone[];
  onChangeZones: (next: InteractiveZone[]) => void;
  onLoadSampleImage?: (url: string) => void;
  onNotify?: (kind: 'success' | 'error' | 'info', text: string) => void;
}

const COLOR_SWATCHES = ['#E11D48', '#F59E0B', '#3B82F6', '#10B981', '#8B5CF6', '#EC4899'];

function formatPolygonPoints(points: Point[]): string {
  return points.map((p) => `${Math.round(p.x)},${Math.round(p.y)}`).join(' ');
}

function offsetPolygon(pointsStr: string, dx: number, dy: number, maxW: number, maxH: number): string {
  return pointsStr
    .trim()
    .split(/\s+/)
    .map((pair) => {
      const [x, y] = pair.split(',').map(Number);
      if (!Number.isFinite(x) || !Number.isFinite(y)) return pair;
      const nx = Math.min(maxW - 10, Math.max(10, Math.round(x + dx)));
      const ny = Math.min(maxH - 10, Math.max(10, Math.round(y + dy)));
      return `${nx},${ny}`;
    })
    .join(' ');
}

export function AdminZoneConfigurator({
  imageUrl,
  viewBoxWidth,
  viewBoxHeight,
  zones,
  onChangeZones,
  onLoadSampleImage,
  onNotify,
}: AdminZoneConfiguratorProps) {
  const safeW = viewBoxWidth > 0 ? viewBoxWidth : DEFAULT_VIEWBOX_WIDTH;
  const safeH = viewBoxHeight > 0 ? viewBoxHeight : DEFAULT_VIEWBOX_HEIGHT;

  const [activeTab, setActiveTab] = useState<'editor' | 'preview'>('editor');
  const [drawTool, setDrawTool] = useState<ZoneShapeType>('polygon');
  const [selectedZoneId, setSelectedZoneId] = useState<string | null>(zones[0]?.id ?? null);

  // Drawing states
  const [polyPoints, setPolyPoints] = useState<Point[]>([]);
  const [rectDraft, setRectDraft] = useState<{ start: Point; current: Point } | null>(null);
  const canvasRef = useRef<HTMLDivElement>(null);

  const selectedZone = zones.find((z) => z.id === selectedZoneId) ?? null;

  const clientToSvgPoint = useCallback(
    (clientX: number, clientY: number): Point | null => {
      const el = canvasRef.current;
      if (!el) return null;
      const bounds = el.getBoundingClientRect();
      if (bounds.width <= 0 || bounds.height <= 0) return null;
      const rx = (clientX - bounds.left) / bounds.width;
      const ry = (clientY - bounds.top) / bounds.height;
      return {
        x: Math.min(safeW, Math.max(0, rx * safeW)),
        y: Math.min(safeH, Math.max(0, ry * safeH)),
      };
    },
    [safeW, safeH]
  );

  const createNewZone = useCallback(
    (shape: ZoneShapeType, geometry: { rect?: ZoneRect; polygonPoints?: string }) => {
      const index = zones.length + 1;
      const newZone: InteractiveZone = {
        id: `zone-${Date.now()}-${Math.round(Math.random() * 10000)}`,
        code: `ZONE-${index}`,
        name: `Zona Baru ${index}`,
        category: 'General Admission',
        seatingType: 'Seated',
        price: 1000000,
        totalCapacity: 100,
        availableSeats: 100,
        stageDistanceMeters: 20,
        stageDistanceLabel: '±20 m',
        sightlineNote: SIGHTLINE_PRESETS[0],
        shape,
        rect: geometry.rect,
        polygonPoints: geometry.polygonPoints,
        color: COLOR_SWATCHES[(index - 1) % COLOR_SWATCHES.length],
        povImageUrl: '',
      };
      onChangeZones([...zones, newZone]);
      setSelectedZoneId(newZone.id);
      onNotify?.('success', `${newZone.name} dibuat. Lengkapi metadata di panel kanan.`);
    },
    [zones, onChangeZones, onNotify]
  );

  const handleCanvasPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    const pt = clientToSvgPoint(event.clientX, event.clientY);
    if (!pt) return;

    if (drawTool === 'rect') {
      setRectDraft({ start: pt, current: pt });
      return;
    }

    // Polygon mode: clicking near first point when >= 3 points closes the polygon
    if (polyPoints.length >= 3) {
      const first = polyPoints[0];
      const dist = Math.hypot(pt.x - first.x, pt.y - first.y);
      if (dist <= 14) {
        createNewZone('polygon', { polygonPoints: formatPolygonPoints(polyPoints) });
        setPolyPoints([]);
        return;
      }
    }
    setPolyPoints((prev) => [...prev, pt]);
  };

  const handleCanvasPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (drawTool !== 'rect' || !rectDraft) return;
    const pt = clientToSvgPoint(event.clientX, event.clientY);
    if (!pt) return;
    setRectDraft((prev) => (prev ? { ...prev, current: pt } : null));
  };

  const handleCanvasPointerUp = () => {
    if (drawTool !== 'rect' || !rectDraft) return;
    const x = Math.min(rectDraft.start.x, rectDraft.current.x);
    const y = Math.min(rectDraft.start.y, rectDraft.current.y);
    const width = Math.abs(rectDraft.current.x - rectDraft.start.x);
    const height = Math.abs(rectDraft.current.y - rectDraft.start.y);
    setRectDraft(null);

    if (width < 16 || height < 16) {
      onNotify?.('info', 'Tarik kotak lebih besar (minimal 16x16) untuk membuat zona.');
      return;
    }

    createNewZone('rect', {
      rect: {
        x: Math.round(x),
        y: Math.round(y),
        width: Math.round(width),
        height: Math.round(height),
      },
    });
  };

  const handleClosePolygon = () => {
    if (polyPoints.length < 3) {
      onNotify?.('error', 'Polygon membutuhkan minimal 3 titik.');
      return;
    }
    createNewZone('polygon', { polygonPoints: formatPolygonPoints(polyPoints) });
    setPolyPoints([]);
  };

  const updateSelectedZone = (patch: Partial<InteractiveZone>) => {
    if (!selectedZone) return;
    const updated = zones.map((z) => (z.id === selectedZone.id ? { ...z, ...patch } : z));
    onChangeZones(updated);
  };

  const handleDuplicateZone = (zone: InteractiveZone) => {
    const copy: InteractiveZone = {
      ...zone,
      id: `zone-${Date.now()}-${Math.round(Math.random() * 10000)}`,
      code: `${zone.code}-2`,
      name: `${zone.name} (Salinan)`,
      rect:
        zone.shape === 'rect' && zone.rect
          ? {
              ...zone.rect,
              x: Math.min(safeW - zone.rect.width - 5, zone.rect.x + 24),
              y: Math.min(safeH - zone.rect.height - 5, zone.rect.y + 24),
            }
          : undefined,
      polygonPoints:
        zone.shape === 'polygon' && zone.polygonPoints
          ? offsetPolygon(zone.polygonPoints, 24, 24, safeW, safeH)
          : undefined,
    };
    onChangeZones([...zones, copy]);
    setSelectedZoneId(copy.id);
    onNotify?.('success', `Zona ${zone.code} diduplikasi.`);
  };

  const handleDeleteZone = (zoneId: string) => {
    const next = zones.filter((z) => z.id !== zoneId);
    onChangeZones(next);
    if (selectedZoneId === zoneId) {
      setSelectedZoneId(next[0]?.id ?? null);
    }
    onNotify?.('info', 'Zona dihapus.');
  };

  const handleLoadSampleTemplate = () => {
    const cloned = SAMPLE_CONCERT_ZONES.map((z) => ({
      ...z,
      rect: z.rect ? { ...z.rect } : undefined,
    }));
    onChangeZones(cloned);
    if (!imageUrl.trim() && onLoadSampleImage) {
      onLoadSampleImage(SAMPLE_CONCERT_MAP_IMAGE_URL);
    }
    setSelectedZoneId(cloned[0]?.id ?? null);
    setPolyPoints([]);
    setRectDraft(null);
    onNotify?.('success', 'Template konser 2D + denah konser asli dimuat (5 zona: rect + polygon).');
  };

  const selectedErrors = selectedZone ? validateInteractiveZone(selectedZone) : [];
  const cleanImageUrl = imageUrl.trim() ? imageUrl.trim() : null;

  return (
    <div className="space-y-4">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setActiveTab('editor')}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                activeTab === 'editor'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Mode Editor
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('preview')}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                activeTab === 'preview'
                  ? 'bg-pink-600 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Preview User
            </button>
          </div>

          {activeTab === 'editor' && (
            <>
              <span className="hidden h-5 w-px bg-slate-200 sm:inline-block" />
              <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1">
                <button
                  type="button"
                  onClick={() => {
                    setDrawTool('rect');
                    setPolyPoints([]);
                  }}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold ${
                    drawTool === 'rect'
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-700 hover:bg-slate-200/70'
                  }`}
                >
                  + Kotak (Rect)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDrawTool('polygon');
                    setRectDraft(null);
                  }}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold ${
                    drawTool === 'polygon'
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-700 hover:bg-slate-200/70'
                  }`}
                >
                  + Polygon (Multi-Titik)
                </button>
              </div>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {activeTab === 'editor' && drawTool === 'polygon' && polyPoints.length > 0 && (
            <>
              <span className="text-xs font-medium text-slate-500">
                {polyPoints.length} titik
              </span>
              <button
                type="button"
                onClick={() => setPolyPoints((prev) => prev.slice(0, -1))}
                className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                Undo Titik
              </button>
              <button
                type="button"
                onClick={() => setPolyPoints([])}
                className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleClosePolygon}
                disabled={polyPoints.length < 3}
                className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-40"
              >
                Tutup Polygon
              </button>
            </>
          )}

          <button
            type="button"
            onClick={handleLoadSampleTemplate}
            className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100"
          >
            Muat Template Konser
          </button>
        </div>
      </div>

      {/* PREVIEW USER TAB */}
      {activeTab === 'preview' ? (
        <div className="rounded-2xl bg-[#0B0F19] p-4 text-white md:p-6">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold">Live Preview Sisi User</h3>
              <p className="text-xs text-zinc-400">
                Klik zona di peta untuk menguji tampilan Zone Inspector Panel sebelum disimpan.
              </p>
            </div>
            <span className="rounded-full bg-pink-500/20 px-3 py-1 text-xs font-semibold text-pink-200">
              {zones.length} Zona Aktif
            </span>
          </div>
          <div className="flex flex-col gap-6 lg:flex-row">
            <div className="w-full lg:flex-1">
              <InteractiveZoneMap
                zones={zones}
                selectedZoneId={selectedZoneId}
                onSelectZone={(z) => setSelectedZoneId(z.id)}
                mapImageUrl={cleanImageUrl}
                viewBoxWidth={safeW}
                viewBoxHeight={safeH}
              />
            </div>
            <div className="w-full lg:w-96 shrink-0">
              <ZoneInspectorPanel
                zone={selectedZone}
                onBuyTicket={() =>
                  onNotify?.('info', 'Tombol beli hanya simulasi pada mode Preview Admin.')
                }
              />
            </div>
          </div>
        </div>
      ) : (
        /* EDITOR TAB */
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* LEFT: DRAWING CANVAS */}
          <div className="lg:col-span-7 space-y-3">
            <div className="rounded-xl border border-blue-100 bg-blue-50/70 px-3.5 py-2 text-xs text-blue-800">
              {drawTool === 'rect'
                ? 'Mode Kotak (Rect): Klik dan tahan lalu tarik di atas denah untuk membuat zona persegi.'
                : 'Mode Polygon: Klik titik berurutan mengikuti bentuk zona miring/melengkung, lalu klik "Tutup Polygon" atau klik kembali titik pertama.'}
            </div>

            <div
              ref={canvasRef}
              onPointerDown={handleCanvasPointerDown}
              onPointerMove={handleCanvasPointerMove}
              onPointerUp={handleCanvasPointerUp}
              onPointerLeave={() => {
                if (rectDraft) handleCanvasPointerUp();
              }}
              className="relative w-full cursor-crosshair overflow-hidden rounded-2xl border-2 border-slate-300 bg-[#0F172A] shadow-inner touch-none select-none"
              style={{ aspectRatio: `${safeW} / ${safeH}` }}
            >
              {cleanImageUrl ? (
                <Image
                  src={cleanImageUrl}
                  alt="Canvas Denah Venue"
                  fill
                  unoptimized
                  draggable={false}
                  sizes="(max-width: 1024px) 100vw, 60vw"
                  className="object-cover pointer-events-none select-none"
                />
              ) : (
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_15%,#1e293b_0%,#0f172a_75%)] pointer-events-none" />
              )}

              <svg
                viewBox={`0 0 ${safeW} ${safeH}`}
                className="absolute inset-0 h-full w-full"
                preserveAspectRatio="none"
              >
                {!cleanImageUrl && (
                  <g className="pointer-events-none select-none">
                    <rect
                      x={safeW * 0.25}
                      y={24}
                      width={safeW * 0.5}
                      height={64}
                      rx={10}
                      fill="#1E293B"
                      stroke="#64748B"
                      strokeWidth={2}
                    />
                    <text
                      x={safeW * 0.5}
                      y={58}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      fill="#F8FAFC"
                      fontSize={18}
                      fontWeight={800}
                      letterSpacing={2}
                    >
                      MAIN STAGE
                    </text>
                  </g>
                )}

                {/* Existing Zones */}
                {zones.map((zone) => {
                  const active = zone.id === selectedZoneId;
                  const center = getZoneCenter(zone);
                  return (
                    <g
                      key={zone.id}
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        setSelectedZoneId(zone.id);
                      }}
                      className="cursor-pointer"
                    >
                      {zone.shape === 'rect' && zone.rect ? (
                        <rect
                          x={zone.rect.x}
                          y={zone.rect.y}
                          width={zone.rect.width}
                          height={zone.rect.height}
                          rx={6}
                          fill={zone.color}
                          fillOpacity={active ? 0.55 : 0.28}
                          stroke={active ? '#FFFFFF' : zone.color}
                          strokeWidth={active ? 3 : 2}
                        />
                      ) : zone.polygonPoints ? (
                        <polygon
                          points={zone.polygonPoints}
                          fill={zone.color}
                          fillOpacity={active ? 0.55 : 0.28}
                          stroke={active ? '#FFFFFF' : zone.color}
                          strokeWidth={active ? 3 : 2}
                          strokeLinejoin="round"
                        />
                      ) : null}

                      {center && (
                        <text
                          x={center.x}
                          y={center.y}
                          textAnchor="middle"
                          dominantBaseline="middle"
                          fontSize={13}
                          fontWeight={700}
                          fill="#FFFFFF"
                          stroke="#0B0F19"
                          strokeWidth={3}
                          paintOrder="stroke"
                          className="pointer-events-none select-none"
                        >
                          {zone.code}
                        </text>
                      )}
                    </g>
                  );
                })}

                {/* Active Rect Draft */}
                {rectDraft && (
                  <rect
                    x={Math.min(rectDraft.start.x, rectDraft.current.x)}
                    y={Math.min(rectDraft.start.y, rectDraft.current.y)}
                    width={Math.abs(rectDraft.current.x - rectDraft.start.x)}
                    height={Math.abs(rectDraft.current.y - rectDraft.start.y)}
                    fill="#38BDF8"
                    fillOpacity={0.28}
                    stroke="#38BDF8"
                    strokeWidth={2.5}
                    strokeDasharray="6 4"
                  />
                )}

                {/* Active Polygon Draft */}
                {polyPoints.length > 0 && (
                  <g className="pointer-events-none">
                    <polyline
                      points={formatPolygonPoints(polyPoints)}
                      fill="none"
                      stroke="#38BDF8"
                      strokeWidth={2.5}
                      strokeDasharray="6 4"
                    />
                    {polyPoints.map((pt, idx) => (
                      <circle
                        key={`${pt.x}-${pt.y}-${idx}`}
                        cx={pt.x}
                        cy={pt.y}
                        r={idx === 0 ? 7 : 5}
                        fill={idx === 0 ? '#10B981' : '#38BDF8'}
                        stroke="#FFFFFF"
                        strokeWidth={2}
                      />
                    ))}
                  </g>
                )}
              </svg>
            </div>

            {/* Zone List */}
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900">
                  Daftar Zona ({zones.length})
                </h3>
              </div>
              {zones.length === 0 ? (
                <p className="py-4 text-center text-xs text-slate-500">
                  Belum ada zona. Gambar langsung di canvas atau klik &quot;Muat Template Konser&quot;.
                </p>
              ) : (
                <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                  {zones.map((zone) => {
                    const active = zone.id === selectedZoneId;
                    const hasErrors = validateInteractiveZone(zone).length > 0;
                    return (
                      <div
                        key={zone.id}
                        onClick={() => setSelectedZoneId(zone.id)}
                        className={`flex flex-wrap items-center justify-between gap-2 rounded-lg border p-2.5 cursor-pointer transition-colors ${
                          active
                            ? 'border-blue-500 bg-blue-50/70'
                            : 'border-slate-200 bg-slate-50 hover:bg-slate-100'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <span
                            className="h-3.5 w-3.5 rounded-full shrink-0"
                            style={{ backgroundColor: zone.color }}
                          />
                          <div>
                            <p className="text-xs font-bold text-slate-900">
                              {zone.code} — {zone.name}
                              {hasErrors && (
                                <span className="ml-2 rounded bg-red-100 px-1.5 py-0.5 text-[10px] font-semibold text-red-700">
                                  Perlu diperbaiki
                                </span>
                              )}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              {zone.category} &bull; {formatRupiah(zone.price)} &bull;{' '}
                              {zone.totalCapacity} kursi &bull;{' '}
                              {zone.stageDistanceMeters !== null
                                ? `${zone.stageDistanceMeters} m`
                                : '-'}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDuplicateZone(zone);
                            }}
                            className="rounded border border-slate-300 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                          >
                            Duplicate
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteZone(zone.id);
                            }}
                            className="rounded border border-red-200 bg-red-50 px-2 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-100"
                          >
                            Hapus
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* RIGHT: METADATA INSPECTOR FORM */}
          <div className="lg:col-span-5">
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="text-base font-bold text-slate-900">Metadata Zona</h3>
              {!selectedZone ? (
                <p className="mt-3 text-sm text-slate-500">
                  Pilih zona pada canvas atau gambar zona baru untuk mengatur kode, harga,
                  kapasitas, jarak ke stage, dan catatan sightline.
                </p>
              ) : (
                <div className="mt-4 space-y-3.5 text-sm">
                  {selectedErrors.length > 0 && (
                    <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                      <p className="font-bold">Validasi belum terpenuhi:</p>
                      <ul className="mt-1 list-disc pl-4 space-y-0.5">
                        {selectedErrors.map((err) => (
                          <li key={err}>{err}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">
                        Kode Zona *
                      </label>
                      <input
                        type="text"
                        value={selectedZone.code}
                        onChange={(e) =>
                          updateSelectedZone({ code: e.target.value.toUpperCase() })
                        }
                        placeholder="VIP-PIT"
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">
                        Kategori
                      </label>
                      <input
                        type="text"
                        value={selectedZone.category}
                        onChange={(e) => updateSelectedZone({ category: e.target.value })}
                        placeholder="VIP Standing / CAT 1 Seated"
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Nama Zona *
                    </label>
                    <input
                      type="text"
                      value={selectedZone.name}
                      onChange={(e) => updateSelectedZone({ name: e.target.value })}
                      placeholder="VIP Front Pit"
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">
                        Harga Tiket (Rp) *
                      </label>
                      <input
                        type="number"
                        min={0}
                        step={10000}
                        value={selectedZone.price}
                        onChange={(e) =>
                          updateSelectedZone({ price: Math.max(0, Number(e.target.value) || 0) })
                        }
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">
                        Total Kapasitas Kursi *
                      </label>
                      <input
                        type="number"
                        min={1}
                        step={1}
                        value={selectedZone.totalCapacity}
                        onChange={(e) => {
                          const cap = Math.floor(Number(e.target.value) || 0);
                          updateSelectedZone({
                            totalCapacity: cap,
                            availableSeats: Math.min(cap, Math.max(0, cap)),
                          });
                        }}
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">
                        Estimasi Jarak ke Stage (m)
                      </label>
                      <input
                        type="number"
                        min={0}
                        step={1}
                        value={selectedZone.stageDistanceMeters ?? ''}
                        onChange={(e) => {
                          const raw = e.target.value;
                          if (raw === '') {
                            updateSelectedZone({
                              stageDistanceMeters: null,
                              stageDistanceLabel: 'Belum tersedia',
                            });
                            return;
                          }
                          const num = Number(raw);
                          updateSelectedZone({
                            stageDistanceMeters: num,
                            stageDistanceLabel: Number.isFinite(num) && num >= 0 ? `±${num} m` : 'Belum tersedia',
                          });
                        }}
                        placeholder="15"
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">
                        Warna Zona
                      </label>
                      <div className="mt-1 flex items-center gap-1.5">
                        <input
                          type="color"
                          value={selectedZone.color}
                          onChange={(e) => updateSelectedZone({ color: e.target.value })}
                          className="h-9 w-10 cursor-pointer rounded border border-slate-300"
                        />
                        <div className="flex flex-wrap gap-1">
                          {COLOR_SWATCHES.map((swatch) => (
                            <button
                              key={swatch}
                              type="button"
                              aria-label={`Pilih warna ${swatch}`}
                              onClick={() => updateSelectedZone({ color: swatch })}
                              className="h-5 w-5 rounded-full border border-slate-300"
                              style={{ backgroundColor: swatch }}
                            />
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Preset Cepat Sightline
                    </label>
                    <select
                      value=""
                      onChange={(e) => {
                        if (e.target.value) {
                          updateSelectedZone({ sightlineNote: e.target.value });
                        }
                      }}
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-700 focus:border-blue-500 focus:outline-none"
                    >
                      <option value="">-- Pilih preset catatan sightline --</option>
                      {SIGHTLINE_PRESETS.map((preset) => (
                        <option key={preset} value={preset}>
                          {preset}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Catatan Sightline
                    </label>
                    <textarea
                      rows={3}
                      value={selectedZone.sightlineNote}
                      onChange={(e) => updateSelectedZone({ sightlineNote: e.target.value })}
                      placeholder="Contoh: Pandangan langsung ke panggung utama tanpa halangan..."
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      URL Foto POV (Opsional)
                    </label>
                    <input
                      type="url"
                      value={selectedZone.povImageUrl ?? ''}
                      onChange={(e) => updateSelectedZone({ povImageUrl: e.target.value })}
                      placeholder="https://..."
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
