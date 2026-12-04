'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Check, Compass, Layers, Sparkles } from 'lucide-react';
import { apiClient } from '@/lib/api/client';
import { formatRupiah } from '@/lib/format';
import {
  DEFAULT_VIEWBOX_HEIGHT,
  DEFAULT_VIEWBOX_WIDTH,
  SAMPLE_CONCERT_MAP_HEIGHT,
  SAMPLE_CONCERT_MAP_IMAGE_URL,
  SAMPLE_CONCERT_MAP_WIDTH,
  SAMPLE_CONCERT_ZONES,
  isZoneSoldOut,
  parseAndNormalizeZones,
  resolvePackageMode,
  type EventPackageMode,
  type InteractiveZone,
} from '@/lib/seat-map/zones';
import { InteractiveZoneMap } from '@/components/seat-map/InteractiveZoneMap';
import { ZoneInspectorPanel } from '@/components/seat-map/ZoneInspectorPanel';

const STANDARD_BENEFITS = [
  'Poster atau denah venue statis untuk referensi cepat',
  'Pemilihan kategori section & kursi dasar (Assigned Seating)',
  'Anti-bot waiting room & atomic seat locking 3 menit',
  'Cocok untuk seminar, teater, atau venue berdenah sederhana',
];

const INTERACTIVE_BENEFITS = [
  'Peta zona 2D interaktif mendukung kotak (rect) & polygon miring/melengkung',
  'Zone Inspector Panel: kapasitas real-time, harga, & status sold out',
  'Estimasi jarak ke stage dalam meter + catatan sightline resmi vendor',
  'Ideal untuk konser stadion, festival, dan arena multi-tribun',
];

const SAMPLE_STANDARD_SEATS = [
  { id: 'A1', status: 'AVAILABLE' as const },
  { id: 'A2', status: 'TAKEN' as const },
  { id: 'A3', status: 'AVAILABLE' as const },
  { id: 'A4', status: 'AVAILABLE' as const },
  { id: 'A5', status: 'LOCKED' as const },
  { id: 'A6', status: 'AVAILABLE' as const },
  { id: 'B1', status: 'AVAILABLE' as const },
  { id: 'B2', status: 'AVAILABLE' as const },
  { id: 'B3', status: 'TAKEN' as const },
  { id: 'B4', status: 'AVAILABLE' as const },
  { id: 'B5', status: 'AVAILABLE' as const },
  { id: 'B6', status: 'TAKEN' as const },
];

interface LiveEventDetail {
  event_id: string;
  name: string;
  layout_image_url?: string | null;
  layout_image_width?: number;
  layout_image_height?: number;
  layout_zones?: unknown;
  seating_mode?: string | null;
  package_type?: string | null;
}

