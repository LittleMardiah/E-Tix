export type Locale = 'id' | 'en';
export type EventCategory = 'ALL' | 'KONSER' | 'DAKWAH' | 'AMAL';

export interface QAItem {
  q: string;
  a: string;
}

export interface EventCopy {
  badge: string;
  tag: string;
  title: string;
  date: string;
  venue: string;
  desc: string;
  zoneHint: string;
}

export interface TranslationDict {
  nav: {
    events: string;
    seats: string;
    vault: string;
    eo: string;
    login: string;
    register: string;
    logout: string;
    dockEvents: string;
    dockSeats: string;
    dockTickets: string;
    dockAccount: string;
    themeToggle: string;
  };
  hero: {
    tag: string;
    titlePrefix: string;
    titleAccent: string;
    titleSuffix: string;
    desc: string;
    cta1: string;
    cta2: string;
  };
  catalog: {
    tag: string;
    title: string;
    searchPlaceholder: string;
    catAll: string;
    catKonser: string;
    catDakwah: string;
    catAmal: string;
    zoomPoster: string;
    pickSeats: string;
    selectedEvent: string;
    perSeat: string;
    emptySearch: string;
    events: Record<'bp-world' | 'kajian-akbar' | 'charity-gala', EventCopy>;
  };
  boxOffice: {
    tag: string;
    title: string;
    zoomPoster: string;
    zoomMap: string;
    shareWa: string;
    copyLink: string;
    holdLabel: string;
    holdIdle: string;
    podiumTitle: string;
    clickZoom: string;
    mainStage: string;
    maxFour: string;
    frontVip: string;
    regularZone: string;
    resilienceLabel: string;
    simConflict: string;
    simExpired: string;
    buyerNameLabel: string;
    buyerNamePlaceholder: string;
    buyerEmailLabel: string;
    buyerEmailPlaceholder: string;
    demoIdLabel: string;
    autoFillKtp: string;
    sumEvent: string;
    sumSeats: string;
    sumTotal: string;
    confirmPayBtn: string;
    settledHint: string;
    conflictToast: string;
    expiredToast: string;
    maxLimitToast: string;
    copiedToast: string;
    ktpUpdatedToast: string;
    noSeatSelectedToast: string;
  };
  vault: {
    tag: string;
    title: string;
    demoFilledBtn: string;
    demoEmptyBtn: string;
    activeSession: string;
    guestSession: string;
    loggedInAs: string;
    savedLocally: string;
    guestInfo: string;
    switchAccountBtn: string;
    emptyTitle: string;
    emptyDesc: string;
    goToSeats: string;
    statusPaid: string;
    statusPending: string;
    openGatePass: string;
    payPendingBtn: string;
    seatsPrefix: string;
    pinPrefix: string;
  };
  eo: {
    tag: string;
    title: string;
    partnerBtn: string;
    cards: Array<{ code: string; title: string; desc: string }>;
  };
  faq: {
    tag: string;
    title: string;
    items: QAItem[];
  };
  auth: {
    tagUser: string;
    tagPartner: string;
    tabLogin: string;
    tabRegister: string;
    tabForgot: string;
    descLogin: string;
    descRegister: string;
    descForgot: string;
    descPartner: string;
    demoLabel: string;
    demo1Title: string;
    demo1Desc: string;
    demo2Title: string;
    demo2Desc: string;
    nameLabel: string;
    namePlaceholder: string;
    emailLabel: string;
    emailPlaceholder: string;
    passLabel: string;
    passPlaceholder: string;
    cancelBtn: string;
    submitLogin: string;
    submitRegister: string;
    submitForgot: string;
    submitPartner: string;
    forgotToast: string;
    partnerToast: string;
    fullAuthLink: string;
  };
  midtrans: {
    tag: string;
    eventLabel: string;
    buyerLabel: string;
    seatsLabel: string;
    totalLabel: string;
    payQris: string;
    payVa: string;
    settleBtn: string;
    pendingBtn: string;
    cancelBtn: string;
    settledToast: string;
    pendingToast: string;
    cancelToast: string;
  };
  gatePass: {
    tag: string;
    seatsPrefix: string;
    pinPrefix: string;
    closeBtn: string;
  };
  lightbox: {
    posterTitle: string;
    mapTitle: string;
    posterCaption: string;
    mapCaption: string;
    closeBtn: string;
  };
  footer: {
    tagline: string;
  };
}

