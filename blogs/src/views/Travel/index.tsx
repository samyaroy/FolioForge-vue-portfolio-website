import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import * as echarts from 'echarts'
import { PostCard } from '../Blogs/components/PostCard'
import { posts } from '../../lib/posts'
import { usePageTitle } from '../../lib/usePageTitle'
import { useStickyTop } from '../../lib/useStickyTop'
import { TRAVEL_SECTION } from '../../content/sections'
import { PAGE_DESCRIPTIONS } from '../../content/descriptions'
import { isPageDescriptionEnabled } from '../../config/featureFlags'
import {
  CITIES_PER_STATE,
  CITY_VISITS,
  STATE_VISITS,
  TRAVEL_LEGEND_LABELS,
  TRAVEL_OVERVIEW_LABELS,
  type Purpose,
} from '../../content/travel/data'
import { TRIPS, type Trip } from '../../content/travel/trips'
import { TripCard } from './components/TripCard'
import { TravelOverview } from './components/TravelOverview'
import {
  buildTravelOverview,
  tripMapTargets,
} from './components/travelStats'
import { INTRO_TITLE_CLASS, POST_LIST_CLASS } from '../../lib/ui'
import { geocodeCities, type GeoCity } from './components/geocode'
import { INDIA_MAP_NAME, loadIndiaMap } from './components/indiaMap'
import {
  graticuleSeries,
  neighbourSeries,
  placeNameSeries,
  WATER_COLOR,
} from './components/neighbours'

const LEGEND_ROW_CLASS = 'inline-flex items-center gap-[0.35rem] whitespace-nowrap'
const LEGEND_HATCH_CLASS =
  'inline-block size-3 rounded-[3px] border border-border bg-[#f1f5f9]'

// States are shaded by how many cities I've visited there, using a fixed
// diverging palette (brown → cream → teal) applied as discrete count buckets.
const COUNT_PALETTE = [
  '#703a00',
  '#bd944d',
  '#ecdbaf',
  '#f5f7ea',
  '#b9e4dd',
  '#52a8a0',
  '#03524b',
]
// Upper bound (inclusive) of each bucket; anything higher falls in the last.
const COUNT_UPPER = [1, 2, 3, 4, 5, 6]
const COUNT_LABELS = ['1', '2', '3', '4', '5', '6', '7+']

const NOT_VISITED = '#ffffff'

// Purpose is annotated with hatching (rendered directly on geo.regions):
// academic is one diagonal, travel the other, and "both" is cross-hatch.
const DECAL_BASE = {
  color: 'rgba(15, 23, 42, 0.26)',
  dashArrayX: [1, 0] as number[],
  dashArrayY: [4, 4] as number[],
  symbolSize: 1,
}
const DECAL_ACADEMIC = { ...DECAL_BASE, rotation: Math.PI / 4 } // ╱
const DECAL_TRAVEL = { ...DECAL_BASE, rotation: -Math.PI / 4 } // ╲

// "both" = a woven grid (dashes on both axes) — a single decal can't draw two
// line directions, so this checker reads as a distinct "combined" texture.
const DECAL_BOTH = {
  color: 'rgba(15, 23, 42, 0.3)',
  symbol: 'rect',
  dashArrayX: [2, 4] as number[],
  dashArrayY: [2, 4] as number[],
  symbolSize: 1,
  rotation: Math.PI / 4,
}

const PURPOSE_DECAL: Record<Purpose, object> = {
  academic: DECAL_ACADEMIC,
  travel: DECAL_TRAVEL,
  both: DECAL_BOTH,
}

// The home state is painted a distinct colour (deliberately outside the count
// palette and the red city markers) so it stands apart at a glance.
const HOME_COLOR = '#7c3aed'

// Trip cards are sectioned under year dividers (mirroring the portfolio's
// conferences tab). Input is already sorted newest-first, so consecutive
// trips of the same year collapse into one group.
function groupTripsByYear(trips: Trip[]): { year: string; trips: Trip[] }[] {
  return trips.reduce<{ year: string; trips: Trip[] }[]>((groups, trip) => {
    const year = String(new Date(trip.date).getFullYear())
    const last = groups[groups.length - 1]
    if (last?.year === year) {
      last.trips.push(trip)
    } else {
      groups.push({ year, trips: [trip] })
    }
    return groups
  }, [])
}

