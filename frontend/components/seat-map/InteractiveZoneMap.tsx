'use client';

import { useRef, useState } from 'react';
import Image from 'next/image';
import {
  DEFAULT_VIEWBOX_HEIGHT,
  DEFAULT_VIEWBOX_WIDTH,
  getZoneCenter,
  isZoneSoldOut,
  type InteractiveZone,
} from '@/lib/seat-map/zones';

interface InteractiveZoneMapProps {
  zones: InteractiveZone[];
  selectedZoneId: string | null;
  onSelectZone: (zone: InteractiveZone) => void;
  mapImageUrl?: string | null;
  viewBoxWidth?: number;
  viewBoxHeight?: number;
  onRefresh?: () => void;
  refreshing?: boolean;
  isSampleLayout?: boolean;
}

const MIN_ZOOM = 1;
const MAX_ZOOM = 5;
const ZOOM_STEP = 1.25;
const DRAG_THRESHOLD = 4;

export function InteractiveZoneMap({
  zones,
  selectedZoneId,
  onSelectZone,
  mapImageUrl,
  viewBoxWidth = DEFAULT_VIEWBOX_WIDTH,
  viewBoxHeight = DEFAULT_VIEWBOX_HEIGHT,
  onRefresh,
  refreshing = false,
  isSampleLayout = false,
}: InteractiveZoneMapProps) {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [hoveredZoneId, setHoveredZoneId] = useState<string | null>(null);

  const dragRef = useRef<{
    startX: number;
    startY: number;
    panX: number;
    panY: number;
    moved: boolean;
  } | null>(null);
  const movedRef = useRef(false);

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    dragRef.current = {
      startX: event.clientX,
      startY: event.clientY,
      panX: pan.x,
      panY: pan.y,
      moved: false,
    };
    movedRef.current = false;
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    if (event.buttons === 0) {
      dragRef.current = null;
      return;
    }
    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    if (Math.abs(dx) > DRAG_THRESHOLD || Math.abs(dy) > DRAG_THRESHOLD) {
      drag.moved = true;
      movedRef.current = true;
    }
    if (drag.moved) {
      setPan({ x: drag.panX + dx, y: drag.panY + dy });
    }
  };

  const endDrag = () => {
    dragRef.current = null;
  };

  const handleZoneClick = (zone: InteractiveZone) => {
    if (movedRef.current) return;
    onSelectZone(zone);
  };

  const handleZoneKeyDown = (
    event: React.KeyboardEvent<SVGGElement>,
    zone: InteractiveZone
  ) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onSelectZone(zone);
    }
  };

  const handleWheel = (event: React.WheelEvent<HTMLDivElement>) => {
    // Only capture wheel zoom when Ctrl/Meta is held or already zoomed in,
    // so normal page scrolling is never hijacked.
    if (!event.ctrlKey && !event.metaKey && zoom <= MIN_ZOOM) return;
    event.preventDefault();
    const factor = event.deltaY < 0 ? ZOOM_STEP : 1 / ZOOM_STEP;
    setZoom((current) => {
      const next = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, current * factor));
      if (next <= MIN_ZOOM) setPan({ x: 0, y: 0 });
      return next;
    });
  };

  const safeWidth = viewBoxWidth > 0 ? viewBoxWidth : DEFAULT_VIEWBOX_WIDTH;
  const safeHeight = viewBoxHeight > 0 ? viewBoxHeight : DEFAULT_VIEWBOX_HEIGHT;
  const labelFontSize = Math.max(13, Math.round(safeWidth / 52));
  const soldOutLabelSize = Math.max(11, Math.round(safeWidth / 66));
  const cleanImageUrl = mapImageUrl?.trim() ? mapImageUrl.trim() : null;

  return (
    <div className="w-full">
      {/* Toolbar */}
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setZoom((current) => Math.min(MAX_ZOOM, current * ZOOM_STEP))}
          disabled={zoom >= MAX_ZOOM}
          aria-label="Zoom in"
          className="h-9 w-9 rounded-lg border border-zinc-700 bg-zinc-900 text-lg font-bold text-white hover:border-[#D08080] disabled:opacity-40"
        >
          +
        </button>
        <button
          type="button"
          onClick={() => setZoom((current) => Math.max(MIN_ZOOM, current / ZOOM_STEP))}
          disabled={zoom <= MIN_ZOOM}
          aria-label="Zoom out"
          className="h-9 w-9 rounded-lg border border-zinc-700 bg-zinc-900 text-lg font-bold text-white hover:border-[#D08080] disabled:opacity-40"
        >
          -
        </button>
        <button
          type="button"
          onClick={() => {
            setZoom(1);
            setPan({ x: 0, y: 0 });
          }}
          className="h-9 rounded-lg border border-zinc-700 bg-zinc-900 px-3 text-sm text-white hover:border-[#D08080]"
        >
          Reset
        </button>
        <span className="text-xs text-zinc-400">{Math.round(zoom * 100)}%</span>

        <div className="ml-auto flex items-center gap-2">
          {isSampleLayout && (
            <span className="rounded-full border border-amber-400/40 bg-amber-500/15 px-2.5 py-1 text-xs font-medium text-amber-200">
              Preview Layout Contoh
            </span>
          )}
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={refreshing}
              className="h-9 rounded-lg border border-zinc-700 bg-zinc-900 px-3 text-sm font-medium text-white hover:border-[#D08080] disabled:opacity-50"
            >
              {refreshing ? 'Memuat...' : 'Refresh Kuota'}
            </button>
          )}
        </div>
      </div>

      {/* 2D Interactive Canvas */}
      <div
        className="relative mx-auto w-full max-h-[680px] overflow-hidden rounded-2xl border border-zinc-700/80 bg-[#07090F] shadow-lg touch-none select-none"
        style={{ aspectRatio: `${safeWidth} / ${safeHeight}` }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onWheel={handleWheel}
      >
        <div
          className="absolute inset-0"
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transformOrigin: '0 0',
          }}
        >
          {cleanImageUrl ? (
            <Image
              src={cleanImageUrl}
              alt="Venue Map"
              fill
              unoptimized
              draggable={false}
              sizes="(max-width: 768px) 100vw, 70vw"
              className="object-contain select-none"
            />
          ) : (
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_15%,#1f2937_0%,#0f172a_70%,#090d16_100%)]" />
          )}

          <svg
            viewBox={`0 0 ${safeWidth} ${safeHeight}`}
            className="absolute inset-0 h-full w-full"
            preserveAspectRatio="xMidYMid meet"
            role="img"
            aria-label="Peta zona interaktif 2D"
          >
            {/* Stage reference indicator when no vendor background image is uploaded */}
            {!cleanImageUrl && (
              <g className="pointer-events-none select-none">
                <rect
                  x={safeWidth * 0.25}
                  y={24}
                  width={safeWidth * 0.5}
                  height={68}
                  rx={12}
                  fill="#1E293B"
                  stroke="#64748B"
                  strokeWidth={2}
                />
                <text
                  x={safeWidth * 0.5}
                  y={62}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fill="#F8FAFC"
                  fontSize={Math.max(15, safeWidth / 40)}
                  fontWeight={800}
                  letterSpacing={2}
                >
                  MAIN STAGE
                </text>
              </g>
            )}

            {zones.map((zone) => {
              const soldOut = isZoneSoldOut(zone);
              const selected = selectedZoneId === zone.id;
              const hovered = hoveredZoneId === zone.id;
              const center = getZoneCenter(zone);

              const fillColor = soldOut ? '#6B7280' : zone.color;
              const fillOpacity = soldOut
                ? 0.35
                : selected
                  ? 0.65
                  : hovered
                    ? 0.45
                    : 0.28;
              const strokeColor = soldOut
                ? '#9CA3AF'
                : selected
                  ? '#FFFFFF'
                  : zone.color;
              const strokeWidth = selected ? 3.5 : hovered ? 2.5 : 2;

              return (
                <g
                  key={zone.id}
                  role="button"
                  tabIndex={0}
                  aria-label={`Zona ${zone.name} (${zone.code}) - ${
                    soldOut ? 'Kuota habis' : `${zone.availableSeats} kursi tersedia`
                  }`}
                  aria-pressed={selected}
                  onClick={() => handleZoneClick(zone)}
                  onKeyDown={(e) => handleZoneKeyDown(e, zone)}
                  onMouseEnter={() => setHoveredZoneId(zone.id)}
                  onMouseLeave={() => setHoveredZoneId((prev) => (prev === zone.id ? null : prev))}
                  className="cursor-pointer outline-none"
                >
                  {zone.shape === 'rect' && zone.rect ? (
                    <rect
                      x={zone.rect.x}
                      y={zone.rect.y}
                      width={zone.rect.width}
                      height={zone.rect.height}
                      rx={8}
                      fill={fillColor}
                      fillOpacity={fillOpacity}
                      stroke={strokeColor}
                      strokeWidth={strokeWidth}
                      className="transition-all duration-200"
                    />
                  ) : zone.polygonPoints ? (
                    <polygon
                      points={zone.polygonPoints}
                      fill={fillColor}
                      fillOpacity={fillOpacity}
                      stroke={strokeColor}
                      strokeWidth={strokeWidth}
                      strokeLinejoin="round"
                      className="transition-all duration-200"
                    />
                  ) : null}

                  {center && (
                    <g className="pointer-events-none select-none">
                      {zones.length <= 6 || selected || hovered || zoom >= 1.6 ? (
                        <>
                          <rect
                            x={center.x - Math.max(40, zone.code.length * (labelFontSize * 0.4) + 12)}
                            y={center.y - (soldOut ? labelFontSize * 1.0 : labelFontSize * 0.68)}
                            width={Math.max(80, zone.code.length * (labelFontSize * 0.8) + 24)}
                            height={soldOut ? labelFontSize * 2.0 : labelFontSize * 1.36}
                            rx={8}
                            fill="#0B0F19"
                            fillOpacity={selected ? 0.94 : 0.82}
                            stroke={selected ? '#FFFFFF' : fillColor}
                            strokeWidth={selected ? 2.2 : 1.4}
                          />
                          <text
                            x={center.x}
                            y={soldOut ? center.y - labelFontSize * 0.34 : center.y + 1}
                            textAnchor="middle"
                            dominantBaseline="middle"
                            fontSize={labelFontSize}
                            fontWeight={700}
                            fill="#FFFFFF"
                          >
                            {zone.code}
                          </text>
                          {soldOut && (
                            <text
                              x={center.x}
                              y={center.y + labelFontSize * 0.58}
                              textAnchor="middle"
                              dominantBaseline="middle"
                              fontSize={soldOutLabelSize}
                              fontWeight={800}
                              fill="#FCA5A5"
                            >
                              SOLD OUT
                            </text>
                          )}
                        </>
                      ) : (
                        <text
                          x={center.x}
                          y={center.y}
                          textAnchor="middle"
                          dominantBaseline="middle"
                          fontSize={Math.max(11, Math.round(labelFontSize * 0.78))}
                          fontWeight={700}
                          fill="#FFFFFF"
                          stroke="#0B0F19"
                          strokeWidth={3}
                          paintOrder="stroke"
                        >
                          {zone.code}
                        </text>
                      )}
                    </g>
                  )}
                </g>
              );
            })}
          </svg>

          {zones.length === 0 && (
            <div className="absolute inset-0 flex items-center justify-center bg-slate-950/70 px-6 text-center text-sm text-slate-300">
              Peta zona interaktif belum dikonfigurasi untuk event ini.
            </div>
          )}
        </div>
      </div>

      {/* Legend */}
      <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-zinc-400">
        <span className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-sm border border-white bg-[#D08080]/70" />
          Zona Aktif
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-sm border border-zinc-400 bg-zinc-500/40" />
          Habis (Sold Out)
        </span>
        <span className="ml-auto hidden sm:inline">
          Tips: Klik zona untuk inspeksi detail, drag untuk menggeser peta.
        </span>
      </div>
    </div>
  );
}
