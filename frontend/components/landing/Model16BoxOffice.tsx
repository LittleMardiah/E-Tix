'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ChevronDown,
  Clock,
  Moon,
  QrCode,
  Share2,
  Sun,
  Ticket,
  User,
  X,
  ZoomIn,
} from 'lucide-react';
import { formatRupiah } from '@/lib/format';
import {
  TRANSLATIONS,
  type EventCategory,
  type Locale,
} from '@/lib/i18n/translations';

type EventKey = 'bp-world' | 'kajian-akbar' | 'charity-gala';
type AuthMode = 'login' | 'register' | 'forgot' | 'partner';
type LightboxKind = 'poster' | 'map' | null;

interface EventMeta {
  id: EventKey;
  cat: Exclude<EventCategory, 'ALL'>;
  price: number;
  grad: string;
  accentStroke: string;
}

interface VaultTicket {
  orderId: string;
  eventId: EventKey;
  eventTitle: string;
  eventDate: string;
  venue: string;
  seats: string[];
  zone: string;
  total: number;
  buyerName: string;
  buyerEmail: string;
  status: 'PAID' | 'PENDING';
  method: string;
  pin: string;
}

interface UserProfile {
  name: string;
  email: string;
  tickets: VaultTicket[];
}

interface PersistedState {
  account: UserProfile | null;
  takenByEvent: Record<EventKey, string[]>;
}

const STORAGE_KEY = 'etix_flash_state_v16';
const ROWS = ['A', 'B', 'C', 'D'] as const;
const COLS = [1, 2, 3, 4, 5, 6] as const;
const MAX_SEATS = 4;
const HOLD_SECONDS = 180;

const EVENTS_META: EventMeta[] = [
  {
    id: 'bp-world',
    cat: 'KONSER',
    price: 2250000,
    grad: 'linear-gradient(135deg, #16101C 0%, #3B1D36 52%, #8C4A68 100%)',
    accentStroke: '#F5B8D0',
  },
  {
    id: 'kajian-akbar',
    cat: 'DAKWAH',
    price: 150000,
    grad: 'linear-gradient(135deg, #0D1D1A 0%, #153831 55%, #2A6454 100%)',
    accentStroke: '#8CE0C4',
  },
  {
    id: 'charity-gala',
    cat: 'AMAL',
    price: 550000,
    grad: 'linear-gradient(135deg, #1A1410 0%, #3A2719 55%, #7A5432 100%)',
    accentStroke: '#E7C996',
  },
];

const INITIAL_TAKEN: Record<EventKey, string[]> = {
  'bp-world': ['A1', 'A2', 'B5', 'C3', 'D4'],
  'kajian-akbar': ['A2', 'A5', 'B2', 'C4'],
  'charity-gala': ['A3', 'B4', 'C1', 'D2'],
};

const DEMO_KTPS = [
  { name: 'M. Arif Aulia', email: 'arif@etixflash.id', nik: '3271082506020001' },
  { name: 'Nadia Pratama', email: 'nadia@etixflash.id', nik: '3174055208990004' },
  { name: 'Raka Mahendra', email: 'raka@etixflash.id', nik: '3578121403970002' },
];

const SAMPLE_TICKET: VaultTicket = {
  orderId: 'ETX-774120',
  eventId: 'bp-world',
  eventTitle: 'BLACKPINK: DEADLINE WORLD TOUR',
  eventDate: '22 NOV 2026 · 19.30 WIB',
  venue: 'GBK MAIN STADIUM, JAKARTA',
  seats: ['A3', 'A4'],
  zone: 'FRONT VIP (BARIS A–B)',
  total: 4500000,
  buyerName: 'M. Arif Aulia',
  buyerEmail: 'arif@etixflash.id',
  status: 'PAID',
  method: 'QRIS Instant (Sandbox)',
  pin: '619402',
};

const DEMO_FILLED_PROFILE: UserProfile = {
  name: 'M. Arif Aulia',
  email: 'arif@etixflash.id',
  tickets: [SAMPLE_TICKET],
};

const DEMO_EMPTY_PROFILE: UserProfile = {
  name: 'Pengguna Baru',
  email: 'baru@etixflash.id',
  tickets: [],
};

