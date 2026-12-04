package stress

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"sort"
	"sync"
	"sync/atomic"
	"testing"
	"time"

	"github.com/alicebob/miniredis/v2"
	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"github.com/stretchr/testify/require"

	"github.com/LittleMardiah/E-Tix/backend/internal/auth"
	"github.com/LittleMardiah/E-Tix/backend/internal/booking"
	"github.com/LittleMardiah/E-Tix/backend/internal/redis"
)

type latencyStats struct {
	Total   int
	Elapsed time.Duration
	RPS     float64
	P50     time.Duration
	P95     time.Duration
	P99     time.Duration
}

func computeStats(latencies []time.Duration, elapsed time.Duration) latencyStats {
	cp := make([]time.Duration, len(latencies))
	copy(cp, latencies)
	sort.Slice(cp, func(i, j int) bool { return cp[i] < cp[j] })
	pct := func(p float64) time.Duration {
		if len(cp) == 0 {
			return 0
		}
		idx := int(float64(len(cp)-1) * p)
		return cp[idx]
	}
	rps := 0.0
	if elapsed > 0 {
		rps = float64(len(cp)) / elapsed.Seconds()
	}
	return latencyStats{
		Total:   len(cp),
		Elapsed: elapsed,
		RPS:     rps,
		P50:     pct(0.50),
		P95:     pct(0.95),
		P99:     pct(0.99),
	}
}

func newMiniRedisClient(t *testing.T) (*redis.Client, *miniredis.Miniredis) {
	t.Helper()
	mr, err := miniredis.Run()
	require.NoError(t, err)
	t.Cleanup(mr.Close)

	rdb, err := redis.NewClient("redis://" + mr.Addr())
	require.NoError(t, err)
	t.Cleanup(func() { _ = rdb.Close() })
	return rdb, mr
}

// TestStress_ExtremeSeatWar_AtomicBitmask hammers the real Redis Lua atomic
// bitmask lock script with 300 distinct concurrent users fighting for the same
// seats. Hard assertion: 0 oversell (exactly 1 winner for the contested seat).
func TestStress_ExtremeSeatWar_AtomicBitmask(t *testing.T) {
	ctx := context.Background()
	rdb, _ := newMiniRedisClient(t)

	scripts, err := booking.LoadLuaScripts(ctx, rdb)
	require.NoError(t, err)

	const totalUsers = 300
	bitmapKey := fmt.Sprintf("seats:%s:%s:1", uuid.NewString(), uuid.NewString())
	seatsJSON := `[7,8,9]`

	var winners atomic.Int64
	var conflicts atomic.Int64
	var errs atomic.Int64
	latencies := make([]time.Duration, totalUsers)

	startGate := make(chan struct{})
	var wg sync.WaitGroup
	wg.Add(totalUsers)

	for i := 0; i < totalUsers; i++ {
		go func(idx int) {
			defer wg.Done()
			<-startGate
			t0 := time.Now()
			bookingID := uuid.NewString()
			res, evalErr := rdb.EvalScript(ctx, scripts.Lock, []string{bitmapKey}, seatsJSON, bookingID, `{"user":"stress"}`, 300)
			latencies[idx] = time.Since(t0)
			if evalErr != nil {
				errs.Add(1)
				return
			}
			raw, ok := res.(string)
			if !ok {
				errs.Add(1)
				return
			}
			var payload struct {
				Status string `json:"status"`
			}
			if jErr := json.Unmarshal([]byte(raw), &payload); jErr != nil {
				errs.Add(1)
				return
			}
			switch payload.Status {
			case "SUCCESS":
				winners.Add(1)
			case "CONFLICT":
				conflicts.Add(1)
			default:
				errs.Add(1)
			}
		}(i)
	}

	wallStart := time.Now()
	close(startGate)
	wg.Wait()
	elapsed := time.Since(wallStart)

	stats := computeStats(latencies, elapsed)
	t.Logf("SEAT_WAR_BITMASK total=%d winners=%d conflicts=%d errs=%d rps=%.1f p50=%s p95=%s p99=%s",
		stats.Total, winners.Load(), conflicts.Load(), errs.Load(), stats.RPS, stats.P50, stats.P95, stats.P99)

	require.Zero(t, errs.Load(), "must have 0 Redis/Lua errors")
	require.Equal(t, int64(1), winners.Load(), "ZERO OVERSELL: exactly 1 user must win the contested seats")
	require.Equal(t, int64(totalUsers-1), conflicts.Load(), "all other 299 users must receive CONFLICT")
}

