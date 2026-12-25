import type { User } from 'firebase/auth';
import type { AppState, Category, Country, ListingType, MemberProfile, MemberSubmission, PlatformControls, WorldRegion } from '../types';
import { OWNER_ADMIN_EMAIL } from '../constants';
import { COUNTRIES, COUNTRY_BY_CODE, WORLD_REGIONS } from '../data/countries';
import { CATEGORIES, CATEGORY_BY_ID, HOME_CATEGORIES } from '../data/categories';
import { LANGUAGE_OPTIONS, TRANSLATIONS } from '../data/i18n';
import { FAQ_ITEMS, HELP_TOPICS, PRIVACY_SECTIONS, TERMS_SECTIONS } from '../data/legal';
import { icon, socialIcon } from './icons';
import { renderAuthPage } from './renderAuth';
import { escapeHtml, isValidHttpUrl } from '../utils';
import heroEarthImg from '../assets/images/hero_earth_network_1798184863380.jpg';
import heroPeopleImg from '../assets/images/hero_people_landmarks_1798184862733.jpg';

const LOGO_SRC = '/logo-link-my-world.png';

function renderBrandLockup(darkSurface = false): string {
  const wordColor = darkSurface ? 'text-white' : 'text-[#063B8C]';
  const sloganColor = darkSurface ? 'text-blue-100' : 'text-[#0747a1]';
  const myColor = darkSurface ? 'text-[#f8c91c]' : 'text-[#eab308]';
  return `
    <a href="#home" data-nav="home" class="flex items-center gap-2.5 shrink-0 group focus-visible:rounded-lg" aria-label="LINK MY WORLD Home">
      <img
        src="${LOGO_SRC}"
        alt="LINK MY WORLD official logo"
        class="${darkSurface ? 'h-12 sm:h-14' : 'h-11 sm:h-13'} w-auto object-contain shrink-0 transition-transform duration-200 group-hover:scale-[1.03]"
        width="180"
        height="112"
      />
      <div class="leading-tight">
        <div class="font-display-brand italic font-extrabold tracking-tight ${darkSurface ? 'text-lg sm:text-xl' : 'text-xl sm:text-2xl'} ${wordColor} whitespace-nowrap">
          LINK <span class="${myColor}">MY</span> WORLD
        </div>
        <div class="text-[11px] sm:text-xs font-semibold ${sloganColor} whitespace-nowrap tracking-wide">
          Connect • Discover • Grow
        </div>
      </div>
    </a>
  `;
}

function renderHeader(state: AppState, currentUser: User | null, memberProfile: MemberProfile | null): string {
  const t = TRANSLATIONS[state.language];
  const navItems: Array<{ route: AppState['route']; label: string; isHome?: boolean }> = [
    { route: 'home', label: t.navHome, isHome: true },
    { route: 'explore', label: t.navExplore },
    { route: 'categories', label: t.navCategories },
    { route: 'countries', label: t.navCountries },
    { route: 'about', label: t.navAbout },
    { route: 'contact', label: t.navContact },
  ];

  const desktopNav = navItems
    .map((item) => {
      const active = state.route === item.route;
      return `
        <a
          href="#${item.route}"
          data-nav="${item.route}"
          class="inline-flex items-center gap-1.5 px-1 py-2 text-sm font-semibold whitespace-nowrap shrink-0 border-b-2 transition-colors ${
            active
              ? 'text-[#0b5fd6] border-[#0b5fd6]'
              : 'text-[#13294b] border-transparent hover:text-[#0b5fd6] hover:border-[#0b5fd6]/40'
          }"
        >
          ${item.isHome ? icon('home', 'w-4 h-4', 2.2) : ''}
          <span>${escapeHtml(item.label)}</span>
        </a>
      `;
    })
    .join('');

  const mobileNav = navItems
    .map((item) => {
      const active = state.route === item.route;
      return `
        <a
          href="#${item.route}"
          data-nav="${item.route}"
          class="flex items-center gap-2.5 px-4 py-3 rounded-lg text-base font-semibold transition-colors ${
            active ? 'bg-[#e8f2fd] text-[#0747a1]' : 'text-[#0f2544] hover:bg-slate-100'
          }"
        >
          ${item.isHome ? icon('home', 'w-4 h-4') : icon('arrow-right', 'w-4 h-4 text-slate-400')}
          <span>${escapeHtml(item.label)}</span>
        </a>
      `;
    })
    .join('');

  const signedInName = memberProfile ? `${memberProfile.firstName}` : 'My Dashboard';

  return `
    <header class="sticky top-0 z-40 bg-white border-b border-slate-200/90 shadow-sm">
      <div class="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-[74px] flex items-center justify-between gap-4">
        ${renderBrandLockup(false)}

        <nav class="hidden lg:flex items-center gap-5 xl:gap-7" aria-label="Primary navigation">
          ${desktopNav}
        </nav>

        <div class="hidden sm:flex items-center gap-2.5 shrink-0">
          ${
            currentUser
              ? `
            ${
              currentUser.emailVerified && currentUser.email?.toLowerCase() === OWNER_ADMIN_EMAIL.toLowerCase()
                ? `<button type="button" data-nav="owner" class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#f8c91c] hover:brightness-105 text-[#042454] text-sm font-extrabold whitespace-nowrap shrink-0 shadow-sm">${icon('crown', 'w-4 h-4', 2.2)}<span>Owner</span></button>`
                : ''
            }
            <button
              type="button"
              data-nav="dashboard"
              class="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0854b8] hover:bg-[#063f8c] text-white text-sm font-semibold whitespace-nowrap shrink-0 transition-colors shadow-sm"
            >
              ${icon('user', 'w-4 h-4', 2.2)}
              <span>${escapeHtml(currentUser.emailVerified ? signedInName : 'Confirm Email')}</span>
            </button>
          `
              : `
            <button
              type="button"
              data-open-auth="signin"
              class="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0854b8] hover:bg-[#063f8c] text-white text-sm font-semibold whitespace-nowrap shrink-0 transition-colors shadow-sm"
            >
              ${icon('user', 'w-4 h-4', 2.2)}
              <span>${escapeHtml(t.signIn)}</span>
            </button>
            <button
              type="button"
              data-open-auth="signup"
              class="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#109446] hover:bg-[#0c7a39] text-white text-sm font-semibold whitespace-nowrap shrink-0 transition-colors shadow-sm"
            >
              ${icon('plus-circle', 'w-4 h-4', 2.2)}
              <span>${escapeHtml(t.createAccount)}</span>
            </button>
          `
          }
        </div>

        <button
          type="button"
          id="mobile-menu-toggle"
          class="lg:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg border border-slate-200 text-[#0747a1] hover:bg-slate-50 shrink-0"
          aria-expanded="${state.mobileMenuOpen ? 'true' : 'false'}"
          aria-controls="mobile-nav-drawer"
          aria-label="Toggle navigation menu"
        >
          ${icon(state.mobileMenuOpen ? 'x' : 'menu', 'w-6 h-6')}
        </button>
      </div>

      ${
        state.mobileMenuOpen
          ? `
        <div id="mobile-nav-drawer" class="lg:hidden border-t border-slate-200 bg-white shadow-lg">
          <div class="px-4 py-4 space-y-1">
            ${mobileNav}
            <div class="pt-3 mt-3 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              ${
                currentUser
                  ? `
                ${
                  currentUser.emailVerified && currentUser.email?.toLowerCase() === OWNER_ADMIN_EMAIL.toLowerCase()
                    ? `
                  <button
                    type="button"
                    data-nav="owner"
                    class="sm:col-span-2 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-[#f8c91c] hover:brightness-105 text-[#042454] text-sm font-extrabold min-h-[44px] shadow-sm"
                  >
                    ${icon('crown', 'w-4 h-4', 2.2)}
                    <span>Open Owner Dashboard</span>
                  </button>
                `
                    : ''
                }
                <button
                  type="button"
                  data-nav="dashboard"
                  class="sm:col-span-2 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-[#0854b8] text-white text-sm font-semibold min-h-[44px]"
                >
                  ${icon('user', 'w-4 h-4')}
                  <span>${escapeHtml(currentUser.emailVerified ? 'Open Member Dashboard' : 'Confirm Email Address')}</span>
                </button>
              `
                  : `
                <button
                  type="button"
                  data-open-auth="signin"
                  class="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-[#0854b8] text-white text-sm font-semibold min-h-[44px]"
                >
                  ${icon('user', 'w-4 h-4')}
                  <span>${escapeHtml(t.signIn)}</span>
                </button>
                <button
                  type="button"
                  data-open-auth="signup"
                  class="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-[#109446] text-white text-sm font-semibold min-h-[44px]"
                >
                  ${icon('plus-circle', 'w-4 h-4')}
                  <span>${escapeHtml(t.createAccount)}</span>
                </button>
              `
              }
            </div>
          </div>
        </div>
      `
          : ''
      }
    </header>
  `;
}

