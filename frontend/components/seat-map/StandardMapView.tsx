'use client';

import Image from 'next/image';
import { Button } from '@/components/ui/Button';
import { formatRupiah } from '@/lib/format';

export interface StandardSectionItem {
  section_id: string;
  name: string;
  price: string | number;
  total_seats: number;
  available_seats: number;
}

interface StandardMapViewProps {
  eventId: string;
  eventName?: string;
  mapImageUrl?: string | null;
  sections: StandardSectionItem[];
}

export function StandardMapView({
  eventId,
  eventName,
  mapImageUrl,
  sections,
}: StandardMapViewProps) {
  const cleanImage = mapImageUrl?.trim() ? mapImageUrl.trim() : null;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Poster / Static Venue Map */}
      <div className="lg:col-span-7">
        <div className="overflow-hidden rounded-2xl border border-zinc-700/80 bg-zinc-900">
          {cleanImage ? (
            <div className="relative aspect-[4/3] w-full">
              <Image
                src={cleanImage}
                alt={`Denah statis ${eventName ?? 'Event'}`}
                fill
                unoptimized
                sizes="(max-width: 1024px) 100vw, 60vw"
                className="object-contain bg-zinc-950"
              />
            </div>
          ) : (
            <div className="flex aspect-[4/3] w-full flex-col items-center justify-center px-6 text-center text-zinc-400">
              <p className="text-base font-semibold text-zinc-200">
                Denah Statis (Paket STANDARD)
              </p>
              <p className="mt-1 text-sm">
                Poster atau denah statis belum diunggah oleh penyelenggara. Anda tetap
                dapat memilih kategori section di sebelah kanan.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Basic Section List */}
      <div className="lg:col-span-5 flex flex-col gap-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 text-[#0B0F19] shadow-lg">
          <span className="inline-block rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold uppercase tracking-wider text-slate-600">
            Paket STANDARD
          </span>
          <h2 className="mt-2 text-xl font-bold">Pilih Kategori Kursi</h2>
          <p className="mt-1 text-xs text-slate-500">
            Pilih section yang tersedia untuk melanjutkan ke pemilihan kursi standar.
          </p>

          <div className="mt-4 space-y-3">
            {sections.length > 0 ? (
              sections.map((section) => {
                const soldOut = section.available_seats <= 0;
                return (
                  <div
                    key={section.section_id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5"
                  >
                    <div>
                      <p className="font-bold text-slate-900">{section.name}</p>
                      <p className="text-sm font-semibold text-slate-700">
                        {formatRupiah(section.price)}
                      </p>
                      <p className="text-xs text-slate-500">
                        Tersedia {section.available_seats} / {section.total_seats} kursi
                      </p>
                    </div>
                    <Button
                      href={`/customer/waiting-room/${eventId}?sectionId=${section.section_id}`}
                      variant={soldOut ? 'outline' : 'primary'}
                      disabled={soldOut}
                    >
                      {soldOut ? 'Habis' : 'Pilih Kursi'}
                    </Button>
                  </div>
                );
              })
            ) : (
              <p className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-center text-sm text-slate-500">
                Belum ada section yang tersedia untuk event ini.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
