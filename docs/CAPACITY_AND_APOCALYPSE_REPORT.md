# E-Tix Flash — Capacity Envelope & `apocalypse` Profile Report

## 1. Spesifikasi Target & Profil `apocalypse`

Profil **`apocalypse`** dirancang untuk mendorong E-Tix Flash hingga menyentuh batas kapasitas nyata pada GitHub Actions `ubuntu-latest` runner (`2 vCPU`, `7 GB RAM` — berbagi sumber daya antara PostgreSQL 15, Redis 7, RabbitMQ 3.12, Go API server, dan load generator):

| Skenario | `standard` | `extreme` | `brutal` | `apocalypse` |
|---|---:|---:|---:|---:|
| **Catalog & Read Burst** | 1 × 200 VU | 1 × 500 VU | 1 × 1,000 VU | **3 gelombang × 1,000 VU (3,000 req)** |
| **Live Zoned Seat War (Kuota 10)** | 200 VU | 400 VU | 600 VU | **1,000 concurrent buyers** |
| **Live Idempotency Replay Hammer** | 50 paralel | 50 paralel | 50 paralel | **50 paralel** |
| **Live Auth Brute-Force Spike** | 150 burst | 300 burst | 400 burst | **600 burst** |
| **In-Proc Heavy Multi-Wave Contention** | — | — | 1,000 workers | **2 gelombang × 1,000 workers (2,000 req vs kuota 50)** |

---

## 2. Fakta Metrik Aktual (Eksekusi Lokal — 2026-12-04)

Perintah: `go build ./...` (`0`), `go vet ./...` (`0`), `go test -count=1 -v ./tests/stress/...` (`0`, `5.265s`), `go test -tags stress -c ./tests/stress/...` (`0`)

| Skenario | Total Req | RPS | p50 | p95 | p99 | Hasil Aktual | Status |
|---|---:|---:|---:|---:|---:|---|---|
| **Apocalypse Multi-Wave Contention (2×1000)** | 2,000 | 3,263.1 | 160.40ms | 281.09ms | 298.83ms | `50 winners`, `1950 soldout`, `remaining=0`, `0 err` | **PASS (0 Oversell)** |
| **Brutal 1000 Flood** | 1,000 | 2,994.4 | 199.48ms | 315.38ms | 323.33ms | `25 winners`, `975 soldout`, `remaining=0`, `0 err` | **PASS (0 Oversell)** |
| **Seat War Atomic Bitmask** | 300 | 2,179.0 | 90.10ms | 125.18ms | 128.68ms | `1 SUCCESS`, `299 CONFLICT`, `0 err` | **PASS (0 Oversell)** |
| **Zoned Quota War** | 300 | 2,375.0 | 77.85ms | 102.60ms | 111.70ms | `10 winners`, `290 soldout`, `remaining=0`, `0 err` | **PASS (0 Oversell)** |
| **Idempotency Replay Hammer** | 150 | 2,616.4 | 36.44ms | 49.79ms | 51.32ms | `1 executed`, `149 blocked`, `0 err` | **PASS (0 Double-Charge)** |
| **Auth Brute-Force Spike** | 300 | 4,695.5 | 38.43ms | 48.42ms | 52.08ms | `5 allowed`, `295 429`, `0 5xx` | **PASS (0 5xx)** |
| **Adversarial RBAC + Fuzzing** | 207 | — | — | — | — | `2xx=0`, `401=150`, `403=50`, `400=7`, `5xx=0` | **PASS (0 Bypass)** |

---

## 3. Tuning yang Diterapkan vs Batas Fisik / Biaya Infrastruktur

### Tuning Terukur yang Sudah Diterapkan di Kode
1. **Load Generator Connection Pool & Timeout (`live_stress_test.go`)**: Menaikkan `MaxIdleConns` & `MaxIdleConnsPerHost` dari `600` → `1500` dan `Client.Timeout` dari `15s` → `30s` agar klien stress test sendiri tidak kehabisan koneksi atau mengalami *false timeout* pada profil `apocalypse`.
2. **Workflow Timeout (`stress-test.yml`)**: Menaikkan `timeout-minutes` dari `30` → `45` menit agar kombinasi `go test -race` + live `apocalypse` multi-wave tuntas tanpa terpotong runner.
3. **Global Body Size Guard (`main.go`)**: `http.MaxBytesReader` (`1 MiB` JSON / `6 MiB` multipart) melindungi memori server di bawah beban payload adversarial.

### Batas Maksimal Arsitektur Saat Ini vs Kebutuhan Biaya/Infrastruktur
- **Titik Jenuh Tail Latency (`p99 ≈ 300–323ms` pada 1,000+ concurrent contention ke 1 kunci)**:
  - **Penyebab fisik**: Eksekusi atomik Lua (`decr_quota.lua` & `lock_seats.lua`) pada 1 kunci Redis bersifat single-threaded demi menjamin **0 oversell**. Pada 1.000 goroutines serentak ke 1 zona, antrean serial Redis memunculkan tail latency ~300ms (tanpa error/oversell).
  - **Yang butuh biaya/infrastruktur tambahan untuk menembus skala >10.000 VU/detik**:
    1. **Dedicated Managed Redis Cluster / Sharding per Event** (memisahkan beban kunci panas antar node).
    2. **Horizontal Scaling API + PgBouncer / Read Replicas PostgreSQL** (runner CI 2 vCPU menyatukan DB, Redis, RabbitMQ, API, dan load generator di 1 VM).
    3. **Distributed Load Generator terpisah** (mis. k6 Cloud / dedicated multi-node runner) agar CPU generator tidak berebut CPU dengan Go API & Postgres.
