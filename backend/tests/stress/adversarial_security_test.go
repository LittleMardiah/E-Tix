package stress

import (
	"bytes"
	"context"
	"crypto/rand"
	"crypto/rsa"
	"crypto/x509"
	"encoding/pem"
	"fmt"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"sync"
	"sync/atomic"
	"testing"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"github.com/stretchr/testify/require"
	"go.uber.org/zap"

	"github.com/LittleMardiah/E-Tix/backend/internal/auth"
	"github.com/LittleMardiah/E-Tix/backend/internal/booking"
)

func tempRSAKeyFiles(t *testing.T) (string, string) {
	t.Helper()
	priv, err := rsa.GenerateKey(rand.Reader, 2048)
	require.NoError(t, err)

	privBytes, err := x509.MarshalPKCS8PrivateKey(priv)
	require.NoError(t, err)
	pubBytes, err := x509.MarshalPKIXPublicKey(&priv.PublicKey)
	require.NoError(t, err)

	dir := t.TempDir()
	privPath := filepath.Join(dir, "priv.pem")
	pubPath := filepath.Join(dir, "pub.pem")
	require.NoError(t, os.WriteFile(privPath, pem.EncodeToMemory(&pem.Block{Type: "PRIVATE KEY", Bytes: privBytes}), 0o600))
	require.NoError(t, os.WriteFile(pubPath, pem.EncodeToMemory(&pem.Block{Type: "PUBLIC KEY", Bytes: pubBytes}), 0o600))
	return privPath, pubPath
}