// How many trip cards are shown initially and added per "See more" click.
const TRIPS_PAGE_SIZE = 7

const byState = new Map(STATE_VISITS.map((s) => [s.state, s]))
const homeState = STATE_VISITS.find((s) => s.home)?.state
const homeCity = CITY_VISITS.find((c) => c.home && !c.stayed)?.name
const stayedCities = CITY_VISITS.filter((c) => c.stayed).map((c) => c.name)

// The home city is marked with a pin (vs plain dots for other cities).
const HOME_CITY_COLOR = '#f59e0b'
const STAYED_CITY_COLOR = '#2563eb'

// Series names the trip-card hover targets (see highlightTrip).
const PURPOSE_SERIES = 'Purpose'
const CITIES_SERIES = 'Cities'

const OVERVIEW = buildTravelOverview(TRIPS)

// The map + stats column pins just under the sticky header (top-19).
const SIDE_COLUMN_TOP_PX = 76
const TRIP_TARGETS = new Map(TRIPS.map((trip) => [trip.id, tripMapTargets(trip)]))

function bucketFor(count: number): number {
  const i = COUNT_UPPER.findIndex((u) => count <= u)
  return i === -1 ? COUNT_PALETTE.length - 1 : i
}

function colorFor(state: string): string {
  if (!byState.has(state)) return NOT_VISITED
  return COUNT_PALETTE[bucketFor(CITIES_PER_STATE[state] ?? 0)]
}

function tooltipFormatter(params: unknown): string {
  const p = params as {
    seriesType?: string
    name: string
    data?: { visits?: number }
  }
  if (p.seriesType === 'scatter') {
    const d =
      p.data as
        | { visits?: number; home?: boolean; stayed?: boolean; stayReason?: string }
        | undefined
    if (d?.stayed) {
      const reason = d.stayReason ? `<br/><em>${d.stayReason}</em>` : ''
      return `<strong>${p.name}</strong><br/>${TRAVEL_LEGEND_LABELS.stayedTooltip}${reason}`
    }
    if (d?.home) {
      return `<strong>${p.name}</strong><br/>⭐ <em>home city</em>`
    }
    const v = d?.visits ?? 0
    return `<strong>${p.name}</strong><br/>${v} visit${v === 1 ? '' : 's'}`
  }
  const s = byState.get(p.name)
  if (!s) {
    return `<strong>${p.name}</strong><br/><span style="color:#94a3b8">Not visited yet</span>`
  }
  const homeTag = s.home ? ' 🏠 <em>home state</em>' : ''
  const cities = CITIES_PER_STATE[p.name] ?? 0
  const lines = [`<strong>${p.name}</strong>${homeTag}`]
  if (cities > 0) {
    lines.push(`Cities visited: ${cities}`)
  }
  return lines.join('<br/>')
}

// Shared placement for both geo layers (choropleth + border outline) so they
// always overlap exactly. ECharts fits the map inside this box keeping its
// aspect, so the whole country (Kashmir to the southern tip) is always shown;
// the pane's aspect ratio matches India's so the map fills the width.
const MAP_LAYOUT = { left: 8, right: 8, top: 8, bottom: 8 }

// Everything that never changes -- sea, neighbours, India's outline -- sits on
// its own canvas under the states, so hovering one does not redraw it.
const BACKDROP_ZLEVEL = -1

