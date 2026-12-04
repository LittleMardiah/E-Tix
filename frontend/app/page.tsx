import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, CreditCard, Lock, ShieldCheck } from 'lucide-react';
import { PublicEventCatalog } from '@/components/landing/PublicEventCatalog';

const navLinks = [
  { label: 'Event', href: '#events' },
  { label: 'Cara Kerja', href: '#how-it-works' },
  { label: 'Keamanan', href: '#security' },
];

const steps = [
  {
    number: '01',
    title: 'Pilih Event & Lihat Denah',
    description:
      'Buka katalog acara aktif, pelajari poster denah venue, dan cek ketersediaan kategori kursi secara transparan.',
  },
  {
    number: '02',
    title: 'Kunci Kursi Secara Atomik',
    description:
      'Kursi yang Anda pilih dikunci eksklusif selama jendela checkout sehingga tidak bisa direbut pembeli lain.',
  },
  {
    number: '03',
    title: 'Bayar & Terima QR Dinamis',
    description:
      'Selesaikan pembayaran sendiri atau patungan (Split-Pay), lalu dapatkan tiket QR dinamis siap pindai.',
  },
];

const securityPillars = [
  {
    icon: ShieldCheck,
    title: 'Anti-Bot Ingress',
    description:
      'Antrean dan rate limit dikelola langsung di server sehingga skrip otomatis tidak bisa menguras inventaris.',
  },
  {
    icon: Lock,
    title: 'Atomic Seat Locking',
    description:
      'Penguncian kursi dilakukan atomik di Redis + PostgreSQL dan otomatis dilepas kembali jika transaksi batal.',
  },
  {
    icon: CreditCard,
    title: 'Split-Pay & Bulk Checkout',
    description:
      'Satu pemesanan untuk rombongan, bisa dibayar sekaligus atau masing-masing anggota hingga lunas.',
  },
];

