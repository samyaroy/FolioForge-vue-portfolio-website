import neighbourLand from './neighbourLand.json'

/** Sea and land around India, shared by the travel page and the route maps. */
export const WATER_COLOR = '#d0e0f0'
export const FOREIGN_COLOR = '#dfe3e8'

type RenderApi = {
  coord: (point: number[]) => number[]
  getWidth: () => number
}

const BACKDROP = {
  type: 'custom',
  coordinateSystem: 'geo',
  silent: true,
  tooltip: { show: false },
  z: 0,
  data: [0],
}

/**
 * The countries around India in plain grey, so that only the sea is blue. They
 * lie under India's own map, which alone decides where its border runs. The
 * rings are Natural Earth's 1:10m countries (public domain), simplified and run
 * on under India so no gap shows. Pass a border colour to tell them apart.
 */
export function neighbourSeries(zlevel: number, borderColor = FOREIGN_COLOR): object {
  return {
    ...BACKDROP,
    name: 'Neighbouring land',
    zlevel,
    renderItem: (_: unknown, api: RenderApi) => ({
      type: 'group',
      children: neighbourLand.flat().map((ring) => ({
        type: 'polygon',
        shape: { points: ring.map((point) => api.coord(point)) },
        style: { fill: FOREIGN_COLOR, stroke: borderColor, lineWidth: 0.8, lineJoin: 'round' },
      })),
    }),
  }
}

/** Faint latitude and longitude lines, every five degrees, on the sea only. */
export function graticuleSeries(zlevel: number): object {
  const steps = (from: number, to: number) =>
    Array.from({ length: (to - from) / 5 + 1 }, (_, i) => from + i * 5)
  const lines = [
    ...steps(60, 105).map((lng) => [[lng, 0], [lng, 40]]),
    ...steps(0, 40).map((lat) => [[60, lat], [105, lat]]),
  ]
  return {
    ...BACKDROP,
    name: 'Graticule',
    zlevel,
    z: -1,
    renderItem: (_: unknown, api: RenderApi) => ({
      type: 'group',
      children: lines.map((line) => ({
        type: 'polyline',
        shape: { points: line.map((point) => api.coord(point)) },
        style: { fill: 'none', stroke: 'rgba(255,255,255,0.65)', lineWidth: 0.8 },
      })),
    }),
  }
}

type PlaceName = { text: string; at: [number, number]; sea?: boolean; small?: boolean }

const PLACE_NAMES: PlaceName[] = [
  { text: 'Arabian\nSea', at: [70.6, 17.5], sea: true },
  { text: 'Bay of\nBengal', at: [88, 15.5], sea: true },
  { text: 'Indian Ocean', at: [86.5, 7.2], sea: true },
  { text: 'Pakistan', at: [70.6, 30] },
  { text: 'China', at: [88.5, 32.5] },
  { text: 'Nepal', at: [83.9, 28.35] },
  { text: 'Bhutan', at: [90.45, 27.45], small: true },
  { text: 'Bangladesh', at: [90.1, 24.2], small: true },
  { text: 'Myanmar', at: [95, 21.3] },
  { text: 'Sri Lanka', at: [80.75, 7.7], small: true },
]

// ECharts cannot letter-space, so thin spaces stand in.
const spaced = (text: string) =>
  text.split('\n').map((line) => [...line].join('\u2009')).join('\n')

/** Names of the seas and countries around India, lettered as on an atlas. */
export function placeNameSeries(zlevel: number): object {
  return {
    ...BACKDROP,
    name: 'Place names',
    zlevel,
    z: 5,
    renderItem: (_: unknown, api: RenderApi) => {
      const narrow = api.getWidth() < 420
      return {
        type: 'group',
        // The smallest countries have no room for a name on a phone.
        children: PLACE_NAMES.filter(({ small }) => !(small && narrow)).map(({ text, at, sea, small }) => {
          const [x, y] = api.coord(at)
          const size = (sea ? 13 : small ? 8 : 10) - (narrow ? 2 : 0)
          return {
            type: 'text',
            style: {
              // Small countries, and the seas on a phone, only fit plain lettering.
              text: small || (sea && narrow) ? text : spaced(sea ? text : text.toUpperCase()),
              x,
              y,
              align: 'center',
              verticalAlign: 'middle',
              font: `${sea ? 'italic 500' : '600'} ${size}px Inter, system-ui, sans-serif`,
              lineHeight: size * 1.4,
              fill: sea ? '#6f97bf' : '#8a94a3',
            },
          }
        }),
      }
    },
  }
}