function renderHero(state: AppState): string {
  const t = TRANSLATIONS[state.language];
  return `
    <section
      class="relative overflow-hidden bg-gradient-to-r from-[#032a66] via-[#0a54c2] to-[#08449e] text-white"
      aria-label="Welcome to LINK MY WORLD"
    >
      <!-- Left: Realistic planet Earth with international network lines -->
      <div class="pointer-events-none absolute inset-y-0 left-0 w-[56%] sm:w-[44%] lg:w-[34%] overflow-hidden opacity-85 lg:opacity-100">
        <img
          src="${heroEarthImg}"
          alt=""
          aria-hidden="true"
          class="w-full h-full object-cover object-center hero-globe-blend scale-110 mix-blend-screen"
        />
      </div>

      <!-- Right: Diverse smiling people & world landmarks -->
      <div class="pointer-events-none hidden md:block absolute inset-y-0 right-0 w-[40%] lg:w-[37%] overflow-hidden opacity-90 lg:opacity-100">
        <img
          src="${heroPeopleImg}"
          alt=""
          aria-hidden="true"
          class="w-full h-full object-cover object-[88%_18%] scale-[1.14] origin-right hero-people-blend"
        />
        <div class="absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-[#084ca8] via-[#084ca8]/65 to-transparent"></div>
      </div>

      <!-- Center readability scrim -->
      <div class="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#042f73]/40 via-[#074aa8]/55 to-[#042c6b]/70 md:bg-[radial-gradient(ellipse_at_center,rgba(5,56,138,0.82)_0%,rgba(5,56,138,0.55)_52%,rgba(4,40,102,0.18)_100%)]"></div>

      <div class="relative z-10 max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 lg:py-14">
        <div class="max-w-2xl mx-auto text-center">
          <h1 class="font-display-brand italic font-extrabold tracking-tight text-4xl sm:text-5xl lg:text-[62px] leading-[1.03] drop-shadow-md">
            LINK <span class="text-[#f8c91c]">MY</span> WORLD
          </h1>
          <p class="mt-2 font-display-brand italic font-bold text-xl sm:text-2xl lg:text-[29px] text-white drop-shadow-sm">
            ${escapeHtml(t.heroSubtitle)}
          </p>
          <p class="mt-2.5 text-sm sm:text-base lg:text-[17px] font-medium text-blue-50/95 leading-snug max-w-xl mx-auto">
            ${escapeHtml(t.heroLine1)}<br class="hidden sm:inline" />
            ${escapeHtml(t.heroLine2Before)} <span class="font-extrabold text-[#f8c91c] tabular-nums">195</span> ${escapeHtml(t.heroLine2After)}
          </p>

          <!-- Search Bar -->
          <form
            id="hero-search-form"
            class="mt-6 max-w-[650px] mx-auto bg-white rounded-full p-1.5 shadow-xl flex items-center gap-1.5 border-2 border-white/80"
            role="search"
          >
            <label for="hero-search-input" class="sr-only">${escapeHtml(t.searchPlaceholder)}</label>
            <span class="pl-3 sm:pl-4 text-[#0747a1] shrink-0">
              ${icon('search', 'w-5 h-5', 2.4)}
            </span>
            <input
              id="hero-search-input"
              name="q"
              type="search"
              value="${escapeHtml(state.searchQuery)}"
              placeholder="${escapeHtml(t.searchPlaceholder)}"
              class="w-full min-w-0 bg-transparent text-[#0f2544] placeholder:text-slate-500 text-sm sm:text-base font-medium py-2 px-1 focus:outline-none"
            />
            <button
              type="submit"
              class="shrink-0 px-5 sm:px-7 py-2.5 rounded-full bg-[#0854b8] hover:bg-[#063f8c] text-white font-bold text-sm sm:text-base tracking-wide uppercase transition-colors shadow-sm"
            >
              ${escapeHtml(t.searchButton)}
            </button>
          </form>

          <!-- Quick Trust Checks -->
          <div class="mt-5 flex flex-wrap items-center justify-center gap-x-5 sm:gap-x-7 gap-y-2 text-xs sm:text-sm font-bold text-[#f8c91c] drop-shadow-sm">
            <span class="inline-flex items-center gap-1.5">${icon('check', 'w-4 h-4', 3)}<span>${escapeHtml(t.check1)}</span></span>
            <span class="inline-flex items-center gap-1.5">${icon('check', 'w-4 h-4', 3)}<span>${escapeHtml(t.check2)}</span></span>
            <span class="inline-flex items-center gap-1.5">${icon('check', 'w-4 h-4', 3)}<span>${escapeHtml(t.check3)}</span></span>
            <span class="inline-flex items-center gap-1.5">${icon('check', 'w-4 h-4', 3)}<span>${escapeHtml(t.check4)}</span></span>
          </div>
        </div>

        <!-- Mobile people preview strip so diverse photography appears cleanly on narrow screens too -->
        <div class="mt-6 md:hidden rounded-xl overflow-hidden border border-white/25 shadow-lg max-w-md mx-auto">
          <img
            src="${heroPeopleImg}"
            alt="Diverse smiling people from around the world in front of international landmarks"
            class="w-full h-36 object-cover object-[78%_20%]"
          />
        </div>
      </div>
    </section>
  `;
}

function renderBrowseCategories(state: AppState): string {
  const t = TRANSLATIONS[state.language];
  const cards = HOME_CATEGORIES.map(
    (cat) => `
      <button
        type="button"
        data-category-select="${escapeHtml(cat.id)}"
        class="group flex flex-col items-center justify-center gap-2 min-w-[84px] sm:min-w-[88px] flex-1 bg-white hover:bg-[#f2f7ff] border border-slate-200 hover:border-[#0b5fd6] rounded-xl px-2 py-3 transition-all duration-150 shadow-[0_1px_2px_rgba(15,37,68,0.04)] hover:-translate-y-0.5"
        title="${cat.number}. ${escapeHtml(cat.name)}"
      >
        <div class="w-10 h-10 rounded-xl flex items-center justify-center transition-transform duration-150 group-hover:scale-110" style="background:${cat.bgTint};color:${cat.color};">
          ${icon(cat.icon, 'w-5 h-5', 2.2)}
        </div>
        <span class="text-[11px] sm:text-xs font-bold text-[#0f2544] leading-tight text-center whitespace-nowrap">
          ${escapeHtml(cat.shortLabel ?? cat.name)}
        </span>
      </button>
    `
  ).join('');

  return `
    <section class="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 pt-4 sm:pt-5" aria-label="Browse Categories">
      <div class="bg-white rounded-xl border border-slate-200/90 shadow-sm overflow-hidden">
        <div class="flex items-center justify-between gap-4 border-b border-slate-200/80 pr-4 sm:pr-5">
          <div class="category-tab-ribbon bg-[#0747a1] text-white pl-4 sm:pl-5 pr-8 sm:pr-10 py-2.5 inline-flex items-center gap-2 font-bold text-sm sm:text-base">
            ${icon('grid', 'w-4 h-4 sm:w-5 sm:h-5', 2.2)}
            <span>${escapeHtml(t.browseCategories)}</span>
          </div>
          <a
            href="#categories"
            data-nav="categories"
            class="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#0747a1] hover:text-[#0b5fd6] whitespace-nowrap shrink-0 py-2"
          >
            <span>${escapeHtml(t.allCategories)}</span>
            <span class="text-slate-500 font-semibold tabular-nums">(${CATEGORIES.length})</span>
            ${icon('arrow-right', 'w-4 h-4', 2.4)}
          </a>
        </div>

        <div class="p-3 sm:p-4">
          <div class="flex gap-2.5 overflow-x-auto pb-1.5 category-strip-scroll xl:overflow-visible">
            ${cards}
            <button
              type="button"
              data-nav="categories"
              class="group flex flex-col items-center justify-center gap-2 min-w-[84px] sm:min-w-[88px] flex-1 bg-white hover:bg-[#f2f7ff] border border-slate-200 hover:border-[#0b5fd6] rounded-xl px-2 py-3 transition-all duration-150 shadow-[0_1px_2px_rgba(15,37,68,0.04)] hover:-translate-y-0.5"
              title="Browse all ${CATEGORIES.length} individual categories"
            >
              <div class="w-10 h-10 rounded-xl flex items-center justify-center bg-slate-100 text-[#0747a1] transition-transform duration-150 group-hover:scale-110">
                ${icon('more', 'w-6 h-6')}
              </div>
              <span class="text-[11px] sm:text-xs font-bold text-[#0f2544] leading-tight whitespace-nowrap">
                ${escapeHtml(t.more)}
              </span>
            </button>
          </div>
        </div>
      </div>
    </section>
  `;
}

function renderBenefitsStrip(state: AppState): string {
  const t = TRANSLATIONS[state.language];
  const benefits = [
    { iconName: 'shield-check', color: 'text-[#109446]', title: t.benefit1Title, sub: t.benefit1Sub },
    { iconName: 'globe', color: 'text-[#0b5fd6]', title: t.benefit2Title, sub: t.benefit2Sub },
    { iconName: 'handshake', color: 'text-[#0b5fd6]', title: t.benefit3Title, sub: t.benefit3Sub },
    { iconName: 'rocket', color: 'text-[#0b5fd6]', title: t.benefit4Title, sub: t.benefit4Sub },
    { iconName: 'headphones', color: 'text-[#0b5fd6]', title: t.benefit5Title, sub: t.benefit5Sub },
  ];

  return `
    <section class="mt-4 sm:mt-5 bg-[#e6f1fc] border-y border-[#cde1f8]" aria-label="Platform features and benefits">
      <div class="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-5">
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 lg:gap-0 lg:divide-x lg:divide-[#bdd6f4]">
          ${benefits
            .map(
              (b) => `
            <div class="flex items-center justify-start sm:justify-center gap-3 px-2 lg:px-4">
              <div class="${b.color} shrink-0">${icon(b.iconName, 'w-9 h-9', 2)}</div>
              <div class="leading-tight min-w-0">
                <div class="text-sm font-extrabold text-[#062d66]">${escapeHtml(b.title)}</div>
                <div class="text-xs font-medium text-[#214678] mt-0.5">${escapeHtml(b.sub)}</div>
              </div>
            </div>
          `
            )
            .join('')}
        </div>
      </div>
    </section>
  `;
}

function formatPlatformLabel(platform: MemberSubmission['platform']): string {
  switch (platform) {
    case 'android':
      return 'Android';
    case 'ios':
      return 'iOS';
    case 'android-ios':
      return 'Android & iOS';
    case 'web-pwa':
      return 'Web / PWA';
    default:
      return '';
  }
}

function formatListingDate(iso: string): string {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return '';
  }
}