function formatHold(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function EventPosterArtwork({
  event,
  badge,
  tag,
  title,
  date,
  compact = false,
}: {
  event: EventMeta;
  badge: string;
  tag: string;
  title: string;
  date: string;
  compact?: boolean;
}) {
  return (
    <div
      className={`relative overflow-hidden text-[#F7F4EE] ${
        compact ? 'h-full w-full p-3' : 'flex min-h-[210px] flex-col justify-between p-5'
      }`}
      style={{ background: event.grad }}
    >
      <svg
        viewBox="0 0 420 220"
        className="pointer-events-none absolute inset-0 h-full w-full"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        {event.id === 'bp-world' && (
          <>
            <circle cx="330" cy="48" r="115" stroke={event.accentStroke} strokeOpacity="0.28" strokeWidth="1.2" fill="none" />
            <circle cx="330" cy="48" r="72" stroke="#D4AF7A" strokeOpacity="0.38" strokeWidth="1" fill="none" />
          </>
        )}
        {event.id === 'kajian-akbar' && (
          <>
            <polygon points="325,18 392,85 325,152 258,85" stroke="#D4AF7A" strokeOpacity="0.34" strokeWidth="1.1" fill="none" />
            <circle cx="325" cy="85" r="38" stroke={event.accentStroke} strokeOpacity="0.28" strokeWidth="1" fill="none" />
          </>
        )}
        {event.id === 'charity-gala' && (
          <>
            <path d="M0 175 Q 140 105, 280 155 T 420 115" stroke={event.accentStroke} strokeOpacity="0.38" strokeWidth="1.3" fill="none" />
            <circle cx="330" cy="55" r="65" stroke={event.accentStroke} strokeOpacity="0.22" strokeWidth="1" fill="none" />
          </>
        )}
      </svg>

      {compact ? (
        <div className="relative z-10 flex h-full flex-col justify-between">
          <span className="m16-mono inline-block w-fit rounded-full border border-white/25 bg-black/25 px-2 py-0.5 text-[9px] tracking-widest">
            {badge}
          </span>
          <span className="m16-serif text-sm font-medium leading-tight line-clamp-2">{title}</span>
        </div>
      ) : (
        <>
          <div className="relative z-10 flex items-center justify-between gap-2">
            <span className="m16-mono rounded-full border border-white/25 bg-black/25 px-2.5 py-0.5 text-[10px] tracking-[0.14em]">
              {badge}
            </span>
            <span className="m16-mono text-[10px] tracking-wider text-white/75">{tag}</span>
          </div>
          <div className="relative z-10 mt-10">
            <h3 className="m16-serif text-2xl font-medium leading-[1.1] text-white">{title}</h3>
            <p className="m16-mono mt-2 text-[11px] text-white/80">{date}</p>
          </div>
        </>
      )}
    </div>
  );
}

function PodiumZoneSvg({ isVipActive }: { isVipActive: boolean }) {
  return (
    <svg viewBox="0 0 320 190" className="h-auto w-full" role="img" aria-label="Podium and Zone Map">
      {/* Main Stage Arc */}
      <path
        d="M 70 24 Q 160 52 250 24 L 238 46 Q 160 68 82 46 Z"
        fill="var(--m16-gold)"
        fillOpacity="0.24"
        stroke="var(--m16-gold)"
        strokeWidth="1.4"
      />
      <text
        x="160"
        y="37"
        textAnchor="middle"
        fill="var(--m16-gold)"
        fontSize="9"
        fontWeight="600"
        letterSpacing="1.8"
      >
        MAIN STAGE / PODIUM
      </text>

      {/* Front VIP Zone (Rows A-B) */}
      <rect
        x="62"
        y="66"
        width="196"
        height="48"
        rx="10"
        fill={isVipActive ? 'var(--m16-gold)' : 'var(--m16-surface-alt)'}
        fillOpacity={isVipActive ? '0.22' : '0.85'}
        stroke={isVipActive ? 'var(--m16-gold)' : 'var(--m16-line-strong)'}
        strokeWidth={isVipActive ? '1.8' : '1'}
      />
      <text x="160" y="88" textAnchor="middle" fill="var(--m16-ink)" fontSize="10" fontWeight="600">
        FRONT VIP (A–B)
      </text>
      <text x="160" y="103" textAnchor="middle" fill="var(--m16-muted)" fontSize="8.5">
        ±8–16 m · Direct Sightline
      </text>

      {/* Center Hall Zone (Rows C-D) */}
      <path
        d="M 42 124 L 278 124 L 256 176 L 64 176 Z"
        fill={!isVipActive ? 'var(--m16-gold)' : 'var(--m16-surface-alt)'}
        fillOpacity={!isVipActive ? '0.2' : '0.65'}
        stroke={!isVipActive ? 'var(--m16-gold)' : 'var(--m16-line-strong)'}
        strokeWidth={!isVipActive ? '1.8' : '1'}
      />
      <text x="160" y="148" textAnchor="middle" fill="var(--m16-ink)" fontSize="10" fontWeight="600">
        CENTER HALL (C–D)
      </text>
      <text x="160" y="163" textAnchor="middle" fill="var(--m16-muted)" fontSize="8.5">
        ±20–26 m · Balanced Acoustics
      </text>
    </svg>
  );
}

export function Model16BoxOffice() {
  const [locale, setLocale] = useState<Locale>('id');
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const t = TRANSLATIONS[locale];

  // Catalog filter
  const [category, setCategory] = useState<EventCategory>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedEventId, setSelectedEventId] = useState<EventKey>('bp-world');

  // Seat & hold state
  const [takenByEvent, setTakenByEvent] = useState<Record<EventKey, string[]>>(INITIAL_TAKEN);
  const [picked, setPicked] = useState<string[]>(['B4']);
  const [holdSeconds, setHoldSeconds] = useState<number>(HOLD_SECONDS);

  // Buyer checkout form
  const [buyerName, setBuyerName] = useState('M. Arif Aulia');
  const [buyerEmail, setBuyerEmail] = useState('arif@etixflash.id');
  const [ktpIndex, setKtpIndex] = useState(0);
  const [ktpNik, setKtpNik] = useState(DEMO_KTPS[0].nik);

  // Persistent account & ticket vault
  const [account, setAccount] = useState<UserProfile | null>(DEMO_FILLED_PROFILE);
  const [hydrated, setHydrated] = useState(false);

  // Modals & UI feedback
  const [lightbox, setLightbox] = useState<LightboxKind>(null);
  const [midtransOpen, setMidtransOpen] = useState(false);
  const [payMethod, setPayMethod] = useState<'QRIS' | 'VA'>('QRIS');
  const [pendingOrderId, setPendingOrderId] = useState('ETX-842910');
  const [gatePassTicket, setGatePassTicket] = useState<VaultTicket | null>(null);

  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<AuthMode>('login');
  const [authName, setAuthName] = useState('');
  const [authEmail, setAuthEmail] = useState('arif@etixflash.id');
  const [authPassword, setAuthPassword] = useState('password123');

  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [toast, setToast] = useState<string | null>(null);

  // Hydrate persisted vault from localStorage on client
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PersistedState>;
        if (parsed.account !== undefined) {
          setAccount(parsed.account);
          if (parsed.account) {
            setBuyerName(parsed.account.name);
            setBuyerEmail(parsed.account.email);
          }
        }
        if (parsed.takenByEvent) {
          setTakenByEvent((prev) => ({ ...prev, ...parsed.takenByEvent }));
        }
      }
    } catch {
      // Corrupt storage must not crash landing page
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      const payload: PersistedState = { account, takenByEvent };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore quota errors
    }
  }, [account, takenByEvent, hydrated]);

  // Toast auto-dismiss
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3600);
    return () => clearTimeout(timer);
  }, [toast]);

  // Hold timer countdown
  useEffect(() => {
    if (picked.length === 0) {
      setHoldSeconds(0);
      return;
    }
    if (holdSeconds <= 0) return;
    const id = setInterval(() => {
      setHoldSeconds((prev) => {
        if (prev <= 1) {
          setPicked([]);
          setMidtransOpen(false);
          setToast(TRANSLATIONS[locale].boxOffice.expiredToast);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [picked.length, holdSeconds, locale]);

  const activeEventMeta = useMemo(
    () => EVENTS_META.find((ev) => ev.id === selectedEventId) ?? EVENTS_META[0],
    [selectedEventId]
  );
  const activeEventCopy = t.catalog.events[activeEventMeta.id];
  const takenSeats = takenByEvent[activeEventMeta.id] ?? [];

  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return EVENTS_META.filter((ev) => {
      if (category !== 'ALL' && ev.cat !== category) return false;
      if (!q) return true;
      const copy = t.catalog.events[ev.id];
      return (
        copy.title.toLowerCase().includes(q) ||
        copy.venue.toLowerCase().includes(q) ||
        copy.tag.toLowerCase().includes(q) ||
        ev.cat.toLowerCase().includes(q)
      );
    });
  }, [category, searchQuery, t.catalog.events]);

  const hasVipSeat = picked.some((seat) => seat.startsWith('A') || seat.startsWith('B'));
  const zoneLabel = hasVipSeat ? t.boxOffice.frontVip : t.boxOffice.regularZone;
  const totalAmount = picked.length * activeEventMeta.price;

  const selectEventForBoxOffice = (id: EventKey) => {
    setSelectedEventId(id);
    const taken = takenByEvent[id] ?? [];
    const defaultSeat = !taken.includes('B4') ? ['B4'] : [];
    setPicked(defaultSeat);
    setHoldSeconds(defaultSeat.length > 0 ? HOLD_SECONDS : 0);
    document.getElementById('box-office')?.scrollIntoView({ behavior: 'smooth' });
  };

  const toggleSeat = (seatId: string) => {
    if (takenSeats.includes(seatId)) return;
    setPicked((prev) => {
      if (prev.includes(seatId)) {
        const next = prev.filter((id) => id !== seatId);
        if (next.length === 0) setHoldSeconds(0);
        return next;
      }
      if (prev.length >= MAX_SEATS) {
        setToast(t.boxOffice.maxLimitToast);
        return prev;
      }
      if (prev.length === 0) setHoldSeconds(HOLD_SECONDS);
      return [...prev, seatId].sort();
    });
  };

  const simulateSeatConflict = () => {
    const target =
      picked[0] ??
      ROWS.flatMap((r) => COLS.map((c) => `${r}${c}`)).find((s) => !takenSeats.includes(s));
    if (!target) return;
    setTakenByEvent((prev) => ({
      ...prev,
      [activeEventMeta.id]: Array.from(new Set([...(prev[activeEventMeta.id] ?? []), target])),
    }));
    setPicked((prev) => prev.filter((id) => id !== target));
    setToast(t.boxOffice.conflictToast);
  };

  const simulateHoldExpired = () => {
    setPicked([]);
    setHoldSeconds(0);
    setMidtransOpen(false);
    setToast(t.boxOffice.expiredToast);
  };

  const handleAutoFillKtp = () => {
    const nextIdx = (ktpIndex + 1) % DEMO_KTPS.length;
    const preset = DEMO_KTPS[nextIdx];
    setKtpIndex(nextIdx);
    setBuyerName(preset.name);
    setBuyerEmail(preset.email);
    setKtpNik(preset.nik);
    setToast(t.boxOffice.ktpUpdatedToast);
  };

  const handleCopyLink = () => {
    if (typeof window !== 'undefined' && navigator.clipboard) {
      void navigator.clipboard.writeText(`${window.location.origin}/#box-office`);
    }
    setToast(t.boxOffice.copiedToast);
  };

  const handleShareWa = () => {
    if (typeof window === 'undefined') return;
    const text = encodeURIComponent(
      `${activeEventCopy.title} — ${activeEventCopy.venue} (${activeEventCopy.date}) | E-Tix Flash`
    );
    window.open(`https://wa.me/?text=${text}`, '_blank', 'noopener,noreferrer');
  };

  const initiateCheckout = () => {
    if (picked.length === 0) {
      setToast(t.boxOffice.noSeatSelectedToast);
      return;
    }
    setPendingOrderId(`ETX-${Math.floor(100000 + Math.random() * 900000)}`);
    setMidtransOpen(true);
  };

  const resolveSandboxOrder = (outcome: 'PAID' | 'PENDING' | 'CANCELLED') => {
    if (outcome === 'CANCELLED') {
      setPicked([]);
      setHoldSeconds(0);
      setMidtransOpen(false);
      setToast(t.midtrans.cancelToast);
      return;
    }

    const activeAcc: UserProfile = account ?? {
      name: buyerName.trim() || 'Guest Buyer',
      email: buyerEmail.trim() || 'guest@etixflash.id',
      tickets: [],
    };

    const newTicket: VaultTicket = {
      orderId: pendingOrderId,
      eventId: activeEventMeta.id,
      eventTitle: activeEventCopy.title,
      eventDate: activeEventCopy.date,
      venue: activeEventCopy.venue,
      seats: [...picked],
      zone: zoneLabel,
      total: totalAmount,
      buyerName: buyerName.trim() || activeAcc.name,
      buyerEmail: buyerEmail.trim() || activeAcc.email,
      status: outcome,
      method: payMethod === 'QRIS' ? 'QRIS Instant (Sandbox)' : 'BCA Virtual Account (Sandbox)',
      pin: String(Math.floor(100000 + Math.random() * 900000)),
    };

    setAccount({
      ...activeAcc,
      tickets: [newTicket, ...activeAcc.tickets],
    });

    if (outcome === 'PAID') {
      setTakenByEvent((prev) => ({
        ...prev,
        [activeEventMeta.id]: Array.from(new Set([...(prev[activeEventMeta.id] ?? []), ...picked])),
      }));
      setToast(t.midtrans.settledToast);
    } else {
      setToast(t.midtrans.pendingToast);
    }

    setPicked([]);
    setHoldSeconds(0);
    setMidtransOpen(false);
    document.getElementById('tiket-saya')?.scrollIntoView({ behavior: 'smooth' });
  };

  const switchDemoProfile = (kind: 'filled' | 'empty') => {
    const profile = kind === 'filled' ? { ...DEMO_FILLED_PROFILE } : { ...DEMO_EMPTY_PROFILE };
    setAccount(profile);
    setBuyerName(profile.name);
    setBuyerEmail(profile.email);
  };

  const openAuthModal = (mode: AuthMode) => {
    setAuthMode(mode);
    setAuthOpen(true);
  };

  const handleAuthFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (authMode === 'forgot') {
      setAuthOpen(false);
      setToast(t.auth.forgotToast);
      return;
    }
    if (authMode === 'partner') {
      setAuthOpen(false);
      setToast(t.auth.partnerToast);
      return;
    }
    const cleanEmail = authEmail.trim() || 'user@etixflash.id';
    const cleanName = authName.trim() || cleanEmail.split('@')[0];
    setAccount({ name: cleanName, email: cleanEmail, tickets: [] });
    setBuyerName(cleanName);
    setBuyerEmail(cleanEmail);
    setAuthOpen(false);
  };

  const settlePendingTicket = (orderId: string) => {
    setAccount((prev) =>
      prev
        ? {
            ...prev,
            tickets: prev.tickets.map((tk) =>
              tk.orderId === orderId ? { ...tk, status: 'PAID' } : tk
            ),
          }
        : prev
    );
    setToast(t.midtrans.settledToast);
  };

  const ticketCount = account?.tickets.length ?? 0;

  return (
    <div
      className="m16-root relative min-h-screen pb-20 md:pb-0"
      data-theme={theme}
    >
      {/* Ambient Editorial Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0"
        style={{ background: 'var(--m16-ambient)' }}
      />

      {/* Floating Toast */}
      <div
        role="status"
        aria-live="polite"
        className={`fixed right-5 top-20 z-50 max-w-sm rounded-full border px-4 py-2.5 text-xs font-medium shadow-2xl transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          toast
            ? 'pointer-events-auto translate-y-0 opacity-100'
            : 'pointer-events-none -translate-y-2 opacity-0'
        }`}
        style={{
          backgroundColor: 'var(--m16-surface)',
          borderColor: 'var(--m16-gold)',
          color: 'var(--m16-ink)',
        }}
      >
        {toast}
      </div>

      {/* STICKY EDITORIAL HEADER */}
      <header
        className="sticky top-0 z-40 border-b backdrop-blur-xl"
        style={{
          borderColor: 'var(--m16-line)',
          backgroundColor: 'color-mix(in srgb, var(--m16-bg) 84%, transparent)',
        }}
      >
        <div className="mx-auto flex max-w-[1240px] items-center justify-between gap-3 px-6 py-3.5">
          <a href="#top" className="m16-serif text-2xl font-medium tracking-tight">
            E-Tix <em className="italic" style={{ color: 'var(--m16-gold)' }}>Flash</em>
          </a>

          <nav aria-label="Navigasi Utama" className="hidden items-center gap-6 text-sm md:flex">
            <a href="#jadwal" className="transition-colors hover:opacity-100" style={{ color: 'var(--m16-muted)' }}>
              {t.nav.events}
            </a>
            <a href="#box-office" className="transition-colors hover:opacity-100" style={{ color: 'var(--m16-muted)' }}>
              {t.nav.seats}
            </a>
            <a
              href="#tiket-saya"
              className="inline-flex items-center gap-2 transition-colors hover:opacity-100"
              style={{ color: 'var(--m16-muted)' }}
            >
              <span>{t.nav.vault}</span>
              <span
                className="m16-mono inline-flex h-5 min-w-[20px] items-center justify-center rounded-full px-1.5 text-[10px] font-semibold"
                style={{
                  backgroundColor: 'var(--m16-gold-soft)',
                  color: 'var(--m16-gold)',
                }}
              >
                {ticketCount}
              </span>
            </a>
            <a href="#penyelenggara" className="transition-colors hover:opacity-100" style={{ color: 'var(--m16-muted)' }}>
              {t.nav.eo}
            </a>
          </nav>

          <div className="flex items-center gap-2">
            {/* ID / EN Switcher */}
            <div
              role="group"
              aria-label="Language"
              className="inline-flex rounded-full border p-0.5 text-[11px] font-semibold"
              style={{
                borderColor: 'var(--m16-line-strong)',
                backgroundColor: 'var(--m16-surface)',
              }}
            >
              {(['id', 'en'] as Locale[]).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => setLocale(lang)}
                  aria-pressed={locale === lang}
                  className="rounded-full px-2.5 py-1 uppercase transition-all duration-300"
                  style={
                    locale === lang
                      ? { backgroundColor: 'var(--m16-gold)', color: '#09090C' }
                      : { color: 'var(--m16-muted)' }
                  }
                >
                  {lang}
                </button>
              ))}
            </div>

            {/* Dark / Light Theme Toggle */}
            <button
              type="button"
              onClick={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
              aria-label={t.nav.themeToggle}
              title={t.nav.themeToggle}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border transition-colors"
              style={{
                borderColor: 'var(--m16-line-strong)',
                backgroundColor: 'var(--m16-surface)',
                color: 'var(--m16-gold)',
              }}
            >
              {theme === 'dark' ? (
                <Sun className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Moon className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>

            {account ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => openAuthModal('login')}
                  className="hidden items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium sm:inline-flex"
                  style={{
                    borderColor: 'var(--m16-gold)',
                    backgroundColor: 'var(--m16-gold-soft)',
                    color: 'var(--m16-gold)',
                  }}
                >
                  <User className="h-3 w-3" aria-hidden="true" />
                  <span>{account.name}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setAccount(null)}
                  className="rounded-full border px-3 py-1.5 text-xs font-medium transition-colors"
                  style={{
                    borderColor: 'var(--m16-line-strong)',
                    color: 'var(--m16-muted)',
                  }}
                >
                  {t.nav.logout}
                </button>
              </div>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => openAuthModal('login')}
                  className="rounded-full px-3 py-1.5 text-xs font-medium transition-colors"
                  style={{ color: 'var(--m16-ink)' }}
                >
                  {t.nav.login}
                </button>
                <button
                  type="button"
                  onClick={() => openAuthModal('register')}
                  className="rounded-full px-4 py-1.5 text-xs font-semibold transition-opacity hover:opacity-90"
                  style={{ backgroundColor: 'var(--m16-gold)', color: '#09090C' }}
                >
                  {t.nav.register}
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      <main id="top" className="relative z-10">
        {/* HERO EDITORIAL (100% MODEL 16 PROPORTION) */}
        <section className="mx-auto max-w-[1220px] px-6 pb-16 pt-16 md:pb-24 md:pt-24">
          <div
            className="m16-mono inline-flex items-center gap-2.5 rounded-full border px-4 py-1.5 text-[10.5px] tracking-[0.18em]"
            style={{
              borderColor: 'var(--m16-line-strong)',
              backgroundColor: 'var(--m16-surface)',
              color: 'var(--m16-gold)',
            }}
          >
            <span>●</span>
            <span>{t.hero.tag}</span>
          </div>

          <h1 className="m16-serif mt-7 max-w-5xl text-[clamp(44px,6.8vw,84px)] font-normal leading-[1.03] tracking-[-0.02em]">
            {t.hero.titlePrefix}
            <em className="italic" style={{ color: 'var(--m16-gold)' }}>
              {t.hero.titleAccent}
            </em>
            {t.hero.titleSuffix}
          </h1>

          <div
            className="mt-10 grid items-end gap-8 border-t pt-8 md:grid-cols-12"
            style={{ borderColor: 'var(--m16-line)' }}
          >
            <p className="text-sm leading-relaxed sm:text-base md:col-span-7" style={{ color: 'var(--m16-muted)' }}>
              {t.hero.desc}
            </p>
            <div className="flex flex-wrap gap-3 md:col-span-5 md:justify-end">
              <a
                href="#box-office"
                className="inline-flex items-center justify-center rounded-full px-6 py-3 text-sm font-semibold transition-transform duration-300 hover:-translate-y-0.5"
                style={{ backgroundColor: 'var(--m16-gold)', color: '#09090C' }}
              >
                {t.hero.cta1}
              </a>
              <a
                href="#tiket-saya"
                className="inline-flex items-center justify-center rounded-full border px-5 py-3 text-sm font-medium transition-colors"
                style={{
                  borderColor: 'var(--m16-line-strong)',
                  backgroundColor: 'var(--m16-surface)',
                  color: 'var(--m16-ink)',
                }}
              >
                {t.hero.cta2}
              </a>
            </div>
          </div>
        </section>

        {/* CURATED EVENT CATALOG (3 CARDS SIDE-BY-SIDE, EDITORIAL THEME) */}
        <section
          id="jadwal"
          className="border-t py-16 md:py-20"
          style={{ borderColor: 'var(--m16-line)' }}
        >
          <div className="mx-auto max-w-[1220px] px-6">
            <span className="m16-mono text-[10.5px] tracking-[0.2em]" style={{ color: 'var(--m16-gold)' }}>
              {t.catalog.tag}
            </span>
            <h2 className="m16-serif mt-1.5 text-[clamp(30px,4vw,44px)] font-normal leading-tight">
              {t.catalog.title}
            </h2>

            {/* Search & Category Filter Row */}
            <div className="mt-7 flex flex-wrap items-center gap-2.5">
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.catalog.searchPlaceholder}
                className="min-w-[240px] flex-1 rounded-full border px-4 py-2.5 text-sm focus:outline-none"
                style={{
                  borderColor: 'var(--m16-line-strong)',
                  backgroundColor: 'var(--m16-surface)',
                  color: 'var(--m16-ink)',
                }}
              />
              {(
                [
                  ['ALL', t.catalog.catAll],
                  ['KONSER', t.catalog.catKonser],
                  ['DAKWAH', t.catalog.catDakwah],
                  ['AMAL', t.catalog.catAmal],
                ] as const
              ).map(([key, label]) => {
                const active = category === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setCategory(key)}
                    aria-pressed={active}
                    className="rounded-full border px-4 py-2 text-xs font-medium transition-all duration-200"
                    style={
                      active
                        ? {
                            backgroundColor: 'var(--m16-gold)',
                            borderColor: 'var(--m16-gold)',
                            color: '#09090C',
                          }
                        : {
                            backgroundColor: 'var(--m16-surface)',
                            borderColor: 'var(--m16-line-strong)',
                            color: 'var(--m16-muted)',
                          }
                    }
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            {/* 3 Event Cards */}
            {filteredEvents.length === 0 ? (
              <div
                className="mt-8 rounded-2xl border p-8 text-center text-sm"
                style={{
                  borderColor: 'var(--m16-line)',
                  backgroundColor: 'var(--m16-surface)',
                  color: 'var(--m16-muted)',
                }}
              >
                {t.catalog.emptySearch}
              </div>
            ) : (
              <div className="mt-8 grid gap-6 md:grid-cols-3">
                {filteredEvents.map((ev) => {
                  const copy = t.catalog.events[ev.id];
                  const isSelected = ev.id === selectedEventId;
                  return (
                    <article
                      key={ev.id}
                      className="flex flex-col overflow-hidden rounded-3xl border transition-all duration-300 hover:-translate-y-1"
                      style={{
                        borderColor: isSelected ? 'var(--m16-gold)' : 'var(--m16-line)',
                        backgroundColor: 'var(--m16-surface)',
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedEventId(ev.id);
                          setLightbox('poster');
                        }}
                        className="block w-full text-left"
                        title={t.catalog.zoomPoster}
                      >
                        <EventPosterArtwork
                          event={ev}
                          badge={copy.badge}
                          tag={copy.tag}
                          title={copy.title}
                          date={copy.date}
                        />
                      </button>

                      <div className="flex flex-1 flex-col justify-between p-5">
                        <div>
                          <p className="m16-mono text-[10.5px] tracking-wider" style={{ color: 'var(--m16-subtle)' }}>
                            {copy.venue}
                          </p>
                          <p className="mt-2 text-xs leading-relaxed" style={{ color: 'var(--m16-muted)' }}>
                            {copy.desc}
                          </p>
                        </div>

                        <div
                          className="mt-5 flex items-center justify-between border-t pt-4"
                          style={{ borderColor: 'var(--m16-line)' }}
                        >
                          <div>
                            <span className="m16-mono text-sm font-semibold" style={{ color: 'var(--m16-gold)' }}>
                              {formatRupiah(ev.price)}
                            </span>
                            <span className="ml-1 text-[11px]" style={{ color: 'var(--m16-subtle)' }}>
                              {t.catalog.perSeat}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => selectEventForBoxOffice(ev.id)}
                            className="rounded-full px-4 py-1.5 text-xs font-semibold transition-opacity hover:opacity-90"
                            style={
                              isSelected
                                ? { backgroundColor: 'var(--m16-gold)', color: '#09090C' }
                                : {
                                    border: '1px solid var(--m16-line-strong)',
                                    backgroundColor: 'var(--m16-surface-alt)',
                                    color: 'var(--m16-ink)',
                                  }
                            }
                          >
                            {isSelected ? t.catalog.selectedEvent : t.catalog.pickSeats}
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* BOX OFFICE WORKSPACE (PODIUM MAP + SEAT GRID + ABNORMAL SIMULATION + CHECKOUT PANEL) */}
        <section
          id="box-office"
          className="border-t py-16 md:py-20"
          style={{ borderColor: 'var(--m16-line)' }}
        >
          <div className="mx-auto max-w-[1220px] px-6">
            <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
              <div>
                <span className="m16-mono text-[10.5px] tracking-[0.2em]" style={{ color: 'var(--m16-gold)' }}>
                  {t.boxOffice.tag}
                </span>
                <h2 className="m16-serif mt-1.5 text-[clamp(30px,4vw,44px)] font-normal leading-tight">
                  {t.boxOffice.title}
                </h2>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setLightbox('poster')}
                  className="inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium"
                  style={{
                    borderColor: 'var(--m16-line-strong)',
                    backgroundColor: 'var(--m16-surface)',
                  }}
                >
                  <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
                  {t.boxOffice.zoomPoster}
                </button>
                <button
                  type="button"
                  onClick={() => setLightbox('map')}
                  className="inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium"
                  style={{
                    borderColor: 'var(--m16-line-strong)',
                    backgroundColor: 'var(--m16-surface)',
                  }}
                >
                  <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
                  {t.boxOffice.zoomMap}
                </button>
                <button
                  type="button"
                  onClick={handleShareWa}
                  className="inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium"
                  style={{
                    borderColor: 'var(--m16-line-strong)',
                    backgroundColor: 'var(--m16-surface)',
                  }}
                >
                  <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                  {t.boxOffice.shareWa}
                </button>
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="rounded-full border px-3.5 py-1.5 text-xs font-medium"
                  style={{
                    borderColor: 'var(--m16-line-strong)',
                    backgroundColor: 'var(--m16-surface)',
                  }}
                >
                  {t.boxOffice.copyLink}
                </button>
              </div>
            </div>

            {/* Console Box */}
            <div
              className="mt-8 overflow-hidden rounded-3xl border"
              style={{
                borderColor: 'var(--m16-line-strong)',
                backgroundColor: 'var(--m16-surface)',
                boxShadow: 'var(--m16-shadow)',
              }}
            >
              {/* Console Top Bar */}
              <div
                className="flex flex-wrap items-center justify-between gap-3 border-b px-6 py-3.5"
                style={{
                  borderColor: 'var(--m16-line)',
                  backgroundColor: 'var(--m16-surface-alt)',
                }}
              >
                <span className="m16-mono text-xs tracking-wider" style={{ color: 'var(--m16-muted)' }}>
                  {activeEventCopy.venue}
                </span>
                <span
                  className="m16-mono inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold"
                  style={{
                    borderColor: 'var(--m16-gold)',
                    backgroundColor: 'var(--m16-gold-soft)',
                    color: 'var(--m16-gold)',
                  }}
                >
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  {t.boxOffice.holdLabel}: {holdSeconds > 0 ? formatHold(holdSeconds) : t.boxOffice.holdIdle}
                </span>
              </div>

              {/* Console Grid */}
              <div className="grid gap-6 p-6 lg:grid-cols-12">
                {/* Left 8 cols: Event Strip + Podium Map + Seat Picker + Resilience Controls */}
                <div className="space-y-5 lg:col-span-8">
                  {/* Mini Poster Strip */}
                  <div
                    className="grid items-center gap-4 rounded-2xl border p-4 sm:grid-cols-[120px_1fr]"
                    style={{
                      borderColor: 'var(--m16-line)',
                      backgroundColor: 'var(--m16-surface-inset)',
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => setLightbox('poster')}
                      className="h-24 w-full overflow-hidden rounded-xl text-left transition-transform hover:scale-[1.02]"
                      title={t.boxOffice.zoomPoster}
                    >
                      <EventPosterArtwork
                        event={activeEventMeta}
                        badge={activeEventCopy.badge}
                        tag={activeEventCopy.tag}
                        title={activeEventCopy.title}
                        date={activeEventCopy.date}
                        compact
                      />
                    </button>
                    <div>
                      <span className="m16-mono text-[10px] tracking-[0.18em]" style={{ color: 'var(--m16-gold)' }}>
                        {activeEventMeta.cat}
                      </span>
                      <h3 className="m16-serif text-2xl font-medium leading-tight">
                        {activeEventCopy.title}
                      </h3>
                      <p className="m16-mono mt-1 text-xs font-medium" style={{ color: 'var(--m16-gold)' }}>
                        {formatRupiah(activeEventMeta.price)} {t.catalog.perSeat}
                      </p>
                      <p className="mt-1 text-xs" style={{ color: 'var(--m16-muted)' }}>
                        {activeEventCopy.desc}
                      </p>
                    </div>
                  </div>

                  {/* Stage Workspace: Podium Map + Seat Grid */}
                  <div className="grid gap-4 md:grid-cols-2">
                    {/* Podium & Zone Map Card */}
                    <button
                      type="button"
                      onClick={() => setLightbox('map')}
                      className="flex flex-col justify-between rounded-2xl border p-4 text-left transition-colors"
                      style={{
                        borderColor: 'var(--m16-line)',
                        backgroundColor: 'var(--m16-surface-inset)',
                      }}
                    >
                      <div className="mb-2 flex items-center justify-between">
                        <span className="m16-mono text-[10px] tracking-widest" style={{ color: 'var(--m16-gold)' }}>
                          {t.boxOffice.podiumTitle}
                        </span>
                        <span className="m16-mono text-[9.5px]" style={{ color: 'var(--m16-subtle)' }}>
                          {t.boxOffice.clickZoom}
                        </span>
                      </div>
                      <PodiumZoneSvg isVipActive={hasVipSeat || picked.length === 0} />
                      <p className="mt-2 text-[11.5px] leading-relaxed" style={{ color: 'var(--m16-muted)' }}>
                        {activeEventCopy.zoneHint}
                      </p>
                    </button>

                    {/* Seat Picker Card */}
                    <div
                      className="flex flex-col justify-between rounded-2xl border p-4"
                      style={{
                        borderColor: 'var(--m16-line)',
                        backgroundColor: 'var(--m16-surface-inset)',
                      }}
                    >
                      <div>
                        <div
                          className="m16-mono mb-4 rounded-full border py-1.5 text-center text-[10px] tracking-[0.2em]"
                          style={{
                            borderColor: 'var(--m16-gold)',
                            backgroundColor: 'var(--m16-gold-soft)',
                            color: 'var(--m16-gold)',
                          }}
                        >
                          {t.boxOffice.mainStage}
                        </div>

                        <div className="grid grid-cols-6 gap-2">
                          {ROWS.flatMap((row) =>
                            COLS.map((col) => {
                              const id = `${row}${col}`;
                              const isTaken = takenSeats.includes(id);
                              const isPicked = picked.includes(id);
                              return (
                                <button
                                  key={id}
                                  type="button"
                                  disabled={isTaken}
                                  onClick={() => toggleSeat(id)}
                                  aria-pressed={isPicked}
                                  className="m16-mono rounded-lg py-2 text-[11px] font-semibold transition-all duration-200"
                                  style={
                                    isPicked
                                      ? {
                                          backgroundColor: 'var(--m16-gold)',
                                          color: '#09090C',
                                          transform: 'scale(1.04)',
                                        }
                                      : isTaken
                                        ? {
                                            backgroundColor: 'var(--m16-surface-alt)',
                                            color: 'var(--m16-subtle)',
                                            opacity: 0.45,
                                            cursor: 'not-allowed',
                                          }
                                        : {
                                            border: '1px solid var(--m16-line-strong)',
                                            backgroundColor: 'var(--m16-surface)',
                                            color: 'var(--m16-ink)',
                                          }
                                  }
                                >
                                  {id}
                                </button>
                              );
                            })
                          )}
                        </div>
                      </div>

                      <div
                        className="mt-4 flex items-center justify-between border-t pt-3 text-[11px]"
                        style={{ borderColor: 'var(--m16-line)', color: 'var(--m16-subtle)' }}
                      >
                        <span>{t.boxOffice.maxFour}</span>
                        <span className="m16-mono" style={{ color: 'var(--m16-gold)' }}>
                          {picked.length > 0 ? zoneLabel : '—'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Abnormal Condition Simulation Controls */}
                  <div
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3"
                    style={{
                      borderColor: 'var(--m16-line)',
                      backgroundColor: 'var(--m16-surface-alt)',
                    }}
                  >
                    <span className="m16-mono text-[10.5px] tracking-wider" style={{ color: 'var(--m16-muted)' }}>
                      {t.boxOffice.resilienceLabel}
                    </span>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={simulateSeatConflict}
                        className="rounded-full border px-3 py-1 text-[11.5px] font-medium transition-colors"
                        style={{
                          borderColor: 'var(--m16-line-strong)',
                          backgroundColor: 'var(--m16-surface)',
                          color: 'var(--m16-amber)',
                        }}
                      >
                        {t.boxOffice.simConflict}
                      </button>
                      <button
                        type="button"
                        onClick={simulateHoldExpired}
                        className="rounded-full border px-3 py-1 text-[11.5px] font-medium transition-colors"
                        style={{
                          borderColor: 'var(--m16-line-strong)',
                          backgroundColor: 'var(--m16-surface)',
                          color: 'var(--m16-danger)',
                        }}
                      >
                        {t.boxOffice.simExpired}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Right 4 cols: Checkout Panel */}
                <aside
                  className="flex flex-col justify-between rounded-2xl border p-5 lg:col-span-4"
                  style={{
                    borderColor: 'var(--m16-line)',
                    backgroundColor: 'var(--m16-surface-inset)',
                  }}
                >
                  <div className="space-y-3.5">
                    <div>
                      <label htmlFor="buyer-name" className="block text-xs font-medium" style={{ color: 'var(--m16-muted)' }}>
                        {t.boxOffice.buyerNameLabel}
                      </label>
                      <input
                        id="buyer-name"
                        type="text"
                        value={buyerName}
                        onChange={(e) => setBuyerName(e.target.value)}
                        placeholder={t.boxOffice.buyerNamePlaceholder}
                        className="mt-1 w-full rounded-xl border px-3.5 py-2.5 text-sm focus:outline-none"
                        style={{
                          borderColor: 'var(--m16-line-strong)',
                          backgroundColor: 'var(--m16-surface)',
                          color: 'var(--m16-ink)',
                        }}
                      />
                    </div>

                    <div>
                      <label htmlFor="buyer-email" className="block text-xs font-medium" style={{ color: 'var(--m16-muted)' }}>
                        {t.boxOffice.buyerEmailLabel}
                      </label>
                      <input
                        id="buyer-email"
                        type="email"
                        value={buyerEmail}
                        onChange={(e) => setBuyerEmail(e.target.value)}
                        placeholder={t.boxOffice.buyerEmailPlaceholder}
                        className="mt-1 w-full rounded-xl border px-3.5 py-2.5 text-sm focus:outline-none"
                        style={{
                          borderColor: 'var(--m16-line-strong)',
                          backgroundColor: 'var(--m16-surface)',
                          color: 'var(--m16-ink)',
                        }}
                      />
                    </div>

                    {/* Demo KTP Auto-fill Strip */}
                    <div
                      className="flex items-center justify-between gap-2 rounded-xl border p-3"
                      style={{
                        borderColor: 'var(--m16-line)',
                        backgroundColor: 'var(--m16-surface)',
                      }}
                    >
                      <div>
                        <span className="m16-mono block text-[10px]" style={{ color: 'var(--m16-gold)' }}>
                          {t.boxOffice.demoIdLabel}
                        </span>
                        <span className="m16-mono text-[11.5px]">KTP · {ktpNik}</span>
                      </div>
                      <button
                        type="button"
                        onClick={handleAutoFillKtp}
                        className="rounded-full border px-3 py-1 text-[11px] font-medium"
                        style={{
                          borderColor: 'var(--m16-line-strong)',
                          backgroundColor: 'var(--m16-surface-alt)',
                        }}
                      >
                        {t.boxOffice.autoFillKtp}
                      </button>
                    </div>

                    {/* Summary */}
                    <div
                      className="space-y-2 rounded-xl border p-3.5 text-xs"
                      style={{
                        borderColor: 'var(--m16-line)',
                        backgroundColor: 'var(--m16-surface)',
                      }}
                    >
                      <div className="flex justify-between gap-2">
                        <span style={{ color: 'var(--m16-muted)' }}>{t.boxOffice.sumEvent}</span>
                        <strong className="text-right">{activeEventCopy.title}</strong>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span style={{ color: 'var(--m16-muted)' }}>{t.boxOffice.sumSeats}</span>
                        <span className="m16-mono text-right">
                          {picked.length > 0 ? `${picked.join(', ')}` : '—'}
                        </span>
                      </div>
                      <div
                        className="flex justify-between border-t pt-2.5 text-sm"
                        style={{ borderColor: 'var(--m16-line)' }}
                      >
                        <strong>{t.boxOffice.sumTotal}</strong>
                        <strong className="m16-mono" style={{ color: 'var(--m16-gold)' }}>
                          {formatRupiah(totalAmount)}
                        </strong>
                      </div>
                    </div>
                  </div>

                  <div className="mt-5">
                    <button
                      type="button"
                      onClick={initiateCheckout}
                      className="w-full rounded-full py-3 text-sm font-semibold transition-transform duration-200 hover:-translate-y-0.5"
                      style={{ backgroundColor: 'var(--m16-gold)', color: '#09090C' }}
                    >
                      {t.boxOffice.confirmPayBtn}
                    </button>
                    <p className="mt-2.5 text-center text-[11px]" style={{ color: 'var(--m16-subtle)' }}>
                      {t.boxOffice.settledHint}
                    </p>
                  </div>
                </aside>
              </div>
            </div>
          </div>
        </section>

        {/* MY TICKETS VAULT (PERSISTENT LOCALSTORAGE + 2 DEMO PROFILES) */}
        <section
          id="tiket-saya"
          className="border-t py-16 md:py-20"
          style={{ borderColor: 'var(--m16-line)' }}
        >
          <div className="mx-auto max-w-[1220px] px-6">
            <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
              <div>
                <span className="m16-mono text-[10.5px] tracking-[0.2em]" style={{ color: 'var(--m16-gold)' }}>
                  {t.vault.tag}
                </span>
                <h2 className="m16-serif mt-1.5 text-[clamp(30px,4vw,44px)] font-normal leading-tight">
                  {t.vault.title}
                </h2>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => switchDemoProfile('filled')}
                  className="rounded-full border px-4 py-2 text-xs font-medium transition-colors"
                  style={{
                    borderColor: 'var(--m16-gold)',
                    backgroundColor: 'var(--m16-gold-soft)',
                    color: 'var(--m16-gold)',
                  }}
                >
                  {t.vault.demoFilledBtn}
                </button>
                <button
                  type="button"
                  onClick={() => switchDemoProfile('empty')}
                  className="rounded-full border px-4 py-2 text-xs font-medium transition-colors"
                  style={{
                    borderColor: 'var(--m16-line-strong)',
                    backgroundColor: 'var(--m16-surface)',
                  }}
                >
                  {t.vault.demoEmptyBtn}
                </button>
              </div>
            </div>

            {/* Session Banner */}
            <div
              className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border p-5"
              style={{
                borderColor: 'var(--m16-line)',
                backgroundColor: 'var(--m16-surface)',
              }}
            >
              <div>
                <span className="m16-mono text-[10.5px] tracking-widest" style={{ color: 'var(--m16-gold)' }}>
                  {account ? t.vault.activeSession : t.vault.guestSession}
                </span>
                <p className="mt-1 text-sm" style={{ color: 'var(--m16-muted)' }}>
                  {account ? (
                    <>
                      {t.vault.loggedInAs}{' '}
                      <strong style={{ color: 'var(--m16-ink)' }}>{account.name}</strong> ({account.email}) ·{' '}
                      {t.vault.savedLocally}
                    </>
                  ) : (
                    t.vault.guestInfo
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={() => openAuthModal('login')}
                className="rounded-full border px-4 py-2 text-xs font-medium"
                style={{
                  borderColor: 'var(--m16-line-strong)',
                  backgroundColor: 'var(--m16-surface-alt)',
                }}
              >
                {t.vault.switchAccountBtn}
              </button>
            </div>

            {/* Ticket Grid or Empty State */}
            {!account || account.tickets.length === 0 ? (
              <div
                className="mt-6 rounded-3xl border p-10 text-center"
                style={{
                  borderColor: 'var(--m16-line)',
                  backgroundColor: 'var(--m16-surface)',
                }}
              >
                <h3 className="m16-serif text-2xl font-medium">{t.vault.emptyTitle}</h3>
                <p className="mx-auto mt-2 max-w-lg text-sm" style={{ color: 'var(--m16-muted)' }}>
                  {t.vault.emptyDesc}
                </p>
                <a
                  href="#box-office"
                  className="mt-5 inline-flex rounded-full px-6 py-2.5 text-xs font-semibold"
                  style={{ backgroundColor: 'var(--m16-gold)', color: '#09090C' }}
                >
                  {t.vault.goToSeats}
                </a>
              </div>
            ) : (
              <div className="mt-6 grid gap-5 md:grid-cols-2">
                {account.tickets.map((tk) => (
                  <div
                    key={tk.orderId}
                    className="flex flex-col justify-between rounded-3xl border p-6 transition-all duration-300"
                    style={{
                      borderColor: 'var(--m16-line-strong)',
                      backgroundColor: 'var(--m16-surface)',
                    }}
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="m16-mono inline-flex items-center gap-1.5 text-xs" style={{ color: 'var(--m16-gold)' }}>
                          <Ticket className="h-3.5 w-3.5" aria-hidden="true" />
                          {tk.orderId}
                        </span>
                        <span
                          className="m16-mono rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold"
                          style={
                            tk.status === 'PAID'
                              ? { backgroundColor: 'rgba(72,199,142,0.16)', color: 'var(--m16-emerald)' }
                              : { backgroundColor: 'rgba(240,177,90,0.16)', color: 'var(--m16-amber)' }
                          }
                        >
                          {tk.status === 'PAID' ? t.vault.statusPaid : t.vault.statusPending}
                        </span>
                      </div>

                      <h3 className="m16-serif mt-3 text-2xl font-medium leading-tight">
                        {tk.eventTitle}
                      </h3>
                      <p className="m16-mono mt-1 text-[11px]" style={{ color: 'var(--m16-subtle)' }}>
                        {tk.venue} · {tk.eventDate}
                      </p>

                      <div
                        className="mt-4 grid grid-cols-2 gap-3 rounded-2xl border p-3.5 text-xs"
                        style={{
                          borderColor: 'var(--m16-line)',
                          backgroundColor: 'var(--m16-surface-inset)',
                        }}
                      >
                        <div>
                          <span className="m16-mono block text-[10px]" style={{ color: 'var(--m16-subtle)' }}>
                            {t.vault.seatsPrefix}
                          </span>
                          <strong className="m16-mono">{tk.seats.join(', ')}</strong>
                        </div>
                        <div>
                          <span className="m16-mono block text-[10px]" style={{ color: 'var(--m16-subtle)' }}>
                            {t.vault.pinPrefix}
                          </span>
                          <strong className="m16-mono" style={{ color: 'var(--m16-gold)' }}>
                            {tk.pin}
                          </strong>
                        </div>
                      </div>
                    </div>

                    <div className="mt-5 flex items-center justify-between gap-3">
                      <span className="m16-mono text-sm font-semibold">{formatRupiah(tk.total)}</span>
                      {tk.status === 'PAID' ? (
                        <button
                          type="button"
                          onClick={() => setGatePassTicket(tk)}
                          className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold"
                          style={{ backgroundColor: 'var(--m16-gold)', color: '#09090C' }}
                        >
                          <QrCode className="h-3.5 w-3.5" aria-hidden="true" />
                          {t.vault.openGatePass}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => settlePendingTicket(tk.orderId)}
                          className="rounded-full border px-4 py-2 text-xs font-semibold"
                          style={{
                            borderColor: 'var(--m16-gold)',
                            color: 'var(--m16-gold)',
                          }}
                        >
                          {t.vault.payPendingBtn}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* SECURITY & EO PARTNERSHIP (3 EDITORIAL CARDS) */}
        <section
          id="penyelenggara"
          className="border-t py-16 md:py-20"
          style={{ borderColor: 'var(--m16-line)' }}
        >
          <div className="mx-auto max-w-[1220px] px-6">
            <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
              <div>
                <span className="m16-mono text-[10.5px] tracking-[0.2em]" style={{ color: 'var(--m16-gold)' }}>
                  {t.eo.tag}
                </span>
                <h2 className="m16-serif mt-1.5 text-[clamp(30px,4vw,44px)] font-normal leading-tight">
                  {t.eo.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => openAuthModal('partner')}
                className="rounded-full border px-5 py-2.5 text-xs font-medium"
                style={{
                  borderColor: 'var(--m16-line-strong)',
                  backgroundColor: 'var(--m16-surface)',
                }}
              >
                {t.eo.partnerBtn}
              </button>
            </div>

            <div className="mt-8 grid gap-5 md:grid-cols-3">
              {t.eo.cards.map((card) => (
                <div
                  key={card.code}
                  className="rounded-3xl border p-6"
                  style={{
                    borderColor: 'var(--m16-line)',
                    backgroundColor: 'var(--m16-surface)',
                  }}
                >
                  <span className="m16-mono text-[11px]" style={{ color: 'var(--m16-gold)' }}>
                    {card.code}
                  </span>
                  <h3 className="m16-serif mt-3 text-2xl font-medium leading-snug">{card.title}</h3>
                  <p className="mt-2.5 text-sm leading-relaxed" style={{ color: 'var(--m16-muted)' }}>
                    {card.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ ACCORDION (SMOOTH GRID-ROWS TRANSITION) */}
        <section
          id="faq"
          className="border-t py-16 md:py-20"
          style={{ borderColor: 'var(--m16-line)' }}
        >
          <div className="mx-auto grid max-w-[1220px] gap-10 px-6 md:grid-cols-12">
            <div className="md:col-span-4">
              <span className="m16-mono text-[10.5px] tracking-[0.2em]" style={{ color: 'var(--m16-gold)' }}>
                {t.faq.tag}
              </span>
              <h2 className="m16-serif mt-2 text-[clamp(30px,4vw,42px)] font-normal leading-[1.12]">
                {t.faq.title}
              </h2>
            </div>

            <div className="md:col-span-8">
              <div
                className="divide-y rounded-3xl border"
                style={{
                  borderColor: 'var(--m16-line)',
                  backgroundColor: 'var(--m16-surface)',
                }}
              >
                {t.faq.items.map((item, idx) => {
                  const isOpen = openFaq === idx;
                  return (
                    <div
                      key={item.q}
                      className="px-6 py-4"
                      style={{ borderColor: 'var(--m16-line)' }}
                    >
                      <button
                        type="button"
                        onClick={() => setOpenFaq(isOpen ? null : idx)}
                        aria-expanded={isOpen}
                        className="flex w-full items-center justify-between gap-4 py-1 text-left text-sm font-medium"
                      >
                        <span>{item.q}</span>
                        <ChevronDown
                          className={`h-4 w-4 shrink-0 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                            isOpen ? 'rotate-180' : 'rotate-0'
                          }`}
                          style={{ color: 'var(--m16-gold)' }}
                          aria-hidden="true"
                        />
                      </button>
                      <div
                        className={`grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                          isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                        }`}
                      >
                        <div className="overflow-hidden">
                          <p className="pb-1 pt-3 text-sm leading-relaxed" style={{ color: 'var(--m16-muted)' }}>
                            {item.a}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t py-8 text-xs" style={{ borderColor: 'var(--m16-line)', color: 'var(--m16-subtle)' }}>
        <div className="mx-auto flex max-w-[1220px] flex-wrap items-center justify-between gap-4 px-6">
          <span className="m16-serif text-lg" style={{ color: 'var(--m16-ink)' }}>
            E-Tix <em className="italic" style={{ color: 'var(--m16-gold)' }}>Flash</em>
          </span>
          <span>{t.footer.tagline}</span>
        </div>
      </footer>

      {/* MOBILE PWA BOTTOM DOCK */}
      <nav
        aria-label="Navigasi Cepat PWA"
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t py-2 text-center text-[11px] font-medium backdrop-blur-xl md:hidden"
        style={{
          borderColor: 'var(--m16-line)',
          backgroundColor: 'color-mix(in srgb, var(--m16-bg) 92%, transparent)',
        }}
      >
        <a href="#jadwal" className="py-1" style={{ color: 'var(--m16-muted)' }}>{t.nav.dockEvents}</a>
        <a href="#box-office" className="py-1" style={{ color: 'var(--m16-muted)' }}>{t.nav.dockSeats}</a>
        <a href="#tiket-saya" className="py-1" style={{ color: 'var(--m16-muted)' }}>{t.nav.dockTickets}</a>
        <button type="button" onClick={() => openAuthModal('login')} className="py-1" style={{ color: 'var(--m16-gold)' }}>
          {t.nav.dockAccount}
        </button>
      </nav>

      {/* LIGHTBOX MODAL (POSTER / PODIUM MAP) */}
      <div
        aria-hidden={!lightbox}
        onClick={() => setLightbox(null)}
        className={`fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          lightbox ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
        }`}
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className={`w-full max-w-xl overflow-hidden rounded-3xl border shadow-2xl transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            lightbox ? 'scale-100 opacity-100' : 'scale-95 opacity-0'
          }`}
          style={{
            borderColor: 'var(--m16-line-strong)',
            backgroundColor: 'var(--m16-surface)',
          }}
        >
          {lightbox === 'map' ? (
            <div className="p-6" style={{ backgroundColor: 'var(--m16-surface-inset)' }}>
              <PodiumZoneSvg isVipActive={hasVipSeat || picked.length === 0} />
            </div>
          ) : (
            <EventPosterArtwork
              event={activeEventMeta}
              badge={activeEventCopy.badge}
              tag={activeEventCopy.tag}
              title={activeEventCopy.title}
              date={activeEventCopy.date}
            />
          )}
          <div className="flex flex-wrap items-center justify-between gap-3 p-5">
            <div>
              <strong className="text-sm">
                {lightbox === 'map' ? t.lightbox.mapTitle : t.lightbox.posterTitle}
              </strong>
              <p className="mt-0.5 text-xs" style={{ color: 'var(--m16-muted)' }}>
                {lightbox === 'map' ? t.lightbox.mapCaption : t.lightbox.posterCaption}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setLightbox(null)}
              className="rounded-full px-5 py-2 text-xs font-semibold"
              style={{ backgroundColor: 'var(--m16-gold)', color: '#09090C' }}
            >
              {t.lightbox.closeBtn}
            </button>
          </div>
        </div>
      </div>

      {/* MIDTRANS SANDBOX MODAL */}
      <div
        aria-hidden={!midtransOpen}
        onClick={() => setMidtransOpen(false)}
        className={`fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          midtransOpen ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
        }`}
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className={`w-full max-w-md rounded-3xl border p-6 shadow-2xl transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            midtransOpen ? 'translate-y-0 scale-100 opacity-100' : 'translate-y-4 scale-95 opacity-0'
          }`}
          style={{
            borderColor: 'var(--m16-line-strong)',
            backgroundColor: 'var(--m16-surface)',
          }}
        >
          <div className="flex items-center justify-between">
            <span className="m16-mono text-[10.5px] tracking-widest" style={{ color: 'var(--m16-gold)' }}>
              {t.midtrans.tag}
            </span>
            <button type="button" onClick={() => setMidtransOpen(false)} aria-label="Close">
              <X className="h-4 w-4" style={{ color: 'var(--m16-muted)' }} />
            </button>
          </div>

          <h3 className="m16-serif mt-2 text-3xl font-normal">ORDER #{pendingOrderId}</h3>

          <div
            className="mt-4 space-y-1.5 rounded-2xl border p-4 text-xs"
            style={{
              borderColor: 'var(--m16-line)',
              backgroundColor: 'var(--m16-surface-inset)',
            }}
          >
            <div className="flex justify-between gap-2">
              <span style={{ color: 'var(--m16-muted)' }}>{t.midtrans.eventLabel}</span>
              <strong className="text-right">{activeEventCopy.title}</strong>
            </div>
            <div className="flex justify-between gap-2">
              <span style={{ color: 'var(--m16-muted)' }}>{t.midtrans.buyerLabel}</span>
              <span>{buyerName}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span style={{ color: 'var(--m16-muted)' }}>{t.midtrans.seatsLabel}</span>
              <span className="m16-mono">{picked.join(', ')}</span>
            </div>
            <div
              className="flex justify-between border-t pt-2 text-sm"
              style={{ borderColor: 'var(--m16-line)' }}
            >
              <strong>{t.midtrans.totalLabel}</strong>
              <strong className="m16-mono" style={{ color: 'var(--m16-gold)' }}>
                {formatRupiah(totalAmount)}
              </strong>
            </div>
          </div>

          <div className="mt-4 space-y-2">
            {(
              [
                ['QRIS', t.midtrans.payQris, 'QRIS'],
                ['VA', t.midtrans.payVa, 'VA'],
              ] as const
            ).map(([code, label, short]) => {
              const active = payMethod === code;
              return (
                <button
                  key={code}
                  type="button"
                  onClick={() => setPayMethod(code)}
                  className="flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-xs transition-colors"
                  style={
                    active
                      ? {
                          borderColor: 'var(--m16-gold)',
                          backgroundColor: 'var(--m16-gold-soft)',
                        }
                      : {
                          borderColor: 'var(--m16-line-strong)',
                          backgroundColor: 'var(--m16-surface-alt)',
                        }
                  }
                >
                  <span>{label}</span>
                  <span className="m16-mono text-[10.5px]" style={{ color: 'var(--m16-gold)' }}>
                    {short}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-5 grid gap-2">
            <button
              type="button"
              onClick={() => resolveSandboxOrder('PAID')}
              className="w-full rounded-full py-2.5 text-xs font-semibold"
              style={{ backgroundColor: 'var(--m16-gold)', color: '#09090C' }}
            >
              {t.midtrans.settleBtn}
            </button>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => resolveSandboxOrder('PENDING')}
                className="rounded-full border py-2 text-xs font-medium"
                style={{ borderColor: 'var(--m16-line-strong)' }}
              >
                {t.midtrans.pendingBtn}
              </button>
              <button
                type="button"
                onClick={() => resolveSandboxOrder('CANCELLED')}
                className="rounded-full border py-2 text-xs font-medium"
                style={{ borderColor: 'var(--m16-line-strong)', color: 'var(--m16-danger)' }}
              >
                {t.midtrans.cancelBtn}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* GATE PASS MODAL */}
      <div
        aria-hidden={!gatePassTicket}
        onClick={() => setGatePassTicket(null)}
        className={`fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          gatePassTicket ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
        }`}
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className={`w-full max-w-sm rounded-3xl border p-6 text-center shadow-2xl transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            gatePassTicket ? 'translate-y-0 scale-100 opacity-100' : 'translate-y-4 scale-95 opacity-0'
          }`}
          style={{
            borderColor: 'var(--m16-gold)',
            backgroundColor: 'var(--m16-surface)',
          }}
        >
          <span className="m16-mono text-[10.5px] tracking-[0.2em]" style={{ color: 'var(--m16-gold)' }}>
            {t.gatePass.tag}
          </span>
          <h3 className="m16-serif mt-2 text-2xl font-medium">
            {gatePassTicket?.eventTitle ?? ''}
          </h3>
          <p className="mt-1 text-xs" style={{ color: 'var(--m16-muted)' }}>
            {gatePassTicket?.venue} · {gatePassTicket?.eventDate}
          </p>

          <div className="mx-auto my-5 flex h-40 w-40 items-center justify-center rounded-2xl bg-white p-3 text-[#09090C]">
            <QrCode className="h-32 w-32" aria-hidden="true" />
          </div>

          {gatePassTicket && (
            <div
              className="space-y-1.5 rounded-2xl border p-3.5"
              style={{
                borderColor: 'var(--m16-line)',
                backgroundColor: 'var(--m16-surface-inset)',
              }}
            >
              <div className="m16-mono text-xs font-semibold" style={{ color: 'var(--m16-gold)' }}>
                {gatePassTicket.orderId}
              </div>
              <div className="m16-mono text-xs">
                {t.gatePass.seatsPrefix}: {gatePassTicket.seats.join(', ')}
              </div>
              <div className="m16-mono text-xs" style={{ color: 'var(--m16-muted)' }}>
                {t.gatePass.pinPrefix}: {gatePassTicket.pin}
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() => setGatePassTicket(null)}
            className="mt-5 w-full rounded-full py-2.5 text-xs font-semibold"
            style={{ backgroundColor: 'var(--m16-gold)', color: '#09090C' }}
          >
            {t.gatePass.closeBtn}
          </button>
        </div>
      </div>

      {/* AUTH / DEMO / FORGOT / PARTNER MODAL */}
      <div
        aria-hidden={!authOpen}
        onClick={() => setAuthOpen(false)}
        className={`fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          authOpen ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
        }`}
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className={`w-full max-w-md rounded-3xl border p-6 shadow-2xl transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            authOpen ? 'translate-y-0 scale-100 opacity-100' : 'translate-y-4 scale-95 opacity-0'
          }`}
          style={{
            borderColor: 'var(--m16-line-strong)',
            backgroundColor: 'var(--m16-surface)',
          }}
        >
          <div className="flex items-center justify-between">
            <span className="m16-mono text-[10.5px] tracking-widest" style={{ color: 'var(--m16-gold)' }}>
              {authMode === 'partner' ? t.auth.tagPartner : t.auth.tagUser}
            </span>
            <button type="button" onClick={() => setAuthOpen(false)} aria-label="Close">
              <X className="h-4 w-4" style={{ color: 'var(--m16-muted)' }} />
            </button>
          </div>

          {authMode !== 'partner' && (
            <div
              className="mt-3 inline-flex rounded-full border p-0.5 text-xs font-medium"
              style={{
                borderColor: 'var(--m16-line-strong)',
                backgroundColor: 'var(--m16-surface-inset)',
              }}
            >
              {(
                [
                  ['login', t.auth.tabLogin],
                  ['register', t.auth.tabRegister],
                  ['forgot', t.auth.tabForgot],
                ] as const
              ).map(([modeKey, label]) => (
                <button
                  key={modeKey}
                  type="button"
                  onClick={() => setAuthMode(modeKey)}
                  className="rounded-full px-3 py-1 transition-all duration-300"
                  style={
                    authMode === modeKey
                      ? { backgroundColor: 'var(--m16-gold)', color: '#09090C' }
                      : { color: 'var(--m16-muted)' }
                  }
                >
                  {label}
                </button>
              ))}
            </div>
          )}

          <p className="mt-3 text-xs leading-relaxed" style={{ color: 'var(--m16-muted)' }}>
            {authMode === 'login'
              ? t.auth.descLogin
              : authMode === 'register'
                ? t.auth.descRegister
                : authMode === 'forgot'
                  ? t.auth.descForgot
                  : t.auth.descPartner}
          </p>

          {authMode === 'login' && (
            <div className="mt-4 space-y-2">
              <span className="m16-mono block text-[10px]" style={{ color: 'var(--m16-gold)' }}>
                {t.auth.demoLabel}
              </span>
              <button
                type="button"
                onClick={() => {
                  switchDemoProfile('filled');
                  setAuthOpen(false);
                }}
                className="w-full rounded-xl border p-3 text-left transition-colors"
                style={{
                  borderColor: 'var(--m16-line-strong)',
                  backgroundColor: 'var(--m16-surface-alt)',
                }}
              >
                <strong className="block text-xs">{t.auth.demo1Title}</strong>
                <span className="text-[11px]" style={{ color: 'var(--m16-muted)' }}>
                  {t.auth.demo1Desc}
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  switchDemoProfile('empty');
                  setAuthOpen(false);
                }}
                className="w-full rounded-xl border p-3 text-left transition-colors"
                style={{
                  borderColor: 'var(--m16-line-strong)',
                  backgroundColor: 'var(--m16-surface-alt)',
                }}
              >
                <strong className="block text-xs">{t.auth.demo2Title}</strong>
                <span className="text-[11px]" style={{ color: 'var(--m16-muted)' }}>
                  {t.auth.demo2Desc}
                </span>
              </button>
            </div>
          )}

          <form onSubmit={handleAuthFormSubmit} className="mt-4 space-y-3">
            {(authMode === 'register' || authMode === 'partner') && (
              <div>
                <label className="block text-xs" style={{ color: 'var(--m16-muted)' }}>
                  {t.auth.nameLabel}
                </label>
                <input
                  type="text"
                  required
                  value={authName}
                  onChange={(e) => setAuthName(e.target.value)}
                  placeholder={t.auth.namePlaceholder}
                  className="mt-1 w-full rounded-xl border px-3.5 py-2 text-sm focus:outline-none"
                  style={{
                    borderColor: 'var(--m16-line-strong)',
                    backgroundColor: 'var(--m16-surface-inset)',
                    color: 'var(--m16-ink)',
                  }}
                />
              </div>
            )}
            <div>
              <label className="block text-xs" style={{ color: 'var(--m16-muted)' }}>
                {t.auth.emailLabel}
              </label>
              <input
                type="email"
                required
                value={authEmail}
                onChange={(e) => setAuthEmail(e.target.value)}
                placeholder={t.auth.emailPlaceholder}
                className="mt-1 w-full rounded-xl border px-3.5 py-2 text-sm focus:outline-none"
                style={{
                  borderColor: 'var(--m16-line-strong)',
                  backgroundColor: 'var(--m16-surface-inset)',
                  color: 'var(--m16-ink)',
                }}
              />
            </div>
            {(authMode === 'login' || authMode === 'register') && (
              <div>
                <label className="block text-xs" style={{ color: 'var(--m16-muted)' }}>
                  {t.auth.passLabel}
                </label>
                <input
                  type="password"
                  required
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  placeholder={t.auth.passPlaceholder}
                  className="mt-1 w-full rounded-xl border px-3.5 py-2 text-sm focus:outline-none"
                  style={{
                    borderColor: 'var(--m16-line-strong)',
                    backgroundColor: 'var(--m16-surface-inset)',
                    color: 'var(--m16-ink)',
                  }}
                />
              </div>
            )}

            <div className="flex gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setAuthOpen(false)}
                className="flex-1 rounded-full border py-2.5 text-xs font-medium"
                style={{ borderColor: 'var(--m16-line-strong)' }}
              >
                {t.auth.cancelBtn}
              </button>
              <button
                type="submit"
                className="flex-1 rounded-full py-2.5 text-xs font-semibold"
                style={{ backgroundColor: 'var(--m16-gold)', color: '#09090C' }}
              >
                {authMode === 'login'
                  ? t.auth.submitLogin
                  : authMode === 'register'
                    ? t.auth.submitRegister
                    : authMode === 'forgot'
                      ? t.auth.submitForgot
                      : t.auth.submitPartner}
              </button>
            </div>
          </form>

          <Link
            href={authMode === 'register' ? '/auth/register' : '/auth/login'}
            className="mt-4 block text-center text-xs transition-colors hover:underline"
            style={{ color: 'var(--m16-gold)' }}
          >
            {t.auth.fullAuthLink}
          </Link>
        </div>
      </div>
    </div>
  );
}
