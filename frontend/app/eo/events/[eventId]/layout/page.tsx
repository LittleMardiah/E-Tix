'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { useParams } from 'next/navigation';
import { apiClient, getApiErrorMessage } from '@/lib/api/client';
import {
  DEFAULT_VIEWBOX_HEIGHT,
  DEFAULT_VIEWBOX_WIDTH,
  parseAndNormalizeZones,
  resolvePackageMode,
  serializeZonesToRaw,
  validateInteractiveZone,
  type EventPackageMode,
  type InteractiveZone,
} from '@/lib/seat-map/zones';
import { AdminZoneConfigurator } from '@/components/admin/AdminZoneConfigurator';

type ToastState = { kind: 'success' | 'error' | 'info'; text: string } | null;

type EventLayoutResponse = {
  status?: string;
  name?: string;
  layout_image_url?: string | null;
  layout_image_width?: number;
  layout_image_height?: number;
  seating_mode?: string | null;
  package_type?: string | null;
  layout_zones?: unknown;
};

export default function AdminEventLayoutPage() {
  const params = useParams<{ eventId: string }>();
  const eventId = typeof params?.eventId === 'string' ? params.eventId : '';

  const [eventName, setEventName] = useState('');
  const [eventStatus, setEventStatus] = useState<string | null>(null);
  const [packageMode, setPackageMode] = useState<EventPackageMode>('INTERACTIVE');

  const [imageUrl, setImageUrl] = useState('');
  const [width, setWidth] = useState(DEFAULT_VIEWBOX_WIDTH);
  const [height, setHeight] = useState(DEFAULT_VIEWBOX_HEIGHT);
  const [zones, setZones] = useState<InteractiveZone[]>([]);
  const [zonesJsonRaw, setZonesJsonRaw] = useState('[]');

  const syncZones = (next: InteractiveZone[]) => {
    setZones(next);
    setZonesJsonRaw(JSON.stringify(serializeZonesToRaw(next), null, 2));
  };

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [toast, setToast] = useState<ToastState>(null);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4500);
    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (!eventId) return;
    let active = true;
    setLoading(true);
    apiClient
      .get<{ data?: EventLayoutResponse }>(`/events/${eventId}`)
      .then((res) => {
        if (!active) return;
        const data = res.data?.data ?? null;
        if (!data) return;
        setEventName(data.name ?? '');
        setEventStatus(data.status ?? null);
        setImageUrl(data.layout_image_url ?? '');
        setWidth(data.layout_image_width || DEFAULT_VIEWBOX_WIDTH);
        setHeight(data.layout_image_height || DEFAULT_VIEWBOX_HEIGHT);
        setPackageMode(resolvePackageMode(data));
        const normalized = parseAndNormalizeZones(data.layout_zones);
        setZones(normalized);
        setZonesJsonRaw(JSON.stringify(serializeZonesToRaw(normalized), null, 2));
      })
      .catch((err) => {
        if (active) {
          setToast({
            kind: 'error',
            text: getApiErrorMessage(err, 'Gagal memuat konfigurasi layout event.'),
          });
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [eventId]);

  const handleMapUpload = async (file: File) => {
    if (!eventId) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const response = await apiClient.post<{
        data: { layout_image_url: string };
      }>(`/eo/events/${eventId}/upload-map`, formData);
      setImageUrl(response.data.data.layout_image_url);
      setToast({ kind: 'success', text: 'Gambar denah berhasil diunggah.' });
    } catch (error) {
      setToast({
        kind: 'error',
        text: getApiErrorMessage(error, 'Gagal mengunggah gambar denah.'),
      });
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async () => {
    if (!eventId) return;

    if (packageMode === 'INTERACTIVE') {
      for (const zone of zones) {
        const errs = validateInteractiveZone(zone);
        if (errs.length > 0) {
          setToast({
            kind: 'error',
            text: `Zona "${zone.name || zone.code || zone.id}" belum valid: ${errs[0]}`,
          });
          return;
        }
      }
    }

    const seatingMode = packageMode === 'INTERACTIVE' ? 'ZONED' : 'ASSIGNED';
    const serializedZones =
      packageMode === 'INTERACTIVE'
        ? JSON.stringify(serializeZonesToRaw(zones))
        : '[]';

    setSaving(true);
    try {
      await apiClient.put(`/eo/events/${eventId}/layout`, {
        layout_image_url: imageUrl.trim(),
        layout_image_width: Math.max(100, Math.round(width)),
        layout_image_height: Math.max(100, Math.round(height)),
        seating_mode: seatingMode,
        layout_zones: serializedZones,
      });
      setToast({
        kind: 'success',
        text: 'Layout berhasil disimpan!',
      });
    } catch (error) {
      setToast({
        kind: 'error',
        text: getApiErrorMessage(error, 'Gagal menyimpan konfigurasi layout.'),
      });
    } finally {
      setSaving(false);
    }
  };

  const handlePublish = async () => {
    if (!eventId) return;
    setPublishing(true);
    try {
      const response = await apiClient.patch<{ data: { status?: string } }>(
        `/eo/events/${eventId}/publish`
      );
      setEventStatus(response.data.data.status ?? 'ON_SALE');
      setToast({ kind: 'success', text: 'Event berhasil dipublish (ON_SALE).' });
    } catch (error) {
      setToast({
        kind: 'error',
        text: getApiErrorMessage(error, 'Gagal mempublish event.'),
      });
    } finally {
      setPublishing(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-8">
        <p className="text-sm text-slate-500">Memuat konfigurasi layout event...</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Admin Visual Zone &amp; Layout Configurator
          </h1>
          <p className="text-sm text-slate-500">
            Event: <span className="font-semibold text-slate-700">{eventName || eventId}</span>
            {eventStatus && (
              <span className="ml-2 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                {eventStatus}
              </span>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {eventStatus === 'DRAFT' && (
            <button
              type="button"
              onClick={handlePublish}
              disabled={publishing}
              className="rounded-xl border border-emerald-600 bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-700 hover:bg-emerald-100 disabled:opacity-50"
            >
              {publishing ? 'Mempublish...' : 'Publish Event'}
            </button>
          )}
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
          >
            {saving ? 'Menyimpan...' : 'Simpan Layout'}
          </button>
        </div>
      </div>

      {/* Toast */}
      {toast && (
        <div
          role={toast.kind === 'error' ? 'alert' : 'status'}
          className={`rounded-xl border px-4 py-3 text-sm font-medium ${
            toast.kind === 'error'
              ? 'border-red-200 bg-red-50 text-red-700'
              : toast.kind === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                : 'border-blue-200 bg-blue-50 text-blue-700'
          }`}
        >
          {toast.text}
        </div>
      )}

      {/* Package Mode Selector & Map Upload */}
      <div className="grid grid-cols-1 gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:grid-cols-12">
        <div className="lg:col-span-5 space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Paket Denah Event
          </p>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setPackageMode('STANDARD')}
              className={`rounded-xl border p-3 text-left transition-colors ${
                packageMode === 'STANDARD'
                  ? 'border-blue-600 bg-blue-50 ring-1 ring-blue-600'
                  : 'border-slate-200 bg-white hover:border-slate-300'
              }`}
            >
              <p className="text-sm font-bold text-slate-900">STANDARD</p>
              <p className="mt-0.5 text-xs text-slate-500">
                Poster/denah statis + kategori section dasar.
              </p>
            </button>
            <button
              type="button"
              onClick={() => setPackageMode('INTERACTIVE')}
              className={`rounded-xl border p-3 text-left transition-colors ${
                packageMode === 'INTERACTIVE'
                  ? 'border-pink-600 bg-pink-50 ring-1 ring-pink-600'
                  : 'border-slate-200 bg-white hover:border-slate-300'
              }`}
            >
              <p className="text-sm font-bold text-slate-900">INTERACTIVE</p>
              <p className="mt-0.5 text-xs text-slate-500">
                Peta 2D interaktif (rect/polygon) + Zone Inspector.
              </p>
            </button>
          </div>
          <div className="mt-3">
            <label htmlFor="seating-mode" className="block text-[11px] font-semibold text-slate-600">
              Mode Seating Backend
            </label>
            <select
              id="seating-mode"
              value={packageMode === 'INTERACTIVE' ? 'ZONED' : 'ASSIGNED'}
              onChange={(e) =>
                setPackageMode(e.target.value === 'ZONED' ? 'INTERACTIVE' : 'STANDARD')
              }
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
            >
              <option value="ZONED">ZONED (Interactive 2D Map)</option>
              <option value="ASSIGNED">ASSIGNED (Standard Seating)</option>
            </select>
          </div>
        </div>

        <div className="lg:col-span-7 space-y-3">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Gambar Denah / Poster Venue
          </p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              type="url"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="URL gambar denah venue (atau unggah file di samping)"
              className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
            />
            <label className="inline-flex cursor-pointer items-center justify-center rounded-lg border border-slate-300 bg-slate-50 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100">
              {uploading ? 'Mengunggah...' : 'Upload Denah'}
              <input
                id="layout-image-file"
                type="file"
                accept="image/*"
                className="hidden"
                disabled={uploading}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void handleMapUpload(file);
                }}
              />
            </label>
            {imageUrl.trim() && (
              <button
                type="button"
                onClick={() => {
                  setImageUrl('');
                  setToast({ kind: 'info', text: 'Gambar denah dihapus dari form.' });
                }}
                className="inline-flex items-center justify-center rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-100"
              >
                Hapus Gambar
              </button>
            )}
          </div>
          {imageUrl.trim() && (
            <p className="truncate text-xs text-slate-500">
              URL aktif: <span className="font-mono text-slate-700">{imageUrl}</span>
            </p>
          )}

          <div className="grid grid-cols-2 gap-3 max-w-xs">
            <div>
              <label htmlFor="layout-width" className="block text-[11px] font-semibold text-slate-600">
                Lebar Canvas (px)
              </label>
              <input
                id="layout-width"
                type="number"
                min={200}
                value={width}
                onChange={(e) => setWidth(Number(e.target.value) || DEFAULT_VIEWBOX_WIDTH)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900"
              />
            </div>
            <div>
              <label htmlFor="layout-height" className="block text-[11px] font-semibold text-slate-600">
                Tinggi Canvas (px)
              </label>
              <input
                id="layout-height"
                type="number"
                min={200}
                value={height}
                onChange={(e) => setHeight(Number(e.target.value) || DEFAULT_VIEWBOX_HEIGHT)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Mode Content */}
      {packageMode === 'STANDARD' ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900">
            Preview Poster / Denah Statis (Paket STANDARD)
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Pada paket STANDARD, pengguna akan melihat poster/denah statis ini berdampingan
            dengan daftar section kursi dasar tanpa layer hotspot 2D.
          </p>
          <div className="mt-4 overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
            {imageUrl.trim() ? (
              <div className="relative aspect-[4/3] max-h-[420px] w-full">
                <Image
                  src={imageUrl.trim()}
                  alt="Preview Denah Statis"
                  fill
                  unoptimized
                  sizes="(max-width: 1024px) 100vw, 800px"
                  className="object-contain"
                />
              </div>
            ) : (
              <div className="flex h-56 items-center justify-center text-sm text-slate-500">
                Belum ada gambar denah/poster yang diunggah.
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <AdminZoneConfigurator
            imageUrl={imageUrl}
            viewBoxWidth={width}
            viewBoxHeight={height}
            zones={zones}
            onChangeZones={syncZones}
            onLoadSampleImage={(url) => setImageUrl(url)}
            onNotify={(kind, text) => setToast({ kind, text })}
          />
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <label htmlFor="zones-json" className="block text-xs font-bold uppercase tracking-wider text-slate-500">
              Layout Zones JSON (Advanced / Sinkron Otomatis)
            </label>
            <textarea
              id="zones-json"
              rows={4}
              value={zonesJsonRaw}
              onChange={(e) => {
                const raw = e.target.value;
                setZonesJsonRaw(raw);
                const parsed = parseAndNormalizeZones(raw);
                if (parsed.length > 0 || raw.trim() === '[]') {
                  setZones(parsed);
                }
              }}
              className="mt-2 w-full rounded-lg border border-slate-300 bg-slate-50 p-2.5 font-mono text-xs text-slate-800 focus:border-blue-500 focus:outline-none"
            />
          </div>
        </div>
      )}
    </div>
  );
}