function renderPublicSubmissionEntryStrip(controls?: PlatformControls): string {
  const entries: Array<{
    type: ListingType;
    title: string;
    desc: string;
    btnLabel: string;
    color: string;
    tint: string;
    iconName: string;
    open: boolean;
    reason: string;
  }> = [
    {
      type: 'website',
      title: 'Submit a Website',
      desc: 'Prepare a public website listing with URL, category, and country.',
      btnLabel: 'Website Form',
      color: '#0747a1',
      tint: '#e8f2fd',
      iconName: 'globe',
      open: controls?.websiteOpen !== false,
      reason: controls?.websiteReason || '',
    },
    {
      type: 'app',
      title: 'Submit a Mobile App',
      desc: 'Share an iOS or Android application link for future directory review.',
      btnLabel: 'App Form',
      color: '#109446',
      tint: '#e8f7ee',
      iconName: 'smartphone',
      open: controls?.appOpen !== false,
      reason: controls?.appReason || '',
    },
    {
      type: 'business',
      title: 'Submit a Business',
      desc: 'Provide business name, trade category, city, and country details.',
      btnLabel: 'Business Form',
      color: '#5e2b97',
      tint: '#f2ebfa',
      iconName: 'store',
      open: controls?.businessOpen !== false,
      reason: controls?.businessReason || '',
    },
  ];

  return `
    <section class="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 pt-2 pb-10" aria-label="Public submission entry points">
      <div class="bg-white rounded-xl border border-slate-200 shadow-sm p-5 sm:p-6">
        <div class="flex flex-col md:flex-row md:items-end justify-between gap-2 pb-5 border-b border-slate-200">
          <div>
            <h2 class="text-xl sm:text-2xl font-extrabold text-[#042454] tracking-tight">
              Share With the World
            </h2>
            <p class="mt-1 text-sm text-slate-600 max-w-2xl">
              Separate verified submission forms are open for websites, mobile applications, and businesses. Every submission requires owner review before going live — nothing publishes automatically.
            </p>
          </div>
          <a href="#countries" data-nav="countries" class="text-sm font-bold text-[#0747a1] hover:underline whitespace-nowrap shrink-0">
            Browse all 195 countries →
          </a>
        </div>

        <div class="mt-5 grid grid-cols-1 md:grid-cols-3 gap-4">
          ${entries
            .map(
              (entry) => `
            <div class="rounded-xl border border-slate-200 p-4 flex flex-col justify-between gap-4 hover:border-slate-300 transition-colors">
              <div class="flex items-start gap-3.5">
                <div class="w-11 h-11 rounded-xl flex items-center justify-center shrink-0" style="background:${entry.tint};color:${entry.color};">
                  ${icon(entry.iconName, 'w-5 h-5', 2.2)}
                </div>
                <div class="min-w-0">
                  <div class="flex flex-wrap items-center gap-2">
                    <h3 class="text-base font-extrabold text-[#0f2544]">${entry.title}</h3>
                    ${
                      !entry.open
                        ? `<span class="px-2 py-0.5 rounded-full bg-red-100 text-red-800 text-[10px] font-extrabold uppercase">Temporarily Closed</span>`
                        : ''
                    }
                  </div>
                  <p class="mt-1 text-sm text-slate-600 leading-relaxed">${entry.open ? entry.desc : escapeHtml(entry.reason || 'New submissions of this type are temporarily paused by the owner. Existing listings stay live.')}</p>
                </div>
              </div>
              <button
                type="button"
                data-open-submit="${entry.type}"
                ${!entry.open ? 'disabled' : ''}
                class="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-white text-sm font-bold transition-opacity hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed"
                style="background:${entry.open ? entry.color : '#64748b'};"
              >
                <span>${entry.open ? entry.btnLabel : 'Temporarily Closed'}</span>
                ${entry.open ? icon('arrow-right', 'w-4 h-4', 2.4) : ''}
              </button>
            </div>
          `
            )
            .join('')}
        </div>
      </div>
    </section>
  `;
}

function renderLiveThumbHtml(sub: MemberSubmission, publicMediaCache: Map<string, string>, heightClass: string): string {
  const uploaded = sub.hasImage ? publicMediaCache.get(sub.id) : undefined;
  const fallbackBg =
    sub.type === 'app' ? 'bg-[#e8f7ee] text-[#109446]' : sub.type === 'business' ? 'bg-[#f2ebfa] text-[#5e2b97]' : 'bg-[#e8f2fd] text-[#0747a1]';
  const fallbackIcon = sub.type === 'app' ? 'smartphone' : sub.type === 'business' ? 'store' : 'globe';

  if (uploaded && uploaded.startsWith('data:image/')) {
    return `<div class="${heightClass} w-full overflow-hidden rounded-lg bg-slate-100"><img src="${escapeHtml(uploaded)}" alt="${escapeHtml(sub.name)}" class="w-full h-full object-cover" /></div>`;
  }
  if (sub.faviconUrl && isValidHttpUrl(sub.faviconUrl)) {
    return `<div class="${heightClass} w-full rounded-lg border border-slate-200 bg-white flex items-center justify-center"><img src="${escapeHtml(sub.faviconUrl)}" alt="${escapeHtml(sub.name)} logo" class="w-12 h-12 object-contain" referrerpolicy="no-referrer" /></div>`;
  }
  return `<div class="${heightClass} w-full rounded-lg ${fallbackBg} flex items-center justify-center">${icon(fallbackIcon, heightClass === 'h-48' ? 'w-14 h-14' : 'w-8 h-8')}</div>`;
}

