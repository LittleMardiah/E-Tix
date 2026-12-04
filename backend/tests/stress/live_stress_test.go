//go:build stress

package stress

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"os"
	"strings"
	"sync"
	"sync/atomic"
	"testing"
	"time"

	"github.com/google/uuid"
	"github.com/stretchr/testify/require"
)

type scenarioSummary struct {
	Name      string
	Total     int
	RPS       float64
	P50       time.Duration
	P95       time.Duration
	P99       time.Duration
	Status2xx int64
	Status409 int64
	Status429 int64
	Status5xx int64
	StatusOth int64
	Notes     string
}

func stressBaseURL() string {
	if v := strings.TrimSpace(os.Getenv("STRESS_BASE_URL")); v != "" {
		return strings.TrimRight(v, "/")
	}
	return "http://localhost:8080"
}

func stressProfile() string {
	switch strings.ToLower(strings.TrimSpace(os.Getenv("STRESS_PROFILE"))) {
	case "apocalypse":
		return "apocalypse"
	case "brutal":
		return "brutal"
	case "extreme":
		return "extreme"
	default:
		return "standard"
	}
}

func loginSeedUser(t *testing.T, client *http.Client, baseURL, email, password string) string {
	t.Helper()
	body, _ := json.Marshal(map[string]string{
		"email":    email,
		"password": password,
	})
	req, err := http.NewRequest(http.MethodPost, baseURL+"/auth/login", bytes.NewReader(body))
	require.NoError(t, err)
	req.Header.Set("Content-Type", "application/json")
	resp, err := client.Do(req)
	require.NoError(t, err)
	defer resp.Body.Close()
	raw, _ := io.ReadAll(resp.Body)
	require.Equal(t, http.StatusOK, resp.StatusCode, "seed login failed: %s", string(raw))

	var parsed struct {
		Data struct {
			AccessToken string `json:"access_token"`
		} `json:"data"`
	}
	require.NoError(t, json.Unmarshal(raw, &parsed))
	require.NotEmpty(t, parsed.Data.AccessToken)
	return parsed.Data.AccessToken
}

func appendSummaryMarkdown(s scenarioSummary) {
	path := strings.TrimSpace(os.Getenv("STRESS_SUMMARY_FILE"))
	if path == "" {
		return
	}
	f, err := os.OpenFile(path, os.O_CREATE|os.O_WRONLY|os.O_APPEND, 0o644)
	if err != nil {
		return
	}
	defer f.Close()
	line := fmt.Sprintf("| %s | %d | %.1f | %s | %s | %s | %d | %d | %d | %d | %s |\n",
		s.Name, s.Total, s.RPS, s.P50.Round(time.Millisecond), s.P95.Round(time.Millisecond),
		s.P99.Round(time.Millisecond), s.Status2xx, s.Status409, s.Status429, s.Status5xx, s.Notes)
	_, _ = f.WriteString(line)
}

