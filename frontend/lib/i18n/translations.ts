export type Locale = 'id' | 'en';

export interface QAItem {
  q: string;
  a: string;
}

export interface TranslationDict {
  nav: {
    explore: string;
    seats: string;
    tickets: string;
    faq: string;
    login: string;
    register: string;
    logout: string;
  };
  hero: {
    badge: string;
    titleLine1: string;
    titleLine2: string;
    subtitle: string;
    ctaSeats: string;
    ctaCatalog: string;
    posterCaption: string;
    posterZoomHint: string;
  };
  seatFlow: {
    eyebrow: string;
    title: string;
    subtitle: string;
    maxNotice: string;
    holdLabel: string;
    holdIdle: string;
    legendAvailable: string;
    legendSelected: string;
    legendLocked: string;
    legendSold: string;
    selectedLabel: string;
    totalLabel: string;
    checkoutBtn: string;
    needLoginHint: string;
    simConflictBtn: string;
    simExpiredBtn: string;
    conflictMsg: string;
    expiredMsg: string;
    maxLimitMsg: string;
  };
  tickets: {
    eyebrow: string;
    title: string;
    emptyNotLoggedIn: string;
    emptyNoTickets: string;
    statusPaid: string;
    statusPending: string;
    openGatePass: string;
    payNow: string;
  };
  auth: {
    tabLogin: string;
    tabRegister: string;
    tabForgot: string;
    emailLabel: string;
    emailPlaceholder: string;
    passwordLabel: string;
    passwordPlaceholder: string;
    nameLabel: string;
    namePlaceholder: string;
    loginBtn: string;
    registerBtn: string;
    forgotBtn: string;
    forgotSent: string;
    demoHeading: string;
    demoWithTickets: string;
    demoEmptyAccount: string;
    fullAuthLink: string;
  };
  checkout: {
    title: string;
    subtitle: string;
    seatsLabel: string;
    amountLabel: string;
    settleBtn: string;
    pendingBtn: string;
    cancelBtn: string;
    sandboxNote: string;
  };
  gatePass: {
    title: string;
    subtitle: string;
    pinLabel: string;
    seatLabel: string;
    statusActive: string;
    closeBtn: string;
  };
  lightbox: {
    title: string;
    closeBtn: string;
  };
  faq: {
    eyebrow: string;
    title: string;
    items: QAItem[];
  };
  footer: {
    tagline: string;
  };
}

