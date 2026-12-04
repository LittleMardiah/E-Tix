'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  apiClient,
  createIdempotencyKey,
  getApiErrorMessage,
} from '@/lib/api/client';
import { Button } from '@/components/ui/Button';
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
  type RawZoneData,
} from '@/lib/seat-map/zones';
import { InteractiveZoneMap } from '@/components/seat-map/InteractiveZoneMap';
import { ZoneInspectorPanel } from '@/components/seat-map/ZoneInspectorPanel';
import {
  StandardMapView,
  type StandardSectionItem,
} from '@/components/seat-map/StandardMapView';

type EventDetailData = {
  event_id?: string;
  name?: string;
  package_type?: string | null;
  seating_mode?: string | null;
  layout_image_url?: string | null;
  layout_image_width?: number;
  layout_image_height?: number;
  layout_zones?: RawZoneData[] | string | null;
  sections?: StandardSectionItem[];
};

export default function InteractiveMapPage() {
  const params = useParams();
  const router = useRouter();
  const eventId = Array.isArray(params?.eventId)
    ? params.eventId[0]
    : params?.eventId;

  const [eventData, setEventData] = useState<EventDetailData | null>(null);
  const [zones, setZones] = useState<InteractiveZone[]>([]);
  const [usingSampleZones, setUsingSampleZones] = useState(false);
  const [selectedZone, setSelectedZone] = useState<InteractiveZone | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [isBuying, setIsBuying] = useState(false);
  const [buyError, setBuyError] = useState<string | null>(null);

  const loadMap = useCallback(
    async (mode: 'initial' | 'refresh' = 'initial') => {
      if (!eventId) return;
      if (mode === 'initial') setLoading(true);
      else setRefreshing(true);
      setError(null);

      try {
        const res = await apiClient.get<{ data?: EventDetailData }>(
          `/events/${eventId}`
        );
        const data: EventDetailData | null = res.data?.data ?? null;
        setEventData(data);

        const parsedZones = parseAndNormalizeZones(data?.layout_zones);
        const packageMode = resolvePackageMode(data);

        if (packageMode === 'INTERACTIVE' && parsedZones.length === 0) {
          setZones(SAMPLE_CONCERT_ZONES);
          setUsingSampleZones(true);
          setSelectedZone((current) => current ?? SAMPLE_CONCERT_ZONES[0] ?? null);
        } else {
          setZones(parsedZones);
          setUsingSampleZones(false);
          setSelectedZone((current) => {
            if (!current) return parsedZones[0] ?? null;
            return parsedZones.find((zone) => zone.id === current.id) ?? parsedZones[0] ?? null;
          });
        }

        if (mode === 'refresh') {
          setNotice(
            `Kuota diperbarui ${new Date().toLocaleTimeString('id-ID', {
              hour: '2-digit',
              minute: '2-digit',
            })}`
          );
        }
      } catch (err) {
        console.error('Gagal load map', err);
        setError(getApiErrorMessage(err, 'Gagal memuat data peta event.'));
        if (mode === 'initial') {
          setZones([]);
          setSelectedZone(null);
          setUsingSampleZones(false);
        }
      } finally {
        if (mode === 'initial') setLoading(false);
        else setRefreshing(false);
      }
    },
    [eventId]
  );

  useEffect(() => {
    void loadMap('initial');
  }, [loadMap]);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 4000);
    return () => clearTimeout(timer);
  }, [notice]);

  const handleBuyTicket = async () => {
    if (!selectedZone || !eventId || isBuying || usingSampleZones) return;
    if (isZoneSoldOut(selectedZone)) return;

    setIsBuying(true);
    setBuyError(null);
    try {
      const res = await apiClient.post<{
        data: {
          event_id: string;
          zone_name: string;
          quantity: number;
          status: string;
          booking_id?: string;
        };
      }>(
        '/bookings/zoned',
        {
          event_id: eventId,
          zone_name: selectedZone.name,
          quantity: 1,
        },
        {
          headers: {
            'X-Idempotency-Key': createIdempotencyKey(),
          },
        }
      );

      const bookingId = res.data?.data?.booking_id;
      if (!bookingId) {
        setBuyError(
          'Tiket zona berhasil dibuat, tetapi server tidak mengembalikan booking_id.'
        );
        return;
      }
      setNotice('Tiket berhasil diproses! Mengalihkan ke halaman tiket...');
      router.push('/customer/my-tickets');
    } catch (err: unknown) {
      const status = (err as { response?: { status?: number } })?.response?.status;
      if (status === 409) {
        setBuyError(
          getApiErrorMessage(
            err,
            'Kuota zona baru saja habis atau permintaan sedang diproses. Memperbarui kuota...'
          )
        );
        void loadMap('refresh');
      } else if (status === 401) {
        setBuyError('Sesi login Anda berakhir. Silakan login kembali untuk membeli tiket.');
      } else if (status === 404) {
        setBuyError('Zona tidak tersedia atau event belum dibuka untuk penjualan.');
      } else {
        setBuyError(getApiErrorMessage(err, 'Gagal memproses tiket zona.'));
      }
    } finally {
      setIsBuying(false);
    }
  };

  const packageMode: EventPackageMode = resolvePackageMode(eventData);
  const viewBoxWidth = usingSampleZones
    ? SAMPLE_CONCERT_MAP_WIDTH
    : eventData?.layout_image_width || DEFAULT_VIEWBOX_WIDTH;
  const viewBoxHeight = usingSampleZones
    ? SAMPLE_CONCERT_MAP_HEIGHT
    : eventData?.layout_image_height || DEFAULT_VIEWBOX_HEIGHT;

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <p className="text-[#4D4D4D]">Memuat peta event...</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Button href={`/customer/events/${eventId ?? ''}`} variant="outline">
          &larr; Kembali ke Detail Event
        </Button>
        <span
          className={`rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider ${
            packageMode === 'INTERACTIVE'
              ? 'bg-pink-100 text-pink-700'
              : 'bg-slate-200 text-slate-700'
          }`}
        >
          Paket {packageMode}
        </span>
      </div>

      <div className="rounded-2xl bg-[#0B0F19] p-4 text-white font-sans md:p-8">
        <div className="mb-6 flex flex-col gap-1 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="text-2xl font-bold">
              {packageMode === 'INTERACTIVE'
                ? 'Interactive 2D Seat Map'
                : 'Denah Event'}{' '}
              - {eventData?.name ?? eventId}
            </h1>
            <p className="text-sm text-zinc-400">
              {packageMode === 'INTERACTIVE'
                ? 'Klik zona pada peta 2D untuk melihat kapasitas, jarak ke panggung, harga, dan catatan sightline.'
                : 'Tampilan denah statis untuk paket STANDARD.'}
            </p>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-200"
          >
            <span>{error}</span>
            <button
              type="button"
              onClick={() => void loadMap('initial')}
              className="rounded-lg border border-red-400/50 px-3 py-1 text-xs font-semibold text-red-100 hover:bg-red-500/20"
            >
              Coba Lagi
            </button>
          </div>
        )}

        {notice && (
          <div
            role="status"
            className="mb-4 rounded-xl border border-green-500/40 bg-green-500/10 px-4 py-3 text-sm text-green-300"
          >
            {notice}
          </div>
        )}

        {packageMode === 'STANDARD' ? (
          <StandardMapView
            eventId={eventId ?? ''}
            eventName={eventData?.name}
            mapImageUrl={eventData?.layout_image_url}
            sections={eventData?.sections ?? []}
          />
        ) : (
          <div className="flex flex-col gap-8 lg:flex-row">
            {/* INTERACTIVE 2D MAP */}
            <div className="w-full lg:flex-1">
              <InteractiveZoneMap
                zones={zones}
                selectedZoneId={selectedZone?.id ?? null}
                onSelectZone={(zone) => {
                  setSelectedZone(zone);
                  setBuyError(null);
                }}
                mapImageUrl={
                  usingSampleZones
                    ? SAMPLE_CONCERT_MAP_IMAGE_URL
                    : eventData?.layout_image_url
                }
                viewBoxWidth={viewBoxWidth}
                viewBoxHeight={viewBoxHeight}
                onRefresh={() => void loadMap('refresh')}
                refreshing={refreshing}
                isSampleLayout={usingSampleZones}
              />
            </div>

            {/* ZONE INSPECTOR PANEL */}
            <div className="w-full lg:w-96 shrink-0">
              <ZoneInspectorPanel
                zone={selectedZone}
                onBuyTicket={handleBuyTicket}
                isBuying={isBuying}
                buyError={buyError}
                isSampleLayout={usingSampleZones}
              />
            </div>

            {/* MOBILE ZONE LIST */}
            <div className="w-full space-y-3 lg:hidden">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-400">
                Daftar Zona
              </h2>
              {zones.length === 0 ? (
                <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-4 text-center text-sm text-zinc-400">
                  Peta area belum tersedia untuk event ini.
                </div>
              ) : (
                zones.map((zone) => {
                  const soldOut = isZoneSoldOut(zone);
                  const active = selectedZone?.id === zone.id;
                  return (
                    <button
                      key={zone.id}
                      type="button"
                      onClick={() => {
                        setSelectedZone(zone);
                        setBuyError(null);
                      }}
                      className={`w-full rounded-xl border p-4 text-left transition-colors ${
                        active
                          ? 'border-[#D08080] bg-zinc-800/90'
                          : 'border-zinc-800 bg-zinc-900 hover:border-zinc-700'
                      } ${soldOut ? 'opacity-65' : ''}`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-white">
                          {zone.name} ({zone.code})
                        </span>
                        <span className="text-sm font-bold text-pink-400">
                          {formatRupiah(zone.price)}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-zinc-400">
                        {zone.category} &bull; Jarak:{' '}
                        {zone.stageDistanceMeters !== null
                          ? `${zone.stageDistanceMeters} m`
                          : zone.stageDistanceLabel}{' '}
                        &bull;{' '}
                        {soldOut
                          ? 'SOLD OUT'
                          : `Sisa ${zone.availableSeats}/${zone.totalCapacity}`}
                      </p>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