function renderExplorePage(
  state: AppState,
  publicLive: MemberSubmission[],
  publicMediaCache: Map<string, string>,
  liveLoaded: boolean
): string {
  const q = state.searchQuery.trim().toLowerCase();
  const filtered = publicLive.filter((sub) => {
    if (state.selectedType !== 'all' && sub.type !== state.selectedType) return false;
    if (state.selectedCategoryId && sub.categoryId !== state.selectedCategoryId) return false;
    if (state.selectedCountryCode && sub.countryCode !== state.selectedCountryCode) return false;
    if (q) {
      const country = COUNTRY_BY_CODE.get(sub.countryCode);
      const haystack = `${sub.name} ${sub.description} ${sub.categoryName} ${sub.type} ${sub.location} ${sub.contactInfo} ${country?.name ?? ''}`.toLowerCase();
      return haystack.includes(q);
    }
    return true;
  });

  const sorted = [...filtered].sort((a, b) => {
    if (state.exploreSort === 'name') return a.name.localeCompare(b.name);
    if (state.exploreSort === 'oldest') {
      return a.createdAt > b.createdAt ? 1 : a.createdAt < b.createdAt ? -1 : 0;
    }
    return a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : 0;
  });

  const visibleCount = Math.max(12, state.exploreVisibleCount || 12);
  const visible = sorted.slice(0, visibleCount);
  const remaining = Math.max(0, sorted.length - visible.length);

  const typeTabs: Array<{ id: AppState['selectedType']; label: string; count: number }> = [
    { id: 'all', label: 'All Listings', count: publicLive.length },
    { id: 'website', label: 'Websites', count: publicLive.filter((s) => s.type === 'website').length },
    { id: 'app', label: 'Mobile Apps', count: publicLive.filter((s) => s.type === 'app').length },
    { id: 'business', label: 'Businesses', count: publicLive.filter((s) => s.type === 'business').length },
  ];

  return `
    <div class="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
      <div class="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <h1 class="text-3xl sm:text-4xl font-extrabold text-[#042454] tracking-tight">Explore Global Directory</h1>
          <p class="mt-2 text-sm sm:text-base text-slate-600">
            Browse all approved live websites, apps, and businesses across <span class="font-semibold text-[#042454] tabular-nums">${CATEGORIES.length}</span> individual categories and <span class="font-semibold text-[#042454] tabular-nums">195</span> countries.
          </p>
        </div>
        <button type="button" data-open-submit="website" class="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0854b8] hover:bg-[#063f8c] text-white text-sm font-bold whitespace-nowrap self-start md:self-auto">
          ${icon('plus-circle', 'w-4 h-4')}
          <span>Submit Listing</span>
        </button>
      </div>

      <!-- Filter Bar -->
      <div class="mt-6 bg-white rounded-xl border border-slate-200 shadow-sm p-4 sm:p-5 space-y-4">
        <div class="flex flex-wrap gap-1.5" role="tablist" aria-label="Filter by listing type">
          ${typeTabs
            .map(
              (tab) => `
            <button
              type="button"
              data-filter-type="${tab.id}"
              class="px-4 py-2 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap ${
                state.selectedType === tab.id
                  ? 'bg-[#0747a1] text-white'
                  : 'bg-slate-100 text-[#0f2544] hover:bg-slate-200'
              }"
            >
              ${tab.label} <span class="opacity-80 tabular-nums">(${tab.count})</span>
            </button>
          `
            )
            .join('')}
        </div>

        <div class="grid grid-cols-1 md:grid-cols-4 gap-3">
          <div>
            <label for="explore-search-input" class="block text-xs font-bold text-slate-700 mb-1">Keyword</label>
            <input
              id="explore-search-input"
              type="search"
              value="${escapeHtml(state.searchQuery)}"
              placeholder="Search websites, apps, businesses..."
              class="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:border-[#0b5fd6] focus:outline-none"
            />
          </div>
          <div>
            <label for="explore-category-select" class="block text-xs font-bold text-slate-700 mb-1">Individual Category (${CATEGORIES.length})</label>
            <select
              id="explore-category-select"
              class="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white focus:border-[#0b5fd6] focus:outline-none"
            >
              <option value="">All Categories</option>
              ${CATEGORIES.map(
                (c) => `<option value="${escapeHtml(c.id)}" ${state.selectedCategoryId === c.id ? 'selected' : ''}>${c.number}. ${escapeHtml(c.name)}</option>`
              ).join('')}
            </select>
          </div>
          <div>
            <label for="explore-country-select" class="block text-xs font-bold text-slate-700 mb-1">Country (195)</label>
            <select
              id="explore-country-select"
              class="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white focus:border-[#0b5fd6] focus:outline-none"
            >
              <option value="">All 195 Countries</option>
              ${COUNTRIES.map(
                (c) => `<option value="${escapeHtml(c.code)}" ${state.selectedCountryCode === c.code ? 'selected' : ''}>${c.flag} ${escapeHtml(c.name)}</option>`
              ).join('')}
            </select>
          </div>
          <div>
            <label for="explore-sort-select" class="block text-xs font-bold text-slate-700 mb-1">Sort By</label>
            <select
              id="explore-sort-select"
              class="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white focus:border-[#0b5fd6] focus:outline-none"
            >
              <option value="newest" ${state.exploreSort === 'newest' ? 'selected' : ''}>Newest First</option>
              <option value="oldest" ${state.exploreSort === 'oldest' ? 'selected' : ''}>Oldest First</option>
              <option value="name" ${state.exploreSort === 'name' ? 'selected' : ''}>Name (A–Z)</option>
            </select>
          </div>
        </div>

        <div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs text-slate-600">
          <span>
            ${
              !liveLoaded
                ? 'Loading approved live listings...'
                : `Showing <strong class="text-[#042454] tabular-nums">${visible.length}</strong> of <strong class="text-[#042454] tabular-nums">${sorted.length}</strong> approved live ${sorted.length === 1 ? 'listing' : 'listings'}`
            }
            ${state.selectedCategoryId ? `· Category: <strong>${escapeHtml(CATEGORY_BY_ID.get(state.selectedCategoryId)?.name ?? '')}</strong>` : ''}
            ${state.selectedCountryCode ? `· Country: <strong>${escapeHtml(COUNTRY_BY_CODE.get(state.selectedCountryCode)?.name ?? '')}</strong>` : ''}
          </span>
          ${
            state.searchQuery || state.selectedCategoryId || state.selectedCountryCode || state.selectedType !== 'all'
              ? `<button type="button" id="explore-clear-filters" class="font-bold text-[#0747a1] hover:underline">Reset filters</button>`
              : ''
          }
        </div>
      </div>

      <!-- Results -->
      ${
        visible.length > 0
          ? `
        <div class="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          ${visible
            .map((sub) => {
              const country = COUNTRY_BY_CODE.get(sub.countryCode);
              const typeColor =
                sub.type === 'website'
                  ? 'text-[#0747a1]'
                  : sub.type === 'app'
                  ? 'text-[#109446]'
                  : 'text-[#5e2b97]';
              const typeLabel =
                sub.type === 'website' ? 'Website' : sub.type === 'app' ? 'Mobile App' : 'Business';
              return `
                <article class="bg-white rounded-xl border border-slate-200 hover:border-[#0b5fd6] shadow-sm overflow-hidden flex flex-col transition-all hover:-translate-y-0.5">
                  <button type="button" data-open-live-listing="${escapeHtml(sub.id)}" class="text-left p-3 focus:outline-none">
                    ${renderLiveThumbHtml(sub, publicMediaCache, 'h-36')}
                  </button>
                  <div class="px-4 pb-4 flex flex-col flex-1">
                    <div class="text-xs font-semibold ${typeColor} flex items-center gap-1.5 flex-wrap">
                      <span>${typeLabel}</span>
                      <span class="text-slate-300" aria-hidden="true">·</span>
                      <span class="text-slate-600">${escapeHtml(sub.categoryName)}</span>
                    </div>
                    <h2 class="mt-1 text-base font-extrabold text-[#0f2544] leading-snug">
                      <button type="button" data-open-live-listing="${escapeHtml(sub.id)}" class="text-left hover:text-[#0747a1] transition-colors">
                        ${escapeHtml(sub.name)}
                      </button>
                    </h2>
                    <p class="mt-1 text-xs text-slate-600 leading-relaxed flex-1 line-clamp-3">${escapeHtml(sub.description)}</p>
                    <div class="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
                      <span class="text-slate-700 font-medium truncate">${country ? `${country.flag} ${escapeHtml(country.name)}` : ''}${sub.location ? ` · ${escapeHtml(sub.location)}` : ''}</span>
                      <button type="button" data-open-live-listing="${escapeHtml(sub.id)}" class="font-bold text-[#0747a1] hover:underline shrink-0">View details →</button>
                    </div>
                  </div>
                </article>
              `;
            })
            .join('')}
        </div>
        ${
          remaining > 0
            ? `
          <div class="mt-8 text-center">
            <button type="button" id="explore-load-more" class="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#0854b8] hover:bg-[#063f8c] text-white text-sm font-bold shadow-sm transition-colors">
              ${icon('arrow-right', 'w-4 h-4')}
              <span>Load More Listings (${remaining} remaining)</span>
            </button>
          </div>
        `
            : ''
        }
      `
          : `
        <div class="mt-8 bg-white rounded-xl border border-slate-200 p-10 text-center">
          <div class="w-12 h-12 rounded-full bg-[#e8f2fd] text-[#0747a1] mx-auto flex items-center justify-center mb-3">
            ${icon('search', 'w-6 h-6')}
          </div>
          <h2 class="text-lg font-extrabold text-[#042454]">
            ${!liveLoaded ? 'Loading live directory...' : 'No approved live listings match this filter yet'}
          </h2>
          <p class="mt-1.5 text-sm text-slate-600 max-w-md mx-auto">
            ${
              publicLive.length === 0 && liveLoaded
                ? 'Once a website, mobile app, or business passes owner review and is set to GO LIVE, it will appear here automatically.'
                : 'Try adjusting your keyword, category, country, or listing type filters, or submit a new listing for review.'
            }
          </p>
          <div class="mt-5 flex flex-wrap justify-center gap-3">
            ${
              state.searchQuery || state.selectedCategoryId || state.selectedCountryCode || state.selectedType !== 'all'
                ? `<button type="button" id="explore-clear-filters-empty" class="px-4 py-2 rounded-lg border border-slate-300 text-sm font-bold text-[#0f2544] hover:bg-slate-50">Clear Filters</button>`
                : ''
            }
            <button type="button" data-open-submit="${state.selectedType === 'all' ? 'website' : state.selectedType}" class="px-4 py-2 rounded-lg bg-[#0854b8] text-white text-sm font-bold hover:bg-[#063f8c]">Submit a Listing</button>
          </div>
        </div>
      `
      }
    </div>
  `;
}

function renderCategoriesDirectory(state: AppState): string {
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
  const q = state.categorySearch.trim().toLowerCase();

  const filtered = CATEGORIES.filter((cat) => {
    if (state.categoryLetter !== 'all' && !cat.name.toUpperCase().startsWith(state.categoryLetter)) {
      return false;
    }
    if (q) {
      return cat.name.toLowerCase().includes(q) || String(cat.number) === q;
    }
    return true;
  });

  return `
    <div class="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
      <div class="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <h1 class="text-3xl sm:text-4xl font-extrabold text-[#042454] tracking-tight">
            All Categories (<span class="tabular-nums">${CATEGORIES.length}</span>)
          </h1>
          <p class="mt-2 text-sm sm:text-base text-slate-600 max-w-2xl">
            Every category is individually numbered, named separately, and independently selectable — never combined or hidden inside a general group.
          </p>
        </div>
        <div class="w-full md:w-80">
          <label for="category-search-input" class="sr-only">Search categories</label>
          <input
            id="category-search-input"
            type="search"
            value="${escapeHtml(state.categorySearch)}"
            placeholder="Search category name or number..."
            class="w-full px-4 py-2.5 rounded-lg border border-slate-300 bg-white text-sm focus:border-[#0b5fd6] focus:outline-none"
          />
        </div>
      </div>

      <!-- Alphabetical Browser -->
      <div class="mt-5 flex flex-wrap items-center gap-1.5" aria-label="Filter categories alphabetically">
        <button
          type="button"
          data-cat-letter="all"
          class="px-3 py-1.5 rounded-md text-xs font-bold transition-colors ${
            state.categoryLetter === 'all' ? 'bg-[#0747a1] text-white' : 'bg-white border border-slate-200 text-[#0f2544] hover:bg-slate-50'
          }"
        >
          All
        </button>
        ${letters
          .map(
            (letter) => `
          <button
            type="button"
            data-cat-letter="${letter}"
            class="w-8 h-8 rounded-md text-xs font-bold transition-colors ${
              state.categoryLetter === letter
                ? 'bg-[#0747a1] text-white'
                : 'bg-white border border-slate-200 text-[#0f2544] hover:bg-slate-50'
            }"
          >
            ${letter}
          </button>
        `
          )
          .join('')}
      </div>

      <div class="mt-4 text-xs text-slate-600">
        Displaying <strong class="text-[#042454] tabular-nums">${filtered.length}</strong> of ${CATEGORIES.length} individual categories
      </div>

      <div class="mt-4 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
        ${filtered
          .map(
            (cat: Category) => `
          <button
            type="button"
            data-category-select="${escapeHtml(cat.id)}"
            class="group bg-white border border-slate-200 hover:border-[#0b5fd6] rounded-xl p-3.5 text-left flex items-center gap-3 transition-all hover:shadow-sm hover:-translate-y-0.5"
          >
            <div class="w-10 h-10 rounded-lg flex items-center justify-center shrink-0 transition-transform group-hover:scale-105" style="background:${cat.bgTint};color:${cat.color};">
              ${icon(cat.icon, 'w-5 h-5', 2.2)}
            </div>
            <div class="min-w-0 flex-1">
              <div class="text-[11px] font-bold text-slate-500 tabular-nums">No. ${cat.number}</div>
              <div class="text-sm font-bold text-[#0f2544] leading-snug truncate">${escapeHtml(cat.name)}</div>
            </div>
          </button>
        `
          )
          .join('')}
      </div>

      ${
        filtered.length === 0
          ? `<div class="mt-6 bg-white rounded-xl border border-slate-200 p-8 text-center text-sm text-slate-600">No categories match your current filter. <button type="button" data-cat-letter="all" class="font-bold text-[#0747a1] hover:underline ml-1">Show all ${CATEGORIES.length} categories</button></div>`
          : ''
      }
    </div>
  `;
}

