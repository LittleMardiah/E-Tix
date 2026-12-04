# E-Tix Flash — Adversarial Security & Brutal Load Red-Team Report

## 1. Kelemahan / Celah Nyata yang Ditemukan & Diperbaiki

### Temuan #1: Tidak Ada Global HTTP Request Body Size Guard (`main.go`)
- **Risiko**: Sebelum audit ini, router Gin pada `backend/cmd/api/main.go` tidak menerapkan `http.MaxBytesReader` secara global. Endpoint JSON publik/terproteksi (seperti `/auth/login`, `/bookings/zoned`, `/webhook/payment`) berisiko menerima payload puluhan/ratusan MB yang dapat memicu lonjakan alokasi memori (OOM/DoS) sebelum validasi JSON menolak.
- **Perbaikan Konkret** ([main.go](file:///d:/AI%20Engineer/Ticket/backend/cmd/api/main.go)): Menambahkan global middleware `http.MaxBytesReader` dengan batas `1 MiB` untuk request JSON/standar dan `6 MiB` khusus untuk `multipart/form-data` (agar `UploadMap <= 5 MiB` tetap berjalan normal).
- **Verifikasi**: `TestAdversarial_MalformedOversizedAndInjectionFuzz/oversized_1mb_plus` mengirim payload `> 1 MiB` dan ditolak rapi dengan `HTTP 400` (`0 5xx`).

---

## 2. Hasil Eksekusi Aktual — Brutal Load & Adversarial Security Suite

Perintah: `go test -count=1 -v ./tests/stress/...` (`BUILD_EXIT=0`, `VET_EXIT=0`, `STRESS_EXIT=0`, `LIVE_COMPILE_EXIT=0`, durasi `4.612s`)

| Skenario Uji | Total Req | RPS | p50 | p95 | p99 | Hasil Aktual | Status |
|---|---:|---:|---:|---:|---:|---|---|
| **Brutal Concurrency Flood (1,000 Workers)** | 1,000 | 3,491.5 | 165.70ms | 271.47ms | 281.00ms | `25 winners`, `975 soldout`, `remaining=0`, `0 err` | **PASS (0 Oversell)** |
| **Auth, RBAC & Token Tampering** | 200 | — | — | — | — | `2xx=0`, `401=150`, `403=50`, `5xx=0` | **PASS (0 Bypass)** |
| **Malformed, Oversized (>1MiB) & Injection Fuzz** | 7 vektor | — | — | — | — | Semua `400 Bad Request` (`truncated_json`, `wrong_types`, `negative_qty`, `overflow_qty`, `sqli_zone_name`, `xss_zone_name`, `oversized_1mb_plus`), `5xx=0` | **PASS (0 5xx)** |
| **Extreme Seat War (Atomic Bitmask)** | 300 | 2,574.5 | 73.68ms | 107.95ms | 112.16ms | `1 SUCCESS`, `299 CONFLICT`, `0 err` | **PASS (0 Oversell)** |
| **Extreme Zoned Quota War (`decr_quota.lua`)** | 300 | 3,140.9 | 50.83ms | 78.40ms | 81.90ms | `10 winners`, `290 soldout`, `remaining=0`, `0 err` | **PASS (0 Oversell)** |
| **Idempotency Replay Hammer** | 150 | 5,264.4 | 14.58ms | 16.53ms | 17.62ms | `1 executed`, `149 blocked`, `0 err` | **PASS (0 Double-Charge)** |
| **Auth Brute-Force Spike (`5/min`)** | 300 | 7,646.9 | 21.17ms | 29.71ms | 38.22ms | `5 allowed (401)`, `295 rate-limited (429)`, `0 5xx` | **PASS (0 5xx)** |

---

## 3. Cara Menjalankan Profil `brutal` + `-race` di GitHub Actions
1. Buka tab **Actions** di repository GitHub → pilih workflow **Stress & Concurrency Test** (`.github/workflows/stress-test.yml`).
2. Klik **Run workflow** → pilih branch `main` → pilih `profile = brutal` → klik **Run workflow**.
3. Runner `ubuntu-latest` otomatis menjalankan:
   - `go test -race` pada seluruh paket kritis (`booking`, `payment`, `ticket`, `gate`, `worker`, `queue`) + `tests/stress`.
   - Live HTTP Full-Stack Suite (`-tags stress`, `STRESS_PROFILE=brutal`): 1,000 VU Catalog Burst, 600 VU Live Seat War (kuota 10), 50 paralel Live Idempotency Replay, 400 Live Auth Brute-Force Spike, 100 Live RBAC/Unauth Hammer (`/admin/stats`), dan 60 Live Webhook Forgery & Malformed Fuzz (`/webhook/payment` & `/bookings/zoned`).
   - Tabel ringkasan langsung tercetak di `$GITHUB_STEP_SUMMARY` dan log lengkap tersimpan di Artifact `stress-test-report-brutal`.
