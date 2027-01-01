import { withoutDisabledEntries } from '../../../../src/config/entryStatus'
// Typed accessors for individual trips on the travel page. The trip data
// itself lives in trips.yml; edit that file to add or update trips.
import { cityMapUrl, type CityMap } from '../../lib/cityMaps.ts'
import raw from './trips.yml'

export type TripStat = {
  label: string
  value: string
}

export type TripPhotoCredit = {
  name: string
  url?: string
}

/** How a stop was reached from the previous one; drives the route animation. */
export type TransportMode =
  | 'flight'
  | 'train'
  | 'bus'
  | 'car'
  | 'bike'
  | 'ferry'
  | 'foot'

export type TripStop = {
  /** Display name; also the geocoding query for the route map. */
  name: string
  /** Explicit coordinates; when set, geocoding is skipped for this stop. */
  lat?: number
  lng?: number
  /** How this stop was reached from the previous one (omit on the first). */
  mode?: TransportMode
  /** Train number for mode: train legs; lets the route map draw the leg
      along the real track (via the /api/rail-route proxy). */
  train?: string | number
  /** Short tooltip line, e.g. "Shore temples". */
  note?: string
}

/** A places entry in trips.yml: a bare name, or a stop object with details. */
export type TripPlace = string | TripStop

export type Trip = {
  id: string
  title: string
  /** ISO date (YYYY-MM-DD). */
  date: string
  /** ISO date (YYYY-MM-DD) the story was written; shown only on the details page. */
  writtenOn?: string
  /** Where the trip went, shown as a chip (e.g. "Hyderabad, Telangana"). */
  location?: string
  /** Stops on the trip, in travel order. */
  places?: TripPlace[]
  /** Card text; when blank, the card shows the first narrative paragraph on one line. */
  summary?: string
  /** Full URL or CDN key for a cover photo. */
  coverImage?: string
  tags?: string[]
  /** Long-form paragraphs for the trip details page; falls back to summary. */
  narrative?: string[]
  /** Metric cards on the details page, e.g. { label: Distance, value: 320 km }. */
  stats?: TripStat[]
  /** Optional destination facts, shown across the page above the photo gallery. */
  placeFacts?: string[]
  /** Image for the details page "Route map" card; falls back to coverImage. */
  routeMapImage?: string
  /** What the details page map card shows: the animated travel route (the
      default) or the map of the city in cityMap. */
  mapView?: 'route' | 'city'
  /** The city drawn for mapView: city; without one, the route is shown. */
  cityMap?: CityMap
  /** Photo URLs for the details page gallery grid. */
  gallery?: string[]
  /** People who took the gallery photos. */
  clicked_by?: TripPhotoCredit[]
}

interface TripsContent {
  trips?: Trip[]
}

const content = withoutDisabledEntries((raw ?? {}) as TripsContent)

/** Trips sorted newest-first by date. */
export const TRIPS: Trip[] = [...(content.trips ?? [])].sort(
  (a, b) => Date.parse(b.date) - Date.parse(a.date),
)

/** Look up a trip by its slug, for the /travel/:tripId details page. */
export function getTrip(id: string): Trip | undefined {
  return TRIPS.find((trip) => trip.id === id)
}

/** A trip's places normalized to stop objects (bare names become { name }). */
export function tripStops(trip: Trip): TripStop[] {
  return (trip.places ?? []).map((place) =>
    typeof place === 'string' ? { name: place } : place,
  )
}

/** Address of the city map a trip shows in place of its travel route, if it chose one. */
export function tripCityMap(trip: Trip): string | undefined {
  return trip.mapView === 'city' ? cityMapUrl(trip.id, trip.cityMap) : undefined
}

/** Whether the details page draws the animated travel route. */
export function showsTravelRoute(trip: Trip): boolean {
  return !tripCityMap(trip) && tripStops(trip).length >= 2
}