// TestStress_ExtremeZonedQuotaWar_ZeroOversell hammers the real decr_quota.lua
// script with 300 concurrent workers competing for a strict quota of 10 tickets.
func TestStress_ExtremeZonedQuotaWar_ZeroOversell(t *testing.T) {
	ctx := context.Background()
	rdb, mr := newMiniRedisClient(t)

	luaBytes, err := os.ReadFile(filepath.Join("..", "..", "internal", "booking", "scripts", "decr_quota.lua"))
	require.NoError(t, err)
	decrLua := string(luaBytes)

	const totalWorkers = 300
	const initialQuota = 10
	quotaKey := fmt.Sprintf("quota:%s:VIP", uuid.NewString())
	require.NoError(t, mr.Set(quotaKey, fmt.Sprintf("%d", initialQuota)))

	var winners atomic.Int64
	var soldOut atomic.Int64
	var errs atomic.Int64
	latencies := make([]time.Duration, totalWorkers)

	startGate := make(chan struct{})
	var wg sync.WaitGroup
	wg.Add(totalWorkers)

	for i := 0; i < totalWorkers; i++ {
		go func(idx int) {
			defer wg.Done()
			<-startGate
			t0 := time.Now()
			res, evalErr := rdb.Eval(ctx, decrLua, []string{quotaKey}, 1).Int64()
			latencies[idx] = time.Since(t0)
			if evalErr != nil {
				errs.Add(1)
				return
			}
			if res >= 0 {
				winners.Add(1)
			} else if res == -1 {
				soldOut.Add(1)
			} else {
				errs.Add(1)
			}
		}(i)
	}

	wallStart := time.Now()
	close(startGate)
	wg.Wait()
	elapsed := time.Since(wallStart)

	remaining, getErr := mr.Get(quotaKey)
	require.NoError(t, getErr)

	stats := computeStats(latencies, elapsed)
	t.Logf("ZONED_QUOTA_WAR total=%d quota=%d winners=%d soldout=%d remaining=%s errs=%d rps=%.1f p50=%s p95=%s p99=%s",
		stats.Total, initialQuota, winners.Load(), soldOut.Load(), remaining, errs.Load(), stats.RPS, stats.P50, stats.P95, stats.P99)

	require.Zero(t, errs.Load())
	require.Equal(t, int64(initialQuota), winners.Load(), "ZERO OVERSELL: winners must equal initial quota")
	require.Equal(t, int64(totalWorkers-initialQuota), soldOut.Load())
	require.Equal(t, "0", remaining, "remaining quota in Redis must be exactly 0")
}

// TestStress_IdempotencyReplayHammer fires 150 concurrent requests carrying the
// exact same X-Idempotency-Key to prove 0 double-charge and 0 deadlock.
func TestStress_IdempotencyReplayHammer(t *testing.T) {
	ctx := context.Background()
	rdb, _ := newMiniRedisClient(t)

	const concurrent = 150
	idemKey := fmt.Sprintf("idempotency:zoned:%s:%s", uuid.NewString(), uuid.NewString())

	var executed atomic.Int64
	var blocked atomic.Int64
	var errs atomic.Int64
	latencies := make([]time.Duration, concurrent)

	startGate := make(chan struct{})
	var wg sync.WaitGroup
	wg.Add(concurrent)

	for i := 0; i < concurrent; i++ {
		go func(idx int) {
			defer wg.Done()
			<-startGate
			t0 := time.Now()
			acquired, setErr := rdb.SetNX(ctx, idemKey, "PROCESSING", 5*time.Minute)
			latencies[idx] = time.Since(t0)
			if setErr != nil {
				errs.Add(1)
				return
			}
			if acquired {
				executed.Add(1)
			} else {
				blocked.Add(1)
			}
		}(i)
	}

	wallStart := time.Now()
	close(startGate)
	wg.Wait()
	elapsed := time.Since(wallStart)

	stats := computeStats(latencies, elapsed)
	t.Logf("IDEMPOTENCY_HAMMER total=%d executed=%d blocked=%d errs=%d rps=%.1f p50=%s p95=%s p99=%s",
		stats.Total, executed.Load(), blocked.Load(), errs.Load(), stats.RPS, stats.P50, stats.P95, stats.P99)

	require.Zero(t, errs.Load())
	require.Equal(t, int64(1), executed.Load(), "ZERO DOUBLE-CHARGE: exactly 1 request may acquire the idempotency lock")
	require.Equal(t, int64(concurrent-1), blocked.Load())
}

// TestStress_AuthBruteForceSpike blasts 300 concurrent login attempts from a
// single IP against the real RateLimitMiddlewareScoped(5/min) middleware.
func TestStress_AuthBruteForceSpike(t *testing.T) {
	gin.SetMode(gin.TestMode)
	rdb, _ := newMiniRedisClient(t)

	r := gin.New()
	r.POST("/auth/login", auth.RateLimitMiddlewareScoped(rdb, 5, time.Minute, auth.RateLimitScopeIP), func(c *gin.Context) {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "invalid credentials"})
	})

	const totalAttempts = 300
	var passedToHandler atomic.Int64
	var rateLimited atomic.Int64
	var serverErrs atomic.Int64
	latencies := make([]time.Duration, totalAttempts)

	startGate := make(chan struct{})
	var wg sync.WaitGroup
	wg.Add(totalAttempts)

	for i := 0; i < totalAttempts; i++ {
		go func(idx int) {
			defer wg.Done()
			<-startGate
			t0 := time.Now()
			req := httptest.NewRequest(http.MethodPost, "/auth/login", nil)
			req.RemoteAddr = "203.0.113.42:54321"
			w := httptest.NewRecorder()
			r.ServeHTTP(w, req)
			latencies[idx] = time.Since(t0)

			switch w.Code {
			case http.StatusUnauthorized:
				passedToHandler.Add(1)
			case http.StatusTooManyRequests:
				rateLimited.Add(1)
			default:
				serverErrs.Add(1)
			}
		}(i)
	}

	wallStart := time.Now()
	close(startGate)
	wg.Wait()
	elapsed := time.Since(wallStart)

	stats := computeStats(latencies, elapsed)
	t.Logf("AUTH_BRUTEFORCE_SPIKE total=%d allowed=%d rate_limited_429=%d server_5xx=%d rps=%.1f p50=%s p95=%s p99=%s",
		stats.Total, passedToHandler.Load(), rateLimited.Load(), serverErrs.Load(), stats.RPS, stats.P50, stats.P95, stats.P99)

	require.Zero(t, serverErrs.Load(), "must have 0 server 5xx under brute-force spike")
	require.Equal(t, int64(5), passedToHandler.Load(), "rate limit 5/min must allow exactly 5 attempts")
	require.Equal(t, int64(totalAttempts-5), rateLimited.Load(), "remaining 295 attempts must return 429")
}
