'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  ChevronDown,
  Clock,
  QrCode,
  ShieldCheck,
  Ticket,
  User,
  X,
  ZoomIn,
} from 'lucide-react';
import { formatRupiah } from '@/lib/format';
import { TRANSLATIONS, type Locale } from '@/lib/i18n/translations';
import { PublicEventCatalog } from '@/components/landing/PublicEventCatalog';

type SeatState = 'AVAILABLE' | 'LOCKED' | 'SOLD';
type AuthTab = 'login' | 'register' | 'forgot';

interface SeatItem {
  id: string;
  price: number;
  status: SeatState;
}

interface DemoTicket {
  id: string;
  eventName: string;
  seats: string[];
  total: number;
  status: 'PAID' | 'PENDING';
  pin: string;
}

interface DemoAccount {
  name: string;
  email: string;
  tickets: DemoTicket[];
}

const INITIAL_SEATS: SeatItem[] = [
  { id: 'A1', price: 3400000, status: 'AVAILABLE' },
  { id: 'A2', price: 3400000, status: 'SOLD' },
  { id: 'A3', price: 3400000, status: 'AVAILABLE' },
  { id: 'A4', price: 3400000, status: 'AVAILABLE' },
  { id: 'A5', price: 3400000, status: 'LOCKED' },
  { id: 'A6', price: 3400000, status: 'AVAILABLE' },
  { id: 'B1', price: 3100000, status: 'AVAILABLE' },
  { id: 'B2', price: 3100000, status: 'AVAILABLE' },
  { id: 'B3', price: 3100000, status: 'SOLD' },
  { id: 'B4', price: 3100000, status: 'AVAILABLE' },
  { id: 'B5', price: 3100000, status: 'AVAILABLE' },
  { id: 'B6', price: 3100000, status: 'SOLD' },
];

const DEMO_ACCOUNT_WITH_TICKETS: DemoAccount = {
  name: 'Nadia Pratama',
  email: 'demo.vip@etix.id',
  tickets: [
    {
      id: 'ETX-9041-VIP',
      eventName: 'World Tour Jakarta — GBK Main Stadium',
      seats: ['A2'],
      total: 3400000,
      status: 'PAID',
      pin: '482-915',
    },
  ],
};

const DEMO_ACCOUNT_EMPTY: DemoAccount = {
  name: 'Raka Mahendra',
  email: 'baru@etix.id',
  tickets: [],
};

const MAX_SEATS = 4;
const HOLD_SECONDS = 180;

