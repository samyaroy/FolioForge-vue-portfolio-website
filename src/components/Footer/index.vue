<template>
  <hr class="footer-divider bg-slate-50" />

  <v-footer class="bg-blue-800 text-black py-8">
    <!-- Colored horizontal bar -->

    <div class="container mx-auto px-1 md:px-2">
      <!-- Footer content -->
      <!-- Stacked on mobile the three blocks need vertical breathing room; side
           by side on md they get it from the column gap instead. -->
      <div class="grid grid-cols-1 gap-y-8 md:gap-y-0 md:grid-cols-[minmax(0,39%)_minmax(0,1fr)_max-content]">
        <!-- Brand Section -->
        <div>
          <h3 class="text-xl font-bold mb-6">{{ profile.name }}</h3>
          <p class="text-black-300 mb-6 max-w-lg">
            {{ profile.footer }}
          </p>
          <div class="flex space-x-4">
            <v-btn v-if="github" icon variant="text" color="black" :href=github target="_blank">
              <v-icon>mdi-github</v-icon>
            </v-btn>
            <!-- Student IITM GitHub -->
            <div v-if="github2" class="flex flex-col items-center">
              <v-btn icon variant="text" color="black" :href=github2 target="_blank">
                <v-icon>mdi-github</v-icon>
              </v-btn>
              <span class="text-xs text-gray-500 mt-1">Student A/c (IITM)</span>
            </div>
            <v-btn v-if="kaggle" icon variant="text" color="black" :href=kaggle target="_blank">
              <v-icon>
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 640">
                  <path fill="currentColor"
                    d="M464.2 565.5L318.4 384.3L458.2 249C460.8 246.3 459.9 238.5 452.9 238.5L383.7 238.5C380.2 238.5 376.7 240.3 373.2 243.8L240.9 377.5L240.9 71.5C240.9 66.5 238.4 64 233.4 64L181.5 64C176.5 64 174 66.5 174 71.5L174 568.5C174 573.5 176.5 576 181.5 576L233.4 576C238.4 576 240.9 573.5 240.9 568.5L240.9 459.5L271.7 430.2L382.2 570.8C385.2 574.3 388.7 576.1 392.7 576.1L459.6 576.1C463.1 576.1 465.1 575.1 465.6 573.1L464.2 565.5z" />
                </svg>
              </v-icon>
            </v-btn>
            <v-btn v-if="linkedin" icon variant="text" color="black" :href=linkedin target="_blank">
              <v-icon>mdi-linkedin</v-icon>
            </v-btn>
            <!-- <v-btn icon variant="text" color="black" :href=twitter target="_blank">
              <v-icon>mdi-twitter</v-icon>
            </v-btn> -->
            <v-btn
              v-if="email"
              icon
              variant="text"
              color="black"
              :href="'mailto:' + email"
              aria-label="Email"
            >
              <v-icon>mdi-email</v-icon>
            </v-btn>
          </div>
          <logos :logos="logos" />
        </div>


        <!-- Other Links -->
        <div class="min-w-0">
          <h4 class="text-lg font-semibold mb-2">Other Links</h4>
          <ul class="space-y-2">
            <!-- <li>
              <router-link 
                to="/" 
                class="text-gray-300 hover:text-white transition-colors duration-200"
              >
                Home
              </router-link>
            </li>
            <li>
              <router-link 
                to="/projects-publications" 
                class="text-gray-300 hover:text-white transition-colors duration-200"
              >
                Projects & Publications
              </router-link>
            </li>
            <li>
              <router-link 
                to="/cocurricular" 
                class="text-gray-300 hover:text-white transition-colors duration-200"
              >
                Co-curricular
              </router-link>
            </li> -->

            <li v-if="showOngoingProjectsLink">
              <router-link to="/ongoing-projects"
                class="text-black-300 hover:text-black dark:hover:text-white transition-colors duration-200">
                Ongoing Projects
              </router-link>
            </li>
            <li v-if="showAffiliationsLink">
              <router-link to="/affiliation-memberships"
                class="text-black-300 hover:text-black dark:hover:text-white transition-colors duration-200">
                {{ affiliationsLabel }}
              </router-link>
            </li>
            <li v-if="showInternshipCertificationsLink">
              <router-link to="/internships-certifications"
                class="text-black-300 hover:text-black dark:hover:text-white transition-colors duration-200">
                {{ internshipCertificationsLabel }}
              </router-link>
            </li>
            <li v-if="showWorkshopsAttendedLink">
              <router-link to="/workshops-bootcamps-attended"
                class="text-black-300 hover:text-black dark:hover:text-white transition-colors duration-200">
                Conferences, Workshops & Bootcamps attended
              </router-link>
            </li>
            <li v-if="showCocurricularLink">
              <router-link to="/cocurricular"
                class="text-black-300 hover:text-black dark:hover:text-white transition-colors duration-200">
                Volunteering and Co-curricular Activities
              </router-link>
            </li>
            <li v-if="showResourcesLink">
              <router-link to="/resources"
                class="inline-flex items-baseline text-black-300 hover:text-black dark:hover:text-white transition-colors duration-200">
                <span class="resource-sparkle-wrap">
                  <v-icon size="13" class="resource-sparkle text-yellow-500">mdi-creation</v-icon>
                </span>
                Resources
              </router-link>
            </li>
            <!-- <li>
              <router-link 
                to="/contact" 
                class="text-gray-300 hover:text-white transition-colors duration-200"
              >
                Contact
              </router-link>
            </li>-->
          </ul>
        </div>

        <div class="grid grid-cols-1 gap-8 md:gap-11 md:grid-cols-[max-content_max-content] md:justify-self-end md:pl-3">
          <!-- Social Links -->
          <div>
            <h4 class="text-lg font-semibold mb-2">Social Links</h4>

            <ul class="space-y-2">
              <li>
                <a :href="google_scholar" target="_blank">Google Scholar</a>
              </li>
              <li>
                <a :href="researchgate" target="_blank">ResearchGate</a>
              </li>
            </ul>
          </div>

          <!-- Contact Info -->
          <div>
            <h4 class="text-lg font-semibold mb-4">Contact Info</h4>
            <div class="space-y-2 text-black-300">
              <!-- Gmail gets the animated icon; hover is driven from the whole
                   row so the 18px glyph isn't the only target. -->
              <div v-if="address" class="flex items-center">
                <v-icon size="small" class="mr-2">mdi-location</v-icon>
                <span>{{ address }}</span>
              </div>
              <div
                v-if="gmail"
                class="flex items-center"
                @mouseenter="$refs.gmailIcon?.startAnimation()"
                @mouseleave="$refs.gmailIcon?.stopAnimation()"
              >
                <AnimatedIcon name="gmail" ref="gmailIcon" :size="18" class="mr-2" />
                <span>{{ gmail }}</span>
              </div>
              <!-- <div v-if="email" class="flex items-center">
                <v-icon size="small" class="mr-2">mdi-email</v-icon>
                <span>{{ email }}</span>
              </div> -->
              <div class="flex items-center">
                <v-icon size="small" class="mr-2">mdi-phone</v-icon>
                <span>{{ phone }}</span>
              </div>
              <div class="flex items-center">
                <v-icon size="small" class="mr-2">mdi-map-marker</v-icon>
                <span>{{ location }}</span>
              </div>
            </div>
            <!-- The counter is a server-rendered image that gains a row for every
                 3 new countries, up to 18 flags (maxflags) in 6 rows. Nothing can
                 be added inside it, so the link below leads to the rest. The box
                 is fixed so the footer keeps its size as flags are added, and the
                 image is scaled down if it is taller than its share. -->
            <div class="mt-2 h-48 w-[200px]">
              <a href="https://info.flagcounter.com/Wh9G" target="_blank" rel="noopener noreferrer" class="block w-fit"><img
                  src="https://s01.flagcounter.com/count2/Wh9G/bg_FFFFFF/txt_000000/border_CCCCCC/columns_3/maxflags_18/viewers_0/labels_0/pageviews_1/flags_0/percent_0/"
                  alt="Flag Counter" class="block max-h-[168px] max-w-full"></a>
              <a href="https://info.flagcounter.com/Wh9G" target="_blank" rel="noopener noreferrer"
                class="mt-1 inline-block text-xs leading-5">See all countries &rarr;</a>
            </div>
          </div>
        </div>
      </div>

      <!-- Bottom Section -->
      <v-divider class="my-1 bg-gray-600"></v-divider>

      <div class="flex flex-col md:flex-row justify-between items-center">
        <p class="text-gray-500 text-sm">
          &#169; {{ new Date().getFullYear() }} Samyabrata Roy. Rights Reserved
        </p>

        <p v-if="showBetaVersionLink" class="mt-2 text-gray-500 text-sm md:mt-0">
          Looking for beta version?
          <a
            :href="betaVersionUrl"
            class="footer-link text-sm"
            target="_blank"
            rel="noopener noreferrer"
          >
            see here
          </a>
        </p>

        <!-- The beta-side counterpart of the pointer above: the dashboard is a
             beta-only route, so the link is shown exactly where it resolves.
             The two are mutually exclusive, which keeps this bar at two items. -->
        <p v-else-if="showCredentialsDashboardLink" class="mt-2 text-sm md:mt-0">
          <router-link to="/credentials-dashboard" class="footer-link text-sm">
            Credentials dashboard
          </router-link>
        </p>
      </div>

      <!-- Same column template as the blocks above so the privacy link lines up
           under the "Other Links" column, beside the source-code lines; the icon
           attribution below spans both columns so it stays on one line. -->
      <div
        class="mt-1 grid grid-cols-1 gap-y-2 justify-items-center md:gap-y-0 md:items-center md:justify-items-start md:grid-cols-[minmax(0,39%)_minmax(0,1fr)_max-content]">
        <!-- Vuetify also ships a `.text-center`, and its copy is
             `text-align:center!important` late in the bundle, so Tailwind's
             `md:text-left` can never win. Its own `text-md-left` helper would,
             but Vuetify's md starts at 960px while this grid goes side by side
             at Tailwind's 768px — hence the scoped override below. On md the
             wrapper dissolves (`contents`) so its two lines take their own cells;
             stacked, it stays one block and keeps their spacing. -->
        <div class="text-center footer-meta md:contents">
          <p class="text-gray-500 text-sm footer-source md:col-start-1 md:row-start-1">
            Source code available at
            <a class="underline hover:text-indigo-800"
              href="https://github.com/samyaroy/FolioForge-vue-portfolio-website/tree/V1_template" target="_blank">
              GitHub Repo
            </a>
            <br />
            Please fork/clone from there — not directly from the site’s source
          </p>

          <p class="text-gray-500 text-sm mt-1 md:col-start-1 md:col-span-2 md:row-start-2">
            &#9432; Some icons used are made by
            <a href="https://www.flaticon.com/authors/freepik" target="_blank">Freepik</a>,
            <a href="https://www.flaticon.com/authors/smashicons" target="_blank">Smashicons</a>
            &
            <a href="https://www.flaticon.com/free-icons/poster" title="poster icons" target="_blank">Andika Syaif</a>
            from
            <a href="https://www.flaticon.com/free-icons/class" target="_blank">Flaticon</a>
          </p>
        </div>

        <!-- The icon credits below span this column too; mb keeps them off the Sitemap link. -->
        <div class="text-gray-500 text-sm md:mb-2 md:col-start-2 md:row-start-1 md:self-start">
          <router-link :to="{ name: 'PrivacyPolicy' }" class="footer-link text-sm block">
            Privacy Policy
          </router-link>
          <router-link v-if="showSitemapLink" :to="{ name: 'Sitemap' }" class="footer-link text-sm block">
            Sitemap
          </router-link>
        </div>

        <p class="text-gray-500 text-sm shrink-0 md:justify-self-end md:col-start-3 md:row-start-1 md:row-span-2">
          &#10038; Last updated: {{ last_updated_on }}
        </p>
      </div>
    </div>
  </v-footer>