export const TRANSLATIONS: Record<Locale, TranslationDict> = {
  id: {
    nav: {
      explore: 'Eksplorasi',
      seats: 'Pilih Kursi',
      tickets: 'Tiket Saya',
      faq: 'Q&A',
      login: 'Masuk',
      register: 'Daftar',
      logout: 'Keluar',
    },
    hero: {
      badge: 'Box Office Anti-Scalper • Atomic Seat Lock • PWA',
      titleLine1: 'Konser & Acara Live.',
      titleLine2: 'Adil Tanpa Calo.',
      subtitle:
        'Pelajari denah panggung dengan jelas, kunci hingga 4 kursi dalam 1x bayar dengan hold timer atomik, selesaikan pembayaran via Midtrans Sandbox, dan simpan Gate Pass QR + PIN cadangan langsung di perangkat Anda.',
      ctaSeats: 'Mulai Pilih Kursi',
      ctaCatalog: 'Lihat Katalog Live',
      posterCaption: 'Denah Gelora Bung Karno — Referensi Panggung & Kategori',
      posterZoomHint: 'Klik untuk perbesar',
    },
    seatFlow: {
      eyebrow: 'Box Office Interaktif',
      title: 'Pemilihan Kursi & Hold Timer Atomik',
      subtitle:
        'Pilih hingga 4 kursi sekaligus dalam 1x pembayaran. Hold timer 3 menit menjaga kursi Anda tidak direbut pembeli lain selama checkout.',
      maxNotice: 'Maksimal 4 kursi per 1x transaksi',
      holdLabel: 'Sisa Waktu Hold',
      holdIdle: 'Belum dikunci',
      legendAvailable: 'Tersedia',
      legendSelected: 'Dipilih',
      legendLocked: 'Dikunci Pembeli Lain',
      legendSold: 'Terjual',
      selectedLabel: 'Kursi Terpilih',
      totalLabel: 'Total Pembayaran',
      checkoutBtn: 'Lanjut Bayar (Midtrans Sandbox)',
      needLoginHint: 'Masuk atau pilih akun demo cepat untuk menyelesaikan pembayaran.',
      simConflictBtn: 'Simulasi Kursi Bentrok',
      simExpiredBtn: 'Simulasi Hold Habis',
      conflictMsg:
        'Kursi yang dipilih baru saja dikunci pembeli lain (409 Conflict). Silakan pilih kursi tersedia lainnya.',
      expiredMsg:
        'Waktu hold 3 menit habis. Kursi otomatis dilepas kembali ke inventaris publik.',
      maxLimitMsg: 'Maksimal 4 kursi per 1x pembayaran.',
    },
    tickets: {
      eyebrow: 'Dompet Tiket',
      title: 'Tiket Saya & Gate Pass',
      emptyNotLoggedIn:
        'Masuk ke akun Anda atau gunakan salah satu akun demo cepat untuk melihat koleksi tiket dan Gate Pass.',
      emptyNoTickets:
        'Akun ini belum memiliki tiket. Pilih kursi di atas dan selesaikan pembayaran Midtrans Sandbox untuk menerbitkan tiket.',
      statusPaid: 'LUNAS (SETTLED)',
      statusPending: 'MENUNGGU PEMBAYARAN (PENDING)',
      openGatePass: 'Buka Gate Pass (QR + PIN)',
      payNow: 'Selesaikan Pembayaran',
    },
    auth: {
      tabLogin: 'Masuk',
      tabRegister: 'Daftar',
      tabForgot: 'Lupa Password',
      emailLabel: 'Alamat Email',
      emailPlaceholder: 'nama@email.com',
      passwordLabel: 'Kata Sandi',
      passwordPlaceholder: 'Masukkan kata sandi',
      nameLabel: 'Nama Lengkap',
      namePlaceholder: 'Masukkan nama lengkap',
      loginBtn: 'Masuk ke Akun',
      registerBtn: 'Buat Akun Baru',
      forgotBtn: 'Kirim Tautan Reset',
      forgotSent: 'Tautan reset kata sandi telah dikirim ke email Anda (simulasi).',
      demoHeading: 'Akses Cepat Akun Demo',
      demoWithTickets: 'Akun Demo (Sudah Punya Tiket)',
      demoEmptyAccount: 'Akun Demo Baru (Kosong)',
      fullAuthLink: 'Buka halaman autentikasi server penuh →',
    },
    checkout: {
      title: 'Midtrans Sandbox Checkout',
      subtitle: 'Simulasikan hasil pembayaran untuk menguji pembaruan status tiket secara langsung.',
      seatsLabel: 'Kursi',
      amountLabel: 'Total Tagihan',
      settleBtn: 'Simulasikan Settled (Lunas)',
      pendingBtn: 'Simulasikan Pending',
      cancelBtn: 'Batalkan & Lepas Kursi',
      sandboxNote: 'Mode simulasi Sandbox — tidak ada penagihan dana asli.',
    },
    gatePass: {
      title: 'Mode Gate Pass',
      subtitle: 'Tunjukkan QR dinamis atau PIN cadangan kepada petugas gerbang.',
      pinLabel: 'PIN Cadangan',
      seatLabel: 'Nomor Kursi',
      statusActive: 'AKTIF • SIAP PINDAI',
      closeBtn: 'Tutup Gate Pass',
    },
    lightbox: {
      title: 'Detail Denah Venue & Panggung',
      closeBtn: 'Tutup',
    },
    faq: {
      eyebrow: 'Pertanyaan Umum',
      title: 'Q&A E-Tix Flash',
      items: [
        {
          q: 'Berapa maksimal kursi yang bisa dibeli dalam 1x pembayaran?',
          a: 'Anda dapat memilih hingga 4 kursi sekaligus dalam 1x pembayaran agar proses checkout cepat dan adil saat flash sale.',
        },
        {
          q: 'Apa yang terjadi jika waktu hold 3 menit habis sebelum bayar?',
          a: 'Sistem otomatis melepas kunci kursi (atomic release) sehingga kursi langsung kembali tersedia untuk pembeli lain tanpa stuck.',
        },
        {
          q: 'Bagaimana jika kursi yang saya klik ternyata bentrok dengan pembeli lain?',
          a: 'Server menolak dengan 409 Conflict secara atomik (0 oversell) dan UI langsung memberi tahu agar Anda memilih kursi tersedia lainnya.',
        },
        {
          q: 'Apakah tiket tetap bisa diakses saat sinyal di stadion lemah?',
          a: 'Ya. E-Tix Flash mendukung PWA dan setiap tiket lunas dilengkapi Mode Gate Pass dengan QR dinamis serta PIN cadangan 6 digit.',
        },
        {
          q: 'Bagaimana cara menguji pembayaran Midtrans Sandbox di halaman ini?',
          a: 'Pilih kursi, klik Lanjut Bayar, lalu pilih Settled (tiket langsung terbit di Tiket Saya), Pending, atau Batalkan untuk melepas kursi kembali.',
        },
      ],
    },
    footer: {
      tagline: 'Smart Ticketing Platform • Anti-Scalper Box Office',
    },
  },
  en: {
    nav: {
      explore: 'Explore',
      seats: 'Select Seats',
      tickets: 'My Tickets',
      faq: 'Q&A',
      login: 'Sign In',
      register: 'Get Started',
      logout: 'Sign Out',
    },
    hero: {
      badge: 'Anti-Scalper Box Office • Atomic Seat Lock • PWA',
      titleLine1: 'Live Concerts & Events.',
      titleLine2: 'Fair. Zero Scalpers.',
      subtitle:
        'Inspect the venue map clearly, lock up to 4 seats in one checkout with an atomic hold timer, complete payment via Midtrans Sandbox, and keep your Gate Pass QR + backup PIN ready on your device.',
      ctaSeats: 'Select Seats Now',
      ctaCatalog: 'Browse Live Catalog',
      posterCaption: 'Gelora Bung Karno Stadium — Stage & Category Reference',
      posterZoomHint: 'Click to zoom',
    },
    seatFlow: {
      eyebrow: 'Interactive Box Office',
      title: 'Seat Selection & Atomic Hold Timer',
      subtitle:
        'Pick up to 4 seats in a single payment. A 3-minute atomic hold protects your seats from other buyers during checkout.',
      maxNotice: 'Maximum 4 seats per single checkout',
      holdLabel: 'Hold Timer',
      holdIdle: 'Not locked',
      legendAvailable: 'Available',
      legendSelected: 'Selected',
      legendLocked: 'Locked by Others',
      legendSold: 'Sold',
      selectedLabel: 'Selected Seats',
      totalLabel: 'Total Amount',
      checkoutBtn: 'Proceed to Pay (Midtrans Sandbox)',
      needLoginHint: 'Sign in or pick a quick demo account to complete checkout.',
      simConflictBtn: 'Simulate Seat Conflict',
      simExpiredBtn: 'Simulate Hold Expired',
      conflictMsg:
        'A selected seat was just locked by another buyer (409 Conflict). Please choose another available seat.',
      expiredMsg:
        'Your 3-minute hold expired. Seats were automatically released back to public inventory.',
      maxLimitMsg: 'Maximum 4 seats per single payment.',
    },
    tickets: {
      eyebrow: 'Ticket Wallet',
      title: 'My Tickets & Gate Pass',
      emptyNotLoggedIn:
        'Sign in or pick one of the quick demo accounts to inspect your tickets and Gate Pass.',
      emptyNoTickets:
        'This account has no tickets yet. Select seats above and complete the Midtrans Sandbox checkout to issue a ticket.',
      statusPaid: 'PAID (SETTLED)',
      statusPending: 'AWAITING PAYMENT (PENDING)',
      openGatePass: 'Open Gate Pass (QR + PIN)',
      payNow: 'Complete Payment',
    },
    auth: {
      tabLogin: 'Sign In',
      tabRegister: 'Register',
      tabForgot: 'Forgot Password',
      emailLabel: 'Email Address',
      emailPlaceholder: 'you@example.com',
      passwordLabel: 'Password',
      passwordPlaceholder: 'Enter your password',
      nameLabel: 'Full Name',
      namePlaceholder: 'Enter your full name',
      loginBtn: 'Sign In',
      registerBtn: 'Create Account',
      forgotBtn: 'Send Reset Link',
      forgotSent: 'A password reset link has been sent to your email (simulation).',
      demoHeading: 'Quick Demo Accounts',
      demoWithTickets: 'Demo Account (Has Tickets)',
      demoEmptyAccount: 'Fresh Demo Account (Empty)',
      fullAuthLink: 'Open full server authentication page →',
    },
    checkout: {
      title: 'Midtrans Sandbox Checkout',
      subtitle: 'Simulate payment outcomes to see live ticket status updates immediately.',
      seatsLabel: 'Seats',
      amountLabel: 'Total Due',
      settleBtn: 'Simulate Settled (Paid)',
      pendingBtn: 'Simulate Pending',
      cancelBtn: 'Cancel & Release Seats',
      sandboxNote: 'Sandbox simulation mode — no real funds are charged.',
    },
    gatePass: {
      title: 'Gate Pass Mode',
      subtitle: 'Present the dynamic QR code or backup PIN to the gate staff.',
      pinLabel: 'Backup PIN',
      seatLabel: 'Seat Number',
      statusActive: 'ACTIVE • READY TO SCAN',
      closeBtn: 'Close Gate Pass',
    },
    lightbox: {
      title: 'Venue & Stage Map Detail',
      closeBtn: 'Close',
    },
    faq: {
      eyebrow: 'Frequently Asked Questions',
      title: 'E-Tix Flash Q&A',
      items: [
        {
          q: 'How many seats can I buy in a single checkout?',
          a: 'You can select up to 4 seats in one payment so flash-sale checkouts stay fast and fair for everyone.',
        },
        {
          q: 'What happens if the 3-minute hold timer expires before payment?',
          a: 'The system atomically releases your seat lock so the seats immediately return to public availability without getting stuck.',
        },
        {
          q: 'What if a seat I clicked conflicts with another buyer?',
          a: 'The server rejects the collision atomically with 409 Conflict (zero oversell) and the UI prompts you to pick another available seat.',
        },
        {
          q: 'Can I still access my ticket if stadium signal is weak?',
          a: 'Yes. E-Tix Flash is PWA-ready and every settled ticket includes Gate Pass Mode with a dynamic QR and a 6-digit backup PIN.',
        },
        {
          q: 'How do I test Midtrans Sandbox checkout on this page?',
          a: 'Pick your seats, click Proceed to Pay, then choose Settled (issues tickets to My Tickets), Pending, or Cancel to release the seats.',
        },
      ],
    },
    footer: {
      tagline: 'Smart Ticketing Platform • Anti-Scalper Box Office',
    },
  },
};
