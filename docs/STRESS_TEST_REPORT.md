# E-Tix Flash — Stress, Concurrency & Idempotency Test Report

## 1. Metodologi & Spesifikasi Environment

Pengujian ketahanan E-Tix Flash dirancang dalam dua lapisan komplementer tanpa ketergantungan eksternal yang rapuh:

1. **In-Process High-Concurrency Hammer Suite (`backend/tests/stress/inproc_hammer_test.go`)**:
   - Menjalankan skrip Lua produksi asli (`internal/booking/scripts/lock_seats.lua`, `internal/booking/scripts/decr_quota.lua`), Redis `SetNX` idempotency guard, dan middleware `auth.RateLimitMiddlewareScoped` secara serentak menggunakan barrier goroutine (`startGate`) terhadap `miniredis` lokal.
   - Dieksekusi lokal pada Windows (Go toolchain, `CGO_ENABLED=0`) dan di GitHub Actions `ubuntu-latest` dengan Go Race Detector (`go test -race`).
2. **Live HTTP Full-Stack Stress Suite (`backend/tests/stress/live_stress_test.go`, build tag `stress`)**:
   - Dijalankan otomatis di GitHub Actions (`.github/workflows/stress-test.yml`, `ubuntu-latest`) terhadap stack penuh: PostgreSQL 15, Redis 7, RabbitMQ 3.12, dan server Go API (`:8080`) dengan pilihan profil `standard` (200 VU) atau `extreme` (500 VU).

---

## 2. Daftar Skenario Uji & Parameter Beban

| # | Skenario | Beban / Parameter | Invariant Keras |
|---|---|---|---|
| 1 | **Extreme Seat War — Atomic Bitmask** | 300 distinct concurrent users memperebutkan 3 kursi yang sama (`[7,8,9]`) | **0 oversell** (tepat 1 `SUCCESS`, 299 `CONFLICT`, 0 error) |
| 2 | **Extreme Zoned Quota War** | 300 concurrent workers berebutan kuota ketat `10` via `decr_quota.lua` | **0 oversell** (tepat 10 pemenang, 290 `-1`, sisa kuota Redis tepat `0`) |
| 3 | **Idempotency Replay Hammer** | 150 concurrent requests dengan `X-Idempotency-Key` identik | **0 double-charge** (tepat 1 `acquired`, 149 blocked, 0 deadlock) |
| 4 | **Auth Brute-Force Spike** | 300 concurrent login burst dari 1 IP ke `RateLimitMiddlewareScoped(5/min)` | Tepat 5 lolos ke handler, 295 ditahan `429`, **0 `5xx`** |
| 5 | **Live HTTP Stress Suite (`-tags stress`)** | Catalog Read Burst (200/500 VU), Live Zoned Seat War (200/400 VU vs kuota 10), Live Idempotency Replay (50 paralel), Live Auth Spike (150/300) | 0 `5xx`, `<= 10` pemenang (0 oversell), `429` aktif |
| 6 | **Go Race Detector (`-race`)** | Paket kritis: `booking`, `payment`, `ticket`, `gate`, `worker`, `queue`, `tests/stress` | **0 data race** |

---

## 3. Hasil Eksekusi Aktual (Windows Local Run — 2026-12-04)

### 3.1 In-Process High-Concurrency Hammer Suite
Perintah: `go test -count=1 -v ./tests/stress/...` (`EXIT=0`, durasi `3.446s`)

| Skenario | Total Req | RPS | p50 | p95 | p99 | Status / Hasil | Konsistensi / Oversell Check |
|---|---:|---:|---:|---:|---:|---|---|
| **Extreme Seat War (Atomic Bitmask)** | 300 | 2,394.1 | 81.45ms | 116.76ms | 119.75ms | `1 SUCCESS`, `299 CONFLICT`, `0 err` | **PASS — 0 Oversell** |
| **Extreme Zoned Quota War (`decr_quota.lua`)** | 300 | 3,137.4 | 52.20ms | 78.20ms | 81.20ms | `10 winners`, `290 soldout`, `0 err` | **PASS — 0 Oversell (`remaining=0`)** |
| **Idempotency Replay Hammer** | 150 | 3,654.9 | 25.49ms | 29.97ms | 32.83ms | `1 executed`, `149 blocked`, `0 err` | **PASS — 0 Double-Charge** |
| **Auth Brute-Force Spike (`5/min`)** | 300 | 5,196.7 | 34.34ms | 42.77ms | 55.02ms | `5 allowed (401)`, `295 rate-limited (429)`, `0 5xx` | **PASS — 0 Server Error** |

### 3.2 Paket Kritis Backend & Kompilasi Live Stress Suite
- `go test -count=1 ./internal/booking/... ./internal/payment/... ./internal/ticket/... ./internal/gate/... ./internal/worker/... ./internal/queue/...`: **PASS (`EXIT=0`)**
  - `internal/booking` (`14.063s`), `internal/payment` (`6.706s`), `internal/payment/adapter` (`3.253s`), `internal/ticket` (`2.246s`), `internal/gate` (`3.097s`), `internal/worker` (`1.572s`), `internal/queue` (`14.008s`).
- `go test -tags stress -c ./tests/stress/...`: **PASS (`LIVE_COMPILE_EXIT=0`)**.

### 3.3 Catatan Jujur Batasan Lingkungan Lokal
- **Go Race Detector (`-race`)**: Pada mesin Windows sandbox, `CGO_ENABLED=0` (tidak ada compiler C/gcc), sehingga `go test -race` mengembalikan `go: -race requires cgo; enable cgo by setting CGO_ENABLED=1`. Eksekusi `-race` penuh berjalan otomatis di GitHub Actions `ubuntu-latest` melalui `.github/workflows/stress-test.yml`.
- **Live HTTP Stress Suite (`-tags stress`)**: Membutuhkan Postgres + Redis + RabbitMQ + server Go `:8080` menyala; dijalankan otomatis oleh `.github/workflows/stress-test.yml` dan melaporkan metrik langsung ke `$GITHUB_STEP_SUMMARY` serta artifact `stress-test-report-{profile}`.

---

## 4. Analisis Bottleneck & Rekomendasi Optimasi Berikutnya
1. **Tail Latency pada 300 Concurrent Contention (`p99 ≈ 120ms`)**: Pada skenario `Seat War` 300 goroutines serentak, antrean single-threaded Redis memproses semua evaluasi Lua secara serial sehingga menjamin **0 oversell** dengan latensi p99 ~120ms. Untuk skala >5.000 VU per section, direkomendasikan sharding Redis per event/section dan mengaktifkan connection pooling tuning (`PoolSize`).
2. **Evaluasi Lua (`EVAL` vs `EVALSHA`)**: Saat ini `redis.Client.EvalScript` mengirim body skrip Lua di setiap panggilan. Migrasi ke `EVALSHA` dengan fallback `NOSCRIPT` akan menurunkan bandwidth Redis pada traffic flash sale ekstrem.
3. **Pengujian Live Runner**: Jalankan workflow **Stress & Concurrency Test** di tab GitHub Actions (`workflow_dispatch`, pilih profil `standard` atau `extreme`) untuk memperoleh angka throughput & latensi real end-to-end dengan PostgreSQL + Redis + RabbitMQ + Go API.