export default function Home() {
  return (
    <div className="min-h-screen bg-[#FAF9F7] text-stone-900">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-stone-200/80 bg-[#FAF9F7]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-6">
          <Link
            href="/"
            className="flex items-center gap-2 text-base font-bold tracking-tight text-stone-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D08080] focus-visible:ring-offset-2"
          >
            <span className="h-2.5 w-2.5 rounded-full bg-[#D08080]" aria-hidden="true" />
            <span>E-Tix Flash</span>
          </Link>

          <nav aria-label="Navigasi utama" className="hidden items-center gap-8 md:flex">
            {navLinks.map((link) => (
              <a
                key={link.label}
                href={link.href}
                className="text-sm font-medium text-stone-600 transition-colors hover:text-stone-950"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2.5">
            <Link
              href="/auth/login"
              title="Masuk ke akun yang sudah ada"
              className="inline-flex h-9 items-center justify-center rounded-full px-4 text-sm font-medium text-stone-700 transition-colors hover:bg-stone-200/70 hover:text-stone-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D08080] focus-visible:ring-offset-2"
            >
              Login
            </Link>
            <Link
              href="/auth/register"
              title="Daftar akun baru untuk mulai membeli tiket"
              className="inline-flex h-9 items-center justify-center rounded-full bg-stone-900 px-4 text-sm font-semibold text-white transition-colors hover:bg-[#B85C5C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D08080] focus-visible:ring-offset-2"
            >
              Get Started
            </Link>
          </div>
        </div>

        {/* Mobile Quick Nav */}
        <nav
          aria-label="Navigasi mobile"
          className="flex items-center justify-center gap-6 border-t border-stone-200/70 bg-white/80 px-4 py-2 text-xs font-medium text-stone-600 md:hidden"
        >
          {navLinks.map((link) => (
            <a key={link.label} href={link.href} className="hover:text-stone-950">
              {link.label}
            </a>
          ))}
        </nav>
      </header>

      <main>
        {/* Editorial Hero */}
        <section className="relative overflow-hidden px-6 py-16 md:py-24">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-96 bg-[radial-gradient(ellipse_at_top_right,rgba(208,128,128,0.18),transparent_60%)]"
          />

          <div className="relative mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <span className="inline-flex items-center gap-2 rounded-full border border-stone-200 bg-white px-3.5 py-1 text-xs font-medium text-stone-600 shadow-sm">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                Ticketing Anti-Scalper &bull; Siap PWA
              </span>

              <h1 className="mt-6 text-4xl font-semibold leading-[1.08] tracking-tight text-stone-950 sm:text-5xl lg:text-6xl">
                Tiket Konser Adil.
                <br />
                <span className="text-[#B85C5C]">Tanpa Calo, Tanpa Drama.</span>
              </h1>

              <p className="mt-6 max-w-xl text-base leading-relaxed text-stone-600 sm:text-lg">
                Lihat denah venue dengan jelas, pilih kategori dan kursi Anda, lalu kunci
                secara atomik saat flash sale. Satu akun untuk membeli tiket, mengelola
                pembayaran, dan menyimpan QR langsung di perangkat Anda.
              </p>

              <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center">
                <a
                  href="#events"
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-stone-900 px-7 text-sm font-semibold text-white transition-all hover:bg-[#B85C5C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D08080] focus-visible:ring-offset-2"
                >
                  Jelajahi Event
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </a>
                <Link
                  href="/auth/register"
                  className="inline-flex h-12 items-center justify-center rounded-full border border-stone-300 bg-white px-7 text-sm font-semibold text-stone-900 transition-colors hover:border-stone-400 hover:bg-stone-50"
                >
                  Get Started — Daftar Akun Baru
                </Link>
              </div>

              <p className="mt-4 text-xs text-stone-500">
                Sudah punya akun?{' '}
                <Link href="/auth/login" className="font-semibold text-stone-900 underline underline-offset-4 hover:text-[#B85C5C]">
                  Login di sini
                </Link>
                .
              </p>
            </div>

            {/* Curated Visual Card */}
            <div className="lg:col-span-5">
              <div className="overflow-hidden rounded-3xl border border-stone-200/90 bg-[#0B0F19] p-4 shadow-2xl shadow-stone-900/10">
                <div className="relative aspect-[474/534] w-full overflow-hidden rounded-2xl bg-black">
                  <Image
                    src="/images/concert-map-sample.jpg"
                    alt="Referensi Denah Venue Konser"
                    fill
                    unoptimized
                    priority
                    sizes="(max-width: 1024px) 100vw, 420px"
                    className="object-contain"
                  />
                </div>
                <div className="mt-4 flex items-center justify-between px-1 text-xs text-zinc-400">
                  <span className="font-medium text-zinc-200">Denah Venue &amp; Kursi</span>
                  <span>Atomic Lock &bull; Dynamic QR</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Event Catalog */}
        <PublicEventCatalog />

        {/* How It Works */}
        <section id="how-it-works" className="border-t border-stone-200/80 bg-[#FAF9F7] px-6 py-24">
          <div className="mx-auto max-w-6xl">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#B85C5C]">
              Alur Singkat
            </p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-stone-900 sm:text-4xl">
              Dari Denah ke QR Tiket dalam 3 Langkah
            </h2>

            <div className="mt-12 grid gap-8 md:grid-cols-3">
              {steps.map((item) => (
                <div
                  key={item.number}
                  className="border-t-2 border-stone-300 pt-6 transition-colors hover:border-[#D08080]"
                >
                  <span className="text-xs font-bold tracking-widest text-[#B85C5C]">
                    {item.number}
                  </span>
                  <h3 className="mt-3 text-lg font-semibold text-stone-900">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-stone-600">
                    {item.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Security Pillars */}
        <section id="security" className="border-t border-stone-200/80 bg-white px-6 py-24">
          <div className="mx-auto max-w-6xl">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#B85C5C]">
              Arsitektur Andal
            </p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-stone-900 sm:text-4xl">
              Dirancang untuk Lonjakan Flash Sale
            </h2>

            <div className="mt-12 grid gap-6 md:grid-cols-3">
              {securityPillars.map((pillar) => (
                <div
                  key={pillar.title}
                  className="rounded-2xl border border-stone-200/90 bg-[#FAF9F7] p-7 transition-colors hover:border-[#D08080]"
                >
                  <pillar.icon className="h-5 w-5 text-[#B85C5C]" aria-hidden="true" />
                  <h3 className="mt-4 text-base font-semibold text-stone-900">
                    {pillar.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-stone-600">
                    {pillar.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-stone-200 bg-[#FAF9F7] px-6 py-10 text-sm text-stone-500">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="font-medium text-stone-700">© 2026 E-Tix Flash</p>
          <p className="text-xs text-stone-500">
            Smart Ticketing Platform &bull; Progressive Web App
          </p>
        </div>
      </footer>
    </div>
  );
}