function renderCountriesDirectory(state: AppState): string {
  const q = state.countrySearch.trim().toLowerCase();
  const filtered = COUNTRIES.filter((c) => {
    if (state.countryRegion !== 'all' && c.region !== state.countryRegion) return false;
    if (q) return c.name.toLowerCase().includes(q) || c.code.toLowerCase() === q;
    return true;
  });

  const regions: Array<'all' | WorldRegion> = ['all', ...WORLD_REGIONS];

  return `
    <div class="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
      <div class="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <h1 class="text-3xl sm:text-4xl font-extrabold text-[#042454] tracking-tight">
            Global Countries Directory (<span class="tabular-nums">${COUNTRIES.length}</span>)
          </h1>
          <p class="mt-2 text-sm sm:text-base text-slate-600 max-w-2xl">
            Every sovereign country across Africa, the Americas, Asia, Europe, and Oceania is individually selectable for exploring websites, apps, and businesses.
          </p>
        </div>
        <div class="w-full md:w-80">
          <label for="country-search-input" class="sr-only">Search countries</label>
          <input
            id="country-search-input"
            type="search"
            value="${escapeHtml(state.countrySearch)}"
            placeholder="Search any of the 195 countries..."
            class="w-full px-4 py-2.5 rounded-lg border border-slate-300 bg-white text-sm focus:border-[#0b5fd6] focus:outline-none"
          />
        </div>
      </div>

      <div class="mt-5 flex flex-wrap gap-2" role="tablist" aria-label="Filter countries by world region">
        ${regions
          .map((region) => {
            const count =
              region === 'all'
                ? COUNTRIES.length
                : COUNTRIES.filter((c) => c.region === region).length;
            return `
              <button
                type="button"
                data-country-region="${region}"
                class="px-3.5 py-2 rounded-lg text-xs sm:text-sm font-bold transition-colors whitespace-nowrap ${
                  state.countryRegion === region
                    ? 'bg-[#0747a1] text-white'
                    : 'bg-white border border-slate-200 text-[#0f2544] hover:bg-slate-50'
                }"
              >
                ${region === 'all' ? 'All Regions' : region} <span class="opacity-80 tabular-nums">(${count})</span>
              </button>
            `;
          })
          .join('')}
      </div>

      <div class="mt-4 text-xs text-slate-600">
        Showing <strong class="text-[#042454] tabular-nums">${filtered.length}</strong> of ${COUNTRIES.length} countries
      </div>

      <div class="mt-4 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
        ${filtered
          .map(
            (country: Country) => `
          <button
            type="button"
            data-country-select="${escapeHtml(country.code)}"
            class="group bg-white border border-slate-200 hover:border-[#0b5fd6] rounded-xl px-3.5 py-3 text-left flex items-center gap-3 transition-all hover:shadow-sm hover:-translate-y-0.5"
          >
            <span class="text-2xl leading-none shrink-0" aria-hidden="true">${country.flag}</span>
            <div class="min-w-0">
              <div class="text-sm font-bold text-[#0f2544] truncate">${escapeHtml(country.name)}</div>
              <div class="text-xs text-slate-500">${country.region}</div>
            </div>
          </button>
        `
          )
          .join('')}
      </div>
    </div>
  `;
}

function renderSubmitPage(
  state: AppState,
  currentUser: User | null,
  controls?: PlatformControls
): string {
  const activeType = state.submitType;
  const accent =
    activeType === 'website' ? '#0747a1' : activeType === 'app' ? '#109446' : '#5e2b97';
  const typeTitle =
    activeType === 'website'
      ? 'Submit a Website'
      : activeType === 'app'
      ? 'Submit a Mobile Application'
      : 'Submit a Business';
  const typeDesc =
    activeType === 'website'
      ? 'Share your official website URL, choose its individual category and country, and optionally upload a logo or cover photo.'
      : activeType === 'app'
      ? 'Share your Android, iOS, or Web app download link, platform, category, country, and description.'
      : 'List your local or international business with trade category, country, city/service area, and contact info — an external website URL is optional.';
  const isOpen =
    activeType === 'website'
      ? controls?.websiteOpen !== false
      : activeType === 'app'
      ? controls?.appOpen !== false
      : controls?.businessOpen !== false;
  const closedReason =
    activeType === 'website'
      ? controls?.websiteReason || ''
      : activeType === 'app'
      ? controls?.appReason || ''
      : controls?.businessReason || '';

  const isVerified = Boolean(currentUser?.emailVerified);

  const tabItems: Array<{ id: ListingType; label: string; iconName: string; bg: string; open: boolean }> = [
    { id: 'website', label: '1. Website', iconName: 'globe', bg: 'bg-[#0747a1] border-[#0747a1]', open: controls?.websiteOpen !== false },
    { id: 'app', label: '2. Mobile App', iconName: 'smartphone', bg: 'bg-[#109446] border-[#109446]', open: controls?.appOpen !== false },
    { id: 'business', label: '3. Business', iconName: 'store', bg: 'bg-[#5e2b97] border-[#5e2b97]', open: controls?.businessOpen !== false },
  ];

  return `
    <div class="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
      <div class="pb-6 border-b border-slate-200">
        <h1 class="text-3xl sm:text-4xl font-extrabold text-[#042454] tracking-tight">Submit to LINK MY WORLD</h1>
        <p class="mt-2 text-sm sm:text-base text-slate-600">
          Choose the exact submission type below. Websites, mobile applications, and businesses are kept strictly separate and processed through your private Member Dashboard.
        </p>
      </div>

      <!-- Review Workflow Notice -->
      <div class="mt-6 rounded-xl bg-[#e8f2fd] border border-[#b9d2f2] p-4 flex items-start gap-3">
        <span class="text-[#0747a1] shrink-0 mt-0.5">${icon('shield-check', 'w-5 h-5')}</span>
        <div class="text-sm text-[#0f2544] leading-relaxed">
          <strong>Quality Review Process:</strong> Every real submission is saved to your private Member Dashboard as <strong>Pending</strong> and reviewed by the platform owner before going live on the public directory. Nothing publishes automatically.
        </div>
      </div>

      <!-- Three Separate Submission Type Tabs -->
      <div class="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-2.5" role="tablist" aria-label="Listing submission type">
        ${tabItems
          .map(
            (tab) => `
          <button
            type="button"
            data-submit-tab="${tab.id}"
            class="px-4 py-3 rounded-xl border text-sm font-bold flex items-center justify-center gap-2 transition-colors ${
              activeType === tab.id
                ? `${tab.bg} text-white shadow-sm`
                : 'bg-white border-slate-200 text-[#0f2544] hover:bg-slate-50'
            }"
          >
            ${icon(tab.iconName, 'w-4 h-4')}
            <span>${tab.label}</span>
            ${
              !tab.open
                ? `<span class="ml-1 px-1.5 py-0.5 rounded text-[10px] font-extrabold uppercase ${activeType === tab.id ? 'bg-white/25 text-white' : 'bg-red-100 text-red-700'}">Closed</span>`
                : ''
            }
          </button>
        `
          )
          .join('')}
      </div>

      <div class="mt-6 bg-white rounded-xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6">
        <div class="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div>
            <div class="flex flex-wrap items-center gap-2.5">
              <h2 class="text-2xl font-extrabold text-[#042454]">${typeTitle}</h2>
              <span class="px-2.5 py-0.5 rounded-full text-xs font-extrabold ${isOpen ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'}">
                ${isOpen ? 'Open for Submissions' : 'Temporarily Closed'}
              </span>
            </div>
            <p class="mt-2 text-sm text-slate-600 leading-relaxed max-w-2xl">
              ${isOpen ? escapeHtml(typeDesc) : escapeHtml(closedReason || 'New submissions of this type are temporarily paused by the platform owner. Existing approved listings remain live.')}
            </p>
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-slate-700">
          <div class="rounded-lg bg-[#f4f7fb] border border-slate-200 p-3">
            <div class="font-extrabold text-[#042454] mb-1">1. Verified Account</div>
            <p>Sign in with a verified email address inside your private Member Dashboard.</p>
          </div>
          <div class="rounded-lg bg-[#f4f7fb] border border-slate-200 p-3">
            <div class="font-extrabold text-[#042454] mb-1">2. Complete Form</div>
            <p>Pick one of ${CATEGORIES.length} individual categories and one of 195 countries.</p>
          </div>
          <div class="rounded-lg bg-[#f4f7fb] border border-slate-200 p-3">
            <div class="font-extrabold text-[#042454] mb-1">3. Track &amp; Go Live</div>
            <p>Follow live waiting timers and approval stages until the owner clicks GO LIVE.</p>
          </div>
        </div>

        <div class="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-3">
          ${
            currentUser && isVerified
              ? isOpen
                ? `
              <button
                type="button"
                data-submit-go-dashboard="${activeType}"
                class="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg text-white text-sm font-bold transition-opacity hover:opacity-90 shadow-sm"
                style="background:${accent};"
              >
                ${icon('arrow-right', 'w-4 h-4')}
                <span>Open ${activeType === 'website' ? 'Post Website' : activeType === 'app' ? 'Post App' : 'Post Business'} Form</span>
              </button>
            `
                : `
              <button type="button" disabled class="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-slate-400 text-white text-sm font-bold cursor-not-allowed">
                <span>Submissions Temporarily Closed</span>
              </button>
            `
              : currentUser && !isVerified
              ? `
            <div class="w-full space-y-3">
              <div class="rounded-lg bg-amber-50 border border-amber-200 p-3.5 text-sm text-amber-900">
                Please confirm your email address using the confirmation link sent to your inbox before submitting listings.
              </div>
              <button type="button" data-nav="dashboard" class="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#0854b8] hover:bg-[#063f8c] text-white text-sm font-bold">
                ${icon('mail', 'w-4 h-4')}
                <span>Check Email Verification Status</span>
              </button>
            </div>
          `
              : `
            <button
              type="button"
              data-submit-auth="signup"
              class="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-[#109446] hover:bg-[#0c7a39] text-white text-sm font-bold shadow-sm transition-colors"
            >
              ${icon('plus-circle', 'w-4 h-4')}
              <span>Create Account to Submit</span>
            </button>
            <button
              type="button"
              data-submit-auth="signin"
              class="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-[#0854b8] hover:bg-[#063f8c] text-white text-sm font-bold shadow-sm transition-colors"
            >
              ${icon('user', 'w-4 h-4')}
              <span>Sign In to My Dashboard</span>
            </button>
          `
          }
          <a href="#explore" data-nav="explore" class="ml-auto text-sm font-bold text-[#0747a1] hover:underline">
            Browse Live Directory →
          </a>
        </div>
      </div>
    </div>
  `;
}