function formatTimer(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function Model16BoxOffice() {
  const [locale, setLocale] = useState<Locale>('id');
  const t = TRANSLATIONS[locale];

  // Seat & hold state
  const [seats, setSeats] = useState<SeatItem[]>(INITIAL_SEATS);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [holdLeft, setHoldLeft] = useState<number>(0);
  const [seatNotice, setSeatNotice] = useState<{ kind: 'warn' | 'info'; text: string } | null>(null);

  // Account & tickets state
  const [account, setAccount] = useState<DemoAccount | null>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [authTab, setAuthTab] = useState<AuthTab>('login');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authName, setAuthName] = useState('');
  const [forgotDone, setForgotDone] = useState(false);

  // Modals: Lightbox, Midtrans Sandbox, Gate Pass
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [activeGatePass, setActiveGatePass] = useState<DemoTicket | null>(null);

  // Q&A accordion
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  // Countdown hold timer
  useEffect(() => {
    if (selectedIds.length === 0) {
      setHoldLeft(0);
      return;
    }
    if (holdLeft <= 0) return;
    const id = setInterval(() => {
      setHoldLeft((prev) => {
        if (prev <= 1) {
          setSelectedIds([]);
          setCheckoutOpen(false);
          setSeatNotice({ kind: 'warn', text: TRANSLATIONS[locale].seatFlow.expiredMsg });
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [selectedIds.length, holdLeft, locale]);

  const toggleSeat = (seat: SeatItem) => {
    if (seat.status !== 'AVAILABLE') return;
    setSeatNotice(null);
    setSelectedIds((prev) => {
      if (prev.includes(seat.id)) {
        const next = prev.filter((id) => id !== seat.id);
        if (next.length === 0) setHoldLeft(0);
        return next;
      }
      if (prev.length >= MAX_SEATS) {
        setSeatNotice({ kind: 'warn', text: t.seatFlow.maxLimitMsg });
        return prev;
      }
      if (prev.length === 0) setHoldLeft(HOLD_SECONDS);
      return [...prev, seat.id];
    });
  };

  const selectedTotal = selectedIds.reduce((sum, id) => {
    const found = seats.find((s) => s.id === id);
    return sum + (found?.price ?? 0);
  }, 0);

  const handleSimulateConflict = () => {
    const target = selectedIds[0] ?? seats.find((s) => s.status === 'AVAILABLE')?.id;
    if (!target) return;
    setSeats((prev) => prev.map((s) => (s.id === target ? { ...s, status: 'LOCKED' } : s)));
    setSelectedIds((prev) => prev.filter((id) => id !== target));
    setSeatNotice({ kind: 'warn', text: t.seatFlow.conflictMsg });
  };

  const handleSimulateExpired = () => {
    setSelectedIds([]);
    setHoldLeft(0);
    setCheckoutOpen(false);
    setSeatNotice({ kind: 'warn', text: t.seatFlow.expiredMsg });
  };

  const openAuth = (tab: AuthTab) => {
    setAuthTab(tab);
    setForgotDone(false);
    setAuthOpen(true);
  };

  const handleAuthSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (authTab === 'forgot') {
      setForgotDone(true);
      return;
    }
    const cleanEmail = authEmail.trim() || 'user@etix.id';
    const cleanName = authName.trim() || cleanEmail.split('@')[0];
    setAccount({ name: cleanName, email: cleanEmail, tickets: [] });
    setAuthOpen(false);
  };

  const handleCheckoutOutcome = (outcome: 'PAID' | 'PENDING' | 'CANCEL') => {
    if (outcome === 'CANCEL') {
      setSelectedIds([]);
      setHoldLeft(0);
      setCheckoutOpen(false);
      return;
    }
    const activeAccount = account ?? { ...DEMO_ACCOUNT_EMPTY };
    const newTicket: DemoTicket = {
      id: `ETX-${Math.floor(1000 + Math.random() * 9000)}`,
      eventName: 'World Tour Jakarta — GBK Main Stadium',
      seats: [...selectedIds],
      total: selectedTotal,
      status: outcome,
      pin: `${Math.floor(100 + Math.random() * 900)}-${Math.floor(100 + Math.random() * 900)}`,
    };
    setAccount({
      ...activeAccount,
      tickets: [newTicket, ...activeAccount.tickets],
    });
    if (outcome === 'PAID') {
      setSeats((prev) =>
        prev.map((s) => (selectedIds.includes(s.id) ? { ...s, status: 'SOLD' } : s))
      );
    }
    setSelectedIds([]);
    setHoldLeft(0);
    setCheckoutOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#09090C] text-[#F3F0EA] selection:bg-[#D4AF7A]/30">
      {/* Ambient Gold Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_65%_44%_at_50%_0%,rgba(212,175,122,0.11),transparent_72%)]"
      />

      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-[#F3F0EA]/10 bg-[#09090C]/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-6">
          <Link href="/" className="flex items-center gap-2.5 text-base font-semibold tracking-tight">
            <span className="h-2.5 w-2.5 rounded-full bg-[#D4AF7A]" aria-hidden="true" />
            <span>E-Tix Flash</span>
          </Link>

          <nav aria-label="Primary" className="hidden items-center gap-7 text-sm text-[#A6A1B2] md:flex">
            <a href="#events" className="transition-colors hover:text-[#F3F0EA]">
              {t.nav.explore}
            </a>
            <a href="#seat-box" className="transition-colors hover:text-[#F3F0EA]">
              {t.nav.seats}
            </a>
            <a href="#my-tickets" className="transition-colors hover:text-[#F3F0EA]">
              {t.nav.tickets}
            </a>
            <a href="#faq" className="transition-colors hover:text-[#F3F0EA]">
              {t.nav.faq}
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            {/* ID / EN Toggle */}
            <div
              role="group"
              aria-label="Language toggle"
              className="inline-flex rounded-full border border-[#F3F0EA]/15 bg-[#111116] p-0.5 text-xs font-semibold"
            >
              {(['id', 'en'] as Locale[]).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => setLocale(lang)}
                  aria-pressed={locale === lang}
                  className={`rounded-full px-2.5 py-1 uppercase transition-all duration-300 ${
                    locale === lang
                      ? 'bg-[#D4AF7A] text-[#09090C]'
                      : 'text-[#A6A1B2] hover:text-[#F3F0EA]'
                  }`}
                >
                  {lang}
                </button>
              ))}
            </div>

            {account ? (
              <div className="flex items-center gap-2">
                <span className="hidden items-center gap-1.5 rounded-full border border-[#D4AF7A]/30 bg-[#D4AF7A]/10 px-3 py-1 text-xs font-medium text-[#D4AF7A] sm:inline-flex">
                  <User className="h-3.5 w-3.5" aria-hidden="true" />
                  {account.name}
                </span>
                <button
                  type="button"
                  onClick={() => setAccount(null)}
                  className="rounded-full border border-[#F3F0EA]/15 px-3 py-1.5 text-xs font-medium text-[#A6A1B2] transition-colors hover:border-[#F3F0EA]/30 hover:text-[#F3F0EA]"
                >
                  {t.nav.logout}
                </button>
              </div>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => openAuth('login')}
                  className="rounded-full px-3.5 py-1.5 text-xs font-medium text-[#F3F0EA] transition-colors hover:bg-white/10"
                >
                  {t.nav.login}
                </button>
                <button
                  type="button"
                  onClick={() => openAuth('register')}
                  className="rounded-full bg-[#D4AF7A] px-4 py-1.5 text-xs font-semibold text-[#09090C] transition-colors hover:bg-[#e2c292]"
                >
                  {t.nav.register}
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="relative z-10">
        {/* Hero */}
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-6 py-16 lg:grid-cols-12 lg:py-24">
          <div className="lg:col-span-7">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#D4AF7A]/30 bg-[#D4AF7A]/10 px-3.5 py-1 text-xs font-medium text-[#D4AF7A]">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              {t.hero.badge}
            </span>
            <h1 className="mt-6 text-4xl font-semibold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">
              {t.hero.titleLine1}
              <br />
              <span className="text-[#D4AF7A]">{t.hero.titleLine2}</span>
            </h1>
            <p className="mt-6 max-w-xl text-base leading-relaxed text-[#A6A1B2]">
              {t.hero.subtitle}
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-3">
              <a
                href="#seat-box"
                className="inline-flex h-12 items-center justify-center rounded-full bg-[#D4AF7A] px-7 text-sm font-semibold text-[#09090C] transition-transform duration-300 hover:-translate-y-0.5 hover:bg-[#e2c292]"
              >
                {t.hero.ctaSeats}
              </a>
              <a
                href="#events"
                className="inline-flex h-12 items-center justify-center rounded-full border border-[#F3F0EA]/20 bg-[#111116] px-7 text-sm font-medium text-[#F3F0EA] transition-colors hover:border-[#D4AF7A]/60"
              >
                {t.hero.ctaCatalog}
              </a>
            </div>
          </div>

          {/* Interactive Poster Card with Smooth Lightbox Trigger */}
          <div className="lg:col-span-5">
            <button
              type="button"
              onClick={() => setLightboxOpen(true)}
              className="group relative block w-full overflow-hidden rounded-3xl border border-[#F3F0EA]/12 bg-[#111116] p-4 text-left shadow-2xl transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[#D4AF7A]/50"
            >
              <div className="relative aspect-[474/534] w-full overflow-hidden rounded-2xl bg-black">
                <Image
                  src="/images/concert-map-sample.jpg"
                  alt={t.hero.posterCaption}
                  fill
                  unoptimized
                  priority
                  sizes="(max-width: 1024px) 100vw, 420px"
                  className="object-contain transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
                />
              </div>
              <div className="mt-4 flex items-center justify-between px-1 text-xs text-[#A6A1B2]">
                <span className="truncate font-medium text-[#F3F0EA]">{t.hero.posterCaption}</span>
                <span className="inline-flex shrink-0 items-center gap-1 text-[#D4AF7A]">
                  <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
                  {t.hero.posterZoomHint}
                </span>
              </div>
            </button>
          </div>
        </section>

        {/* Interactive Seat Picker + Hold Timer */}
        <section id="seat-box" className="border-t border-[#F3F0EA]/10 bg-[#111116]/70 px-6 py-20">
          <div className="mx-auto max-w-6xl">
            <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D4AF7A]">
                  {t.seatFlow.eyebrow}
                </p>
                <h2 className="mt-2 text-3xl font-semibold tracking-tight">{t.seatFlow.title}</h2>
                <p className="mt-2 max-w-2xl text-sm text-[#A6A1B2]">{t.seatFlow.subtitle}</p>
              </div>
              <div className="inline-flex items-center gap-2 rounded-full border border-[#D4AF7A]/30 bg-[#09090C] px-4 py-2 text-xs font-mono">
                <Clock className="h-4 w-4 text-[#D4AF7A]" aria-hidden="true" />
                <span className="text-[#A6A1B2]">{t.seatFlow.holdLabel}:</span>
                <span className="font-bold text-[#F3F0EA]">
                  {holdLeft > 0 ? formatTimer(holdLeft) : t.seatFlow.holdIdle}
                </span>
              </div>
            </div>

            {seatNotice && (
              <div
                role="alert"
                className="mt-6 rounded-2xl border border-amber-400/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-200 transition-all duration-300"
              >
                {seatNotice.text}
              </div>
            )}

            <div className="mt-8 grid gap-6 lg:grid-cols-12">
              <div className="rounded-3xl border border-[#F3F0EA]/10 bg-[#09090C] p-6 lg:col-span-8">
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3 text-xs text-[#A6A1B2]">
                  <span>{t.seatFlow.maxNotice}</span>
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="flex items-center gap-1.5">
                      <span className="h-3 w-3 rounded bg-emerald-500/30 border border-emerald-400/60" />
                      {t.seatFlow.legendAvailable}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="h-3 w-3 rounded bg-[#D4AF7A]" />
                      {t.seatFlow.legendSelected}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="h-3 w-3 rounded bg-amber-500/30 border border-amber-400/60" />
                      {t.seatFlow.legendLocked}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="h-3 w-3 rounded bg-zinc-700" />
                      {t.seatFlow.legendSold}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
                  {seats.map((seat) => {
                    const selected = selectedIds.includes(seat.id);
                    const disabled = seat.status !== 'AVAILABLE';
                    return (
                      <button
                        key={seat.id}
                        type="button"
                        disabled={disabled}
                        onClick={() => toggleSeat(seat)}
                        aria-pressed={selected}
                        className={`rounded-xl py-3 text-xs font-bold transition-all duration-200 ${
                          selected
                            ? 'bg-[#D4AF7A] text-[#09090C] scale-[1.03] shadow-lg shadow-[#D4AF7A]/20'
                            : seat.status === 'AVAILABLE'
                              ? 'border border-emerald-400/35 bg-emerald-500/15 text-emerald-200 hover:border-emerald-300 hover:bg-emerald-500/25'
                              : seat.status === 'LOCKED'
                                ? 'cursor-not-allowed border border-amber-400/30 bg-amber-500/15 text-amber-300/70'
                                : 'cursor-not-allowed bg-zinc-800/80 text-zinc-500'
                        }`}
                      >
                        {seat.id}
                      </button>
                    );
                  })}
                </div>

                <div className="mt-6 flex flex-wrap gap-2 border-t border-[#F3F0EA]/10 pt-4">
                  <button
                    type="button"
                    onClick={handleSimulateConflict}
                    className="rounded-full border border-[#F3F0EA]/15 px-3.5 py-1.5 text-xs text-[#A6A1B2] transition-colors hover:border-amber-400/50 hover:text-amber-200"
                  >
                    {t.seatFlow.simConflictBtn}
                  </button>
                  <button
                    type="button"
                    onClick={handleSimulateExpired}
                    className="rounded-full border border-[#F3F0EA]/15 px-3.5 py-1.5 text-xs text-[#A6A1B2] transition-colors hover:border-red-400/50 hover:text-red-200"
                  >
                    {t.seatFlow.simExpiredBtn}
                  </button>
                </div>
              </div>

              {/* Order Summary Card */}
              <div className="flex flex-col justify-between rounded-3xl border border-[#F3F0EA]/10 bg-[#09090C] p-6 lg:col-span-4">
                <div className="space-y-4">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-[#A6A1B2]">{t.seatFlow.selectedLabel}</span>
                    <span className="font-mono font-semibold text-[#F3F0EA]">
                      {selectedIds.length > 0 ? selectedIds.join(', ') : '—'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between border-t border-[#F3F0EA]/10 pt-4 text-base">
                    <span className="text-[#A6A1B2]">{t.seatFlow.totalLabel}</span>
                    <span className="font-bold text-[#D4AF7A]">{formatRupiah(selectedTotal)}</span>
                  </div>
                </div>

                <div className="mt-6 space-y-3">
                  <button
                    type="button"
                    disabled={selectedIds.length === 0}
                    onClick={() => {
                      if (!account) {
                        openAuth('login');
                      } else {
                        setCheckoutOpen(true);
                      }
                    }}
                    className="w-full rounded-full bg-[#D4AF7A] py-3 text-sm font-semibold text-[#09090C] transition-all duration-300 hover:bg-[#e2c292] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {t.seatFlow.checkoutBtn}
                  </button>
                  {!account && (
                    <p className="text-center text-xs text-[#A6A1B2]">{t.seatFlow.needLoginHint}</p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* My Tickets & Gate Pass */}
        <section id="my-tickets" className="border-t border-[#F3F0EA]/10 px-6 py-20">
          <div className="mx-auto max-w-6xl">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D4AF7A]">
              {t.tickets.eyebrow}
            </p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight">{t.tickets.title}</h2>

            {!account ? (
              <div className="mt-8 rounded-3xl border border-[#F3F0EA]/10 bg-[#111116] p-8 text-center">
                <p className="mx-auto max-w-lg text-sm text-[#A6A1B2]">{t.tickets.emptyNotLoggedIn}</p>
                <div className="mt-5 flex flex-wrap justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => setAccount({ ...DEMO_ACCOUNT_WITH_TICKETS })}
                    className="rounded-full bg-[#D4AF7A] px-5 py-2.5 text-xs font-semibold text-[#09090C] transition-colors hover:bg-[#e2c292]"
                  >
                    {t.auth.demoWithTickets}
                  </button>
                  <button
                    type="button"
                    onClick={() => setAccount({ ...DEMO_ACCOUNT_EMPTY })}
                    className="rounded-full border border-[#F3F0EA]/20 px-5 py-2.5 text-xs font-semibold text-[#F3F0EA] transition-colors hover:border-[#D4AF7A]/60"
                  >
                    {t.auth.demoEmptyAccount}
                  </button>
                </div>
              </div>
            ) : account.tickets.length === 0 ? (
              <div className="mt-8 rounded-3xl border border-[#F3F0EA]/10 bg-[#111116] p-8 text-center text-sm text-[#A6A1B2]">
                {t.tickets.emptyNoTickets}
              </div>
            ) : (
              <div className="mt-8 grid gap-5 md:grid-cols-2">
                {account.tickets.map((tk) => (
                  <div
                    key={tk.id}
                    className="flex flex-col justify-between rounded-3xl border border-[#F3F0EA]/12 bg-[#111116] p-6 transition-all duration-300 hover:border-[#D4AF7A]/40"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 font-mono text-xs text-[#D4AF7A]">
                          <Ticket className="h-3.5 w-3.5" aria-hidden="true" />
                          {tk.id}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            tk.status === 'PAID'
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : 'bg-amber-500/20 text-amber-300'
                          }`}
                        >
                          {tk.status === 'PAID' ? t.tickets.statusPaid : t.tickets.statusPending}
                        </span>
                      </div>
                      <h3 className="mt-3 text-lg font-semibold">{tk.eventName}</h3>
                      <p className="mt-1 text-xs text-[#A6A1B2]">
                        {t.checkout.seatsLabel}: <span className="font-mono text-[#F3F0EA]">{tk.seats.join(', ')}</span> &bull;{' '}
                        {formatRupiah(tk.total)}
                      </p>
                    </div>

                    <div className="mt-5">
                      {tk.status === 'PAID' ? (
                        <button
                          type="button"
                          onClick={() => setActiveGatePass(tk)}
                          className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#D4AF7A] py-2.5 text-xs font-semibold text-[#09090C] transition-colors hover:bg-[#e2c292]"
                        >
                          <QrCode className="h-4 w-4" aria-hidden="true" />
                          {t.tickets.openGatePass}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setAccount((prev) =>
                              prev
                                ? {
                                    ...prev,
                                    tickets: prev.tickets.map((item) =>
                                      item.id === tk.id ? { ...item, status: 'PAID' } : item
                                    ),
                                  }
                                : prev
                            );
                          }}
                          className="w-full rounded-full border border-[#D4AF7A]/50 py-2.5 text-xs font-semibold text-[#D4AF7A] transition-colors hover:bg-[#D4AF7A]/10"
                        >
                          {t.tickets.payNow}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Live Backend Event Catalog */}
        <PublicEventCatalog />

        {/* Smooth Q&A Accordion */}
        <section id="faq" className="border-t border-[#F3F0EA]/10 bg-[#09090C] px-6 py-20">
          <div className="mx-auto max-w-3xl">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D4AF7A]">
              {t.faq.eyebrow}
            </p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight">{t.faq.title}</h2>

            <div className="mt-8 divide-y divide-[#F3F0EA]/10 rounded-3xl border border-[#F3F0EA]/10 bg-[#111116]">
              {t.faq.items.map((item, idx) => {
                const isOpen = openFaqIdx === idx;
                return (
                  <div key={item.q} className="px-6 py-4">
                    <button
                      type="button"
                      onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                      className="flex w-full items-center justify-between gap-4 py-1 text-left text-sm font-semibold text-[#F3F0EA] transition-colors hover:text-[#D4AF7A]"
                    >
                      <span>{item.q}</span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-[#D4AF7A] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                          isOpen ? 'rotate-180' : 'rotate-0'
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                    <div
                      className={`grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                        isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                      }`}
                    >
                      <div className="overflow-hidden">
                        <p className="pt-3 pb-1 text-sm leading-relaxed text-[#A6A1B2]">{item.a}</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#F3F0EA]/10 bg-[#09090C] px-6 py-10 text-xs text-[#6E697A]">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[#A6A1B2]">© 2026 E-Tix Flash</p>
          <p>{t.footer.tagline}</p>
        </div>
      </footer>

      {/* AUTH MODAL (Login / Register / Forgot Password + Smooth Transition) */}
      <div
        aria-hidden={!authOpen}
        className={`fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          authOpen ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
        }`}
        onClick={() => setAuthOpen(false)}
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className={`w-full max-w-md rounded-3xl border border-[#F3F0EA]/15 bg-[#111116] p-6 text-[#F3F0EA] shadow-2xl transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            authOpen ? 'translate-y-0 scale-100 opacity-100' : 'translate-y-4 scale-95 opacity-0'
          }`}
        >
          <div className="flex items-center justify-between">
            <div className="inline-flex rounded-full border border-[#F3F0EA]/10 bg-[#09090C] p-1 text-xs font-semibold">
              {(['login', 'register', 'forgot'] as AuthTab[]).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => {
                    setAuthTab(tab);
                    setForgotDone(false);
                  }}
                  className={`rounded-full px-3 py-1.5 transition-all duration-300 ${
                    authTab === tab
                      ? 'bg-[#D4AF7A] text-[#09090C]'
                      : 'text-[#A6A1B2] hover:text-[#F3F0EA]'
                  }`}
                >
                  {tab === 'login'
                    ? t.auth.tabLogin
                    : tab === 'register'
                      ? t.auth.tabRegister
                      : t.auth.tabForgot}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setAuthOpen(false)}
              aria-label="Close"
              className="rounded-full p-1.5 text-[#A6A1B2] hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <form onSubmit={handleAuthSubmit} className="mt-5 space-y-3.5">
            {authTab === 'register' && (
              <div>
                <label className="block text-xs font-medium text-[#A6A1B2]">{t.auth.nameLabel}</label>
                <input
                  type="text"
                  required
                  value={authName}
                  onChange={(e) => setAuthName(e.target.value)}
                  placeholder={t.auth.namePlaceholder}
                  className="mt-1 w-full rounded-xl border border-[#F3F0EA]/15 bg-[#09090C] px-3.5 py-2.5 text-sm text-[#F3F0EA] focus:border-[#D4AF7A] focus:outline-none"
                />
              </div>
            )}
            <div>
              <label className="block text-xs font-medium text-[#A6A1B2]">{t.auth.emailLabel}</label>
              <input
                type="email"
                required
                value={authEmail}
                onChange={(e) => setAuthEmail(e.target.value)}
                placeholder={t.auth.emailPlaceholder}
                className="mt-1 w-full rounded-xl border border-[#F3F0EA]/15 bg-[#09090C] px-3.5 py-2.5 text-sm text-[#F3F0EA] focus:border-[#D4AF7A] focus:outline-none"
              />
            </div>
            {authTab !== 'forgot' && (
              <div>
                <label className="block text-xs font-medium text-[#A6A1B2]">{t.auth.passwordLabel}</label>
                <input
                  type="password"
                  required
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  placeholder={t.auth.passwordPlaceholder}
                  className="mt-1 w-full rounded-xl border border-[#F3F0EA]/15 bg-[#09090C] px-3.5 py-2.5 text-sm text-[#F3F0EA] focus:border-[#D4AF7A] focus:outline-none"
                />
              </div>
            )}

            {forgotDone && (
              <p className="rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
                {t.auth.forgotSent}
              </p>
            )}

            <button
              type="submit"
              className="w-full rounded-full bg-[#D4AF7A] py-2.5 text-sm font-semibold text-[#09090C] transition-colors hover:bg-[#e2c292]"
            >
              {authTab === 'login'
                ? t.auth.loginBtn
                : authTab === 'register'
                  ? t.auth.registerBtn
                  : t.auth.forgotBtn}
            </button>
          </form>

          <div className="mt-5 border-t border-[#F3F0EA]/10 pt-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#A6A1B2]">
              {t.auth.demoHeading}
            </p>
            <div className="mt-2.5 grid gap-2">
              <button
                type="button"
                onClick={() => {
                  setAccount({ ...DEMO_ACCOUNT_WITH_TICKETS });
                  setAuthOpen(false);
                }}
                className="rounded-xl border border-[#D4AF7A]/35 bg-[#D4AF7A]/10 px-3 py-2 text-left text-xs font-medium text-[#D4AF7A] transition-colors hover:bg-[#D4AF7A]/20"
              >
                {t.auth.demoWithTickets}
              </button>
              <button
                type="button"
                onClick={() => {
                  setAccount({ ...DEMO_ACCOUNT_EMPTY });
                  setAuthOpen(false);
                }}
                className="rounded-xl border border-[#F3F0EA]/15 bg-[#09090C] px-3 py-2 text-left text-xs font-medium text-[#F3F0EA] transition-colors hover:border-[#F3F0EA]/30"
              >
                {t.auth.demoEmptyAccount}
              </button>
            </div>
            <Link
              href={authTab === 'register' ? '/auth/register' : '/auth/login'}
              className="mt-3 block text-center text-xs text-[#A6A1B2] hover:text-[#D4AF7A]"
            >
              {t.auth.fullAuthLink}
            </Link>
          </div>
        </div>
      </div>

      {/* MIDTRANS SANDBOX MODAL */}
      <div
        aria-hidden={!checkoutOpen}
        className={`fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          checkoutOpen ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
        }`}
        onClick={() => setCheckoutOpen(false)}
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className={`w-full max-w-md rounded-3xl border border-[#F3F0EA]/15 bg-[#111116] p-6 text-[#F3F0EA] shadow-2xl transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            checkoutOpen ? 'translate-y-0 scale-100 opacity-100' : 'translate-y-4 scale-95 opacity-0'
          }`}
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-lg font-semibold">{t.checkout.title}</h3>
              <p className="mt-1 text-xs text-[#A6A1B2]">{t.checkout.subtitle}</p>
            </div>
            <button
              type="button"
              onClick={() => setCheckoutOpen(false)}
              aria-label="Close"
              className="rounded-full p-1.5 text-[#A6A1B2] hover:bg-white/10"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-5 space-y-2 rounded-2xl border border-[#F3F0EA]/10 bg-[#09090C] p-4 text-sm">
            <div className="flex justify-between">
              <span className="text-[#A6A1B2]">{t.checkout.seatsLabel}</span>
              <span className="font-mono font-semibold">{selectedIds.join(', ')}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#A6A1B2]">{t.checkout.amountLabel}</span>
              <span className="font-bold text-[#D4AF7A]">{formatRupiah(selectedTotal)}</span>
            </div>
          </div>

          <div className="mt-5 grid gap-2.5">
            <button
              type="button"
              onClick={() => handleCheckoutOutcome('PAID')}
              className="w-full rounded-full bg-emerald-500 py-2.5 text-sm font-semibold text-[#09090C] transition-colors hover:bg-emerald-400"
            >
              {t.checkout.settleBtn}
            </button>
            <button
              type="button"
              onClick={() => handleCheckoutOutcome('PENDING')}
              className="w-full rounded-full border border-amber-400/50 bg-amber-500/10 py-2.5 text-sm font-semibold text-amber-300 transition-colors hover:bg-amber-500/20"
            >
              {t.checkout.pendingBtn}
            </button>
            <button
              type="button"
              onClick={() => handleCheckoutOutcome('CANCEL')}
              className="w-full rounded-full border border-red-400/40 py-2.5 text-sm font-medium text-red-300 transition-colors hover:bg-red-500/10"
            >
              {t.checkout.cancelBtn}
            </button>
          </div>
          <p className="mt-4 text-center text-[11px] text-[#6E697A]">{t.checkout.sandboxNote}</p>
        </div>
      </div>

      {/* GATE PASS MODAL (QR + Backup PIN) */}
      <div
        aria-hidden={!activeGatePass}
        className={`fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          activeGatePass ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
        }`}
        onClick={() => setActiveGatePass(null)}
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className={`w-full max-w-sm rounded-3xl border border-[#D4AF7A]/35 bg-[#111116] p-6 text-center text-[#F3F0EA] shadow-2xl transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            activeGatePass ? 'translate-y-0 scale-100 opacity-100' : 'translate-y-4 scale-95 opacity-0'
          }`}
        >
          <span className="inline-block rounded-full bg-emerald-500/20 px-3 py-1 text-[11px] font-bold text-emerald-300">
            {t.gatePass.statusActive}
          </span>
          <h3 className="mt-3 text-xl font-semibold">{t.gatePass.title}</h3>
          <p className="mt-1 text-xs text-[#A6A1B2]">{t.gatePass.subtitle}</p>

          <div className="mx-auto mt-5 flex h-44 w-44 items-center justify-center rounded-2xl bg-white p-4 text-[#09090C]">
            <QrCode className="h-32 w-32" aria-hidden="true" />
          </div>

          {activeGatePass && (
            <div className="mt-5 space-y-2 rounded-2xl border border-[#F3F0EA]/10 bg-[#09090C] p-4 text-xs">
              <div className="flex justify-between">
                <span className="text-[#A6A1B2]">{t.gatePass.seatLabel}</span>
                <span className="font-mono font-bold text-[#F3F0EA]">
                  {activeGatePass.seats.join(', ')}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#A6A1B2]">{t.gatePass.pinLabel}</span>
                <span className="font-mono text-sm font-bold tracking-widest text-[#D4AF7A]">
                  {activeGatePass.pin}
                </span>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() => setActiveGatePass(null)}
            className="mt-5 w-full rounded-full border border-[#F3F0EA]/20 py-2.5 text-xs font-semibold text-[#F3F0EA] transition-colors hover:border-[#D4AF7A]"
          >
            {t.gatePass.closeBtn}
          </button>
        </div>
      </div>

      {/* LIGHTBOX MODAL */}
      <div
        aria-hidden={!lightboxOpen}
        className={`fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-md transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          lightboxOpen ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
        }`}
        onClick={() => setLightboxOpen(false)}
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className={`w-full max-w-2xl rounded-3xl border border-[#F3F0EA]/15 bg-[#111116] p-4 shadow-2xl transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            lightboxOpen ? 'scale-100 opacity-100' : 'scale-95 opacity-0'
          }`}
        >
          <div className="mb-3 flex items-center justify-between px-2">
            <h3 className="text-sm font-semibold text-[#F3F0EA]">{t.lightbox.title}</h3>
            <button
              type="button"
              onClick={() => setLightboxOpen(false)}
              className="rounded-full border border-[#F3F0EA]/15 px-3 py-1 text-xs text-[#A6A1B2] hover:text-white"
            >
              {t.lightbox.closeBtn}
            </button>
          </div>
          <div className="relative aspect-[474/534] max-h-[78vh] w-full overflow-hidden rounded-2xl bg-black">
            <Image
              src="/images/concert-map-sample.jpg"
              alt={t.lightbox.title}
              fill
              unoptimized
              sizes="672px"
              className="object-contain"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
