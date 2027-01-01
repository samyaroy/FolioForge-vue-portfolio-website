// Typed accessors over sections.yml (per-page titles and labels).
// Page subtitle/description lines live in descriptions.yml / descriptions.ts.
import raw from './sections.yml'

interface SectionsContent {
  blogs: {
    title: string
    heroHeading: string
    allPostsTitle: string
    publishedElsewhereTitle: string
    newTabLabel: string
    tagFilterTitle: string
    tagFilterOpen: string
    tagFilterClear: string
  }
  recommended: {
    title: string
    emptyLabel: string
    homeTitle: string
    allLabel: string
    carouselPrevious: string
    carouselNext: string
    filterLabel: string
    allCategoriesLabel: string
    otherCategoryLabel: string
    countOne: string
    countMany: string
    readShortLabel: string
    readingTime: string
    newTabLabel: string
    disclaimer: string
  }
  readings: {
    title: string
    tag: string
    cardLabel: string
    emptyLabel: string
    reviewLabel: string
    noteLabel: string
    reviewEmptyLabel: string
    linkLabel: string
  }
  movies: {
    title: string
    tag: string
    cardLabel: string
    emptyLabel: string
    filteredEmptyLabel: string
    tagFilterTitle: string
    tagFilterOpen: string
    tagFilterClear: string
    reviewLabel: string
    watchedLabel: string
    noteLabel: string
    reviewEmptyLabel: string
    linkLabel: string
  }
  hobbies: {
    title: string
    tag: string
  }
  gallery: {
    title: string
    tag: string
  }
  travel: {
    title: string
    tag: string
    mapTitle: string
    mapAttribution: string
    detailsLabel: string
    backToTravel: string
    writtenOnLabel: string
    routeMapTitle: string
    routeMapAttribution: string
    cityMapTitle: string
    cityMapAttribution: string
    cityMapTool: string
    cityMapToolUrl: string
    placeFactsTitle: string
    galleryPrevious: string
    galleryNext: string
  }
  post: {
    backToBlogs: string
    share: string
    kicker: string
    readingTime: string
    nextLabel: string
    previousLabel: string
  }
  privacy: {
    title: string
    lastUpdatedLabel: string
    lastUpdated: string
  }
  sitemap: {
    title: string
    homeLabel: string
    pagesTitle: string
    postsTitle: string
    tripsTitle: string
    movieReviewsTitle: string
    readingReviewsTitle: string
    feedsTitle: string
    rssLabel: string
    xmlSitemapLabel: string
  }
}

const sections = raw as SectionsContent

export const BLOGS_SECTION = sections.blogs
export const RECOMMENDED_SECTION = sections.recommended
export const READINGS_SECTION = sections.readings
export const MOVIES_SECTION = sections.movies
export const HOBBIES_SECTION = sections.hobbies
export const GALLERY_SECTION = sections.gallery
export const TRAVEL_SECTION = sections.travel
export const POST_COPY = sections.post
export const PRIVACY_SECTION = sections.privacy
export const SITEMAP_SECTION = sections.sitemap