function renderLegalSectionsPage(title: string, subtitle: string, sections: Array<{ heading: string; body: string[] }>): string {
  return `
    <div class="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
      <div class="pb-6 border-b border-slate-200">
        <h1 class="text-3xl sm:text-4xl font-extrabold text-[#042454] tracking-tight">${escapeHtml(title)}</h1>
        <p class="mt-2 text-sm sm:text-base text-slate-600">${escapeHtml(subtitle)}</p>
      </div>
      <div class="mt-6 bg-white rounded-xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6">
        ${sections
          .map(
            (sec) => `
          <section>
            <h2 class="text-lg font-extrabold text-[#0747a1]">${escapeHtml(sec.heading)}</h2>
            ${sec.body
              .map((p) => `<p class="mt-2 text-sm sm:text-[15px] text-slate-700 leading-relaxed">${escapeHtml(p)}</p>`)
              .join('')}
          </section>
        `
          )
          .join('')}
      </div>
    </div>
  `;
}

function renderAboutPage(): string {
  return `
    <div class="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
      <div class="pb-6 border-b border-slate-200">
        <h1 class="text-3xl sm:text-4xl font-extrabold text-[#042454] tracking-tight">About LINK MY WORLD</h1>
        <p class="mt-2 text-base font-semibold text-[#0747a1]">Connect • Discover • Grow</p>
      </div>
      <div class="mt-6 bg-white rounded-xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-5 text-slate-700 text-sm sm:text-[15px] leading-relaxed">
        <p>
          <strong>LINK MY WORLD</strong> is an international platform created to bring websites, mobile applications, and businesses from around the world into one clean, structured, and accessible global directory.
        </p>
        <p>
          Our design focuses on clarity and fair global reach: every sovereign country (all <strong>195 countries</strong>) has its own selectable destination, and every industry, profession, trade, or online service has its own <strong>individually numbered category</strong> rather than being merged into vague groups.
        </p>
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3">
          <div class="rounded-xl bg-[#f4f7fb] border border-slate-200 p-4">
            <div class="text-2xl font-extrabold text-[#0747a1] tabular-nums">195</div>
            <div class="text-sm font-bold text-[#0f2544] mt-0.5">Countries Supported</div>
            <p class="text-xs text-slate-600 mt-1">Individually searchable with flags and regional filtering.</p>
          </div>
          <div class="rounded-xl bg-[#f4f7fb] border border-slate-200 p-4">
            <div class="text-2xl font-extrabold text-[#109446] tabular-nums">${CATEGORIES.length}</div>
            <div class="text-sm font-bold text-[#0f2544] mt-0.5">Separate Categories</div>
            <p class="text-xs text-slate-600 mt-1">Unmerged, numbered, and independently filterable.</p>
          </div>
          <div class="rounded-xl bg-[#f4f7fb] border border-slate-200 p-4">
            <div class="text-2xl font-extrabold text-[#5e2b97] tabular-nums">3</div>
            <div class="text-sm font-bold text-[#0f2544] mt-0.5">Listing Types</div>
            <p class="text-xs text-slate-600 mt-1">Websites, Mobile Apps, and Businesses kept separate.</p>
          </div>
        </div>
        <p>
          Create a free verified member account to submit websites, mobile applications, or businesses through your private dashboard. Every submission goes through owner review before appearing publicly.
        </p>
      </div>
    </div>
  `;
}

function renderContactPage(): string {
  return `
    <div class="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
      <div class="pb-6 border-b border-slate-200">
        <h1 class="text-3xl sm:text-4xl font-extrabold text-[#042454] tracking-tight">Contact Us</h1>
        <p class="mt-2 text-sm sm:text-base text-slate-600">
          Questions about LINK MY WORLD, listings, categories, country coverage, or privacy? Send us a message directly below.
        </p>
      </div>

      <div class="mt-6 rounded-xl bg-[#e8f2fd] border border-[#b9d2f2] p-4 flex items-start gap-3 text-sm text-[#0f2544]">
        <span class="text-[#0747a1] shrink-0 mt-0.5">${icon('shield-check', 'w-5 h-5')}</span>
        <span>Your message is delivered securely to our private owner support inbox. For instant guidance, you can also open the Live AI Customer Care assistant in the bottom-right corner.</span>
      </div>

      <form id="contact-form" class="mt-6 bg-white rounded-xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-5" novalidate>
        <div class="hidden" aria-hidden="true">
          <label for="contact-website-hp">Leave blank</label>
          <input id="contact-website-hp" name="website" type="text" tabindex="-1" autocomplete="off" />
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label for="contact-name" class="block text-sm font-bold text-[#0f2544] mb-1.5">Full Name <span class="text-red-600">*</span></label>
            <input id="contact-name" name="name" type="text" required maxlength="100" placeholder="Your name" class="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:border-[#0b5fd6] focus:outline-none" />
          </div>
          <div>
            <label for="contact-email" class="block text-sm font-bold text-[#0f2544] mb-1.5">Email Address <span class="text-red-600">*</span></label>
            <input id="contact-email" name="email" type="email" required maxlength="200" placeholder="you@example.com" class="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:border-[#0b5fd6] focus:outline-none" />
          </div>
        </div>
        <div>
          <label for="contact-subject" class="block text-sm font-bold text-[#0f2544] mb-1.5">Topic</label>
          <select id="contact-subject" name="topic" class="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white focus:border-[#0b5fd6] focus:outline-none">
            <option value="general">General Inquiry</option>
            <option value="submission">Submission &amp; Approval Help</option>
            <option value="technical">Technical Issue</option>
            <option value="privacy">Privacy &amp; Data Deletion</option>
            <option value="partnership">Partnership / Advertising</option>
            <option value="other">Other</option>
          </select>
        </div>
        <div>
          <label for="contact-message" class="block text-sm font-bold text-[#0f2544] mb-1.5">Message <span class="text-red-600">*</span></label>
          <textarea id="contact-message" name="message" rows="5" required maxlength="2000" placeholder="How can we help?" class="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:border-[#0b5fd6] focus:outline-none"></textarea>
        </div>
        <div id="contact-form-feedback" class="hidden rounded-lg p-3.5 text-sm font-medium" role="status" aria-live="polite"></div>
        <button id="contact-submit-btn" type="submit" class="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#0854b8] hover:bg-[#063f8c] text-white text-sm font-bold transition-colors disabled:opacity-60">
          ${icon('mail', 'w-4 h-4')}
          <span>Send Message</span>
        </button>
      </form>
    </div>
  `;
}

function renderFaqPage(): string {
  return `
    <div class="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
      <div class="pb-6 border-b border-slate-200">
        <h1 class="text-3xl sm:text-4xl font-extrabold text-[#042454] tracking-tight">Frequently Asked Questions</h1>
        <p class="mt-2 text-sm sm:text-base text-slate-600">Clear answers about how LINK MY WORLD works for visitors and future listing owners.</p>
      </div>
      <div class="mt-6 space-y-3">
        ${FAQ_ITEMS.map(
          (item, i) => `
          <details class="group bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden" ${i === 0 ? 'open' : ''}>
            <summary class="cursor-pointer list-none px-5 py-4 flex items-center justify-between gap-4 font-bold text-sm sm:text-base text-[#042454] hover:bg-slate-50">
              <span>${escapeHtml(item.q)}</span>
              <span class="text-[#0747a1] shrink-0 transition-transform group-open:rotate-180">${icon('chevron-down', 'w-5 h-5')}</span>
            </summary>
            <div class="px-5 pb-4 text-sm text-slate-700 leading-relaxed border-t border-slate-100 pt-3">
              ${escapeHtml(item.a)}
            </div>
          </details>
        `
        ).join('')}
      </div>
    </div>
  `;
}

