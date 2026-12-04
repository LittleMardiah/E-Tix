package booking

import (
	"bytes"
	"context"
	"errors"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"go.uber.org/zap"
)

func TestCheckoutZonedValidationGuards(t *testing.T) {
	svc := NewZonedService(nil, nil, nil)
	ctx := context.Background()

	t.Run("rejects zero or negative quantity", func(t *testing.T) {
		_, err := svc.CheckoutZoned(ctx, ZonedBookingRequest{
			EventID:  uuid.New(),
			ZoneName: "VIP",
			Quantity: 0,
			UserID:   uuid.New(),
		})
		if !errors.Is(err, ErrInvalidQuantity) {
			t.Fatalf("expected ErrInvalidQuantity, got %v", err)
		}
	})

	t.Run("rejects quantity above MaxGroupSeats", func(t *testing.T) {
		_, err := svc.CheckoutZoned(ctx, ZonedBookingRequest{
			EventID:  uuid.New(),
			ZoneName: "VIP",
			Quantity: MaxGroupSeats + 1,
			UserID:   uuid.New(),
		})
		if !errors.Is(err, ErrInvalidQuantity) {
			t.Fatalf("expected ErrInvalidQuantity for quantity > %d, got %v", MaxGroupSeats, err)
		}
	})

	t.Run("rejects empty zone_name", func(t *testing.T) {
		_, err := svc.CheckoutZoned(ctx, ZonedBookingRequest{
			EventID:  uuid.New(),
			ZoneName: "",
			Quantity: 1,
			UserID:   uuid.New(),
		})
		if err == nil {
			t.Fatal("expected error for empty zone_name")
		}
	})

	t.Run("rejects nil event_id", func(t *testing.T) {
		_, err := svc.CheckoutZoned(ctx, ZonedBookingRequest{
			EventID:  uuid.Nil,
			ZoneName: "VIP",
			Quantity: 1,
			UserID:   uuid.New(),
		})
		if err == nil {
			t.Fatal("expected error for nil event_id")
		}
	})
}

func TestZonedHandlerRejectsUnauthenticatedAndExcessQuantity(t *testing.T) {
	gin.SetMode(gin.TestMode)
	handler := NewZonedHandler(NewZonedService(nil, nil, nil), zap.NewNop())

	r := gin.New()
	r.POST("/bookings/zoned", func(c *gin.Context) {
		if uid := c.GetHeader("X-Test-User"); uid != "" {
			c.Set("user_id", uid)
		}
		handler.CheckoutZoned(c)
	})

	eventID := uuid.New().String()

	t.Run("missing auth returns 401", func(t *testing.T) {
		body := `{"event_id":"` + eventID + `","zone_name":"VIP","quantity":1}`
		req := httptest.NewRequest(http.MethodPost, "/bookings/zoned", bytes.NewBufferString(body))
		req.Header.Set("Content-Type", "application/json")
		w := httptest.NewRecorder()
		r.ServeHTTP(w, req)
		if w.Code != http.StatusUnauthorized {
			t.Fatalf("expected 401, got %d (%s)", w.Code, w.Body.String())
		}
	})

	t.Run("quantity above MaxGroupSeats returns 400", func(t *testing.T) {
		body := `{"event_id":"` + eventID + `","zone_name":"VIP","quantity":11}`
		req := httptest.NewRequest(http.MethodPost, "/bookings/zoned", bytes.NewBufferString(body))
		req.Header.Set("Content-Type", "application/json")
		req.Header.Set("X-Test-User", uuid.New().String())
		req.Header.Set("X-Idempotency-Key", uuid.New().String())
		w := httptest.NewRecorder()
		r.ServeHTTP(w, req)
		if w.Code != http.StatusBadRequest {
			t.Fatalf("expected 400, got %d (%s)", w.Code, w.Body.String())
		}
	})
}
