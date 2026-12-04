package event

import (
	"context"
	"errors"
	"strings"
	"testing"

	"github.com/google/uuid"
)

func TestValidateLayoutZonesJSON(t *testing.T) {
	t.Run("empty string returns nil without error", func(t *testing.T) {
		got, err := validateLayoutZonesJSON("   ")
		if err != nil {
			t.Fatalf("expected nil error, got %v", err)
		}
		if got != nil {
			t.Fatalf("expected nil bytes, got %s", string(got))
		}
	})

	t.Run("valid rect and polygon zones pass", func(t *testing.T) {
		raw := `[
			{
				"id": "z-1",
				"code": "VIP-PIT",
				"name": "VIP Front Pit",
				"price": 3500000,
				"quota": 250,
				"total_capacity": 250,
				"stage_distance_meters": 8,
				"shape": "rect",
				"rect": {"x": 250, "y": 125, "width": 300, "height": 95},
				"polygon_points": "250,125 550,125 550,220 250,220"
			},
			{
				"id": "z-2",
				"code": "WING-L",
				"name": "Tribune Sayap Kiri",
				"price": 1750000,
				"quota": 118,
				"total_capacity": 400,
				"stage_distance_meters": 28,
				"shape": "polygon",
				"polygon_points": "75,150 205,130 205,355 110,415 55,310"
			}
		]`
		got, err := validateLayoutZonesJSON(raw)
		if err != nil {
			t.Fatalf("expected valid payload, got error: %v", err)
		}
		if len(got) == 0 {
			t.Fatal("expected non-empty bytes")
		}
	})

	cases := []struct {
		name string
		raw  string
	}{
		{name: "malformed json", raw: `[{"name": "VIP"`},
		{name: "not an array", raw: `{"name": "VIP"}`},
		{name: "missing zone name", raw: `[{"name": "", "price": 100, "quota": 10, "polygon_points": "0,0 10,0 10,10"}]`},
		{name: "negative price", raw: `[{"name": "VIP", "price": -1, "quota": 10, "polygon_points": "0,0 10,0 10,10"}]`},
		{name: "negative quota", raw: `[{"name": "VIP", "price": 100, "quota": -5, "polygon_points": "0,0 10,0 10,10"}]`},
		{name: "zero total_capacity", raw: `[{"name": "VIP", "price": 100, "quota": 0, "total_capacity": 0, "polygon_points": "0,0 10,0 10,10"}]`},
		{name: "negative stage distance", raw: `[{"name": "VIP", "price": 100, "quota": 10, "stage_distance_meters": -2, "polygon_points": "0,0 10,0 10,10"}]`},
		{name: "polygon fewer than 3 vertices", raw: `[{"name": "VIP", "price": 100, "quota": 10, "polygon_points": "0,0 10,10"}]`},
		{name: "invalid rect dimensions", raw: `[{"name": "VIP", "price": 100, "quota": 10, "shape": "rect", "rect": {"x": 0, "y": 0, "width": 0, "height": 50}}]`},
		{name: "oversized payload", raw: "[" + strings.Repeat(" ", maxLayoutZonesBytes+10) + "]"},
	}

	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			_, err := validateLayoutZonesJSON(tc.raw)
			if !errors.Is(err, ErrInvalidEventInput) {
				t.Fatalf("expected ErrInvalidEventInput for %s, got %v", tc.name, err)
			}
		})
	}
}

func TestUpdateLayoutRejectsInvalidModeAndDimensions(t *testing.T) {
	svc := &EventService{}
	ctx := context.Background()
	eventID := uuid.New()

	if err := svc.UpdateLayout(ctx, eventID, UpdateLayoutRequest{SeatingMode: "INVALID"}); !errors.Is(err, ErrInvalidEventInput) {
		t.Fatalf("expected ErrInvalidEventInput for invalid seating_mode, got %v", err)
	}
	if err := svc.UpdateLayout(ctx, eventID, UpdateLayoutRequest{SeatingMode: "ZONED", LayoutImageWidth: -10}); !errors.Is(err, ErrInvalidEventInput) {
		t.Fatalf("expected ErrInvalidEventInput for negative width, got %v", err)
	}
	if err := svc.UpdateLayout(ctx, eventID, UpdateLayoutRequest{SeatingMode: "ASSIGNED", LayoutImageHeight: maxLayoutDimension + 1}); !errors.Is(err, ErrInvalidEventInput) {
		t.Fatalf("expected ErrInvalidEventInput for excessive height, got %v", err)
	}
}
