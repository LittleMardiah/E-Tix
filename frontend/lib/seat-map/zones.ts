export type EventPackageMode = 'STANDARD' | 'INTERACTIVE';

export type ZoneShapeType = 'polygon' | 'rect';

export type ZoneSeatingType = 'Seated' | 'Standing' | 'Seated & Standing';

export interface ZoneRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Raw zone payload returned by GET /events/{eventId} inside `layout_zones` JSONB.
 * Preserves backward compatibility with existing EO layout editor fields while
 * supporting richer metadata for the INTERACTIVE package.
 */
export interface RawZoneData {
  id?: string;
  code?: string;
  name?: string;
  category?: string;
  seating_type?: ZoneSeatingType | string;
  type?: 'STANDING' | 'SEATED' | string;
  price?: number | string;
  quota?: number;
  total_capacity?: number;
  available_seats?: number;
  shape?: ZoneShapeType | string;
  polygon_points?: string;
  rect?: Partial<ZoneRect>;
  pov_image_url?: string;
  distance?: string;
  stage_distance_meters?: number | string;
  sightline_note?: string;
  color?: string;
}

export interface InteractiveZone {
  id: string;
  code: string;
  name: string;
  category: string;
  seatingType: ZoneSeatingType;
  price: number;
  totalCapacity: number;
  availableSeats: number;
  stageDistanceMeters: number | null;
  stageDistanceLabel: string;
  sightlineNote: string;
  shape: ZoneShapeType;
  polygonPoints?: string;
  rect?: ZoneRect;
  color: string;
  povImageUrl?: string;
}

export const DEFAULT_VIEWBOX_WIDTH = 800;
export const DEFAULT_VIEWBOX_HEIGHT = 600;
export const SAMPLE_CONCERT_MAP_IMAGE_URL = '/images/concert-map-sample.jpg';
export const SAMPLE_CONCERT_MAP_WIDTH = 474;
export const SAMPLE_CONCERT_MAP_HEIGHT = 534;
const DEFAULT_ZONE_COLOR = '#D08080';

function toFiniteNumber(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

function parseDistanceMeters(raw: RawZoneData): {
  meters: number | null;
  label: string;
} {
  const direct = toFiniteNumber(raw.stage_distance_meters);
  if (direct !== null && direct >= 0) {
    return { meters: direct, label: `±${direct} m` };
  }
  if (typeof raw.distance === 'string' && raw.distance.trim()) {
    const match = raw.distance.match(/(\d+(?:\.\d+)?)/);
    if (match) {
      const parsed = Number(match[1]);
      if (Number.isFinite(parsed) && parsed >= 0) {
        return { meters: parsed, label: raw.distance.trim() };
      }
    }
    return { meters: null, label: raw.distance.trim() };
  }
  return { meters: null, label: 'Belum tersedia' };
}

export function isValidPolygonPoints(points?: string): boolean {
  if (!points || typeof points !== 'string') return false;
  const vertices = points
    .trim()
    .split(/\s+/)
    .map((pair) => pair.split(',').map(Number))
    .filter((pair) => pair.length === 2 && pair.every(Number.isFinite));
  return vertices.length >= 3;
}

export function isValidRect(rect?: Partial<ZoneRect>): rect is ZoneRect {
  if (!rect) return false;
  return (
    typeof rect.x === 'number' &&
    Number.isFinite(rect.x) &&
    typeof rect.y === 'number' &&
    Number.isFinite(rect.y) &&
    typeof rect.width === 'number' &&
    Number.isFinite(rect.width) &&
    rect.width > 0 &&
    typeof rect.height === 'number' &&
    Number.isFinite(rect.height) &&
    rect.height > 0
  );
}

export function getZoneCenter(zone: InteractiveZone): { x: number; y: number } | null {
  if (zone.shape === 'rect' && zone.rect) {
    return {
      x: zone.rect.x + zone.rect.width / 2,
      y: zone.rect.y + zone.rect.height / 2,
    };
  }
  if (zone.polygonPoints) {
    const vertices = zone.polygonPoints
      .trim()
      .split(/\s+/)
      .map((pair) => pair.split(',').map(Number))
      .filter((pair) => pair.length === 2 && pair.every(Number.isFinite));
    if (vertices.length === 0) return null;
    const total = vertices.reduce(
      (acc, [x, y]) => ({ x: acc.x + x, y: acc.y + y }),
      { x: 0, y: 0 }
    );
    return { x: total.x / vertices.length, y: total.y / vertices.length };
  }
  return null;
}

export function isZoneSoldOut(zone: InteractiveZone | null): boolean {
  if (!zone) return false;
  return zone.availableSeats <= 0;
}

function resolveSeatingType(raw: RawZoneData, category: string): ZoneSeatingType {
  const explicit = String(raw.seating_type ?? '').trim().toLowerCase();
  if (explicit === 'seated & standing' || explicit === 'mixed') return 'Seated & Standing';
  if (explicit === 'standing') return 'Standing';
  if (explicit === 'seated') return 'Seated';

  const catLower = category.toLowerCase();
  if (catLower.includes('seated') && catLower.includes('standing')) return 'Seated & Standing';
  if (catLower.includes('standing') || raw.type === 'STANDING') return 'Standing';
  return 'Seated';
}

function buildZoneCode(raw: RawZoneData, index: number): string {
  if (raw.code && raw.code.trim()) return raw.code.trim().toUpperCase();
  if (raw.name && raw.name.trim()) {
    const cleaned = raw.name
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 12);
    if (cleaned) return cleaned;
  }
  return `ZONE-${index + 1}`;
}

