'use client';

import Image from 'next/image';
import { formatRupiah } from '@/lib/format';
import { isZoneSoldOut, type InteractiveZone } from '@/lib/seat-map/zones';

interface ZoneInspectorPanelProps {
  zone: InteractiveZone | null;
  onBuyTicket: () => void;
  isBuying?: boolean;
  buyError?: string | null;
  isSampleLayout?: boolean;
}

export function ZoneInspectorPanel({
  zone,
  onBuyTicket,
  isBuying = false,
  buyError = null,
  isSampleLayout = false,
}: ZoneInspectorPanelProps) {
  if (!zone) {
    return (
      <div className="flex h-full min-h-[320px] flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white/95 p-6 text-center text-slate-500 shadow-xl">
        <p className="text-base font-semibold text-slate-800">Zone Inspector</p>
        <p className="mt-2 text-sm text-slate-500">
          Klik salah satu zona di peta 2D untuk melihat kapasitas, estimasi jarak ke
          panggung, harga kategori, dan catatan sightline.
        </p>
      </div>
    );
  }

  const soldOut = isZoneSoldOut(zone);
  const availabilityRatio =
    zone.totalCapacity > 0
      ? Math.min(100, Math.max(0, Math.round((zone.availableSeats / zone.totalCapacity) * 100)))
      : 0;

  return (
    <div className="flex h-full flex-col justify-between rounded-2xl border border-slate-200 bg-white/95 p-6 text-[#0B0F19] shadow-xl">
      <div>
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold tracking-wide text-slate-700">
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: soldOut ? '#9CA3AF' : zone.color }}
            />
            {zone.code}
          </span>
          <span
            className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
              soldOut
                ? 'bg-red-100 text-red-700'
                : 'bg-emerald-100 text-emerald-700'
            }`}
          >
            {soldOut ? 'Sold Out' : 'Tersedia'}
          </span>
        </div>

        <h2 className="mt-3 text-2xl font-extrabold text-[#0B0F19]">{zone.name}</h2>
        <div className="mt-1 flex flex-wrap items-center gap-2">
          <span className="text-sm font-medium text-slate-500">{zone.category}</span>
          <span className="rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
            {zone.seatingType}
          </span>
        </div>
        <p className="mt-2 text-2xl font-bold text-[#0B0F19]">
          {formatRupiah(zone.price)}
        </p>

        {/* POV Preview if available */}
        {zone.povImageUrl && (
          <div className="mt-4">
            <p className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
              Pemandangan dari Zona
            </p>
            <div className="relative h-32 overflow-hidden rounded-xl border border-slate-200">
              <Image
                src={zone.povImageUrl}
                alt={`Pemandangan dari ${zone.name}`}
                fill
                unoptimized
                sizes="384px"
                className="object-cover"
              />
            </div>
          </div>
        )}

        {/* Metrics */}
        <div className="mt-5 space-y-3 border-t border-slate-200 pt-4 text-sm">
          <div>
            <div className="flex items-center justify-between text-slate-600">
              <span>
                {zone.seatingType === 'Standing'
                  ? 'Kapasitas Orang'
                  : 'Ketersediaan Kursi'}
              </span>
              <span
                className={`font-bold ${
                  soldOut ? 'text-red-600' : 'text-emerald-700'
                }`}
              >
                {soldOut
                  ? `0 / ${zone.totalCapacity}`
                  : `${zone.availableSeats.toLocaleString('id-ID')} / ${zone.totalCapacity.toLocaleString('id-ID')}`}
              </span>
            </div>
            <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-200">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  soldOut ? 'bg-slate-400' : 'bg-emerald-500'
                }`}
                style={{ width: `${availabilityRatio}%` }}
              />
            </div>
          </div>

          <div className="flex items-center justify-between border-b border-slate-100 pb-2 text-slate-600">
            <span>Estimasi Jarak ke Stage</span>
            <span className="font-bold text-[#0B0F19]">
              {zone.stageDistanceMeters !== null
                ? `${zone.stageDistanceMeters} m`
                : zone.stageDistanceLabel}
            </span>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Catatan Sightline
            </p>
            <p className="mt-1 text-xs leading-relaxed text-slate-700">
              {zone.sightlineNote}
            </p>
          </div>
        </div>
      </div>

      {/* Action */}
      <div className="mt-6">
        <button
          type="button"
          onClick={onBuyTicket}
          disabled={isBuying || soldOut || isSampleLayout}
          aria-disabled={isBuying || soldOut || isSampleLayout}
          className={`w-full rounded-xl px-4 py-3 text-sm font-bold transition-colors shadow-md ${
            isBuying || soldOut || isSampleLayout
              ? 'cursor-not-allowed bg-slate-300 text-slate-600 shadow-none'
              : 'bg-pink-600 text-white hover:bg-pink-500 shadow-pink-900/30'
          }`}
        >
          {isSampleLayout
            ? 'Mode Preview (Data Contoh)'
            : isBuying
              ? 'Memproses...'
              : soldOut
                ? 'Kuota Zona Habis'
                : 'Beli Tiket Zona Ini'}
        </button>

        {isSampleLayout && (
          <p className="mt-2 text-center text-xs text-slate-500">
            Menampilkan layout contoh konser karena event belum memiliki data zona
            dari vendor.
          </p>
        )}

        {buyError && (
          <p className="mt-3 text-sm text-red-600" role="alert">
            {buyError}
          </p>
        )}
      </div>
    </div>
  );
}
