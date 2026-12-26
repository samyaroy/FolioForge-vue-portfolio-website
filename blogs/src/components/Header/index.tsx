import { useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { isFeatureEnabled } from '../../config/featureFlags'
import {
  FACTS_NAV_LABEL,
  FACTS_URL,
  MAIN_SITE_URL,
  NAV_ITEMS,
  PORTFOLIO_NAV_LABEL,
} from '../../content/navigation'
import { SITE_PROFILE } from '../../content/site'

const MUTED_LINK_CLASS =
  'relative text-sm leading-normal font-medium text-[#6b7280] transition-colors duration-200 hover:text-primary'

function navLinkClass({ isActive }: { isActive: boolean }): string {
  return isActive
    ? 'relative text-sm leading-normal font-bold text-primary transition-colors duration-200'
    : 'relative text-sm leading-normal font-medium text-ink transition-colors duration-200 hover:text-primary'
}

// The name plus the inline links need ~765px at six links, ~955px at seven
// and ~1140px at eight (feature flags decide how many), so the drawer has to
// take over at a different width in each case — otherwise the trailing links
// are clipped. Every class string is spelled out in full so Tailwind's
// scanner sees them.
function navBreakpoint(inlineLinkCount: number) {
  if (inlineLinkCount > 7) {
    return { nav: 'xl:flex', menuButton: 'xl:hidden' }
  }

  return inlineLinkCount > 6
    ? { nav: 'lg:flex', menuButton: 'lg:hidden' }
    : { nav: 'md:flex', menuButton: 'md:hidden' }
}

export function Header() {
  const [drawerOpen, setDrawerOpen] = useState(false)
  const enabledNavItems = NAV_ITEMS.filter((item) => isFeatureEnabled(item.flag))
  const showFactsLink = isFeatureEnabled('showFactsLink')
  const showPortfolioLink = isFeatureEnabled('showPortfolioLink')
  const breakpoint = navBreakpoint(
    enabledNavItems.length + (showFactsLink ? 1 : 0) + (showPortfolioLink ? 1 : 0),
  )

  return (
    <>
      <header className="sticky top-0 z-50 flex items-center justify-between border-b border-header-border bg-surface px-10 py-4 whitespace-nowrap">
        {/* Hover (or a tap, on a phone) turns the name blue and grows the icon
            inside a ring; pressing shrinks both a little. */}
        <Link
          to="/"
          className="group inline-flex origin-left items-center gap-4 rounded-sm text-lg leading-tight font-bold tracking-[-0.015em] whitespace-nowrap text-ink transition duration-200 hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary active:scale-95 active:text-primary motion-reduce:transform-none"
          aria-label={`${SITE_PROFILE.name}, home`}
          onClick={() => setDrawerOpen(false)}
        >
          <span className="inline-flex size-4 flex-none overflow-hidden rounded-full bg-surface-soft ring-primary/40 transition duration-200 group-hover:scale-150 group-hover:ring-2 group-active:scale-150 group-active:ring-2 motion-reduce:transform-none">
            <img className="size-full object-cover" src={SITE_PROFILE.profileIconPath} alt="" />
          </span>
          <span>{SITE_PROFILE.name}</span>
        </Link>

        <div className="flex flex-1 items-center justify-end gap-8">
          <nav
            className={`hidden items-center gap-9 ${breakpoint.nav}`}
            aria-label="Primary navigation"
          >
            {enabledNavItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={navLinkClass}
                end={item.to === '/'}
              >
                {item.label}
              </NavLink>
            ))}
            {showFactsLink && (
              <a href={FACTS_URL} className={MUTED_LINK_CLASS}>
                {FACTS_NAV_LABEL}
              </a>
            )}
            {showPortfolioLink && (
              <a href={MAIN_SITE_URL} className={MUTED_LINK_CLASS}>
                {PORTFOLIO_NAV_LABEL}
              </a>
            )}
          </nav>

          <button
            className={`flex size-10 cursor-pointer items-center justify-center border-0 bg-transparent p-0 text-black transition-colors duration-200 hover:text-primary ${breakpoint.menuButton}`}
            type="button"
            aria-label="Open menu"
            aria-expanded={drawerOpen}
            onClick={() => setDrawerOpen((open) => !open)}
          >
            <span className="mdi mdi-menu text-2xl leading-none" aria-hidden="true" />
          </button>
        </div>
      </header>

      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50"
          onClick={() => setDrawerOpen(false)}
        >
          <div
            className="absolute top-0 right-0 h-full w-64 bg-white shadow-[0_20px_45px_rgba(15,23,42,0.18)]"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mb-6 flex items-center justify-between px-4 pt-4">
              <h3 className="text-lg leading-normal font-bold text-ink">Menu</h3>
              <button
                className="size-6 cursor-pointer border-0 bg-transparent p-0 text-ink hover:text-primary"
                type="button"
                aria-label="Close menu"
                onClick={() => setDrawerOpen(false)}
              >
                <span className="mdi mdi-close text-2xl leading-none" aria-hidden="true" />
              </button>
            </div>
            <nav
              className="flex flex-col gap-4 px-4 pb-4"
              aria-label="Mobile navigation"
            >
              {enabledNavItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={navLinkClass}
                  end={item.to === '/'}
                  onClick={() => setDrawerOpen(false)}
                >
                  {item.label}
                </NavLink>
              ))}
              {showFactsLink && (
                <a
                  href={FACTS_URL}
                  className={MUTED_LINK_CLASS}
                  onClick={() => setDrawerOpen(false)}
                >
                  {FACTS_NAV_LABEL}
                </a>
              )}
              {showPortfolioLink && (
                <a
                  href={MAIN_SITE_URL}
                  className={MUTED_LINK_CLASS}
                  onClick={() => setDrawerOpen(false)}
                >
                  {PORTFOLIO_NAV_LABEL}
                </a>
              )}
            </nav>
          </div>
        </div>
      )}
    </>
  )
}
