import type { Trip } from '../../../content/travel/trips'

type Point = { lat: number; lng: number }

export type RouteTitle = {
  /** Printed large across the foot of the map, e.g. "Hyderabad". */
  name: string
  /** The rest of the trip's location, e.g. "Telangana". */
  region: string
  /** "17.3850° N / 78.4867° E" */
  coordinates: string
}

export function formatCoordinates({ lat, lng }: Point): string {
  return `${Math.abs(lat).toFixed(4)}° ${lat < 0 ? 'S' : 'N'} / ${Math.abs(lng).toFixed(4)}° ${lng < 0 ? 'W' : 'E'}`
}

const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()

/**
 * The poster lettering for a route map: the trip's location, split at its first
 * comma, with the coordinates of the stop it names -- or of the map's centre
 * when the location is a region rather than a stop ("Uttarakhand").
 */
export function routeTitle(
  trip: Pick<Trip, 'location'>,
  stops: (Point & { name: string })[],
  center: Point,
): RouteTitle {
  const [place = '', ...rest] = (trip.location ?? '').split(',').map((part) => part.trim())
  const name = place || stops[stops.length - 1]?.name || ''
  const stop = stops.find((candidate) => sameName(candidate.name, name))
  return { name, region: rest.filter(Boolean).join(' · '), coordinates: formatCoordinates(stop ?? center) }
}
