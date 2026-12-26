// City maps shown in place of a trip's travel route (mapView: city in
// trips.yml). scripts/sync-city-maps.mjs draws them, normally from
// .github/workflows/city-maps.yml, and puts them on the media host; the trip
// page works out the same address from the same settings, so nothing has to be
// written back to trips.yml.
import { MEDIA_BASE } from './tripCovers.ts'

/** A spot named on the map, e.g. a campus. */
export type CityMapLabel = { name: string; lat: number; lng: number }

export type CityMap = {
  /** City name, printed large. */
  place: string
  /** Line under it, e.g. the state. */
  region?: string
  /** Centre of the map. */
  lat: number
  lng: number
  /** Kilometres from the centre to the left and right edges. */
  radius?: number
  /** Spots to name. Written over the image by the page, so changing them
      does not redraw the map. */
  labels?: CityMapLabel[]
}

/**
 * How every map is drawn. Its size is the trip page's map card (565 x 420) at
 * three times the pixels. Raise `version` to redraw all of them.
 */
export const CITY_MAP_STYLE = {
  version: 1,
  theme: 'monochrome_blue',
  widthInches: 10.76,
  heightInches: 8,
  widthPx: 1695,
  quality: 82,
  defaultRadius: 7,
  maxRadius: 20,
}

/** The maps' own folder in the media bucket. */
const FOLDER = 'mapposters/'

/** The settings with their defaults, or undefined when they cannot be drawn. */
export function normalizeCityMap(
  map: CityMap | undefined,
): Required<Omit<CityMap, 'labels'>> | undefined {
  if (!map || typeof map.place !== 'string' || !map.place.trim()) return undefined
  const { lat, lng, radius = CITY_MAP_STYLE.defaultRadius } = map
  if (![lat, lng, radius].every((value) => typeof value === 'number' && Number.isFinite(value))) return undefined
  if (Math.abs(lat) > 85 || Math.abs(lng) > 180) return undefined
  if (radius <= 0 || radius > CITY_MAP_STYLE.maxRadius) return undefined
  return { place: map.place.trim(), region: map.region?.trim() || 'India', lat, lng, radius }
}

/** Short FNV-1a hash: names a file after its settings, nothing secret. */
function hash(text: string): string {
  let value = 0x811c9dc5
  for (const byte of new TextEncoder().encode(text)) {
    value = Math.imul(value ^ byte, 0x01000193)
  }
  return (value >>> 0).toString(16).padStart(8, '0')
}

/**
 * Where a trip's city map lives in the media bucket. The name carries a hash of
 * the settings, so changing the zoom makes a new file instead of leaving an old
 * one in caches.
 */
export function cityMapKey(tripId: string, map: CityMap | undefined): string | undefined {
  const settings = normalizeCityMap(map)
  if (!settings) return undefined
  const { place, region, lat, lng, radius } = settings
  const id = hash(JSON.stringify([CITY_MAP_STYLE.version, place, region, lat, lng, radius]))
  return `${FOLDER}${tripId}-${id}.webp`
}

export function cityMapUrl(tripId: string, map: CityMap | undefined): string | undefined {
  const key = cityMapKey(tripId, map)
  return key && `${MEDIA_BASE}/${key}`
}

const KM_PER_DEGREE = 111.32

/**
 * Where each label falls on the image, as fractions of its width and height
 * from the top left. Labels outside the map are left out.
 */
export function cityMapLabels(map: CityMap | undefined): { name: string; x: number; y: number }[] {
  const settings = normalizeCityMap(map)
  if (!settings || !Array.isArray(map?.labels)) return []
  const halfHeight = settings.radius * (CITY_MAP_STYLE.heightInches / CITY_MAP_STYLE.widthInches)
  const kmPerLng = KM_PER_DEGREE * Math.cos((settings.lat * Math.PI) / 180)
  return map.labels
    .filter((label) => label?.name && Number.isFinite(label.lat) && Number.isFinite(label.lng))
    .map(({ name, lat, lng }) => ({
      name,
      x: 0.5 + ((lng - settings.lng) * kmPerLng) / (2 * settings.radius),
      y: 0.5 - ((lat - settings.lat) * KM_PER_DEGREE) / (2 * halfHeight),
    }))
    .filter(({ x, y }) => x >= 0 && x <= 1 && y >= 0 && y <= 1)
}