function buildOption(
  cities: GeoCity[],
  allStates: string[],
): echarts.EChartsCoreOption {
  return {
    backgroundColor: WATER_COLOR,
    tooltip: {
      trigger: 'item',
      confine: true,
      borderColor: '#e2e8f0',
      textStyle: { color: '#0e141b', fontSize: 12 },
      formatter: tooltipFormatter,
    },
    geo: [
      {
        // Choropleth layer (on top). Opaque fills cover the dark internal
        // borders of the outline layer below, so only the international
        // boundary ends up dark. The CDN GeoJSON names states under `st_nm`.
        map: INDIA_MAP_NAME,
        nameProperty: 'st_nm',
        z: 3,
        tooltip: { show: true, formatter: tooltipFormatter },
        ...MAP_LAYOUT,
        // Mild horizontal stretch (default 0.75 squeezes longitude; higher widens).
        aspectScale: 0.9,
        itemStyle: {
          areaColor: NOT_VISITED,
          borderColor: '#cbd5e1',
          borderWidth: 0.6,
        },
        emphasis: {
          label: { show: false },
          itemStyle: {
            areaColor: '#fde68a',
            borderColor: '#475569',
            borderWidth: 1,
          },
        },
        select: { disabled: true },
        // Choropleth fills, computed in JS — reliable across versions.
        // The home state is painted its own distinct colour instead.
        regions: STATE_VISITS.map((s) => ({
          name: s.state,
          itemStyle: {
            areaColor: s.home ? HOME_COLOR : colorFor(s.state),
            ...(s.home
              ? { borderColor: '#4c1d95', borderWidth: 1.4 }
              : {}),
          },
        })),
      },
      {
        // International-border layer (behind): same geometry, thick dark
        // stroke, no fill. Only its outer edge shows past the choropleth above.
        map: INDIA_MAP_NAME,
        nameProperty: 'st_nm',
        z: 2,
        zlevel: BACKDROP_ZLEVEL,
        silent: true,
        ...MAP_LAYOUT,
        aspectScale: 0.9,
        itemStyle: {
          areaColor: 'transparent',
          borderColor: '#1a3a5c',
          borderWidth: 2.6,
        },
      },
      // Pale bands around the outline, like the shallows on an old chart.
      ...[
        { borderWidth: 9, borderColor: '#eaf2fa' },
        { borderWidth: 18, borderColor: '#dde9f5' },
      ].map((band, i) => ({
        map: INDIA_MAP_NAME,
        nameProperty: 'st_nm',
        z: 1 - i,
        zlevel: BACKDROP_ZLEVEL,
        silent: true,
        ...MAP_LAYOUT,
        aspectScale: 0.9,
        itemStyle: { areaColor: 'transparent', borderJoin: 'round', ...band },
      })),
    ],
    series: [
      graticuleSeries(BACKDROP_ZLEVEL),
      neighbourSeries(BACKDROP_ZLEVEL, '#b4bdc9'),
      placeNameSeries(BACKDROP_ZLEVEL),
      {
        // Purpose hatching lives on this map series (geo.regions can't render
        // decals). It spans every state so that, as the topmost interactive
        // layer, its tooltip/hover name all regions — including not-visited
        // ones — while the transparent fill keeps the choropleth colour below.
        name: PURPOSE_SERIES,
        type: 'map',
        geoIndex: 0,
        emphasis: {
          label: { show: false },
          itemStyle: { areaColor: 'rgba(253, 230, 138, 0.85)' },
        },
        data: allStates.map((name) => {
          const v = byState.get(name)
          return {
            name,
            itemStyle: {
              areaColor: 'rgba(0, 0, 0, 0.003)',
              ...(v ? { decal: PURPOSE_DECAL[v.purpose] } : {}),
            },
          }
        }),
      },
      {
        name: CITIES_SERIES,
        type: 'scatter',
        coordinateSystem: 'geo',
        symbolSize: (val: number[]) => 3 + Math.sqrt(val[2] ?? 1) * 2,
        itemStyle: {
          color: '#ef4444',
          borderColor: '#ffffff',
          borderWidth: 1.2,
          shadowBlur: 4,
          shadowColor: 'rgba(0,0,0,0.25)',
        },
        // Hover feedback is the tooltip alone; no name label beside the dot.
        emphasis: { scale: 1.4 },
        data: cities
          .filter((c) => !c.home && !c.stayed)
          .map((c) => ({
            name: c.name,
            value: [c.lng, c.lat, c.visits ?? 1],
            visits: c.visits ?? 1,
          })),
        zlevel: 1,
      },
      {
        name: TRAVEL_LEGEND_LABELS.stayed,
        type: 'scatter',
        coordinateSystem: 'geo',
        symbol: 'circle',
        symbolSize: 6,
        itemStyle: {
          color: STAYED_CITY_COLOR,
          borderColor: '#ffffff',
          borderWidth: 1.2,
          shadowBlur: 4,
          shadowColor: 'rgba(0,0,0,0.25)',
        },
        emphasis: { scale: 1.4 },
        data: cities
          .filter((c) => c.stayed)
          .map((c) => ({
            name: c.name,
            value: [c.lng, c.lat],
            stayed: true,
            stayReason: c.stayReason,
            home: c.home,
          })),
        zlevel: 2,
      },
      {
        // The home city gets a distinct pin marker, drawn on top of the dots.
        name: TRAVEL_LEGEND_LABELS.homeCity,
        type: 'scatter',
        coordinateSystem: 'geo',
        symbol: 'pin',
        symbolSize: 24,
        // Anchor the pin's tip on the coordinate.
        symbolOffset: [0, '-45%'],
        itemStyle: {
          color: HOME_CITY_COLOR,
          borderColor: '#7c2d12',
          borderWidth: 1,
          shadowBlur: 5,
          shadowColor: 'rgba(0,0,0,0.35)',
        },
        emphasis: { scale: 1.3 },
        data: cities
          .filter((c) => c.home && !c.stayed)
          .map((c) => ({
            name: c.name,
            value: [c.lng, c.lat],
            home: true,
          })),
        zlevel: 2,
      },
      {
        name: TRAVEL_LEGEND_LABELS.homeCityCenter,
        type: 'scatter',
        coordinateSystem: 'geo',
        symbol: 'circle',
        symbolSize: 6.5,
        symbolOffset: [0, -13],
        silent: true,
        itemStyle: {
          color: '#ffffff',
          borderColor: '#7c2d12',
          borderWidth: 0.8,
        },
        data: cities
          .filter((c) => c.home && !c.stayed)
          .map((c) => ({
            name: c.name,
            value: [c.lng, c.lat],
          })),
        zlevel: 3,
      },
    ],
  }
}