function renderFooter(state: AppState): string {
  const t = TRANSLATIONS[state.language];
  const links: Array<{ route: AppState['route']; label: string }> = [
    { route: 'privacy', label: t.footerPrivacy },
    { route: 'terms', label: t.footerTerms },
    { route: 'about', label: t.footerAbout },
    { route: 'contact', label: t.footerContact },
    { route: 'help', label: t.footerHelp },
    { route: 'faq', label: t.footerFaq },
  ];

  return `
    <footer class="bg-[#042454] text-white mt-auto">
      <div class="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pt-7 pb-6">
        <div class="flex flex-col xl:flex-row xl:items-center justify-between gap-6">
          <div class="shrink-0">
            ${renderBrandLockup(true)}
          </div>

          <nav class="flex flex-wrap items-center justify-start xl:justify-center gap-x-3 gap-y-2 text-sm text-blue-100" aria-label="Footer navigation">
            ${links
              .map(
                (l, i) => `
              ${i > 0 ? '<span class="text-blue-400/60" aria-hidden="true">|</span>' : ''}
              <a href="#${l.route}" data-nav="${l.route}" class="hover:text-[#f8c91c] transition-colors whitespace-nowrap">${escapeHtml(l.label)}</a>
            `
              )
              .join('')}
          </nav>

          <div class="flex flex-wrap items-center gap-4 xl:justify-end">
            <div class="flex items-center gap-2">
              <span class="text-xs sm:text-sm font-semibold text-blue-100 whitespace-nowrap">${escapeHtml(t.followUs)}</span>
              <a href="https://facebook.com" target="_blank" rel="noopener noreferrer" aria-label="Facebook" class="w-8 h-8 rounded-full bg-[#1877f2] hover:opacity-90 flex items-center justify-center transition-opacity">${socialIcon('facebook')}</a>
              <a href="https://youtube.com" target="_blank" rel="noopener noreferrer" aria-label="YouTube" class="w-8 h-8 rounded-full bg-[#ff0000] hover:opacity-90 flex items-center justify-center transition-opacity">${socialIcon('youtube')}</a>
              <a href="https://instagram.com" target="_blank" rel="noopener noreferrer" aria-label="Instagram" class="w-8 h-8 rounded-full bg-gradient-to-tr from-[#f58529] via-[#dd2a7b] to-[#8134af] hover:opacity-90 flex items-center justify-center transition-opacity">${socialIcon('instagram')}</a>
              <a href="https://x.com" target="_blank" rel="noopener noreferrer" aria-label="X" class="w-8 h-8 rounded-full bg-[#111111] border border-white/25 hover:opacity-90 flex items-center justify-center transition-opacity">${socialIcon('x')}</a>
              <a href="https://linkedin.com" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn" class="w-8 h-8 rounded-full bg-[#0a66c2] hover:opacity-90 flex items-center justify-center transition-opacity">${socialIcon('linkedin')}</a>
            </div>

            <div class="relative">
              <label for="footer-language-select" class="sr-only">Select language</label>
              <select
                id="footer-language-select"
                class="appearance-none bg-white text-[#042454] font-bold text-xs sm:text-sm pl-8 pr-8 py-2 rounded-lg border border-white/20 cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#f8c91c]"
              >
                ${LANGUAGE_OPTIONS.map(
                  (opt) => `<option value="${opt.code}" ${state.language === opt.code ? 'selected' : ''}>${escapeHtml(opt.label)}</option>`
                ).join('')}
              </select>
              <span class="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[#042454]">
                ${icon('globe', 'w-4 h-4', 2.2)}
              </span>
              <span class="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-[#042454]">
                ${icon('chevron-down', 'w-4 h-4', 2.4)}
              </span>
            </div>
          </div>
        </div>

        <div class="mt-6 pt-4 border-t border-white/10 flex flex-col lg:flex-row items-center justify-between gap-3">
          <div class="hidden lg:block w-52"></div>
          <div class="flex items-center gap-3 w-full lg:w-auto justify-center">
            <span class="h-[2px] w-10 sm:w-28 bg-[#f8c91c] rounded-full shrink-0" aria-hidden="true"></span>
            <p class="font-display-brand italic font-bold text-sm sm:text-base text-[#f8c91c] text-center whitespace-nowrap">
              ${escapeHtml(t.footerSlogan)}
            </p>
            <span class="h-[2px] w-10 sm:w-28 bg-[#f8c91c] rounded-full shrink-0" aria-hidden="true"></span>
          </div>
          <div class="text-xs text-blue-200 whitespace-nowrap">${escapeHtml(t.copyright)}</div>
        </div>
      </div>
    </footer>
  `;
}