/**
 * Safely parses `layout_zones` (JSON string or array) into validated InteractiveZone[].
 * Malformed entries or invalid geometries are skipped rather than crashing the UI.
 */
export function parseAndNormalizeZones(rawInput: unknown): InteractiveZone[] {
  if (!rawInput) return [];

  let list: unknown;
  try {
    list = typeof rawInput === 'string' ? JSON.parse(rawInput) : rawInput;
  } catch {
    return [];
  }

  if (!Array.isArray(list)) return [];

  const normalized: InteractiveZone[] = [];

  list.forEach((item, index) => {
    if (!item || typeof item !== 'object') return;
    const raw = item as RawZoneData;

    const validRect = isValidRect(raw.rect) ? raw.rect : undefined;
    const hasValidRect = validRect !== undefined;
    const hasValidPolygon = isValidPolygonPoints(raw.polygon_points);

    // Must have at least one valid 2D geometry to be rendered on the map.
    if (!hasValidRect && !hasValidPolygon) return;

    const shape: ZoneShapeType =
      raw.shape === 'rect' && hasValidRect
        ? 'rect'
        : hasValidPolygon
          ? 'polygon'
          : 'rect';

    const price = Math.max(0, toFiniteNumber(raw.price) ?? 0);
    const available = Math.max(
      0,
      Math.floor(toFiniteNumber(raw.available_seats ?? raw.quota) ?? 0)
    );
    const totalCapacity = Math.max(
      available,
      Math.floor(toFiniteNumber(raw.total_capacity ?? raw.quota) ?? available)
    );

    const { meters, label } = parseDistanceMeters(raw);
    const name = raw.name?.trim() || `Zona ${index + 1}`;
    const category =
      raw.category?.trim() ||
      (raw.type === 'SEATED'
        ? 'Seated'
        : raw.type === 'STANDING'
          ? 'Standing'
          : 'General Admission');

    normalized.push({
      id: raw.id?.trim() || `zone-${index + 1}`,
      code: buildZoneCode(raw, index),
      name,
      category,
      seatingType: resolveSeatingType(raw, category),
      price,
      totalCapacity,
      availableSeats: available,
      stageDistanceMeters: meters,
      stageDistanceLabel: label,
      sightlineNote:
        raw.sightline_note?.trim() ||
        'Pandangan langsung ke panggung utama tanpa halangan berarti.',
      shape,
      polygonPoints: shape === 'polygon' ? raw.polygon_points?.trim() : undefined,
      rect: shape === 'rect' ? validRect : undefined,
      color: raw.color?.trim() || DEFAULT_ZONE_COLOR,
      povImageUrl: raw.pov_image_url?.trim() || undefined,
    });
  });

  return normalized;
}

/**
 * Resolves whether an event should render in INTERACTIVE or STANDARD package mode.
 * Keeps compatibility with backend `seating_mode` ('ZONED' | 'ASSIGNED') while
 * honoring an explicit `package_type` ('INTERACTIVE' | 'STANDARD') if provided.
 */
export function resolvePackageMode(event: {
  package_type?: string | null;
  seating_mode?: string | null;
} | null): EventPackageMode {
  const explicit = String(event?.package_type ?? '').trim().toUpperCase();
  if (explicit === 'INTERACTIVE' || explicit === 'STANDARD') {
    return explicit;
  }
  const seating = String(event?.seating_mode ?? '').trim().toUpperCase();
  if (seating === 'ZONED') {
    return 'INTERACTIVE';
  }
  return 'STANDARD';
}

export const SIGHTLINE_PRESETS: string[] = [
  'Pandangan langsung ke panggung utama tanpa halangan berarti.',
  'Paling dekat dengan main stage & runway. Pandangan 100% bebas halangan.',
  'Sudut pandang diagonal jelas ke panggung utama dan layar LED.',
  'Elevasi tribun tinggi dengan pandangan panorama seluruh venue.',
  'Sebagian pandangan samping mungkin terhalang struktur rigging/speaker.',
];