export function TravelPage() {
  usePageTitle(TRAVEL_SECTION.title)
  const containerRef = useRef<HTMLDivElement | null>(null)
  const chartRef = useRef<echarts.ECharts | null>(null)
  const sideColumnRef = useRef<HTMLDivElement | null>(null)
  const sideColumnTop = useStickyTop(sideColumnRef, SIDE_COLUMN_TOP_PX)
  // Names actually plotted by each city series once the map is drawn, so a
  // highlight never asks a series for a point it doesn't have.
  const plottedRef = useRef<{ cities: Set<string>; stayed: Set<string> } | null>(
    null,
  )
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [totalStates, setTotalStates] = useState<number>()
  const [visibleTrips, setVisibleTrips] = useState(TRIPS_PAGE_SIZE)
  const showPageDescription = isPageDescriptionEnabled('travel')

  const tripGroups = useMemo(
    () => groupTripsByYear(TRIPS.slice(0, visibleTrips)),
    [visibleTrips],
  )

  const travelPosts = useMemo(
    () =>
      posts.filter((post) =>
        post.tags.some((tag) => tag.toLowerCase() === 'travel'),
      ),
    [],
  )

  // Light up the states and city markers of the trip whose card is hovered
  // or focused; null clears it.
  const highlightTrip = useCallback((trip: Trip | null) => {
    const chart = chartRef.current
    const plotted = plottedRef.current
    if (!chart || !plotted) return
    chart.dispatchAction({ type: 'downplay' })
    const targets = trip && TRIP_TARGETS.get(trip.id)
    if (!targets) return
    const groups: [string, string[]][] = [
      [PURPOSE_SERIES, targets.states],
      [CITIES_SERIES, targets.cities.filter((c) => plotted.cities.has(c))],
      [
        TRAVEL_LEGEND_LABELS.stayed,
        targets.cities.filter((c) => plotted.stayed.has(c)),
      ],
    ]
    for (const [seriesName, name] of groups) {
      if (name.length > 0) {
        chart.dispatchAction({ type: 'highlight', seriesName, name })
      }
    }
  }, [])

  // Register the map + initialise the chart once.
  useEffect(() => {
    let cancelled = false
    const el = containerRef.current
    if (!el) return

    const chart = echarts.init(el)
    chartRef.current = chart

    // The pane is flex-sized on desktop, so watch the container itself
    // (covers window resizes and the loading note appearing/disappearing).
    const observer = new ResizeObserver(() => chart.resize())
    observer.observe(el)

    async function load() {
      try {
        // Map geometry and city coordinates are fetched in parallel.
        const [allStates, cities] = await Promise.all([
          loadIndiaMap(),
          geocodeCities(CITY_VISITS),
        ])
        if (cancelled) return
        chart.setOption(buildOption(cities, allStates))
        plottedRef.current = {
          cities: new Set(
            cities.filter((c) => !c.home && !c.stayed).map((c) => c.name),
          ),
          stayed: new Set(cities.filter((c) => c.stayed).map((c) => c.name)),
        }
        setTotalStates(allStates.length)
        setStatus('ready')
      } catch (err) {
        console.error('Failed to load India map', err)
        if (!cancelled) setStatus('error')
      }
    }
    load()

    return () => {
      cancelled = true
      observer.disconnect()
      chart.dispose()
      chartRef.current = null
      plottedRef.current = null
    }
  }, [])

  return (
    <div className="ml-[50%] grid w-[85vw] -translate-x-1/2 grid-cols-1 gap-[clamp(0.75rem,2vw,2.5rem)] min-[900px]:grid-cols-[55fr_45fr] min-[900px]:items-start">
      <div className="min-w-0">
        <section className="mb-6">
          <h1 className={`${INTRO_TITLE_CLASS} [view-transition-name:travel-title]`}>
            <span className="mdi mdi-compass-outline mr-2.5 align-[-0.04em] leading-none" aria-hidden="true" />
            {TRAVEL_SECTION.title}
          </h1>
          {showPageDescription && (
            <p className="text-justify text-base leading-7 text-[#4b5563]">
              {PAGE_DESCRIPTIONS.travel}
            </p>
          )}
        </section>

        {travelPosts.length > 0 && (
          <div className={POST_LIST_CLASS}>
            {travelPosts.map((post) => (
              <PostCard key={post.slug} post={post} />
            ))}
          </div>
        )}

        {TRIPS.length > 0 && (
          <div className="mt-2 flex flex-col gap-10">
            {tripGroups.map((group) => (
              <div key={group.year}>
                <div className="mb-5 flex items-center gap-4">
                  <span className="text-lg font-semibold text-faint">
                    {group.year}
                  </span>
                  <div className="h-px flex-1 bg-border" />
                </div>
                <div className="flex flex-col gap-6">
                  {group.trips.map((trip) => (
                    <TripCard
                      key={trip.id}
                      trip={trip}
                      onActiveChange={highlightTrip}
                    />
                  ))}
                </div>
              </div>
            ))}

            {visibleTrips < TRIPS.length && (
              <button
                type="button"
                onClick={() => setVisibleTrips((n) => n + TRIPS_PAGE_SIZE)}
                className="self-end text-sm font-normal text-primary transition-colors duration-200 hover:text-ink"
              >
                See more →
              </button>
            )}
          </div>
        )}
      </div>

      {/* Map with the stats under it, pinned together on desktop. The map
          takes the height the stats leave (within limits); a column that
          still overflows the viewport pins by its bottom (useStickyTop). */}
      <div
        ref={sideColumnRef}
        style={{ top: sideColumnTop }}
        className="flex min-w-0 flex-col gap-3 min-[900px]:sticky"
      >
        <section
          className="relative rounded-xl border border-border bg-surface p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] [view-transition-name:travel-map]"
          aria-label="Map of states visited in India"
        >
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <h2 className="text-lg font-bold text-ink">{TRAVEL_SECTION.mapTitle}</h2>
            <p className="inline-flex items-center gap-1 text-xs text-faint max-[899px]:hidden">
              <span className="mdi mdi-cursor-default-click-outline leading-none" aria-hidden="true" />
              {TRAVEL_OVERVIEW_LABELS.mapHint}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-b border-border pb-3 text-[0.72rem] text-muted">
            <span className={LEGEND_ROW_CLASS}>
              <span>{COUNT_LABELS[0]}</span>
              <span className="inline-flex overflow-hidden rounded-[3px] border border-border">
                {COUNT_PALETTE.map((c) => (
                  <i
                    key={c}
                    className="block h-2.5 w-3.25"
                    style={{ background: c }}
                  />
                ))}
              </span>
              <span>
                {COUNT_LABELS[COUNT_LABELS.length - 1]}{' '}
                {TRAVEL_LEGEND_LABELS.citiesSuffix}
              </span>
            </span>

            {homeState && (
              <span className={LEGEND_ROW_CLASS}>
                <span
                  className="inline-block size-3 rounded-[3px] border border-[#4c1d95]"
                  style={{ background: HOME_COLOR }}
                />
                {TRAVEL_LEGEND_LABELS.homeState} ({homeState})
              </span>
            )}

            <span className={LEGEND_ROW_CLASS}>
              <span className="inline-block size-2.5 rounded-full border-[1.5px] border-white bg-[#ef4444] shadow-[0_0_0_1px_rgba(15,23,42,0.15)]" />
              {TRAVEL_LEGEND_LABELS.cityVisited}
            </span>

            {stayedCities.length > 0 && (
              <span className={LEGEND_ROW_CLASS}>
                <span className="inline-block size-2.5 rounded-full border-[1.5px] border-white bg-[#2563eb] shadow-[0_0_0_1px_rgba(15,23,42,0.15)]" />
                {TRAVEL_LEGEND_LABELS.stayed}
              </span>
            )}

            {homeCity && (
              <span className={LEGEND_ROW_CLASS}>
                <svg
                  className="inline-block h-3 w-2.25"
                  viewBox="0 0 24 32"
                  aria-hidden="true"
                >
                  <path
                    d="M12 0C5.4 0 0 5.4 0 12c0 8 12 20 12 20s12-12 12-20C24 5.4 18.6 0 12 0z"
                    fill={HOME_CITY_COLOR}
                    stroke="#7c2d12"
                  />
                  <circle cx="12" cy="12" r="4.5" fill="#fff" />
                </svg>
                {TRAVEL_LEGEND_LABELS.homeCity} ({homeCity})
              </span>
            )}
          </div>

          {/* India's own proportions at full width, so the map is never
              squeezed to fit the viewport. */}
          <div className="relative aspect-[100/115] w-full overflow-hidden rounded-lg bg-[#d0e0f0]">
            <div className="size-full" ref={containerRef} />

            {/* Purpose hatching key, over the empty Arabian Sea corner. */}
            <div className="absolute bottom-3 left-3 z-2 flex flex-col gap-1 rounded-lg border border-border bg-[rgba(255,255,255,0.85)] px-2.5 py-2 text-[0.72rem] text-muted backdrop-blur-[2px]">
              <span className={LEGEND_ROW_CLASS}>
                <span
                  className={`${LEGEND_HATCH_CLASS} bg-[repeating-linear-gradient(45deg,rgba(15,23,42,0.55)_0_1px,transparent_1px_3px)]`}
                />
                {TRAVEL_LEGEND_LABELS.academic}
              </span>
              <span className={LEGEND_ROW_CLASS}>
                <span
                  className={`${LEGEND_HATCH_CLASS} bg-[repeating-linear-gradient(-45deg,rgba(15,23,42,0.55)_0_1px,transparent_1px_3px)]`}
                />
                {TRAVEL_LEGEND_LABELS.travel}
              </span>
              <span className={LEGEND_ROW_CLASS}>
                <span
                  className={`${LEGEND_HATCH_CLASS} bg-[radial-gradient(rgba(15,23,42,0.6)_0.5px,transparent_0.6px)] bg-size-[3px_3px]`}
                />
                {TRAVEL_LEGEND_LABELS.both}
              </span>
            </div>
          </div>
          <p className="mt-[0.65rem] text-left text-xs leading-normal text-faint">
            {TRAVEL_SECTION.mapAttribution}
          </p>

          {status === 'loading' && (
            <p className="mt-2 text-sm text-muted">Loading map…</p>
          )}
          {status === 'error' && (
            <p className="mt-2 text-sm text-[#dc2626]">
              Could not load the map data. Please try again later.
            </p>
          )}
        </section>

        <TravelOverview overview={OVERVIEW} totalStates={totalStates} />
      </div>
    </div>
  )
}