export const TRANSLATIONS: Record<Locale, TranslationDict> = {
  id: {
    nav: {
      events: 'Jadwal Acara',
      seats: 'Denah & Beli',
      vault: 'Tiket Saya',
      eo: 'Keamanan & EO',
      login: 'Masuk',
      register: 'Daftar',
      logout: 'Keluar',
      dockEvents: 'Acara',
      dockSeats: 'Kursi',
      dockTickets: 'Tiket Saya',
      dockAccount: 'Akun',
      themeToggle: 'Ganti Tema Gelap / Terang',
    },
    hero: {
      tag: 'END-TO-END LIVE EVENT TICKETING · WEB & PWA',
      titlePrefix: 'Pilih posisi panggung, bayar sekali, ',
      titleAccent: 'tiket tersimpan',
      titleSuffix: ' di akun Anda.',
      desc: 'Jelajahi konser, kajian akbar, dan malam amal tanpa hambatan. Kunci kursi Anda dengan hold timer atomik, selesaikan pembayaran simulasi Midtrans Sandbox (Settled, Pending, atau Batal), dan buka E-Ticket QR + PIN gerbang kapan saja di brankas Tiket Saya.',
      cta1: 'Pilih Kursi & Tiket',
      cta2: 'Buka Tiket Saya',
    },
    catalog: {
      tag: 'KATALOG ACARA PILIHAN',
      title: 'Poster, detail acara & ketersediaan',
      searchPlaceholder: 'Cari judul acara, kota, atau kategori...',
      catAll: 'Semua',
      catKonser: 'Konser',
      catDakwah: 'Kajian & Dakwah',
      catAmal: 'Acara Amal',
      zoomPoster: 'Zoom Poster',
      pickSeats: 'Pilih Kursi',
      selectedEvent: 'Sedang Dipilih',
      perSeat: '/ kursi',
      emptySearch: 'Tidak ada acara yang cocok dengan pencarian Anda.',
      events: {
        'bp-world': {
          badge: 'STADIUM TOUR',
          tag: 'ARENA CONCERT · JAKARTA',
          title: 'BLACKPINK: DEADLINE WORLD TOUR',
          date: '22 NOV 2026 · 19.30 WIB',
          venue: 'GBK MAIN STADIUM, JAKARTA',
          desc: 'Konser stadion dengan produksi panggung penuh; baris A–B berada di zona Front VIP tepat di depan panggung.',
          zoneHint: 'Baris A–B: Front VIP (±8–16 m ke panggung) · Baris C–D: Tribune Center (±26 m).',
        },
        'kajian-akbar': {
          badge: 'KAJIAN AKBAR',
          tag: 'TAUSIYAH & SILATURAHMI · BATAM',
          title: 'CAHAYA HIKMAH & MUHASABAH NEGERI',
          date: '06 DEC 2026 · 08.30 WIB',
          venue: 'GRAND CONVENTION HALL, BATAM',
          desc: 'Majelis kajian bersama para asatidz dengan pembagian saf depan dan tengah yang tertib serta e-pass masuk QR.',
          zoneHint: 'Baris A–B: Saf Utama (±6–12 m ke mimbar) · Baris C–D: Saf Tengah (±20 m).',
        },
        'charity-gala': {
          badge: 'CHARITY NIGHT',
          tag: 'BENEFIT CONCERT · SURABAYA',
          title: 'SYMPHONY FOR HARAPAN BERSAMA',
          date: '19 DEC 2026 · 19.00 WIB',
          venue: 'GRAND AUDITORIUM, SURABAYA',
          desc: 'Malam konser orkestra amal untuk beasiswa pendidikan dengan jarak pandang langsung ke podium utama.',
          zoneHint: 'Baris A–B: Orchestra Front (±7–14 m) · Baris C–D: Dress Circle (±22 m).',
        },
      },
    },
    boxOffice: {
      tag: 'DENAH PANGGUNG & PEMBAYARAN',
      title: 'Kunci kursi & selesaikan dalam satu kali bayar',
      zoomPoster: 'Zoom Poster',
      zoomMap: 'Zoom Peta Podium',
      shareWa: 'Share WA',
      copyLink: 'Salin Link',
      holdLabel: 'HOLD KURSI',
      holdIdle: 'SIAP PILIH',
      podiumTitle: 'PETA PODIUM & ZONA',
      clickZoom: 'KLIK ZOOM',
      mainStage: 'MAIN STAGE / PODIUM',
      maxFour: 'Maks. 4 kursi (1x bayar)',
      frontVip: 'FRONT VIP (BARIS A–B)',
      regularZone: 'CENTER HALL (BARIS C–D)',
      resilienceLabel: 'UJI KONDISI TIDAK NORMAL:',
      simConflict: 'Simulasi Kursi Keduluan Orang',
      simExpired: 'Simulasi Waktu Hold Habis',
      buyerNameLabel: 'Nama Pemesan (Penanggung Jawab)',
      buyerNamePlaceholder: 'Nama lengkap pemesan',
      buyerEmailLabel: 'Email Akun / Penerima Tiket',
      buyerEmailPlaceholder: 'nama@email.com',
      demoIdLabel: 'IDENTITAS DEMO',
      autoFillKtp: 'Auto-Isi KTP Demo',
      sumEvent: 'Acara',
      sumSeats: 'Kursi & Zona',
      sumTotal: 'Total 1x Pembayaran',
      confirmPayBtn: 'Confirm & Pay Now (Midtrans Sandbox) →',
      settledHint: 'Setelah pembayaran Settled, tiket otomatis tersimpan di Tiket Saya.',
      conflictToast: '409 Conflict: Kursi yang Anda pilih baru saja dikunci pembeli lain. Silakan pilih kursi tersedia.',
      expiredToast: 'Waktu hold 03:00 habis. Kursi otomatis dilepas kembali ke inventaris.',
      maxLimitToast: 'Maksimal 4 kursi dalam 1x pembayaran.',
      copiedToast: 'Tautan acara berhasil disalin ke clipboard.',
      ktpUpdatedToast: 'Data identitas KTP demo diperbarui otomatis.',
      noSeatSelectedToast: 'Pilih minimal 1 kursi terlebih dahulu sebelum checkout.',
    },
    vault: {
      tag: 'BRANKAS TIKET & GATE PASS',
      title: 'Tiket Saya',
      demoFilledBtn: 'Demo: Akun Punya Tiket',
      demoEmptyBtn: 'Demo: Akun Baru (Kosong)',
      activeSession: 'SESI AKUN AKTIF',
      guestSession: 'MODE TAMU',
      loggedInAs: 'Masuk sebagai',
      savedLocally: 'Tiket tersimpan otomatis di perangkat ini.',
      guestInfo: 'Belum masuk akun. Pilih akun demo cepat di atas atau login untuk menyimpan tiket Anda.',
      switchAccountBtn: 'Ganti Akun / Lupa Password',
      emptyTitle: 'Belum ada tiket di brankas akun ini',
      emptyDesc: 'Pilih kursi di Box Office lalu selesaikan simulasi pembayaran Midtrans Sandbox untuk menerbitkan E-Ticket QR + PIN cadangan.',
      goToSeats: 'Pilih Kursi Sekarang',
      statusPaid: 'SETTLED · AKTIF',
      statusPending: 'PENDING · MENUNGGU BAYAR',
      openGatePass: 'Buka Gate Pass (QR + PIN)',
      payPendingBtn: 'Lunasi Sekarang (Sandbox)',
      seatsPrefix: 'KURSI',
      pinPrefix: 'FALLBACK PIN',
    },
    eo: {
      tag: 'KEANDALAN & KEMITRAAN EO',
      title: 'Tangguh saat trafik tinggi maupun kondisi tidak normal',
      partnerBtn: 'Jadwalkan Diskusi Event',
      cards: [
        {
          code: '01 / ATOMIC SEAT LOCK',
          title: 'Anti kursi ganda saat war tiket',
          desc: 'Penguncian kursi atomik disertai batas waktu hold menjaga kuota tetap adil dan mencegah tabrakan transaksi.',
        },
        {
          code: '02 / WEBHOOK & IDEMPOTENCY',
          title: 'Rekonsiliasi pembayaran konsisten',
          desc: 'Mendukung status Settled, Pending, maupun Cancelled/Expired dengan perlindungan anti-tagihan ganda.',
        },
        {
          code: '03 / GATE PASS & FALLBACK PIN',
          title: 'Siap pindai di pintu masuk venue',
          desc: 'Setiap tiket menyimpan kode QR, nomor seri, dan PIN cadangan sehingga validasi gerbang tetap jalan walau sinyal lemah.',
        },
      ],
    },
    faq: {
      tag: 'BANTUAN',
      title: 'Pertanyaan yang sering diajukan',
      items: [
        {
          q: 'Ke mana tiket masuk setelah saya menyelesaikan simulasi pembayaran Midtrans Sandbox?',
          a: 'Begitu status pembayaran Settled (Lunas) atau Pending dikonfirmasi, tiket otomatis tersimpan di bagian Tiket Saya (dan bertahan walau halaman di-refresh via localStorage) lengkap dengan QR dan PIN cadangan.',
        },
        {
          q: 'Apa fungsi dua akun demo pada halaman ini?',
          a: 'Anda dapat membandingkan langsung tampilan akun yang sudah memiliki tiket aktif dengan tampilan akun baru yang masih kosong (empty state), lalu mencoba membeli tiket baru dari nol.',
        },
        {
          q: 'Bagaimana sistem menangani kondisi tidak normal seperti kursi bentrok atau waktu hold habis?',
          a: 'Anda dapat menekan tombol Simulasi Kursi Keduluan Orang atau Simulasi Waktu Hold Habis di panel denah untuk melihat bagaimana kursi dilepas dan status transaksi tetap konsisten.',
        },
        {
          q: 'Apakah tiket tetap bisa dipakai saat sinyal di stadion lemah?',
          a: 'Ya. Setiap tiket lunas menyediakan Mode Gate Pass berisi kode QR, nomor pesanan, dan 6-digit Fallback PIN sehingga pemeriksaan gerbang tetap berjalan lancar.',
        },
      ],
    },
    auth: {
      tagUser: 'AKUN PENGGUNA',
      tagPartner: 'KEMITRAAN PENYELENGGARA',
      tabLogin: 'Masuk',
      tabRegister: 'Daftar',
      tabForgot: 'Lupa Password',
      descLogin: 'Masuk untuk mengakses brankas tiket dan melanjutkan transaksi.',
      descRegister: 'Buat akun baru dalam hitungan detik untuk mulai memesan kursi.',
      descForgot: 'Masukkan email Anda untuk menerima tautan pengaturan ulang kata sandi.',
      descPartner: 'Tinggalkan email tim EO Anda untuk jadwal demo kapasitas flash-sale.',
      demoLabel: 'AKUN DEMO 1-KLIK (PORTOFOLIO):',
      demo1Title: 'Akun Demo 1 — Sudah Punya Tiket Aktif',
      demo1Desc: 'arif@etixflash.id · Menampilkan e-ticket & QR pass siap pindai',
      demo2Title: 'Akun Demo 2 — Akun Baru (Belum Ada Tiket)',
      demo2Desc: 'baru@etixflash.id · Menampilkan empty state sebelum pembelian',
      nameLabel: 'Nama Lengkap',
      namePlaceholder: 'Nama Anda',
      emailLabel: 'Email',
      emailPlaceholder: 'arif@etixflash.id',
      passLabel: 'Password',
      passPlaceholder: 'Masukkan kata sandi',
      cancelBtn: 'Batal',
      submitLogin: 'Masuk',
      submitRegister: 'Daftar Akun',
      submitForgot: 'Kirim Tautan Reset',
      submitPartner: 'Kirim Permintaan Demo',
      forgotToast: 'Tautan reset kata sandi telah dikirim ke email Anda (simulasi).',
      partnerToast: 'Permintaan diskusi event EO diterima. Tim kami akan menghubungi Anda.',
      fullAuthLink: 'Buka halaman login/register server penuh →',
    },
    midtrans: {
      tag: 'MIDTRANS SANDBOX SNAP',
      eventLabel: 'Acara',
      buyerLabel: 'Pemesan',
      seatsLabel: 'Kursi',
      totalLabel: 'Total Tagihan',
      payQris: 'QRIS Instant (GoPay / OVO / DANA / M-Banking)',
      payVa: 'BCA Virtual Account',
      settleBtn: 'Simulasikan Bayar Sukses (Settled) →',
      pendingBtn: 'Simulasi Pending',
      cancelBtn: 'Batalkan & Lepas Kursi',
      settledToast: 'Pembayaran Settled! E-Ticket QR + Fallback PIN tersimpan di Tiket Saya.',
      pendingToast: 'Pesanan tersimpan sebagai Pending di Tiket Saya. Anda dapat melunasinya kapan saja.',
      cancelToast: 'Pembayaran dibatalkan. Kunci kursi telah dilepas kembali.',
    },
    gatePass: {
      tag: 'GATE ENTRY PASS',
      seatsPrefix: 'KURSI',
      pinPrefix: 'FALLBACK PIN',
      closeBtn: 'Tutup Gate Pass',
    },
    lightbox: {
      posterTitle: 'Detail Poster Acara',
      mapTitle: 'Detail Peta Podium & Zona',
      posterCaption: 'Ilustrasi poster resmi acara dan referensi tata letak kategori kursi.',
      mapCaption: 'Baris A–B berada di zona Front VIP terdekat ke podium; baris C–D berada di zona Center Hall.',
      closeBtn: 'Tutup',
    },
    footer: {
      tagline: 'Live Concert & Event Ticketing Platform · Web & PWA',
    },
  },
  en: {
    nav: {
      events: 'Events',
      seats: 'Seats & Buy',
      vault: 'My Tickets',
      eo: 'Security & EO',
      login: 'Sign In',
      register: 'Register',
      logout: 'Sign Out',
      dockEvents: 'Events',
      dockSeats: 'Seats',
      dockTickets: 'Tickets',
      dockAccount: 'Account',
      themeToggle: 'Switch Dark / Light Theme',
    },
    hero: {
      tag: 'END-TO-END LIVE EVENT TICKETING · WEB & PWA',
      titlePrefix: 'Choose your stage view, pay once, ',
      titleAccent: 'tickets stay vaulted',
      titleSuffix: ' in your account.',
      desc: 'Explore stadium concerts, grand lectures, and charity galas seamlessly. Hold seats atomically with a live countdown, complete Midtrans Sandbox checkout (Settled, Pending, or Cancelled), and open your QR Gate Pass + backup PIN anytime in My Tickets.',
      cta1: 'Select Seats & Tickets',
      cta2: 'Open My Tickets',
    },
    catalog: {
      tag: 'CURATED EVENT CATALOG',
      title: 'Posters, event details & availability',
      searchPlaceholder: 'Search event title, city, or category...',
      catAll: 'All',
      catKonser: 'Concerts',
      catDakwah: 'Lectures & Community',
      catAmal: 'Charity Galas',
      zoomPoster: 'Zoom Poster',
      pickSeats: 'Select Seats',
      selectedEvent: 'Selected',
      perSeat: '/ seat',
      emptySearch: 'No events matched your search criteria.',
      events: {
        'bp-world': {
          badge: 'STADIUM TOUR',
          tag: 'ARENA CONCERT · JAKARTA',
          title: 'BLACKPINK: DEADLINE WORLD TOUR',
          date: '22 NOV 2026 · 19:30 WIB',
          venue: 'GBK MAIN STADIUM, JAKARTA',
          desc: 'Full-production stadium concert; rows A–B sit inside the Front VIP zone directly facing the main stage.',
          zoneHint: 'Rows A–B: Front VIP (±8–16 m to stage) · Rows C–D: Center Tribune (±26 m).',
        },
        'kajian-akbar': {
          badge: 'GRAND LECTURE',
          tag: 'COMMUNITY GATHERING · BATAM',
          title: 'CAHAYA HIKMAH & MUHASABAH NEGERI',
          date: '06 DEC 2026 · 08:30 WIB',
          venue: 'GRAND CONVENTION HALL, BATAM',
          desc: 'Organized lecture hall featuring dedicated front and center rows with instant QR gate entry pass.',
          zoneHint: 'Rows A–B: Main Front Rows (±6–12 m) · Rows C–D: Center Hall (±20 m).',
        },
        'charity-gala': {
          badge: 'CHARITY NIGHT',
          tag: 'BENEFIT CONCERT · SURABAYA',
          title: 'SYMPHONY FOR HARAPAN BERSAMA',
          date: '19 DEC 2026 · 19:00 WIB',
          venue: 'GRAND AUDITORIUM, SURABAYA',
          desc: 'Benefit orchestra evening supporting education scholarships with unobstructed sightlines to the main podium.',
          zoneHint: 'Rows A–B: Orchestra Front (±7–14 m) · Rows C–D: Dress Circle (±22 m).',
        },
      },
    },
    boxOffice: {
      tag: 'STAGE MAP & CHECKOUT',
      title: 'Lock seats & finish in a single payment',
      zoomPoster: 'Zoom Poster',
      zoomMap: 'Zoom Stage Map',
      shareWa: 'Share WA',
      copyLink: 'Copy Link',
      holdLabel: 'SEAT HOLD',
      holdIdle: 'READY',
      podiumTitle: 'PODIUM & ZONE MAP',
      clickZoom: 'CLICK TO ZOOM',
      mainStage: 'MAIN STAGE / PODIUM',
      maxFour: 'Max. 4 seats (single pay)',
      frontVip: 'FRONT VIP (ROWS A–B)',
      regularZone: 'CENTER HALL (ROWS C–D)',
      resilienceLabel: 'TEST ABNORMAL CONDITIONS:',
      simConflict: 'Simulate Seat Taken First',
      simExpired: 'Simulate Hold Expired',
      buyerNameLabel: 'Buyer Name (Lead Holder)',
      buyerNamePlaceholder: 'Buyer full name',
      buyerEmailLabel: 'Account Email / Ticket Recipient',
      buyerEmailPlaceholder: 'you@example.com',
      demoIdLabel: 'DEMO IDENTITY',
      autoFillKtp: 'Auto-Fill Demo ID',
      sumEvent: 'Event',
      sumSeats: 'Seats & Zone',
      sumTotal: 'Single Payment Total',
      confirmPayBtn: 'Confirm & Pay Now (Midtrans Sandbox) →',
      settledHint: 'Once Settled, tickets are vaulted automatically in My Tickets.',
      conflictToast: '409 Conflict: Your selected seat was just locked by another buyer. Please pick another seat.',
      expiredToast: 'The 03:00 hold expired. Seats were automatically released back to inventory.',
      maxLimitToast: 'Maximum 4 seats per single checkout.',
      copiedToast: 'Event link copied to clipboard.',
      ktpUpdatedToast: 'Demo identity details auto-filled.',
      noSeatSelectedToast: 'Select at least 1 seat before proceeding to checkout.',
    },
    vault: {
      tag: 'TICKET VAULT & GATE PASS',
      title: 'My Tickets',
      demoFilledBtn: 'Demo: Account With Tickets',
      demoEmptyBtn: 'Demo: Fresh Empty Account',
      activeSession: 'ACTIVE ACCOUNT SESSION',
      guestSession: 'GUEST MODE',
      loggedInAs: 'Signed in as',
      savedLocally: 'Tickets persist automatically on this device.',
      guestInfo: 'Not signed in yet. Pick a quick demo account above or sign in to vault your tickets.',
      switchAccountBtn: 'Switch Account / Forgot Password',
      emptyTitle: 'No tickets in this account vault yet',
      emptyDesc: 'Pick seats in the Box Office and complete a Midtrans Sandbox checkout to issue an E-Ticket with QR + backup PIN.',
      goToSeats: 'Select Seats Now',
      statusPaid: 'SETTLED · ACTIVE',
      statusPending: 'PENDING · AWAITING PAYMENT',
      openGatePass: 'Open Gate Pass (QR + PIN)',
      payPendingBtn: 'Settle Now (Sandbox)',
      seatsPrefix: 'SEATS',
      pinPrefix: 'FALLBACK PIN',
    },
    eo: {
      tag: 'RELIABILITY & EO PARTNERSHIP',
      title: 'Built to hold under peak flash sales & abnormal conditions',
      partnerBtn: 'Schedule Event Discussion',
      cards: [
        {
          code: '01 / ATOMIC SEAT LOCK',
          title: 'Zero double-booking during seat wars',
          desc: 'Atomic Redis Lua seat locking with bounded hold timers keeps inventory fair and prevents collisions.',
        },
        {
          code: '02 / WEBHOOK & IDEMPOTENCY',
          title: 'Consistent payment reconciliation',
          desc: 'Handles Settled, Pending, and Cancelled/Expired outcomes with strict double-charge protection.',
        },
        {
          code: '03 / GATE PASS & FALLBACK PIN',
          title: 'Ready to scan at every venue gate',
          desc: 'Every ticket carries a dynamic QR code, serial number, and 6-digit fallback PIN for weak-signal resilience.',
        },
      ],
    },
    faq: {
      tag: 'HELP',
      title: 'Frequently asked questions',
      items: [
        {
          q: 'Where do my tickets go after completing Midtrans Sandbox checkout?',
          a: 'As soon as Settled or Pending is confirmed, your ticket is vaulted inside My Tickets (persisting across reloads via localStorage) complete with QR and backup PIN.',
        },
        {
          q: 'What are the two demo accounts for?',
          a: 'They let you instantly compare an account that already owns an active E-Ticket against a brand-new empty account before purchasing from scratch.',
        },
        {
          q: 'How does the system handle abnormal situations like seat conflicts or expired holds?',
          a: 'Use the Simulate Seat Taken First or Simulate Hold Expired buttons in the Box Office to see atomic seat release and consistent state recovery live.',
        },
        {
          q: 'Can I still enter the venue if mobile signal is weak?',
          a: 'Yes. Every settled ticket includes Gate Pass Mode displaying a QR code, order ID, and 6-digit Fallback PIN.',
        },
      ],
    },
    auth: {
      tagUser: 'USER ACCOUNT',
      tagPartner: 'EVENT ORGANIZER PARTNERSHIP',
      tabLogin: 'Sign In',
      tabRegister: 'Register',
      tabForgot: 'Forgot Password',
      descLogin: 'Sign in to access your ticket vault and continue checkout.',
      descRegister: 'Create a new account in seconds to start reserving seats.',
      descForgot: 'Enter your email to receive a password reset link.',
      descPartner: 'Leave your organizer email to schedule a flash-sale capacity walkthrough.',
      demoLabel: '1-CLICK DEMO ACCOUNTS (PORTFOLIO):',
      demo1Title: 'Demo Account 1 — Active Ticket Holder',
      demo1Desc: 'arif@etixflash.id · Displays ready-to-scan E-Ticket & QR pass',
      demo2Title: 'Demo Account 2 — Fresh Empty Account',
      demo2Desc: 'baru@etixflash.id · Displays empty vault state before purchase',
      nameLabel: 'Full Name',
      namePlaceholder: 'Your full name',
      emailLabel: 'Email',
      emailPlaceholder: 'you@example.com',
      passLabel: 'Password',
      passPlaceholder: 'Enter password',
      cancelBtn: 'Cancel',
      submitLogin: 'Sign In',
      submitRegister: 'Create Account',
      submitForgot: 'Send Reset Link',
      submitPartner: 'Request Demo',
      forgotToast: 'Password reset link sent to your email (simulation).',
      partnerToast: 'Organizer discussion request received. Our team will reach out shortly.',
      fullAuthLink: 'Open full server login/register page →',
    },
    midtrans: {
      tag: 'MIDTRANS SANDBOX SNAP',
      eventLabel: 'Event',
      buyerLabel: 'Buyer',
      seatsLabel: 'Seats',
      totalLabel: 'Total Due',
      payQris: 'QRIS Instant (GoPay / OVO / DANA / M-Banking)',
      payVa: 'BCA Virtual Account',
      settleBtn: 'Simulate Payment Success (Settled) →',
      pendingBtn: 'Simulate Pending',
      cancelBtn: 'Cancel & Release Seats',
      settledToast: 'Payment Settled! E-Ticket QR + Fallback PIN saved in My Tickets.',
      pendingToast: 'Order saved as Pending in My Tickets. You can settle it anytime.',
      cancelToast: 'Payment cancelled. Seat lock released back to public inventory.',
    },
    gatePass: {
      tag: 'GATE ENTRY PASS',
      seatsPrefix: 'SEATS',
      pinPrefix: 'FALLBACK PIN',
      closeBtn: 'Close Gate Pass',
    },
    lightbox: {
      posterTitle: 'Event Poster Detail',
      mapTitle: 'Podium & Zone Map Detail',
      posterCaption: 'Official event artwork illustration and seating tier reference.',
      mapCaption: 'Rows A–B sit in the closest Front VIP zone; rows C–D sit in Center Hall.',
      closeBtn: 'Close',
    },
    footer: {
      tagline: 'Live Concert & Event Ticketing Platform · Web & PWA',
    },
  },
};