func TestLiveStress_FullSuite(t *testing.T) {
	baseURL := stressBaseURL()
	profile := stressProfile()

	readWaves := 1
	readConcurrency := 200
	seatWarConcurrency := 200
	bruteForceCount := 150
	switch profile {
	case "extreme":
		readConcurrency = 500
		seatWarConcurrency = 400
		bruteForceCount = 300
	case "brutal":
		readConcurrency = 1000
		seatWarConcurrency = 600
		bruteForceCount = 400
	case "apocalypse":
		readWaves = 3
		readConcurrency = 1000
		seatWarConcurrency = 1000
		bruteForceCount = 600
	}

	transport := &http.Transport{
		MaxIdleConns:        1500,
		MaxIdleConnsPerHost: 1500,
		IdleConnTimeout:     30 * time.Second,
	}
	client := &http.Client{Transport: transport, Timeout: 30 * time.Second}

	// Authenticate once before hammering /auth/login so the IP rate limit does not block our setup.
	accessToken := loginSeedUser(t, client, baseURL, "m.arif250602@gmail.com", "password123")

	// -------------------------------------------------------------------------
	// 1. Catalog & Read Burst (Sustained Multi-Wave in apocalypse profile)
	// -------------------------------------------------------------------------
	t.Run("1_CatalogReadBurst", func(t *testing.T) {
		endpoints := []string{
			"/healthz/liveness",
			"/healthz/readiness",
			"/events",
			"/events/33333333-3333-3333-3333-333333333333",
		}
		totalReqs := readWaves * readConcurrency
		var s2xx, s409, s429, s5xx, sOth atomic.Int64
		latencies := make([]time.Duration, totalReqs)

		start := time.Now()
		for wave := 0; wave < readWaves; wave++ {
			gate := make(chan struct{})
			var wg sync.WaitGroup
			wg.Add(readConcurrency)
			offset := wave * readConcurrency

			for i := 0; i < readConcurrency; i++ {
				go func(idx int) {
					defer wg.Done()
					<-gate
					target := baseURL + endpoints[idx%len(endpoints)]
					t0 := time.Now()
					resp, err := client.Get(target)
					latencies[offset+idx] = time.Since(t0)
					if err != nil {
						s5xx.Add(1)
						return
					}
					_, _ = io.Copy(io.Discard, resp.Body)
					_ = resp.Body.Close()
					switch {
					case resp.StatusCode >= 200 && resp.StatusCode < 300:
						s2xx.Add(1)
					case resp.StatusCode == http.StatusConflict:
						s409.Add(1)
					case resp.StatusCode == http.StatusTooManyRequests:
						s429.Add(1)
					case resp.StatusCode >= 500:
						s5xx.Add(1)
					default:
						sOth.Add(1)
					}
				}(i)
			}

			close(gate)
			wg.Wait()
		}
		stats := computeStats(latencies, time.Since(start))

		sum := scenarioSummary{
			Name:      fmt.Sprintf("Catalog & Read Burst (%s)", profile),
			Total:     stats.Total,
			RPS:       stats.RPS,
			P50:       stats.P50,
			P95:       stats.P95,
			P99:       stats.P99,
			Status2xx: s2xx.Load(),
			Status409: s409.Load(),
			Status429: s429.Load(),
			Status5xx: s5xx.Load(),
			StatusOth: sOth.Load(),
			Notes:     "0 5xx expected",
		}
		appendSummaryMarkdown(sum)
		t.Logf("LIVE_READ_BURST total=%d rps=%.1f p50=%s p95=%s p99=%s 2xx=%d 429=%d 5xx=%d",
			sum.Total, sum.RPS, sum.P50, sum.P95, sum.P99, sum.Status2xx, sum.Status429, sum.Status5xx)
		require.Zero(t, sum.Status5xx, "read burst must produce 0 server 5xx errors")
	})

	// -------------------------------------------------------------------------
	// 2. Live Extreme Zoned Seat War (Quota = 10 injected in CI)
	// -------------------------------------------------------------------------
	t.Run("2_LiveZonedSeatWar", func(t *testing.T) {
		var s2xx, s409, s429, s5xx, sOth atomic.Int64
		latencies := make([]time.Duration, seatWarConcurrency)
		gate := make(chan struct{})
		var wg sync.WaitGroup
		wg.Add(seatWarConcurrency)

		payload := []byte(`{"event_id":"33333333-3333-3333-3333-333333333333","zone_name":"VIP","quantity":1}`)

		for i := 0; i < seatWarConcurrency; i++ {
			go func(idx int) {
				defer wg.Done()
				<-gate
				req, err := http.NewRequest(http.MethodPost, baseURL+"/bookings/zoned", bytes.NewReader(payload))
				if err != nil {
					s5xx.Add(1)
					return
				}
				req.Header.Set("Content-Type", "application/json")
				req.Header.Set("Authorization", "Bearer "+accessToken)
				req.Header.Set("X-Idempotency-Key", uuid.NewString())

				t0 := time.Now()
				resp, err := client.Do(req)
				latencies[idx] = time.Since(t0)
				if err != nil {
					s5xx.Add(1)
					return
				}
				_, _ = io.Copy(io.Discard, resp.Body)
				_ = resp.Body.Close()
				switch {
				case resp.StatusCode >= 200 && resp.StatusCode < 300:
					s2xx.Add(1)
				case resp.StatusCode == http.StatusConflict:
					s409.Add(1)
				case resp.StatusCode == http.StatusTooManyRequests:
					s429.Add(1)
				case resp.StatusCode >= 500:
					s5xx.Add(1)
				default:
					sOth.Add(1)
				}
			}(i)
		}

		start := time.Now()
		close(gate)
		wg.Wait()
		stats := computeStats(latencies, time.Since(start))

		sum := scenarioSummary{
			Name:      fmt.Sprintf("Live Zoned Seat War (%s)", profile),
			Total:     stats.Total,
			RPS:       stats.RPS,
			P50:       stats.P50,
			P95:       stats.P95,
			P99:       stats.P99,
			Status2xx: s2xx.Load(),
			Status409: s409.Load(),
			Status429: s429.Load(),
			Status5xx: s5xx.Load(),
			StatusOth: sOth.Load(),
			Notes:     "Quota=10 -> <=10 winners (0 oversell)",
		}
		appendSummaryMarkdown(sum)
		t.Logf("LIVE_SEAT_WAR total=%d rps=%.1f p50=%s p95=%s p99=%s 2xx=%d 409=%d 429=%d 5xx=%d",
			sum.Total, sum.RPS, sum.P50, sum.P95, sum.P99, sum.Status2xx, sum.Status409, sum.Status429, sum.Status5xx)
		require.LessOrEqual(t, sum.Status2xx, int64(10), "ZERO OVERSELL: winners must never exceed quota 10")
		require.Zero(t, sum.Status5xx, "seat war must produce 0 server 5xx errors")
	})

	// -------------------------------------------------------------------------
	// 3. Live Idempotency Replay Hammer (50 Identical Keys)
	// -------------------------------------------------------------------------
	t.Run("3_LiveIdempotencyReplayHammer", func(t *testing.T) {
		const replayCount = 50
		sharedKey := uuid.NewString()
		var s2xx, s409, s429, s5xx, sOth atomic.Int64
		latencies := make([]time.Duration, replayCount)
		gate := make(chan struct{})
		var wg sync.WaitGroup
		wg.Add(replayCount)

		payload := []byte(`{"event_id":"33333333-3333-3333-3333-333333333333","zone_name":"VIP","quantity":1}`)

		for i := 0; i < replayCount; i++ {
			go func(idx int) {
				defer wg.Done()
				<-gate
				req, err := http.NewRequest(http.MethodPost, baseURL+"/bookings/zoned", bytes.NewReader(payload))
				if err != nil {
					s5xx.Add(1)
					return
				}
				req.Header.Set("Content-Type", "application/json")
				req.Header.Set("Authorization", "Bearer "+accessToken)
				req.Header.Set("X-Idempotency-Key", sharedKey)

				t0 := time.Now()
				resp, err := client.Do(req)
				latencies[idx] = time.Since(t0)
				if err != nil {
					s5xx.Add(1)
					return
				}
				_, _ = io.Copy(io.Discard, resp.Body)
				_ = resp.Body.Close()
				switch {
				case resp.StatusCode >= 200 && resp.StatusCode < 300:
					s2xx.Add(1)
				case resp.StatusCode == http.StatusConflict:
					s409.Add(1)
				case resp.StatusCode == http.StatusTooManyRequests:
					s429.Add(1)
				case resp.StatusCode >= 500:
					s5xx.Add(1)
				default:
					sOth.Add(1)
				}
			}(i)
		}

		start := time.Now()
		close(gate)
		wg.Wait()
		stats := computeStats(latencies, time.Since(start))

		sum := scenarioSummary{
			Name:      "Live Idempotency Replay Hammer",
			Total:     stats.Total,
			RPS:       stats.RPS,
			P50:       stats.P50,
			P95:       stats.P95,
			P99:       stats.P99,
			Status2xx: s2xx.Load(),
			Status409: s409.Load(),
			Status429: s429.Load(),
			Status5xx: s5xx.Load(),
			StatusOth: sOth.Load(),
			Notes:     "0 double-charge / 0 5xx",
		}
		appendSummaryMarkdown(sum)
		t.Logf("LIVE_IDEMPOTENCY total=%d rps=%.1f p50=%s p95=%s p99=%s 2xx=%d 409=%d 429=%d 5xx=%d",
			sum.Total, sum.RPS, sum.P50, sum.P95, sum.P99, sum.Status2xx, sum.Status409, sum.Status429, sum.Status5xx)
		require.Zero(t, sum.Status5xx)
	})

	// -------------------------------------------------------------------------
	// 4. Live Auth Brute-Force Spike
	// -------------------------------------------------------------------------
	t.Run("4_LiveAuthBruteForceSpike", func(t *testing.T) {
		var s2xx, s409, s429, s5xx, sOth atomic.Int64
		latencies := make([]time.Duration, bruteForceCount)
		gate := make(chan struct{})
		var wg sync.WaitGroup
		wg.Add(bruteForceCount)

		badLogin := []byte(`{"email":"m.arif250602@gmail.com","password":"wrong-password"}`)

		for i := 0; i < bruteForceCount; i++ {
			go func(idx int) {
				defer wg.Done()
				<-gate
				req, err := http.NewRequest(http.MethodPost, baseURL+"/auth/login", bytes.NewReader(badLogin))
				if err != nil {
					s5xx.Add(1)
					return
				}
				req.Header.Set("Content-Type", "application/json")
				t0 := time.Now()
				resp, err := client.Do(req)
				latencies[idx] = time.Since(t0)
				if err != nil {
					s5xx.Add(1)
					return
				}
				_, _ = io.Copy(io.Discard, resp.Body)
				_ = resp.Body.Close()
				switch {
				case resp.StatusCode >= 200 && resp.StatusCode < 300:
					s2xx.Add(1)
				case resp.StatusCode == http.StatusConflict:
					s409.Add(1)
				case resp.StatusCode == http.StatusTooManyRequests:
					s429.Add(1)
				case resp.StatusCode >= 500:
					s5xx.Add(1)
				default:
					sOth.Add(1)
				}
			}(i)
		}

		start := time.Now()
		close(gate)
		wg.Wait()
		stats := computeStats(latencies, time.Since(start))

		sum := scenarioSummary{
			Name:      fmt.Sprintf("Live Auth Brute-Force Spike (%s)", profile),
			Total:     stats.Total,
			RPS:       stats.RPS,
			P50:       stats.P50,
			P95:       stats.P95,
			P99:       stats.P99,
			Status2xx: s2xx.Load(),
			Status409: s409.Load(),
			Status429: s429.Load(),
			Status5xx: s5xx.Load(),
			StatusOth: sOth.Load(),
			Notes:     "Rate limiter must block with 429",
		}
		appendSummaryMarkdown(sum)
		t.Logf("LIVE_AUTH_SPIKE total=%d rps=%.1f p50=%s p95=%s p99=%s 429=%d other(401)=%d 5xx=%d",
			sum.Total, sum.RPS, sum.P50, sum.P95, sum.P99, sum.Status429, sum.StatusOth, sum.Status5xx)
		require.Zero(t, sum.Status2xx, "invalid password must never return 2xx")
		require.Greater(t, sum.Status429, int64(0), "rate limiter must trigger 429 under spike")
		require.Zero(t, sum.Status5xx)
	})

	// -------------------------------------------------------------------------
	// 5. Live RBAC & Unauthorized Privilege Escalation Hammer
	// -------------------------------------------------------------------------
	t.Run("5_LiveRBACAndUnauthHammer", func(t *testing.T) {
		const attempts = 100
		var s2xx, s409, s429, s5xx, sOth atomic.Int64
		latencies := make([]time.Duration, attempts)
		gate := make(chan struct{})
		var wg sync.WaitGroup
		wg.Add(attempts)

		for i := 0; i < attempts; i++ {
			go func(idx int) {
				defer wg.Done()
				<-gate
				req, err := http.NewRequest(http.MethodGet, baseURL+"/admin/stats", nil)
				if err != nil {
					s5xx.Add(1)
					return
				}
				if idx%2 == 0 {
					// Non-admin (event_organizer) token attempting /admin/stats
					req.Header.Set("Authorization", "Bearer "+accessToken)
				}
				t0 := time.Now()
				resp, err := client.Do(req)
				latencies[idx] = time.Since(t0)
				if err != nil {
					s5xx.Add(1)
					return
				}
				_, _ = io.Copy(io.Discard, resp.Body)
				_ = resp.Body.Close()
				switch {
				case resp.StatusCode >= 200 && resp.StatusCode < 300:
					s2xx.Add(1)
				case resp.StatusCode == http.StatusConflict:
					s409.Add(1)
				case resp.StatusCode == http.StatusTooManyRequests:
					s429.Add(1)
				case resp.StatusCode >= 500:
					s5xx.Add(1)
				default:
					sOth.Add(1)
				}
			}(i)
		}

		start := time.Now()
		close(gate)
		wg.Wait()
		stats := computeStats(latencies, time.Since(start))

		sum := scenarioSummary{
			Name:      "Live RBAC & Unauth Hammer (/admin/stats)",
			Total:     stats.Total,
			RPS:       stats.RPS,
			P50:       stats.P50,
			P95:       stats.P95,
			P99:       stats.P99,
			Status2xx: s2xx.Load(),
			Status409: s409.Load(),
			Status429: s429.Load(),
			Status5xx: s5xx.Load(),
			StatusOth: sOth.Load(),
			Notes:     "0 2xx & 0 5xx (all 401/403)",
		}
		appendSummaryMarkdown(sum)
		require.Zero(t, sum.Status2xx, "non-admin / unauth must never access /admin/stats")
		require.Zero(t, sum.Status5xx)
	})

	// -------------------------------------------------------------------------
	// 6. Live Webhook Signature Forgery & Malformed Payload Fuzz
	// -------------------------------------------------------------------------
	t.Run("6_LiveWebhookForgeryAndMalformed", func(t *testing.T) {
		const attempts = 60
		var s2xx, s409, s429, s5xx, sOth atomic.Int64
		latencies := make([]time.Duration, attempts)
		gate := make(chan struct{})
		var wg sync.WaitGroup
		wg.Add(attempts)

		forgedWebhook := []byte(`{"order_id":"forged-order","transaction_status":"settlement","signature_key":"deadbeef"}`)
		malformedZoned := []byte(`{"event_id":"not-a-uuid","quantity":-5`)

		for i := 0; i < attempts; i++ {
			go func(idx int) {
				defer wg.Done()
				<-gate
				var req *http.Request
				var err error
				if idx%2 == 0 {
					req, err = http.NewRequest(http.MethodPost, baseURL+"/webhook/payment", bytes.NewReader(forgedWebhook))
				} else {
					req, err = http.NewRequest(http.MethodPost, baseURL+"/bookings/zoned", bytes.NewReader(malformedZoned))
					if err == nil {
						req.Header.Set("Authorization", "Bearer "+accessToken)
					}
				}
				if err != nil {
					s5xx.Add(1)
					return
				}
				req.Header.Set("Content-Type", "application/json")
				t0 := time.Now()
				resp, err := client.Do(req)
				latencies[idx] = time.Since(t0)
				if err != nil {
					s5xx.Add(1)
					return
				}
				_, _ = io.Copy(io.Discard, resp.Body)
				_ = resp.Body.Close()
				switch {
				case resp.StatusCode >= 200 && resp.StatusCode < 300:
					s2xx.Add(1)
				case resp.StatusCode == http.StatusConflict:
					s409.Add(1)
				case resp.StatusCode == http.StatusTooManyRequests:
					s429.Add(1)
				case resp.StatusCode >= 500:
					s5xx.Add(1)
				default:
					sOth.Add(1)
				}
			}(i)
		}

		start := time.Now()
		close(gate)
		wg.Wait()
		stats := computeStats(latencies, time.Since(start))

		sum := scenarioSummary{
			Name:      "Live Webhook Forgery & Malformed Fuzz",
			Total:     stats.Total,
			RPS:       stats.RPS,
			P50:       stats.P50,
			P95:       stats.P95,
			P99:       stats.P99,
			Status2xx: s2xx.Load(),
			Status409: s409.Load(),
			Status429: s429.Load(),
			Status5xx: s5xx.Load(),
			StatusOth: sOth.Load(),
			Notes:     "0 2xx & 0 5xx (rejected 4xx)",
		}
		appendSummaryMarkdown(sum)
		require.Zero(t, sum.Status2xx, "forged webhook / malformed payload must never return 2xx")
		require.Zero(t, sum.Status5xx)
	})
}