export function PackageShowcase() {
  const router = useRouter();
  const [previewMode, setPreviewMode] = useState<EventPackageMode>('INTERACTIVE');

  // Interactive preview state (auto-synced with live INTERACTIVE event if available)
  const [liveEventId, setLiveEventId] = useState<string | null>(null);
  const [liveEventName, setLiveEventName] = useState<string | null>(null);
  const [previewZones, setPreviewZones] = useState<InteractiveZone[]>(SAMPLE_CONCERT_ZONES);
  const [previewImageUrl, setPreviewImageUrl] = useState<string>(SAMPLE_CONCERT_MAP_IMAGE_URL);
  const [previewDims, setPreviewDims] = useState({
    width: SAMPLE_CONCERT_MAP_WIDTH,
    height: SAMPLE_CONCERT_MAP_HEIGHT,
  });
  const [selectedZone, setSelectedZone] = useState<InteractiveZone | null>(
    SAMPLE_CONCERT_ZONES[0] ?? null
  );
  const [previewNote, setPreviewNote] = useState<string | null>(null);

  // Standard preview interactive seat selection
  const [selectedStandardSeats, setSelectedStandardSeats] = useState<string[]>(['A3', 'A4']);

  // Attempt to hydrate Live Preview with a real ON_SALE INTERACTIVE event from backend;
  // falls back cleanly to SAMPLE_CONCERT_ZONES + concert-map-sample.jpg if unavailable.
  useEffect(() => {
    let active = true;
    apiClient
      .get<{ data?: { events?: Array<{ event_id?: string; seating_mode?: string; package_type?: string }> } }>(
        '/events',
        { params: { status: 'ON_SALE', limit: '6' } }
      )
      .then(async (res) => {
        if (!active) return;
        const list = Array.isArray(res.data?.data?.events) ? res.data.data.events : [];
        const interactiveCandidate = list.find(
          (ev) => ev?.event_id && resolvePackageMode(ev) === 'INTERACTIVE'
        );
        if (!interactiveCandidate?.event_id) return;

        const detailRes = await apiClient.get<{ data?: LiveEventDetail }>(
          `/events/${interactiveCandidate.event_id}`
        );
        if (!active) return;
        const detail = detailRes.data?.data;
        if (!detail) return;
        const parsed = parseAndNormalizeZones(detail.layout_zones);
        if (parsed.length === 0) return;

        setLiveEventId(detail.event_id);
        setLiveEventName(detail.name);
        setPreviewZones(parsed);
        setSelectedZone(parsed[0] ?? null);
        setPreviewImageUrl(detail.layout_image_url?.trim() || SAMPLE_CONCERT_MAP_IMAGE_URL);
        setPreviewDims({
          width: detail.layout_image_width || DEFAULT_VIEWBOX_WIDTH,
          height: detail.layout_image_height || DEFAULT_VIEWBOX_HEIGHT,
        });
      })
      .catch(() => {
        // Silent safe fallback to bundled sample concert map
      });

    return () => {
      active = false;
    };
  }, []);

  const toggleStandardSeat = (seatId: string, status: string) => {
    if (status !== 'AVAILABLE') return;
    setSelectedStandardSeats((prev) =>
      prev.includes(seatId) ? prev.filter((id) => id !== seatId) : [...prev, seatId]
    );
  };

  const isLiveBacked = liveEventId !== null;

  return (
    <section id="packages" className="border-t border-[#E2E8F0] bg-[#FAFAFA] px-6 py-20">
      <div className="mx-auto max-w-6xl">
        <div className="max-w-2xl">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E2E8F0] bg-white px-3 py-1 text-xs font-semibold text-[#4D4D4D] shadow-sm">
            <Layers className="h-3.5 w-3.5 text-[#D08080]" aria-hidden="true" />
            Perbandingan Paket Ticketing
          </span>
          <h2 className="mt-4 text-3xl font-bold tracking-tight text-[#171717] sm:text-4xl">
            Pilih Pengalaman Denah Sesuai Skala Event
          </h2>
          <p className="mt-3 text-base leading-relaxed text-[#4D4D4D]">
            Bandingkan alur cepat paket <strong>STANDARD</strong> dengan eksplorasi visual
            2D paket <strong>INTERACTIVE</strong> yang membantu pembeli memahami jarak ke
            panggung dan sudut pandang sebelum checkout.
          </p>
        </div>

        {/* Comparison Cards */}
        <div className="mt-10 grid gap-6 md:grid-cols-2">
          {/* STANDARD */}
          <div className="flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm transition-shadow hover:shadow-md">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold uppercase tracking-wider text-slate-700">
                  STANDARD
                </span>
                <span className="text-xs font-medium text-slate-500">
                  Denah Statis &amp; Kursi Dasar
                </span>
              </div>

              <h3 className="mt-5 text-xl font-bold text-[#171717]">
                Layout Dasar + Poster Statis
              </h3>
              <p className="mt-1.5 text-sm text-[#4D4D4D]">
                Ringan, cepat dimuat, dan langsung mengarahkan pembeli ke pemilihan section
                serta kursi standar.
              </p>
              <ul className="mt-5 space-y-2.5 text-sm text-[#4D4D4D]">
                {STANDARD_BENEFITS.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="mt-6 border-t border-slate-100 pt-4">
              <a
                href="#live-preview"
                onClick={() => setPreviewMode('STANDARD')}
                className="inline-flex h-10 w-full items-center justify-center rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-[#171717] transition-colors hover:bg-slate-50"
              >
                Lihat Live Preview STANDARD
              </a>
            </div>
          </div>

          {/* INTERACTIVE */}
          <div className="flex flex-col justify-between rounded-2xl border-2 border-[#D08080] bg-white p-6 shadow-md transition-shadow hover:shadow-lg">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-[#FAF2F2] px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#B85C5C]">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  INTERACTIVE
                </span>
                <span className="text-xs font-semibold text-[#B85C5C]">
                  Rekomendasi Konser &amp; Stadion
                </span>
              </div>

              <h3 className="mt-5 text-xl font-bold text-[#171717]">
                Interactive 2D Seat Map + Zone Inspector
              </h3>
              <p className="mt-1.5 text-sm text-[#4D4D4D]">
                Pengunjung dapat mengeksplorasi zona kotak maupun polygon melengkung, melihat
                jarak ke panggung, serta catatan sightline sebelum membeli.
              </p>
              <ul className="mt-5 space-y-2.5 text-sm text-[#4D4D4D]">
                {INTERACTIVE_BENEFITS.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#D08080]" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="mt-6 border-t border-slate-100 pt-4">
              <a
                href="#live-preview"
                onClick={() => setPreviewMode('INTERACTIVE')}
                className="inline-flex h-10 w-full items-center justify-center rounded-lg bg-[#D08080] px-4 text-sm font-semibold text-[#171717] transition-colors hover:bg-[#C47070]"
              >
                Coba Live Preview INTERACTIVE
              </a>
            </div>
          </div>
        </div>

        {/* Live Preview Console (STANDARD & INTERACTIVE Switcher) */}
        <div
          id="live-preview"
          className="mt-14 rounded-2xl border border-slate-800 bg-[#0B0F19] p-5 text-white shadow-2xl md:p-8"
        >
          <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-pink-500/20 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-pink-200">
                <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                {isLiveBacked && previewMode === 'INTERACTIVE'
                  ? `Tersinkronisasi Live: ${liveEventName}`
                  : 'Live Preview Interaktif — Denah Konser Asli'}
              </span>
              <h3 className="mt-2.5 text-2xl font-bold tracking-tight">
                {previewMode === 'INTERACTIVE'
                  ? 'Paket INTERACTIVE: Peta Zona 2D + Zone Inspector'
                  : 'Paket STANDARD: Denah Statis + Pemilihan Kursi Dasar'}
              </h3>
              <p className="mt-1 text-sm text-zinc-400">
                {previewMode === 'INTERACTIVE'
                  ? 'Klik langsung zona di atas denah konser atau gunakan tombol zona cepat untuk melihat kapasitas, jarak ke stage (m), harga, dan catatan sightline.'
                  : 'Bandingkan dengan paket STANDARD: pembeli melihat poster/denah statis lalu memilih nomor kursi pada grid dasar.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-xl border border-zinc-700 bg-zinc-900 p-1">
                <button
                  type="button"
                  onClick={() => setPreviewMode('INTERACTIVE')}
                  aria-pressed={previewMode === 'INTERACTIVE'}
                  className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    previewMode === 'INTERACTIVE'
                      ? 'bg-[#D08080] text-[#0B0F19]'
                      : 'text-zinc-300 hover:text-white'
                  }`}
                >
                  INTERACTIVE
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewMode('STANDARD')}
                  aria-pressed={previewMode === 'STANDARD'}
                  className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    previewMode === 'STANDARD'
                      ? 'bg-white text-[#0B0F19]'
                      : 'text-zinc-300 hover:text-white'
                  }`}
                >
                  STANDARD
                </button>
              </div>

              <Link
                href={liveEventId ? `/customer/map/${liveEventId}` : '/customer/dashboard'}
                className="inline-flex h-9 items-center justify-center rounded-lg border border-zinc-700 bg-zinc-900 px-3.5 text-xs font-semibold text-white transition-colors hover:border-[#D08080]"
              >
                {liveEventId ? 'Buka Peta Event Live →' : 'Buka Katalog Event →'}
              </Link>
            </div>
          </div>

          {previewMode === 'STANDARD' ? (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              {/* Static Concert Poster */}
              <div className="lg:col-span-7 overflow-hidden rounded-2xl border border-zinc-700/80 bg-zinc-950">
                <div className="relative aspect-[4/3] w-full">
                  <Image
                    src={SAMPLE_CONCERT_MAP_IMAGE_URL}
                    alt="Denah Konser Statis (Paket STANDARD)"
                    fill
                    unoptimized
                    sizes="(max-width: 1024px) 100vw, 60vw"
                    className="object-contain"
                  />
                </div>
              </div>

              {/* Interactive Basic Seat Grid Demo */}
              <div className="lg:col-span-5 flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 text-[#0B0F19] shadow-xl">
                <div>
                  <span className="inline-block rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold uppercase tracking-wider text-slate-700">
                    Section CAT 1 — Assigned Seating
                  </span>
                  <h4 className="mt-2.5 text-xl font-bold">Pilih Kursi Dasar</h4>
                  <p className="mt-1 text-xs text-slate-500">
                    Klik kursi berwarna hijau untuk simulasi pemilihan kursi pada paket STANDARD.
                  </p>

                  <div className="mt-4 grid grid-cols-6 gap-2">
                    {SAMPLE_STANDARD_SEATS.map((seat) => {
                      const isSelected = selectedStandardSeats.includes(seat.id);
                      const disabled = seat.status !== 'AVAILABLE';
                      return (
                        <button
                          key={seat.id}
                          type="button"
                          disabled={disabled}
                          onClick={() => toggleStandardSeat(seat.id, seat.status)}
                          aria-pressed={isSelected}
                          className={`rounded-lg py-2 text-xs font-bold transition-colors ${
                            isSelected
                              ? 'bg-blue-600 text-white'
                              : seat.status === 'AVAILABLE'
                                ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                                : seat.status === 'LOCKED'
                                  ? 'cursor-not-allowed bg-amber-200 text-amber-900'
                                  : 'cursor-not-allowed bg-slate-200 text-slate-400'
                          }`}
                        >
                          {seat.id}
                        </button>
                      );
                    })}
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-3 text-[11px] text-slate-500">
                    <span className="flex items-center gap-1">
                      <span className="h-3 w-3 rounded bg-emerald-100 border border-emerald-300" />
                      Tersedia
                    </span>
                    <span className="flex items-center gap-1">
                      <span className="h-3 w-3 rounded bg-blue-600" />
                      Dipilih
                    </span>
                    <span className="flex items-center gap-1">
                      <span className="h-3 w-3 rounded bg-amber-200" />
                      Dikunci
                    </span>
                    <span className="flex items-center gap-1">
                      <span className="h-3 w-3 rounded bg-slate-200" />
                      Terjual
                    </span>
                  </div>
                </div>

                <div className="mt-6 border-t border-slate-200 pt-4">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-600">
                      Kursi terpilih ({selectedStandardSeats.length})
                    </span>
                    <span className="font-bold text-[#0B0F19]">
                      {formatRupiah(selectedStandardSeats.length * 1750000)}
                    </span>
                  </div>
                  <Link
                    href="/customer/dashboard"
                    className="mt-3 inline-flex w-full items-center justify-center rounded-xl bg-[#171717] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800"
                  >
                    Lanjut ke Katalog Event
                  </Link>
                </div>
              </div>
            </div>
          ) : (
            <>
              {/* Quick Zone Selector Pills */}
              <div className="mb-5 flex flex-wrap items-center gap-2">
                {previewZones.map((zone) => {
                  const active = selectedZone?.id === zone.id;
                  const soldOut = isZoneSoldOut(zone);
                  return (
                    <button
                      key={zone.id}
                      type="button"
                      onClick={() => {
                        setSelectedZone(zone);
                        setPreviewNote(null);
                      }}
                      aria-pressed={active}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                        active
                          ? 'border-white bg-white text-[#0B0F19]'
                          : 'border-zinc-700 bg-zinc-900 text-zinc-200 hover:border-[#D08080]'
                      }`}
                    >
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: soldOut ? '#9CA3AF' : zone.color }}
                      />
                      <span>{zone.code}</span>
                      {soldOut && (
                        <span className="text-[10px] uppercase text-red-400">(Habis)</span>
                      )}
                    </button>
                  );
                })}
              </div>

              {previewNote && (
                <div
                  role="status"
                  className="mb-4 rounded-xl border border-amber-400/40 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-200"
                >
                  {previewNote}
                </div>
              )}

              <div className="flex flex-col gap-6 lg:flex-row">
                <div className="w-full lg:flex-1">
                  <InteractiveZoneMap
                    zones={previewZones}
                    selectedZoneId={selectedZone?.id ?? null}
                    onSelectZone={(zone) => {
                      setSelectedZone(zone);
                      setPreviewNote(null);
                    }}
                    mapImageUrl={previewImageUrl}
                    viewBoxWidth={previewDims.width}
                    viewBoxHeight={previewDims.height}
                    isSampleLayout={!isLiveBacked}
                  />
                </div>
                <div className="w-full lg:w-96 shrink-0">
                  <ZoneInspectorPanel
                    zone={selectedZone}
                    onBuyTicket={() => {
                      if (liveEventId) {
                        router.push(`/customer/map/${liveEventId}`);
                      } else {
                        setPreviewNote(
                          'Ini adalah mode simulasi interaktif dengan denah konser asli. Pilih event aktif di katalog untuk membeli tiket.'
                        );
                      }
                    }}
                    isSampleLayout={!isLiveBacked}
                  />
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
