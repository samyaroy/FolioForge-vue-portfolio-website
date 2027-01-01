import { TRAVEL_SECTION } from '../../../../content/sections'
import type { Trip } from '../../../../content/travel/trips'
import { formatDate } from '../../../../lib/format'

const CHIP_CLASS =
  'inline-flex items-center rounded-full border border-border bg-surface-soft px-3 py-1 text-xs leading-normal tracking-[0.16em] uppercase'

const STAT_CARD_CLASS =
  'min-h-16 min-w-0 rounded-lg border border-border bg-surface px-3 py-2.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]'

type TripDetailsPaneProps = {
  trip: Trip
  statsLoading?: boolean
}

export function TripDetailsPane({
  trip,
  statsLoading = false,
}: TripDetailsPaneProps) {
  const formattedDate = formatDate(trip.date)
  const writtenDate = formatDate(trip.writtenOn)
  const paragraphs = trip.narrative?.length
    ? trip.narrative
    : trip.summary
      ? [trip.summary]
      : []
  const stats = trip.stats ?? []

  return (
    <div className="flex min-w-0 flex-col gap-8">
      <div>
        <h1 className="mb-4 text-4xl leading-[1.1] font-black tracking-[-0.033em] text-ink">
          {trip.title}
        </h1>

        <div className="mb-5 flex flex-wrap gap-2">
          {trip.tags?.map((tag) => (
            <span key={tag} className={`${CHIP_CLASS} font-bold text-muted`}>
              {tag}
            </span>
          ))}
          {formattedDate && (
            <span
              className={`${CHIP_CLASS} gap-1 font-normal tracking-normal normal-case text-faint`}
            >
              <span
                className="mdi mdi-calendar-blank-outline leading-none"
                aria-hidden="true"
              />
              <time dateTime={trip.date}>{formattedDate}</time>
            </span>
          )}
          {trip.location && (
            <span className={`${CHIP_CLASS} gap-1 font-normal text-faint`}>
              <span
                className="mdi mdi-map-marker-outline leading-none"
                aria-hidden="true"
              />
              {trip.location}
            </span>
          )}
        </div>

        <div className="flex flex-col gap-4 text-justify text-base leading-[1.8] text-muted">
          {paragraphs.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>

        {writtenDate && (
          <p className="mt-4 text-right text-xs leading-normal text-faint">
            {TRAVEL_SECTION.writtenOnLabel}{' '}
            <time dateTime={trip.writtenOn}>{writtenDate}</time>
          </p>
        )}
      </div>

      {stats.length > 0 && (
        <div
          className="mt-auto grid grid-cols-2 gap-2 sm:grid-cols-3"
          aria-busy={statsLoading}
        >
          {statsLoading ? (
            <>
              <span className="sr-only">Loading trip statistics</span>
              {stats.map((stat) => (
                <div
                  key={stat.label}
                  className={`${STAT_CARD_CLASS} animate-pulse`}
                  aria-hidden="true"
                >
                  <div className="h-2.5 w-2/3 rounded-sm bg-border" />
                  <div className="mt-2 h-5 w-1/2 rounded-sm bg-surface-soft" />
                </div>
              ))}
            </>
          ) : (
            stats.map((stat) => (
              <div key={stat.label} className={STAT_CARD_CLASS}>
                <div className="text-[0.625rem] leading-normal font-semibold tracking-[0.1em] text-faint uppercase">
                  {stat.label}
                </div>
                <div className="mt-1 text-lg leading-tight font-bold wrap-break-word text-ink">
                  {stat.value}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  )
}