// TestAdversarial_BrutalConcurrencyFlood_1000Workers blasts 1,000 concurrent
// workers against decr_quota.lua (quota=25) to prove 0 oversell and measure
// tail latency under extreme contention.
func TestAdversarial_BrutalConcurrencyFlood_1000Workers(t *testing.T) {
	ctx := context.Background()
	rdb, mr := newMiniRedisClient(t)

	luaBytes, err := os.ReadFile(filepath.Join("..", "..", "internal", "booking", "scripts", "decr_quota.lua"))
	require.NoError(t, err)
	decrLua := string(luaBytes)

	const totalWorkers = 1000
	const initialQuota = 25
	quotaKey := fmt.Sprintf("quota:%s:BRUTAL", uuid.NewString())
	require.NoError(t, mr.Set(quotaKey, fmt.Sprintf("%d", initialQuota)))

	var winners, soldOut, errs atomic.Int64
	latencies := make([]time.Duration, totalWorkers)

	gate := make(chan struct{})
	var wg sync.WaitGroup
	wg.Add(totalWorkers)

	for i := 0; i < totalWorkers; i++ {
		go func(idx int) {
			defer wg.Done()
			<-gate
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
	close(gate)
	wg.Wait()
	stats := computeStats(latencies, time.Since(wallStart))
	remaining, err := mr.Get(quotaKey)
	require.NoError(t, err)

	t.Logf("BRUTAL_1000_FLOOD total=%d quota=%d winners=%d soldout=%d remaining=%s errs=%d rps=%.1f p50=%s p95=%s p99=%s",
		stats.Total, initialQuota, winners.Load(), soldOut.Load(), remaining, errs.Load(), stats.RPS, stats.P50, stats.P95, stats.P99)

	require.Zero(t, errs.Load())
	require.Equal(t, int64(initialQuota), winners.Load(), "ZERO OVERSELL under 1000 concurrent workers")
	require.Equal(t, int64(totalWorkers-initialQuota), soldOut.Load())
	require.Equal(t, "0", remaining)
}

// TestAdversarial_AuthRBACAndTokenTampering hammers AuthMiddleware + RequireRole
// with missing tokens, forged JWTs, and cross-role privilege escalation attempts.
func TestAdversarial_AuthRBACAndTokenTampering(t *testing.T) {
	gin.SetMode(gin.TestMode)
	rdb, _ := newMiniRedisClient(t)
	privPath, pubPath := tempRSAKeyFiles(t)

	jwtSvc, err := auth.NewJWTService(privPath, pubPath, "e-tix-test")
	require.NoError(t, err)
	blacklistSvc := auth.NewTokenBlacklistService(rdb)

	customerToken, err := jwtSvc.GenerateAccessToken(&auth.User{
		ID:    uuid.New(),
		Role:  "customer",
		Email: "customer@e-tix.local",
	}, uuid.NewString())
	require.NoError(t, err)

	r := gin.New()
	r.GET("/admin/stats",
		auth.AuthMiddleware(jwtSvc, blacklistSvc),
		auth.RBACMiddleware("admin"),
		func(c *gin.Context) { c.JSON(http.StatusOK, gin.H{"ok": true}) },
	)

	const total = 200
	var s2xx, s401, s403, s5xx atomic.Int64
	gate := make(chan struct{})
	var wg sync.WaitGroup
	wg.Add(total)

	for i := 0; i < total; i++ {
		go func(idx int) {
			defer wg.Done()
			<-gate
			req := httptest.NewRequest(http.MethodGet, "/admin/stats", nil)
			switch idx % 4 {
			case 0:
				// No Authorization header
			case 1:
				req.Header.Set("Authorization", "Bearer malformed.jwt.payload")
			case 2:
				req.Header.Set("Authorization", "Bearer "+customerToken+"tampered")
			case 3:
				// Valid customer JWT attempting admin privilege escalation
				req.Header.Set("Authorization", "Bearer "+customerToken)
			}
			w := httptest.NewRecorder()
			r.ServeHTTP(w, req)
			switch w.Code {
			case http.StatusOK:
				s2xx.Add(1)
			case http.StatusUnauthorized:
				s401.Add(1)
			case http.StatusForbidden:
				s403.Add(1)
			default:
				if w.Code >= 500 {
					s5xx.Add(1)
				}
			}
		}(i)
	}

	close(gate)
	wg.Wait()

	t.Logf("ADVERSARIAL_RBAC total=%d 2xx=%d 401=%d 403=%d 5xx=%d",
		total, s2xx.Load(), s401.Load(), s403.Load(), s5xx.Load())

	require.Zero(t, s2xx.Load(), "NO unauthorized or cross-role request may succeed")
	require.Zero(t, s5xx.Load(), "auth/RBAC rejection must never 5xx")
	require.Equal(t, int64(150), s401.Load(), "missing/forged/tampered tokens must return 401")
	require.Equal(t, int64(50), s403.Load(), "valid customer token on admin route must return 403")
}

// TestAdversarial_MalformedOversizedAndInjectionFuzz blasts malformed JSON,
// integer overflow, negative quantities, SQL/XSS strings, and >1MiB oversized
// payloads against ZonedHandler + MaxBytesReader.
func TestAdversarial_MalformedOversizedAndInjectionFuzz(t *testing.T) {
	gin.SetMode(gin.TestMode)
	handler := booking.NewZonedHandler(booking.NewZonedService(nil, nil, nil), zap.NewNop())

	r := gin.New()
	r.Use(func(c *gin.Context) {
		c.Request.Body = http.MaxBytesReader(c.Writer, c.Request.Body, 1<<20)
		c.Next()
	})
	r.POST("/bookings/zoned", func(c *gin.Context) {
		c.Set("user_id", uuid.NewString())
		handler.CheckoutZoned(c)
	})

	eventID := uuid.NewString()
	oversized := `{"event_id":"` + eventID + `","zone_name":"` + strings.Repeat("A", (1<<20)+1024) + `","quantity":1}`

	payloads := []struct {
		name string
		body string
	}{
		{"truncated_json", `{"event_id":"` + eventID + `","zone_name":"VIP"`},
		{"wrong_types", `{"event_id":12345,"zone_name":["VIP"],"quantity":"ten"}`},
		{"negative_qty", `{"event_id":"` + eventID + `","zone_name":"VIP","quantity":-99}`},
		{"overflow_qty", `{"event_id":"` + eventID + `","zone_name":"VIP","quantity":9999999999}`},
		{"sqli_zone_name", `{"event_id":"` + eventID + `","zone_name":"' OR 1=1; DROP TABLE bookings;--","quantity":0}`},
		{"xss_zone_name", `{"event_id":"` + eventID + `","zone_name":"<script>alert(1)</script>","quantity":0}`},
		{"oversized_1mb_plus", oversized},
	}

	for _, tc := range payloads {
		t.Run(tc.name, func(t *testing.T) {
			req := httptest.NewRequest(http.MethodPost, "/bookings/zoned", bytes.NewBufferString(tc.body))
			req.Header.Set("Content-Type", "application/json")
			w := httptest.NewRecorder()
			r.ServeHTTP(w, req)

			t.Logf("FUZZ_%s status=%d", tc.name, w.Code)
			require.GreaterOrEqual(t, w.Code, 400, "malicious/malformed payload must be rejected with 4xx")
			require.Less(t, w.Code, 500, "malicious/malformed payload must NEVER trigger 5xx")
		})
	}
}

// TestApocalypse_HeavyMultiWaveQuotaContention blasts 2,000 concurrent workers
// across 2 back-to-back waves against decr_quota.lua (quota=50) to measure
// tail-latency saturation and verify 0 oversell under apocalypse contention.
func TestApocalypse_HeavyMultiWaveQuotaContention(t *testing.T) {
	ctx := context.Background()
	rdb, mr := newMiniRedisClient(t)

	luaBytes, err := os.ReadFile(filepath.Join("..", "..", "internal", "booking", "scripts", "decr_quota.lua"))
	require.NoError(t, err)
	decrLua := string(luaBytes)

	const waves = 2
	const perWave = 1000
	const totalWorkers = waves * perWave
	const initialQuota = 50
	quotaKey := fmt.Sprintf("quota:%s:APOCALYPSE", uuid.NewString())
	require.NoError(t, mr.Set(quotaKey, fmt.Sprintf("%d", initialQuota)))

	var winners, soldOut, errs atomic.Int64
	latencies := make([]time.Duration, totalWorkers)

	wallStart := time.Now()
	for w := 0; w < waves; w++ {
		gate := make(chan struct{})
		var wg sync.WaitGroup
		wg.Add(perWave)
		offset := w * perWave

		for i := 0; i < perWave; i++ {
			go func(idx int) {
				defer wg.Done()
				<-gate
				t0 := time.Now()
				res, evalErr := rdb.Eval(ctx, decrLua, []string{quotaKey}, 1).Int64()
				latencies[offset+idx] = time.Since(t0)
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
		close(gate)
		wg.Wait()
	}

	stats := computeStats(latencies, time.Since(wallStart))
	remaining, err := mr.Get(quotaKey)
	require.NoError(t, err)

	t.Logf("APOCALYPSE_2000_MULTIWAVE total=%d waves=%d quota=%d winners=%d soldout=%d remaining=%s errs=%d rps=%.1f p50=%s p95=%s p99=%s",
		stats.Total, waves, initialQuota, winners.Load(), soldOut.Load(), remaining, errs.Load(), stats.RPS, stats.P50, stats.P95, stats.P99)

	require.Zero(t, errs.Load())
	require.Equal(t, int64(initialQuota), winners.Load(), "ZERO OVERSELL under 2000 multi-wave workers")
	require.Equal(t, int64(totalWorkers-initialQuota), soldOut.Load())
	require.Equal(t, "0", remaining)
}
