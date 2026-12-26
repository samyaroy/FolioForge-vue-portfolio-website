import {
  CITY_MAP_STYLE,
  cityMapLabels,
  type CityMap,
} from '../../../../lib/cityMaps'

const ASPECT = CITY_MAP_STYLE.widthInches / CITY_MAP_STYLE.heightInches

type CityMapFigureProps = {
  src: string
  alt: string
  map?: CityMap
  onError: () => void
}

/**
 * A city map with its labels on top. A wide card shows all of it; a phone, too
 * narrow for that at the route map's height, crops its sides. Image and labels share one box of the image's own shape,
 * so a label stays on its spot however the card crops the map.
 */
export function CityMapFigure({ src, alt, map, onError }: CityMapFigureProps) {
  return (
    <div
      className="relative min-h-105 w-full overflow-hidden rounded-lg bg-surface-soft [container-type:size]"
      style={{ aspectRatio: ASPECT }}
    >
      <div
        className="absolute top-1/2 left-1/2 -translate-1/2"
        style={{ aspectRatio: ASPECT, width: `max(100cqw, ${100 * ASPECT}cqh)` }}
      >
        <img src={src} alt={alt} onError={onError} className="h-full w-full object-cover" />
        {cityMapLabels(map).map(({ name, x, y }) => (
          <div
            key={name}
            // The dot sits on the spot; the name runs towards the middle.
            className={`absolute flex -translate-y-1/2 items-center gap-1.5 ${
              x > 0.5 ? '-mr-1.5 flex-row-reverse' : '-ml-1.5'
            }`}
            style={{ top: `${y * 100}%`, ...(x > 0.5 ? { right: `${(1 - x) * 100}%` } : { left: `${x * 100}%` }) }}
          >
            <span className="size-3 shrink-0 rounded-full border-2 border-white bg-primary shadow-[0_0_0_3px_rgba(25,128,230,0.2)]" />
            <span className="rounded bg-[rgba(245,248,250,0.85)] px-1.5 py-0.5 text-[0.6875rem] leading-tight font-bold tracking-[0.08em] whitespace-nowrap text-[#1a3a5c] uppercase">
              {name}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
