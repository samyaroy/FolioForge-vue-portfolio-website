import { useEffect, useRef, useState } from 'react'
import { TRAVEL_SECTION } from '../../../../content/sections'
import type { TripPhotoCredit } from '../../../../content/travel/trips'

const GALLERY_MIN_TILES = 7
const GALLERY_SECONDS_PER_TILE = 40
const MS_PER_TILE = GALLERY_SECONDS_PER_TILE * 1000
const GLIDE_MS = 450
const DOT_REFRESH_MS = 500

const ARROW_CLASS =
  'absolute top-1/2 z-10 inline-flex size-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-slate-600/40 text-white backdrop-blur-sm transition-colors duration-200 hover:bg-slate-600/70 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none'

type TripImageBeltProps = {
  gallery?: string[]
  clickedBy?: TripPhotoCredit[]
}

/**
 * The trip's photos on an endless, slowly drifting belt. The drift is a CSS
 * animation that takes MS_PER_TILE to pass one tile, so the arrows move the
 * belt by winding that animation's clock, and the loop carries on from there.
 */
export function TripImageBelt({
  gallery = [],
  clickedBy = [],
}: TripImageBeltProps) {
  const images = gallery.filter(Boolean)
  // Whole sets only, so the last photo is always followed by the first.
  const sets = images.length ? Math.ceil(GALLERY_MIN_TILES / images.length) : 0
  const tiles = Array.from({ length: sets }, () => images).flat()
  const loopMs = tiles.length * MS_PER_TILE
  const hasControls = images.length > 1

  const beltRef = useRef<HTMLDivElement>(null)
  const glideRef = useRef<{ frame: number; target: number } | null>(null)
  const [activeTile, setActiveTile] = useState(0)

  // How many tiles the belt has moved on; whole numbers sit on a tile edge.
  const readPosition = () =>
    Number(beltRef.current?.getAnimations()[0]?.currentTime ?? 0) / MS_PER_TILE

  useEffect(() => {
    if (!hasControls) return
    const timer = window.setInterval(() => {
      if (!glideRef.current) setActiveTile(Math.round(readPosition()) % tiles.length)
    }, DOT_REFRESH_MS)
    return () => {
      window.clearInterval(timer)
      if (glideRef.current) cancelAnimationFrame(glideRef.current.frame)
      glideRef.current = null
    }
  }, [hasControls, tiles.length])

  const move = (direction: -1 | 1) => {
    const animation = beltRef.current?.getAnimations()[0]
    if (!animation) return

    // A click during a glide counts from where that glide was heading.
    const from = readPosition()
    let base = Math.round(from)
    if (glideRef.current) {
      cancelAnimationFrame(glideRef.current.frame)
      base = glideRef.current.target
    }
    // The clock wraps at the loop, so pick the way round nearest to `from`.
    base += Math.round((from - base) / tiles.length) * tiles.length
    const target = base + direction

    const place = (position: number) => {
      animation.currentTime = (((position * MS_PER_TILE) % loopMs) + loopMs) % loopMs
    }
    setActiveTile(((target % tiles.length) + tiles.length) % tiles.length)

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      place(target)
      return
    }

    const start = performance.now()
    const step = (now: number) => {
      const progress = Math.min(1, Math.max(0, (now - start) / GLIDE_MS))
      place(from + (target - from) * (1 - (1 - progress) ** 3))
      glideRef.current =
        progress < 1 ? { frame: requestAnimationFrame(step), target } : null
    }
    glideRef.current = { frame: requestAnimationFrame(step), target }
  }

  if (!tiles.length) return null

  return (
    <section className="mt-6 overflow-hidden" aria-label="Trip gallery">
      <div className="group/belt relative">
        {hasControls && (
          <>
            <button
              type="button"
              className={`${ARROW_CLASS} left-2`}
              aria-label={TRAVEL_SECTION.galleryPrevious}
              onClick={() => move(-1)}
            >
              <span className="mdi mdi-chevron-left text-xl leading-none" aria-hidden="true" />
            </button>
            <button
              type="button"
              className={`${ARROW_CLASS} right-2`}
              aria-label={TRAVEL_SECTION.galleryNext}
              onClick={() => move(1)}
            >
              <span className="mdi mdi-chevron-right text-xl leading-none" aria-hidden="true" />
            </button>
          </>
        )}

        {/* Reduced motion pauses the drift rather than removing it: the arrows
            need the animation there to move. */}
        <div
          ref={beltRef}
          className="flex w-max gap-4 animate-[gallery-marquee_linear_infinite] group-hover/belt:[animation-play-state:paused] motion-reduce:[animation-play-state:paused]"
          style={{ animationDuration: `${loopMs}ms` }}
        >
          {[...tiles, ...tiles].map((src, index) => (
            <div
              key={`${src}-${index}`}
              aria-hidden={index >= tiles.length || undefined}
              className="group relative aspect-square w-40 shrink-0 overflow-hidden rounded-lg border border-border bg-surface-soft sm:w-52"
            >
              <img
                src={src}
                alt=""
                loading="lazy"
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
            </div>
          ))}
        </div>
      </div>

      {hasControls && (
        <div className="mt-3 flex justify-center gap-1.5" aria-hidden="true">
          {images.map((src, index) => (
            <span
              key={`${src}-${index}`}
              className={`size-1.5 rounded-full transition-colors duration-300 ${
                index === activeTile % images.length ? 'bg-slate-500/50' : 'bg-slate-500/20'
              }`}
            />
          ))}
        </div>
      )}

      {clickedBy.length > 0 && (
        <p className="mt-[0.6rem] text-right text-[0.7rem] tracking-[0.04em] text-faint">
          ✶ clicked by{' '}
          {clickedBy.map((credit, index) => (
            <span key={`${credit.name}-${credit.url ?? index}`}>
              {index > 0 && (index === clickedBy.length - 1 ? ' and ' : ', ')}
              {credit.url ? (
                <a
                  className="transition-colors duration-200 hover:text-ink"
                  href={credit.url}
                  target="_blank"
                  rel="noreferrer noopener"
                >
                  {credit.name}
                </a>
              ) : (
                credit.name
              )}
            </span>
          ))}
        </p>
      )}
    </section>
  )
}