/**
 * Converts a rect into a 4-point polygon string as a backward-compatible
 * fallback for consumers that only read `polygon_points`.
 */
export function rectToPolygonPoints(rect: ZoneRect): string {
  const x1 = Math.round(rect.x);
  const y1 = Math.round(rect.y);
  const x2 = Math.round(rect.x + rect.width);
  const y2 = Math.round(rect.y + rect.height);
  return `${x1},${y1} ${x2},${y1} ${x2},${y2} ${x1},${y2}`;
}

/**
 * Validates an InteractiveZone before saving to backend.
 * Returns an array of human-readable Indonesian error messages (empty if valid).
 */
export function validateInteractiveZone(zone: InteractiveZone): string[] {
  const errors: string[] = [];
  if (!zone.code.trim()) errors.push('Kode zona wajib diisi.');
  if (!zone.name.trim()) errors.push('Nama zona wajib diisi.');
  if (!Number.isFinite(zone.price) || zone.price < 0) {
    errors.push('Harga harus angka >= 0.');
  }
  if (!Number.isInteger(zone.totalCapacity) || zone.totalCapacity <= 0) {
    errors.push('Total kapasitas kursi harus bilangan bulat > 0.');
  }
  if (
    zone.stageDistanceMeters !== null &&
    (!Number.isFinite(zone.stageDistanceMeters) || zone.stageDistanceMeters < 0)
  ) {
    errors.push('Estimasi jarak ke stage tidak boleh negatif.');
  }
  if (zone.shape === 'rect') {
    if (!isValidRect(zone.rect)) {
      errors.push('Koordinat kotak (rect) belum valid.');
    }
  } else if (!isValidPolygonPoints(zone.polygonPoints)) {
    errors.push('Koordinat polygon membutuhkan minimal 3 titik valid.');
  }
  return errors;
}

/**
 * Serializes InteractiveZone[] into RawZoneData[] for `PUT /eo/events/:id/layout`
 * while keeping full backward compatibility with `parseAndNormalizeZones()` and
 * legacy backend/frontend fields (`quota`, `distance`, `polygon_points`).
 */
export function serializeZonesToRaw(zones: InteractiveZone[]): RawZoneData[] {
  return zones.map((zone) => {
    const distanceLabel =
      zone.stageDistanceMeters !== null
        ? `±${zone.stageDistanceMeters} m`
        : zone.stageDistanceLabel || 'Belum tersedia';

    const polygonPoints =
      zone.shape === 'rect' && zone.rect
        ? rectToPolygonPoints(zone.rect)
        : zone.polygonPoints?.trim() ?? '';

    return {
      id: zone.id,
      code: zone.code.trim().toUpperCase(),
      name: zone.name.trim(),
      category: zone.category.trim() || 'General Admission',
      seating_type: zone.seatingType,
      type: zone.seatingType === 'Standing' ? 'STANDING' : 'SEATED',
      price: Math.max(0, Math.round(zone.price)),
      quota: Math.max(0, Math.floor(zone.availableSeats)),
      total_capacity: Math.max(1, Math.floor(zone.totalCapacity)),
      available_seats: Math.max(0, Math.floor(zone.availableSeats)),
      shape: zone.shape,
      polygon_points: polygonPoints,
      rect: zone.shape === 'rect' ? zone.rect : undefined,
      pov_image_url: zone.povImageUrl?.trim() || '',
      distance: distanceLabel,
      stage_distance_meters:
        zone.stageDistanceMeters !== null ? zone.stageDistanceMeters : undefined,
      sightline_note: zone.sightlineNote.trim(),
      color: zone.color || DEFAULT_ZONE_COLOR,
    };
  });
}

/**
 * Sample concert stadium 2D layout calibrated to `/images/concert-map-sample.jpg`
 * (copied from `docs/BP Map Concert 1.jpg`, natural dimensions 474x534,
 * Gelora Bung Karno Main Stadium layout). Uses 8 clean main zones (rect + polygon)
 * so blocks remain clear, uncluttered, and comfortable to click.
 */
