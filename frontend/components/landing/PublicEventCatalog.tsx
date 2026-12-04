'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, Calendar, MapPin, RefreshCw } from 'lucide-react';
import { apiClient, getApiErrorMessage } from '@/lib/api/client';
import { formatRupiah } from '@/lib/format';

interface PublicEventItem {
  event_id: string;
  name: string;
  venue_name?: string;
  event_date?: string;
  event_start_time?: string;
  min_price?: string | number;
  tickets_available?: number;
  total_tickets?: number;
}

function normalizeEventList(raw: unknown): PublicEventItem[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((item): item is PublicEventItem => {
    if (!item || typeof item !== 'object') return false;
    const candidate = item as Partial<PublicEventItem>;
    return (
      typeof candidate.event_id === 'string' &&
      candidate.event_id.trim().length > 0 &&
      typeof candidate.name === 'string' &&
      candidate.name.trim().length > 0
    );
  });
}

export function PublicEventCatalog() {
  const [events, setEvents] = useState<PublicEventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiClient.get<{ data?: { events?: unknown } }>('/events', {
        params: { status: 'ON_SALE', limit: '6' },
      });
      setEvents(normalizeEventList(res.data?.data?.events));
    } catch (err) {
      setEvents([]);
      setError(getApiErrorMessage(err, 'Katalog event sementara tidak dapat dimuat.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadEvents();
  }, [loadEvents]);

  return (
    <section id="events" className="border-t border-stone-200/80 bg-white px-6 py-24">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#B85C5C]">
              Katalog Aktif
            </p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-stone-900 sm:text-4xl">
              Event Sedang Berlangsung
            </h2>
            <p className="mt-2 max-w-xl text-base text-stone-600">
              Pilih acara, lihat denah &amp; ketersediaan kursi secara transparan, lalu
              kunci tiket Anda dalam satu alur.
            </p>
          </div>

          <Link
            href="/customer/dashboard"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-stone-900 transition-colors hover:text-[#B85C5C]"
          >
            Lihat Semua Event
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        {loading && (
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="h-56 animate-pulse rounded-2xl border border-stone-200 bg-stone-50"
              />
            ))}
          </div>
        )}

        {!loading && error && (
          <div
            role="alert"
            className="mt-10 rounded-2xl border border-amber-200 bg-amber-50/80 p-6 text-sm text-amber-950"
          >
            <p className="font-semibold">Katalog live sedang tidak terhubung</p>
            <p className="mt-1 text-xs leading-relaxed text-amber-800">{error}</p>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => void loadEvents()}
                className="inline-flex items-center gap-1.5 rounded-full bg-stone-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-stone-800"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                Coba Lagi
              </button>
              <Link
                href="/customer/dashboard"
                className="inline-flex rounded-full border border-amber-300 bg-white px-4 py-2 text-xs font-semibold text-amber-900 transition-colors hover:bg-amber-100"
              >
                Buka Halaman Katalog
              </Link>
            </div>
          </div>
        )}

        {!loading && !error && events.length === 0 && (
          <div className="mt-10 rounded-2xl border border-stone-200 bg-stone-50/70 p-10 text-center">
            <p className="text-sm font-medium text-stone-600">
              Belum ada event yang sedang dibuka saat ini. Daftar atau masuk untuk
              mendapatkan akses cepat saat penjualan dibuka.
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/auth/register"
                className="inline-flex rounded-full bg-[#D08080] px-5 py-2.5 text-xs font-semibold text-stone-950 transition-colors hover:bg-[#C47070]"
              >
                Daftar Akun Baru
              </Link>
              <Link
                href="/auth/login"
                className="inline-flex rounded-full border border-stone-300 bg-white px-5 py-2.5 text-xs font-semibold text-stone-900 transition-colors hover:bg-stone-100"
              >
                Masuk ke Akun
              </Link>
            </div>
          </div>
        )}

        {!loading && !error && events.length > 0 && (
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {events.map((event) => {
              const soldOut =
                typeof event.tickets_available === 'number' && event.tickets_available <= 0;

              return (
                <article
                  key={event.event_id}
                  className="group flex flex-col justify-between rounded-2xl border border-stone-200/90 bg-white p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#D08080] hover:shadow-lg hover:shadow-stone-900/5"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                          soldOut
                            ? 'bg-red-50 text-red-700'
                            : 'bg-emerald-50 text-emerald-700'
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            soldOut ? 'bg-red-500' : 'bg-emerald-500'
                          }`}
                        />
                        {soldOut ? 'Habis' : 'Tersedia'}
                      </span>
                      {typeof event.tickets_available === 'number' && !soldOut && (
                        <span className="text-xs text-stone-500">
                          Sisa {event.tickets_available.toLocaleString('id-ID')}
                        </span>
                      )}
                    </div>

                    <h3 className="mt-4 text-lg font-semibold leading-snug text-stone-900 line-clamp-2 group-hover:text-[#9E4747] transition-colors">
                      {event.name}
                    </h3>

                    <div className="mt-4 space-y-2 text-xs text-stone-500">
                      <p className="flex items-center gap-2">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-stone-400" aria-hidden="true" />
                        <span className="truncate">
                          {event.venue_name?.trim() || 'Venue akan diumumkan'}
                        </span>
                      </p>
                      <p className="flex items-center gap-2">
                        <Calendar className="h-3.5 w-3.5 shrink-0 text-stone-400" aria-hidden="true" />
                        <span>
                          {event.event_date?.trim() || 'Jadwal menyusul'}
                          {event.event_start_time
                            ? ` • ${event.event_start_time.slice(0, 5)}`
                            : ''}
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="mt-6 flex items-center justify-between border-t border-stone-100 pt-4">
                    <div>
                      <p className="text-[11px] text-stone-400">Mulai dari</p>
                      <p className="text-sm font-bold text-stone-900">
                        {event.min_price !== undefined && event.min_price !== ''
                          ? formatRupiah(event.min_price)
                          : 'Lihat detail'}
                      </p>
                    </div>
                    <Link
                      href={`/events/${event.event_id}`}
                      className={`inline-flex h-9 items-center justify-center rounded-full px-4 text-xs font-semibold transition-colors ${
                        soldOut
                          ? 'border border-stone-200 bg-stone-100 text-stone-600'
                          : 'bg-stone-900 text-white hover:bg-[#B85C5C]'
                      }`}
                    >
                      {soldOut ? 'Lihat Event' : 'Pilih Kursi'}
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