function renderModals(
  state: AppState,
  publicLive: MemberSubmission[],
  publicMediaCache: Map<string, string>
): string {
  const parts: string[] = [];

  if (state.authModal) {
    const isSignIn = state.authModal === 'signin';
    parts.push(`
      <div class="fixed inset-0 z-50 bg-[#042454]/65 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="auth-modal-title" data-close-modal="true">
        <div class="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden" onclick="event.stopPropagation()">
          <div class="${isSignIn ? 'bg-[#0854b8]' : 'bg-[#109446]'} text-white px-6 py-4 flex items-center justify-between">
            <h2 id="auth-modal-title" class="text-lg font-extrabold flex items-center gap-2">
              ${icon(isSignIn ? 'user' : 'plus-circle', 'w-5 h-5')}
              <span>${isSignIn ? 'Sign In' : 'Create Account'}</span>
            </h2>
            <button type="button" data-close-modal="true" aria-label="Close dialog" class="w-8 h-8 rounded-full hover:bg-white/20 flex items-center justify-center">
              ${icon('x', 'w-5 h-5')}
            </button>
          </div>
          <div class="p-6 text-center space-y-4">
            <img src="${LOGO_SRC}" alt="LINK MY WORLD" class="h-16 w-auto mx-auto object-contain" />
            <p class="text-sm text-slate-700 leading-relaxed">
              Sign in or create a free member account to access your private Member Dashboard, submit websites, mobile apps, or businesses, and track owner approval live.
            </p>
            <div class="flex flex-col sm:flex-row gap-2.5 pt-2">
              <button type="button" data-close-modal="true" class="flex-1 px-4 py-2.5 rounded-lg border border-slate-300 text-sm font-bold text-[#0f2544] hover:bg-slate-50">
                Close
              </button>
              <button type="button" data-submit-auth="${isSignIn ? 'signin' : 'signup'}" class="flex-1 px-4 py-2.5 rounded-lg text-white text-sm font-bold ${isSignIn ? 'bg-[#0854b8]' : 'bg-[#109446]'}">
                ${isSignIn ? 'Go to Sign In' : 'Go to Registration'}
              </button>
            </div>
          </div>
        </div>
      </div>
    `);
  }

  if (state.selectedLiveListingId) {
    const sub = publicLive.find((s) => s.id === state.selectedLiveListingId);
    if (sub) {
      const country = COUNTRY_BY_CODE.get(sub.countryCode);
      const badgeColor =
        sub.type === 'website' ? '#0747a1' : sub.type === 'app' ? '#109446' : '#5e2b97';
      const typeLabel =
        sub.type === 'website' ? 'Website' : sub.type === 'app' ? 'Mobile App' : 'Business';
      const platformLabel = formatPlatformLabel(sub.platform);
      const hasValidUrl = Boolean(sub.url) && isValidHttpUrl(sub.url);
      const publishedDate = formatListingDate(sub.createdAt);

      parts.push(`
        <div class="fixed inset-0 z-50 bg-[#042454]/70 flex items-center justify-center p-4 overflow-y-auto" role="dialog" aria-modal="true" aria-labelledby="live-listing-modal-title" data-close-modal="true">
          <div class="bg-white rounded-2xl shadow-2xl max-w-xl w-full overflow-hidden my-auto" onclick="event.stopPropagation()">
            <div class="px-6 py-4 text-white flex items-center justify-between gap-3" style="background:${badgeColor};">
              <div class="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider">
                ${icon(sub.type === 'app' ? 'smartphone' : sub.type === 'business' ? 'store' : 'globe', 'w-4 h-4')}
                <span>Approved Live ${typeLabel}</span>
              </div>
              <button type="button" data-close-modal="true" aria-label="Close listing details" class="w-8 h-8 rounded-full hover:bg-white/20 flex items-center justify-center shrink-0">
                ${icon('x', 'w-5 h-5')}
              </button>
            </div>
            <div class="p-5 sm:p-6 space-y-4 max-h-[82vh] overflow-y-auto">
              ${renderLiveThumbHtml(sub, publicMediaCache, 'h-48')}
              <div>
                <h2 id="live-listing-modal-title" class="text-2xl font-extrabold text-[#042454] leading-tight">${escapeHtml(sub.name)}</h2>
                <div class="mt-2 flex flex-wrap items-center gap-2 text-xs sm:text-sm">
                  <button type="button" data-category-select="${escapeHtml(sub.categoryId)}" class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#e8f2fd] text-[#0747a1] font-bold hover:bg-[#d7e8fb]">
                    ${escapeHtml(sub.categoryName)}
                  </button>
                  ${
                    country
                      ? `<button type="button" data-country-select="${escapeHtml(country.code)}" class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 text-[#0f2544] font-semibold hover:bg-slate-200">${country.flag} ${escapeHtml(country.name)}</button>`
                      : ''
                  }
                  ${
                    platformLabel
                      ? `<span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 font-semibold">${escapeHtml(platformLabel)}</span>`
                      : ''
                  }
                  ${
                    publishedDate
                      ? `<span class="text-xs text-slate-500">Published ${escapeHtml(publishedDate)}</span>`
                      : ''
                  }
                </div>
              </div>

              <div class="rounded-xl bg-[#f4f7fb] border border-slate-200 p-4">
                <div class="text-xs font-extrabold uppercase tracking-wide text-slate-500 mb-1">Description</div>
                <p class="text-sm text-slate-800 leading-relaxed whitespace-pre-line">${escapeHtml(sub.description)}</p>
              </div>

              ${
                sub.location || sub.contactInfo || hasValidUrl
                  ? `
                <div class="grid grid-cols-1 ${sub.location && sub.contactInfo ? 'sm:grid-cols-2' : ''} gap-3 text-sm">
                  ${
                    sub.location
                      ? `
                    <div class="rounded-lg border border-slate-200 p-3">
                      <div class="text-[11px] font-bold uppercase text-slate-500">Location / City</div>
                      <div class="mt-0.5 font-semibold text-[#0f2544]">${escapeHtml(sub.location)}</div>
                    </div>
                  `
                      : ''
                  }
                  ${
                    sub.contactInfo
                      ? `
                    <div class="rounded-lg border border-slate-200 p-3">
                      <div class="text-[11px] font-bold uppercase text-slate-500">Contact Information</div>
                      <div class="mt-0.5 font-semibold text-[#0f2544] break-words">${escapeHtml(sub.contactInfo)}</div>
                    </div>
                  `
                      : ''
                  }
                </div>
                ${
                  hasValidUrl
                    ? `
                  <div class="rounded-lg border border-slate-200 p-3 text-xs text-slate-600 break-all">
                    <span class="font-bold text-slate-700">Official link:</span> ${escapeHtml(sub.url)}
                  </div>
                `
                    : ''
                }
              `
                  : `
                <div class="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
                  No external website URL was provided for this listing.
                </div>
              `
              }

              <div class="flex flex-wrap items-center gap-2.5 pt-2 border-t border-slate-100">
                ${
                  hasValidUrl
                    ? `
                  <a href="${escapeHtml(sub.url)}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg text-white text-sm font-bold shadow-sm hover:opacity-90 transition-opacity" style="background:${badgeColor};">
                    ${icon('external-link', 'w-4 h-4')}
                    <span>${sub.type === 'app' ? 'Open App Link' : 'Visit External Website'}</span>
                  </a>
                `
                    : ''
                }
                <button type="button" data-copy-listing-link="${escapeHtml(sub.id)}" class="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-slate-300 text-sm font-bold text-[#0f2544] hover:bg-slate-50">
                  ${icon('share', 'w-4 h-4')}
                  <span>Copy Link</span>
                </button>
                <button type="button" data-close-modal="true" class="ml-auto px-4 py-2.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-sm font-bold text-[#0f2544]">
                  Close
                </button>
              </div>
              <div id="copy-listing-feedback" class="hidden text-xs font-bold text-emerald-700 text-right"></div>
            </div>
          </div>
        </div>
      `);
    }
  }

  return parts.join('');
}

function renderLiveMiniCard(sub: MemberSubmission, publicMediaCache: Map<string, string>): string {
  const country = COUNTRY_BY_CODE.get(sub.countryCode);
  return `
    <button
      type="button"
      data-open-live-listing="${escapeHtml(sub.id)}"
      class="group text-left bg-white border border-slate-200 hover:border-[#0b5fd6] rounded-xl p-1.5 transition-all duration-150 hover:shadow-md flex flex-col h-full w-full"
    >
      ${renderLiveThumbHtml(sub, publicMediaCache, 'h-[82px]')}
      <div class="pt-2 px-0.5 pb-1 flex flex-col flex-1 w-full">
        <div class="text-xs font-extrabold text-[#0f2544] leading-snug line-clamp-1">${escapeHtml(sub.name)}</div>
        <div class="text-[11px] font-medium text-slate-600 leading-tight mt-0.5 line-clamp-1">${escapeHtml(sub.categoryName)}</div>
        <div class="mt-auto pt-1.5 text-[10px] font-semibold text-slate-500 truncate">${country ? `${country.flag} ${escapeHtml(country.name)}` : ''}</div>
        <div class="mt-1 text-[10px] font-bold text-[#109446] flex items-center justify-between gap-1">
          <span>Live Listing</span>
          <span class="text-[#0747a1] group-hover:underline">Details →</span>
        </div>
      </div>
    </button>
  `;
}

function renderThreeContentSectionsLive(
  state: AppState,
  publicLive: MemberSubmission[],
  publicMediaCache: Map<string, string>,
  liveLoaded: boolean
): string {
  const t = TRANSLATIONS[state.language];
  const liveWebsites = publicLive.filter((s) => s.type === 'website');
  const liveApps = publicLive.filter((s) => s.type === 'app');
  const liveBusinesses = publicLive.filter((s) => s.type === 'business');

  const sections: Array<{
    type: ListingType;
    title: string;
    emptyTitle: string;
    headerBg: string;
    borderClass: string;
    iconName: string;
    iconColor: string;
    liveItems: MemberSubmission[];
  }> = [
    {
      type: 'website',
      title: t.popularWebsites,
      emptyTitle: 'No live websites published yet',
      headerBg: 'bg-[#0747a1]',
      borderClass: 'border-[#b9d2f2]',
      iconName: 'star',
      iconColor: 'text-[#f8c91c]',
      liveItems: liveWebsites,
    },
    {
      type: 'app',
      title: t.topApps,
      emptyTitle: 'No live mobile apps published yet',
      headerBg: 'bg-[#109446]',
      borderClass: 'border-[#b9e2c9]',
      iconName: 'grid',
      iconColor: 'text-white',
      liveItems: liveApps,
    },
    {
      type: 'business',
      title: t.featuredBusinesses,
      emptyTitle: 'No live businesses published yet',
      headerBg: 'bg-[#5e2b97]',
      borderClass: 'border-[#d3c0ea]',
      iconName: 'store',
      iconColor: 'text-white',
      liveItems: liveBusinesses,
    },
  ];

  return `
    <section class="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 pt-5 pb-4" aria-label="Featured directory sections">
      <div class="grid grid-cols-1 xl:grid-cols-3 gap-4">
        ${sections
          .map((sec) => {
            const visibleLimit = Math.max(8, state.homeVisibleCount?.[sec.type] || 8);
            const visible = sec.liveItems.slice(0, visibleLimit);
            const remaining = Math.max(0, sec.liveItems.length - visible.length);
            return `
              <div class="bg-white rounded-xl border ${sec.borderClass} shadow-sm overflow-hidden flex flex-col">
                <div class="${sec.headerBg} text-white px-4 py-2.5 flex items-center justify-between gap-2">
                  <h2 class="text-sm sm:text-base font-extrabold inline-flex items-center gap-2 tracking-tight">
                    <span class="${sec.iconColor}">${icon(sec.iconName, 'w-5 h-5', 2.2)}</span>
                    <span>${escapeHtml(sec.title)}</span>
                    <span class="text-xs font-bold text-white/80 tabular-nums">(${sec.liveItems.length})</span>
                  </h2>
                  <button
                    type="button"
                    data-view-type="${sec.type}"
                    class="inline-flex items-center gap-1 text-xs font-bold text-white/95 hover:text-[#f8c91c] whitespace-nowrap shrink-0 transition-colors"
                  >
                    <span>${escapeHtml(t.viewAll)}</span>
                    ${icon('arrow-right', 'w-3.5 h-3.5', 2.5)}
                  </button>
                </div>
                ${
                  visible.length > 0
                    ? `
                  <div class="p-3 grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-2 2xl:grid-cols-4 gap-2.5 flex-1">
                    ${visible.map((s) => renderLiveMiniCard(s, publicMediaCache)).join('')}
                  </div>
                  ${
                    remaining > 0
                      ? `
                    <div class="px-3 pb-3 pt-1">
                      <button
                        type="button"
                        data-home-load-more="${sec.type}"
                        class="w-full py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-bold text-[#0747a1] transition-colors"
                      >
                        Load More ${sec.type === 'website' ? 'Websites' : sec.type === 'app' ? 'Apps' : 'Businesses'} (${remaining} more)
                      </button>
                    </div>
                  `
                      : ''
                  }
                `
                    : `
                  <div class="p-6 flex-1 flex flex-col items-center justify-center text-center">
                    <div class="w-11 h-11 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center mb-2.5">
                      ${icon(sec.type === 'app' ? 'smartphone' : sec.type === 'business' ? 'store' : 'globe', 'w-5 h-5')}
                    </div>
                    <p class="text-sm font-bold text-[#0f2544]">${liveLoaded ? sec.emptyTitle : 'Loading live listings...'}</p>
                    <p class="mt-1 text-xs text-slate-500 max-w-[230px]">Approved listings appear here automatically as soon as the owner clicks GO LIVE.</p>
                    <button type="button" data-open-submit="${sec.type}" class="mt-3 px-3.5 py-1.5 rounded-lg border border-slate-300 text-xs font-bold text-[#0747a1] hover:bg-slate-50">
                      Submit a ${sec.type === 'website' ? 'Website' : sec.type === 'app' ? 'Mobile App' : 'Business'}
                    </button>
                  </div>
                `
                }
              </div>
            `;
          })
          .join('')}
      </div>
      <p class="mt-3 text-center text-xs text-slate-600">
        Displaying real approved listings sorted newest first. Blocked, suspended, or deleted listings disappear automatically.
      </p>
    </section>
  `;
}

export function renderAppHtml(
  state: AppState,
  extras?: {
    currentUser: User | null;
    memberProfile: MemberProfile | null;
    authAvatarPreview: string | null;
    authFeedback: { kind: 'error' | 'success' | 'info'; text: string } | null;
    publicLive: MemberSubmission[];
    publicMediaCache: Map<string, string>;
    liveLoaded?: boolean;
    controls?: PlatformControls;
  }
): string {
  const t = TRANSLATIONS[state.language];
  const currentUser = extras?.currentUser ?? null;
  const memberProfile = extras?.memberProfile ?? null;
  const publicLive = extras?.publicLive ?? [];
  const publicMediaCache = extras?.publicMediaCache ?? new Map<string, string>();
  const liveLoaded = extras?.liveLoaded ?? false;
  let mainContent = '';

  switch (state.route) {
    case 'home':
      mainContent =
        renderHero(state) +
        renderBrowseCategories(state) +
        renderBenefitsStrip(state) +
        renderThreeContentSectionsLive(state, publicLive, publicMediaCache, liveLoaded) +
        renderPublicSubmissionEntryStrip(extras?.controls);
      break;
    case 'auth':
      mainContent = renderAuthPage(
        state,
        currentUser,
        extras?.authAvatarPreview ?? null,
        extras?.authFeedback ?? null
      );
      break;
    case 'explore':
      mainContent = renderExplorePage(state, publicLive, publicMediaCache, liveLoaded);
      break;
    case 'categories':
      mainContent = renderCategoriesDirectory(state);
      break;
    case 'countries':
      mainContent = renderCountriesDirectory(state);
      break;
    case 'submit':
      mainContent = renderSubmitPage(state, currentUser, extras?.controls);
      break;
    case 'about':
      mainContent = renderAboutPage();
      break;
    case 'contact':
      mainContent = renderContactPage();
      break;
    case 'privacy':
      mainContent = renderLegalSectionsPage(
        'Privacy Policy',
        'Transparent international privacy overview, cookies notice, and GDPR user rights summary.',
        PRIVACY_SECTIONS
      );
      break;
    case 'terms':
      mainContent = renderLegalSectionsPage(
        'Terms of Service',
        'Rules governing browsing, directory listings, external links, and submissions.',
        TERMS_SECTIONS
      );
      break;
    case 'help':
      mainContent = renderLegalSectionsPage(
        'Help Centre',
        'Quick guidance for searching countries, browsing individual categories, and using LINK MY WORLD.',
        HELP_TOPICS
      );
      break;
    case 'faq':
      mainContent = renderFaqPage();
      break;
  }

  return `
    <div class="min-h-screen flex flex-col bg-[#f4f7fb] text-[#0f2544]" dir="${t.dir}">
      ${renderHeader(state, currentUser, memberProfile)}
      <main class="flex-1" id="main-content">
        ${mainContent}
      </main>
      ${renderFooter(state)}
      ${renderModals(state, publicLive, publicMediaCache)}
    </div>
  `;
}