</template>

<script>
import config from "@/content/profile_info/site"
import Logos from "./Logos.vue";
import AnimatedIcon from "@/components/ui/AnimatedIcon.vue";
import { isFeatureEnabled, isPageEnabled } from '@/config/featureFlags'
import { affiliationsPageTitle } from '@/config/affiliationTabs'
import { isBetaSite, isStableSite } from '@/config/siteEnvironment'

export default {
  components: {
    Logos,
    AnimatedIcon,
  },
  data() {
    const { profile, contacts, socials } = config;
    const showCocurricularLink = isFeatureEnabled('showCocurricular', { mode: 'any' })
    const showOngoingProjectsLink = isFeatureEnabled('showOngoingProjects')
    const showInternshipCertificationsLink = isFeatureEnabled('showInternshipCertifications', { mode: 'any' })
    // The link names only the tabs the page actually shows, so switching
    // Competitions off turns it back into "Internships & Certifications".
    const internshipCertificationsSections = [
      ['showInternshipCertifications.showInternships', 'Internships'],
      ['showInternshipCertifications.showCertifications', 'Certifications'],
      ['showInternshipCertifications.showCompetitions', 'Competitions'],
    ].filter(([flag]) => isFeatureEnabled(flag)).map(([, name]) => name)
    const internshipCertificationsLabel = internshipCertificationsSections.length > 1
      ? `${internshipCertificationsSections.slice(0, -1).join(', ')} & ${internshipCertificationsSections.at(-1)}`
      : internshipCertificationsSections[0] ?? 'Internships & Certifications'
    const showWorkshopsAttendedLink = isFeatureEnabled('showWorkshopsAttended', { mode: 'any' })
    const showResourcesLink = isFeatureEnabled('showResources.main')
    const showSitemapLink = isFeatureEnabled('showSitemap')
    // The router's own check, so the link shows exactly when the page exists.
    const showAffiliationsLink = isPageEnabled('showAffiliations', 'any')

    return {
      profile,
      address: contacts.address,
      gmail: contacts.gmail,
      email: contacts.email,
      phone: contacts.phone,
      location: contacts.location,
      github: socials.github,
      github2: socials.github2,
      linkedin: socials.linkedin,
      kaggle: socials.kaggle,
      google_scholar: socials.google_scholar,
      researchgate: socials.researchgate,
      betaVersionUrl: profile.betaVersionUrl,
      // Only the stable site points at beta; on beta itself the header badge
      // already points the other way, and on localhost neither applies.
      showBetaVersionLink: Boolean(profile.betaVersionUrl) && isStableSite(),
      // Mirrors the router's betaOnly guard, so the link is only ever offered
      // where /credentials-dashboard actually resolves instead of redirecting.
      showCredentialsDashboardLink: isBetaSite(),
      // Logo names only; the hover names come from src/metadata/logoMetadata.yml.
      // logos: ['MSRKAV', 'NN', 'SNU', 'IITM', 'IDEAS-ISI', 'CU'],
      // logos: ['MSRKAV', 'NN', 'SNU', 'IITM', 'IDEAS-ISI', 'CU', 'VLED-IITRPR2'],
      // logos: ['SNU', 'IITM', 'IDEAS-ISI', 'CU', 'VLED-IITRPR2'],
      logos: ['SNU', 'IITM', 'IDEAS-ISI', 'CU'],
      // logos: ['SNU', 'IITM', 'IDEAS-ISI'],

      last_updated_on: config.last_updated_on,
      showCocurricularLink,
      showOngoingProjectsLink,
      showInternshipCertificationsLink,
      internshipCertificationsLabel,
      showWorkshopsAttendedLink,
      showAffiliationsLink,
      // Names only the tabs the page shows, as its heading does.
      affiliationsLabel: affiliationsPageTitle(),
      showResourcesLink,
      showSitemapLink,
    };
  }
}
</script>