export const SAMPLE_CONCERT_ZONES: InteractiveZone[] = [
  {
    id: 'sample-blink-pit',
    code: 'BLINK-PIT',
    name: 'BLINK Pit Package',
    category: 'VIP Pit (Contoh)',
    seatingType: 'Standing',
    price: 3800000,
    totalCapacity: 240,
    availableSeats: 36,
    stageDistanceMeters: 5,
    stageDistanceLabel: '±5 m',
    sightlineNote:
      'Estimasi contoh: area berdiri tepat di dalam lengkungan runway utama dengan pandangan paling dekat dan bebas halangan.',
    shape: 'rect',
    rect: { x: 220, y: 238, width: 34, height: 15 },
    color: '#EC4899',
  },
  {
    id: 'sample-blink-pkg',
    code: 'BLINK',
    name: 'BLINK Package',
    category: 'VIP Seated (Contoh)',
    seatingType: 'Seated',
    price: 3800000,
    totalCapacity: 420,
    availableSeats: 68,
    stageDistanceMeters: 10,
    stageDistanceLabel: '±10 m',
    sightlineNote:
      'Estimasi contoh: zona duduk utama tepat mengelilingi runway dengan sudut pandang langsung ke panggung.',
    shape: 'polygon',
    polygonPoints: '192,244 214,244 226,260 248,260 260,244 282,244 282,282 192,282',
    color: '#DB2777',
  },
  {
    id: 'sample-plat-a',
    code: 'PLAT-A',
    name: 'Platinum A (Kiri)',
    category: 'Platinum Seated (Contoh)',
    seatingType: 'Seated',
    price: 3400000,
    totalCapacity: 520,
    availableSeats: 124,
    stageDistanceMeters: 16,
    stageDistanceLabel: '±16 m',
    sightlineNote:
      'Estimasi contoh: area lantai sisi kiri panggung & runway; keseimbangan visual dan audio sangat baik.',
    shape: 'polygon',
    polygonPoints: '158,244 190,244 190,284 228,284 228,312 192,312 162,276',
    color: '#F472B6',
  },
  {
    id: 'sample-plat-b',
    code: 'PLAT-B',
    name: 'Platinum B (Kanan)',
    category: 'Platinum Seated (Contoh)',
    seatingType: 'Seated',
    price: 3400000,
    totalCapacity: 520,
    availableSeats: 95,
    stageDistanceMeters: 16,
    stageDistanceLabel: '±16 m',
    sightlineNote:
      'Estimasi contoh: area lantai sisi kanan panggung & runway dengan akses cepat ke layar utama.',
    shape: 'polygon',
    polygonPoints: '284,244 316,244 312,276 282,312 246,312 246,284 284,284',
    color: '#F472B6',
  },
  {
    id: 'sample-cat-1l',
    code: 'CAT-1L',
    name: 'CAT 1 Tribun Kiri',
    category: 'CAT 1 Seated (Contoh)',
    seatingType: 'Seated',
    price: 3100000,
    totalCapacity: 680,
    availableSeats: 182,
    stageDistanceMeters: 28,
    stageDistanceLabel: '±28 m',
    sightlineNote:
      'Estimasi contoh: lengkungan tribun dalam sisi kiri dengan elevasi nyaman menghadap penuh ke stadion.',
    shape: 'polygon',
    polygonPoints: '132,302 155,290 190,322 222,334 214,358 164,342 136,320',
    color: '#A855F7',
  },
  {
    id: 'sample-cat-1r',
    code: 'CAT-1R',
    name: 'CAT 1 Tribun Kanan',
    category: 'CAT 1 Seated (Contoh)',
    seatingType: 'Seated',
    price: 3100000,
    totalCapacity: 680,
    availableSeats: 0,
    stageDistanceMeters: 28,
    stageDistanceLabel: '±28 m',
    sightlineNote:
      'Estimasi contoh: lengkungan tribun dalam sisi kanan; kuota saat ini habis (simulasi status Sold Out).',
    shape: 'polygon',
    polygonPoints: '319,290 342,302 338,320 310,342 260,358 252,334 284,322',
    color: '#A855F7',
  },
  {
    id: 'sample-cat-2a',
    code: 'CAT-2A',
    name: 'CAT 2A Sayap Kiri',
    category: 'CAT 2 Seated (Contoh)',
    seatingType: 'Seated',
    price: 2600000,
    totalCapacity: 460,
    availableSeats: 140,
    stageDistanceMeters: 25,
    stageDistanceLabel: '±25 m',
    sightlineNote:
      'Estimasi contoh: tribun sayap kiri dengan sudut pandang diagonal langsung ke panggung dan layar LED.',
    shape: 'polygon',
    polygonPoints: '118,244 148,248 148,290 130,300 116,274',
    color: '#C084FC',
  },
  {
    id: 'sample-cat-3',
    code: 'CAT-3',
    name: 'CAT 3 Tribun Luar',
    category: 'CAT 3 Seated (Contoh)',
    seatingType: 'Seated',
    price: 2300000,
    totalCapacity: 950,
    availableSeats: 410,
    stageDistanceMeters: 38,
    stageDistanceLabel: '±38 m',
    sightlineNote:
      'Estimasi contoh: tribun melengkung luar dengan pandangan panorama keseluruhan stadion & tata cahaya.',
    shape: 'polygon',
    polygonPoints: '112,316 134,306 164,344 214,360 210,378 152,360 118,334',
    color: '#9333EA',
  },
];