<style scoped>
/* Custom styles for the footer */
.footer-divider {
  border: none;
  height: 3px;
  /* thickness */
  /* background-color: #4CAF50; */
  /* choose your accent color */
  width: 100%;
  margin: 0 auto 1rem;
  border-radius: 5px;
}

/* Beats Vuetify's `.text-center { text-align: center !important }` — the scoped
   attribute selector adds the specificity, `!important` matches its weight — at
   Tailwind's md breakpoint rather than Vuetify's 960px one. */
@media (min-width: 768px) {
  .footer-meta {
    text-align: left !important;
  }

  /* Only the source-code lines tuck under the "2026" (the copyright line's "© "
     measures 16.14px here); the icon attribution below stays flush left. */
  .footer-source {
    margin-left: 1rem;
  }
}

.footer-link {
  color: rgb(var(--link));
  text-decoration: none;
  transition: none;
}

.footer-link:hover {
  color: rgb(var(--link));
  text-decoration: none;
}

.resource-sparkle-wrap {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  margin-right: 0.2rem;
  transform: translateY(-0.42em);
}

.resource-sparkle-wrap::before {
  content: "";
  position: absolute;
  width: 1.45rem;
  height: 1.45rem;
  border-radius: 9999px;
  background: #facc15;
  filter: blur(11px);
  opacity: 0.26;
  pointer-events: none;
}

.resource-sparkle {
  position: relative;
  z-index: 1;
  animation: resource-sparkle-blink 1.8s ease-in-out infinite;
}

@keyframes resource-sparkle-blink {
  0%,
  100% {
    opacity: 0.62;
    transform: scale(0.98);
  }

  45% {
    opacity: 1;
    transform: scale(1.06);
  }
}
</style>
