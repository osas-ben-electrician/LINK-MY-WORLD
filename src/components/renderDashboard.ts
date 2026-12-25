import type { User } from 'firebase/auth';
import type {
  AppealRequest,
  AppState,
  DashboardSection,
  ListingType,
  MemberModeration,
  MemberNotification,
  MemberProfile,
  MemberSubmission,
  PlatformControls,
  SubmissionStatus,
} from '../types';
import { APPROVAL_STAGE_BY_ID, formatWaitingDuration, OWNER_ADMIN_EMAIL } from '../constants';
import { CATEGORIES } from '../data/categories';
import { COUNTRIES, COUNTRY_BY_CODE } from '../data/countries';
import { HELP_TOPICS, PRIVACY_SECTIONS, TERMS_SECTIONS } from '../data/legal';
import { icon } from './icons';
import { escapeHtml, isValidHttpUrl } from '../utils';

const LOGO_SRC = '/logo-link-my-world.png';

function formatDisplayDate(iso?: string): string {
  const d = iso ? new Date(iso) : new Date();
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function getInitials(firstName: string, lastName: string): string {
  const f = firstName.trim().charAt(0).toUpperCase();
  const l = lastName.trim().charAt(0).toUpperCase();
  return `${f}${l}` || 'M';
}

function renderAvatar(
  avatarUrl: string | null,
  fullName: string,
  firstName: string,
  lastName: string,
  sizeClass: string,
  textClass = 'text-base'
): string {
  if (avatarUrl) {
    return `<img src="${escapeHtml(avatarUrl)}" alt="${escapeHtml(fullName)}" class="${sizeClass} rounded-full object-cover bg-slate-100 shrink-0" referrerpolicy="no-referrer" />`;
  }
  return `<div class="${sizeClass} rounded-full bg-gradient-to-br from-[#0b5fd6] to-[#042454] text-white font-extrabold ${textClass} flex items-center justify-center shrink-0">${escapeHtml(getInitials(firstName, lastName))}</div>`;
}

function renderStatusBadge(status: SubmissionStatus): string {
  switch (status) {
    case 'live':
      return `<span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#16a34a] text-white text-xs font-bold whitespace-nowrap">${icon('check-circle', 'w-3.5 h-3.5', 2.4)}<span>Live</span></span>`;
    case 'pending':
      return `<span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#f59e0b] text-white text-xs font-bold whitespace-nowrap">${icon('clock', 'w-3.5 h-3.5', 2.4)}<span>Pending</span></span>`;
    case 'blocked':
      return `<span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#dc2626] text-white text-xs font-bold whitespace-nowrap">${icon('ban', 'w-3.5 h-3.5', 2.4)}<span>Blocked</span></span>`;
    case 'suspended':
      return `<span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#7e22ce] text-white text-xs font-bold whitespace-nowrap">${icon('pause', 'w-3.5 h-3.5', 2.4)}<span>Suspended</span></span>`;
  }
}

function renderSubmissionThumb(sub: MemberSubmission, mediaCache: Map<string, string>): string {
  const uploaded = sub.hasImage ? mediaCache.get(sub.id) : undefined;
  if (uploaded) {
    return `<img src="${escapeHtml(uploaded)}" alt="${escapeHtml(sub.name)}" class="w-12 h-9 rounded-lg object-cover border border-slate-200 bg-white shrink-0" />`;
  }
  if (sub.faviconUrl) {
    return `<div class="w-12 h-9 rounded-lg border border-slate-200 bg-white flex items-center justify-center shrink-0 overflow-hidden">
      <img src="${escapeHtml(sub.faviconUrl)}" alt="${escapeHtml(sub.name)} logo" class="w-6 h-6 object-contain" referrerpolicy="no-referrer" onerror="this.style.display='none';this.nextElementSibling.style.display='block';" />
      <span class="hidden text-[#0747a1]">${icon(sub.type === 'app' ? 'smartphone' : 'globe', 'w-5 h-5')}</span>
    </div>`;
  }
  const color =
    sub.type === 'website' ? 'text-[#0747a1] bg-[#e8f2fd]' : sub.type === 'app' ? 'text-[#109446] bg-[#e7f7ed]' : 'text-[#5e2b97] bg-[#f2ebfa]';
  const ic = sub.type === 'website' ? 'globe' : sub.type === 'app' ? 'smartphone' : 'store';
  return `<div class="w-12 h-9 rounded-lg border border-slate-200 flex items-center justify-center shrink-0 ${color}">${icon(ic, 'w-5 h-5')}</div>`;
}

function renderSidebarNavItem(
  section: DashboardSection,
  current: DashboardSection,
  iconName: string,
  label: string
): string {
  const active = current === section;
  return `
    <button
      type="button"
      data-dash-section="${section}"
      class="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors text-left ${
        active
          ? 'bg-[#0b66f5] text-white shadow-sm'
          : 'text-blue-100 hover:bg-white/10 hover:text-white'
      }"
    >
      ${icon(iconName, 'w-4 h-4 shrink-0', 2.2)}
      <span class="truncate">${escapeHtml(label)}</span>
    </button>
  `;
}

function renderOverview(
  state: AppState,
  profile: MemberProfile,
  avatarUrl: string | null,
  submissions: MemberSubmission[],
  mediaCache: Map<string, string>,
  user: User
): string {
  const totalCount = submissions.length;
  const liveCount = submissions.filter((s) => s.status === 'live').length;
  const pendingCount = submissions.filter((s) => s.status === 'pending').length;
  const blockedCount = submissions.filter((s) => s.status === 'blocked').length;
  const suspendedCount = submissions.filter((s) => s.status === 'suspended').length;
  const country = COUNTRY_BY_CODE.get(profile.countryCode);
  const fullName = `${profile.firstName} ${profile.lastName}`.trim();
  const recent = submissions.slice(0, 5);

  return `
    <!-- Blue Welcome Banner -->
    <section class="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#0645a3] via-[#0b62dc] to-[#084db3] text-white px-5 sm:px-7 py-5 sm:py-6 shadow-sm">
      <div class="pointer-events-none absolute inset-y-0 right-12 opacity-15 hidden sm:flex items-center">
        ${icon('globe', 'w-56 h-56', 1)}
      </div>
      <div class="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 class="font-display-brand italic font-extrabold text-2xl sm:text-3xl lg:text-[34px] leading-tight tracking-tight">
            Welcome to <span class="text-[#f8c91c]">Your Dashboard!</span>
          </h1>
          <p class="mt-1 text-sm sm:text-[15px] text-blue-50 font-medium">
            Manage your submissions, track status and grow with LINK MY WORLD.
          </p>
        </div>
        <div class="inline-flex items-center gap-2 bg-white text-[#042454] px-4 py-2 rounded-full text-xs sm:text-sm font-bold shadow-sm self-start sm:self-auto whitespace-nowrap shrink-0 tabular-nums">
          ${icon('calendar', 'w-4 h-4 text-[#0747a1]', 2.2)}
          <span>${formatDisplayDate()}</span>
        </div>
      </div>
    </section>

    <!-- Five Colourful Statistics Cards (Real Live Totals) -->
    <section class="mt-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3" aria-label="Submission statistics">
      <button type="button" data-dash-filter="all" class="rounded-xl bg-gradient-to-br from-[#0d6ef0] to-[#0652c2] text-white px-4 py-3.5 shadow-sm flex items-center gap-3 text-left hover:brightness-105 transition">
        <div class="w-10 h-10 rounded-full bg-white/15 flex items-center justify-center shrink-0">${icon('globe', 'w-6 h-6')}</div>
        <div class="leading-tight min-w-0">
          <div class="text-2xl font-extrabold tabular-nums">${totalCount}</div>
          <div class="text-xs font-semibold text-blue-50 truncate">Total Posts</div>
        </div>
      </button>
      <button type="button" data-dash-filter="live" class="rounded-xl bg-gradient-to-br from-[#20b34f] to-[#128a39] text-white px-4 py-3.5 shadow-sm flex items-center gap-3 text-left hover:brightness-105 transition">
        <div class="w-10 h-10 rounded-full bg-white/15 flex items-center justify-center shrink-0">${icon('check-circle', 'w-6 h-6')}</div>
        <div class="leading-tight min-w-0">
          <div class="text-2xl font-extrabold tabular-nums">${liveCount}</div>
          <div class="text-xs font-semibold text-green-50 truncate">Live</div>
        </div>
      </button>
      <button type="button" data-dash-filter="pending" class="rounded-xl bg-gradient-to-br from-[#f8a918] to-[#df8307] text-white px-4 py-3.5 shadow-sm flex items-center gap-3 text-left hover:brightness-105 transition">
        <div class="w-10 h-10 rounded-full bg-white/15 flex items-center justify-center shrink-0">${icon('clock', 'w-6 h-6')}</div>
        <div class="leading-tight min-w-0">
          <div class="text-2xl font-extrabold tabular-nums">${pendingCount}</div>
          <div class="text-xs font-semibold text-amber-50 truncate">Pending</div>
        </div>
      </button>
      <button type="button" data-dash-filter="blocked" class="rounded-xl bg-gradient-to-br from-[#ee2b2b] to-[#c41414] text-white px-4 py-3.5 shadow-sm flex items-center gap-3 text-left hover:brightness-105 transition">
        <div class="w-10 h-10 rounded-full bg-white/15 flex items-center justify-center shrink-0">${icon('ban', 'w-6 h-6')}</div>
        <div class="leading-tight min-w-0">
          <div class="text-2xl font-extrabold tabular-nums">${blockedCount}</div>
          <div class="text-xs font-semibold text-red-50 truncate">Blocked</div>
        </div>
      </button>
      <button type="button" data-dash-filter="suspended" class="col-span-2 sm:col-span-1 rounded-xl bg-gradient-to-br from-[#9333ea] to-[#6b21a8] text-white px-4 py-3.5 shadow-sm flex items-center gap-3 text-left hover:brightness-105 transition">
        <div class="w-10 h-10 rounded-full bg-white/15 flex items-center justify-center shrink-0">${icon('pause', 'w-5 h-5')}</div>
        <div class="leading-tight min-w-0">
          <div class="text-2xl font-extrabold tabular-nums">${suspendedCount}</div>
          <div class="text-xs font-semibold text-purple-50 truncate">Suspended</div>
        </div>
      </button>
    </section>

    <!-- My Profile & Quick Actions -->
    <section class="mt-4 grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
      <!-- My Profile Card -->
      <div class="xl:col-span-5 bg-white rounded-2xl border border-[#c9dcf6] shadow-sm overflow-hidden flex flex-col">
        <div class="bg-[#0747a1] text-white px-4 py-2.5 flex items-center gap-2 font-bold text-sm">
          ${icon('home', 'w-4 h-4')}
          <span>My Profile</span>
        </div>
        <div class="p-4 sm:p-5 flex flex-col sm:flex-row items-center sm:items-start gap-4 flex-1">
          <div class="relative shrink-0">
            ${renderAvatar(avatarUrl, fullName, profile.firstName, profile.lastName, 'w-24 h-24 border-4 border-[#e8f2fd] shadow-sm', 'text-2xl')}
            <button
              type="button"
              data-dash-section="settings"
              title="Change profile photo"
              aria-label="Change profile photo"
              class="absolute -bottom-1 -right-1 w-8 h-8 rounded-full bg-[#0b5fd6] hover:bg-[#063f8c] text-white border-2 border-white flex items-center justify-center shadow"
            >
              ${icon('camera', 'w-4 h-4')}
            </button>
          </div>
          <div class="min-w-0 flex-1 text-center sm:text-left">
            <h2 class="text-xl font-extrabold text-[#042454] truncate">${escapeHtml(fullName)}</h2>
            <div class="mt-1.5 space-y-1 text-xs sm:text-sm text-slate-700">
              <div class="flex items-center justify-center sm:justify-start gap-2 truncate">
                <span class="text-[#0747a1] shrink-0">${icon('mail', 'w-4 h-4')}</span>
                <span class="truncate">${escapeHtml(profile.email)}</span>
              </div>
              <div class="flex items-center justify-center sm:justify-start gap-2">
                <span class="text-[#0747a1] shrink-0">${icon('map-pin', 'w-4 h-4')}</span>
                <span>${country ? `${country.flag} ${escapeHtml(country.name)}` : escapeHtml(profile.countryCode)}</span>
              </div>
            </div>
            <div class="mt-2.5 flex flex-wrap items-center justify-center sm:justify-start gap-1.5">
              <span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">
                ${icon('check-circle', 'w-3.5 h-3.5')}
                <span>Active Member</span>
              </span>
              <span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full ${user.emailVerified ? 'bg-[#e8f2fd] text-[#0747a1]' : 'bg-amber-100 text-amber-800'} text-xs font-bold">
                ${user.emailVerified ? 'Email Confirmed' : 'Unconfirmed'}
              </span>
            </div>
            <button
              type="button"
              data-dash-section="settings"
              class="mt-3.5 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0854b8] hover:bg-[#063f8c] text-white text-xs sm:text-sm font-bold transition-colors shadow-sm"
            >
              ${icon('pencil', 'w-3.5 h-3.5')}
              <span>Edit Profile</span>
            </button>
          </div>
        </div>
      </div>

      <!-- Quick Actions Card -->
      <div class="xl:col-span-7 bg-white rounded-2xl border border-[#d6e4f7] shadow-sm p-4 sm:p-5 flex flex-col">
        <div class="flex items-center gap-2 text-base font-extrabold text-[#042454] mb-3.5">
          <span class="text-[#eab308]">${icon('zap', 'w-5 h-5')}</span>
          <span>Quick Actions</span>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 flex-1">
          <button
            type="button"
            data-dash-section="post-website"
            class="group rounded-xl bg-gradient-to-b from-[#d8eaff] to-[#b8d8ff] border border-[#96c2fa] hover:border-[#0747a1] p-5 flex flex-col items-center justify-center text-center gap-2 transition-all hover:-translate-y-0.5 shadow-sm"
          >
            <div class="text-[#0747a1] transition-transform group-hover:scale-110">${icon('globe', 'w-11 h-11', 2)}</div>
            <div class="text-base font-extrabold text-[#042b6b]">Post a Website</div>
            <div class="text-xs font-semibold text-[#1a4a8f]">Share your website</div>
          </button>

          <button
            type="button"
            data-dash-section="post-app"
            class="group rounded-xl bg-gradient-to-b from-[#d9f7e3] to-[#b7edc9] border border-[#8bdba5] hover:border-[#109446] p-5 flex flex-col items-center justify-center text-center gap-2 transition-all hover:-translate-y-0.5 shadow-sm"
          >
            <div class="text-[#109446] transition-transform group-hover:scale-110">${icon('smartphone', 'w-11 h-11', 2)}</div>
            <div class="text-base font-extrabold text-[#0a5a2b]">Post an App</div>
            <div class="text-xs font-semibold text-[#146c38]">Share your app</div>
          </button>

          <button
            type="button"
            data-dash-section="post-business"
            class="group rounded-xl bg-gradient-to-b from-[#efe0fc] to-[#dec3f9] border border-[#c39ce8] hover:border-[#5e2b97] p-5 flex flex-col items-center justify-center text-center gap-2 transition-all hover:-translate-y-0.5 shadow-sm"
          >
            <div class="text-[#5e2b97] transition-transform group-hover:scale-110">${icon('briefcase', 'w-11 h-11', 2)}</div>
            <div class="text-base font-extrabold text-[#3c1666]">Post a Business</div>
            <div class="text-xs font-semibold text-[#54248a]">Grow your business</div>
          </button>
        </div>
      </div>
    </section>

    <!-- My Submissions Table -->
    <section class="mt-4 bg-white rounded-2xl border border-[#c9dcf6] shadow-sm overflow-hidden">
      <div class="bg-[#042454] text-white px-4 sm:px-5 py-3 flex items-center justify-between gap-2">
        <h2 class="text-sm sm:text-base font-extrabold inline-flex items-center gap-2">
          ${icon('list', 'w-4 h-4')}
          <span>My Submissions</span>
        </h2>
        <button
          type="button"
          data-dash-filter="all"
          class="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#0b5fd6] hover:bg-[#0e6ff7] text-white text-xs font-bold whitespace-nowrap"
        >
          <span>View All</span>
          ${icon('arrow-right', 'w-3.5 h-3.5')}
        </button>
      </div>
      ${renderSubmissionsTableBody(recent, mediaCache, state.submissionStatusFilter, true)}
    </section>

    <!-- Bottom 4 Information Cards -->
    <section class="mt-4 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-12 gap-3.5">
      <div class="xl:col-span-3 bg-white rounded-xl border border-slate-200 shadow-sm p-4 flex items-center gap-3">
        <div class="text-[#0747a1] shrink-0">${icon('shield-check', 'w-9 h-9', 2)}</div>
        <div class="leading-snug">
          <div class="text-sm font-extrabold text-[#042454]">Your Account is Secure</div>
          <div class="text-xs text-slate-600 mt-0.5">Protected sign-in and private member isolation.</div>
        </div>
      </div>

      <div class="xl:col-span-3 bg-white rounded-xl border border-slate-200 shadow-sm p-4 flex items-center gap-3">
        <div class="text-[#0b5fd6] shrink-0">${icon('globe', 'w-9 h-9', 2)}</div>
        <div class="leading-snug">
          <div class="text-sm font-extrabold text-[#042454]">Global Access</div>
          <div class="text-xs text-slate-600 mt-0.5">Connect with people in 195 countries.</div>
        </div>
      </div>

      <button type="button" data-dash-section="help" class="xl:col-span-3 bg-white rounded-xl border border-slate-200 hover:border-[#0b5fd6] shadow-sm p-4 flex items-center gap-3 text-left transition-colors">
        <div class="text-[#0b5fd6] shrink-0">${icon('headphones', 'w-9 h-9', 2)}</div>
        <div class="leading-snug">
          <div class="text-sm font-extrabold text-[#042454]">Need Help?</div>
          <div class="text-xs text-[#0747a1] font-semibold mt-0.5">Contact Support →</div>
        </div>
      </button>

      <div class="xl:col-span-3 rounded-xl bg-gradient-to-r from-[#042a6b] via-[#0747a1] to-[#0b62dc] text-white p-4 shadow-sm flex items-center gap-3">
        <div class="shrink-0 opacity-95">${icon('users', 'w-9 h-9', 2)}</div>
        <div class="leading-snug">
          <div class="text-sm font-extrabold">Join a Global Community</div>
          <div class="text-xs text-blue-100 mt-0.5">Share. Connect. Grow.</div>
        </div>
      </div>
    </section>
  `;
}

function renderSubmissionsTableBody(
  rows: MemberSubmission[],
  mediaCache: Map<string, string>,
  _filter: string,
  compactEmpty = false
): string {
  if (rows.length === 0) {
    return `
      <div class="p-8 sm:p-10 text-center">
        <div class="w-12 h-12 rounded-full bg-[#e8f2fd] text-[#0747a1] mx-auto flex items-center justify-center mb-3">
          ${icon('list', 'w-6 h-6')}
        </div>
        <h3 class="text-base font-extrabold text-[#042454]">No submissions yet</h3>
        <p class="text-sm text-slate-600 mt-1 max-w-md mx-auto">
          ${
            compactEmpty
              ? 'Use Post a Website, Post an App, or Post a Business above to add your first listing. Every new submission starts as Pending until reviewed.'
              : 'No listings match this status filter right now.'
          }
        </p>
        <div class="mt-4 flex flex-wrap justify-center gap-2">
          <button type="button" data-dash-section="post-website" class="px-4 py-2 rounded-lg bg-[#0747a1] text-white text-xs font-bold hover:opacity-90">Post Website</button>
          <button type="button" data-dash-section="post-app" class="px-4 py-2 rounded-lg bg-[#109446] text-white text-xs font-bold hover:opacity-90">Post App</button>
          <button type="button" data-dash-section="post-business" class="px-4 py-2 rounded-lg bg-[#5e2b97] text-white text-xs font-bold hover:opacity-90">Post Business</button>
        </div>
      </div>
    `;
  }

  return `
    <div class="overflow-x-auto">
      <table class="w-full text-left border-collapse min-w-[740px]">
        <thead>
          <tr class="bg-[#eef4fc] text-[#042454] text-xs font-bold border-b border-slate-200">
            <th class="px-4 py-2.5">Image</th>
            <th class="px-4 py-2.5">Name</th>
            <th class="px-4 py-2.5">Type</th>
            <th class="px-4 py-2.5">Category</th>
            <th class="px-4 py-2.5">Status</th>
            <th class="px-4 py-2.5">Submission Date</th>
            <th class="px-4 py-2.5 text-right">Action</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-200 text-sm">
          ${rows
            .map((sub) => {
              const typeLabel =
                sub.type === 'website' ? 'Website' : sub.type === 'app' ? 'App' : 'Business';
              const canEdit = sub.status === 'pending' || sub.status === 'live';
              return `
                <tr class="hover:bg-[#f6f9fe] transition-colors">
                  <td class="px-4 py-2.5">${renderSubmissionThumb(sub, mediaCache)}</td>
                  <td class="px-4 py-2.5 font-bold text-[#0f2544] max-w-[200px]">
                    <div class="truncate">${escapeHtml(sub.name)}</div>
                    ${
                      sub.adminNote && (sub.status === 'blocked' || sub.status === 'suspended')
                        ? `<div class="text-[11px] font-medium text-red-700 truncate">${escapeHtml(sub.adminNote)}</div>`
                        : ''
                    }
                  </td>
                  <td class="px-4 py-2.5 font-semibold text-slate-700">${typeLabel}</td>
                  <td class="px-4 py-2.5 text-slate-700">${escapeHtml(sub.categoryName)}</td>
                  <td class="px-4 py-2.5">${renderStatusBadge(sub.status)}
                    <div class="mt-1 flex flex-col gap-0.5">
                      <span class="text-[10px] font-bold text-[#0747a1] whitespace-nowrap">${escapeHtml(APPROVAL_STAGE_BY_ID.get(sub.reviewStage)?.shortLabel ?? sub.reviewStage)}</span>
                      ${
                        sub.status !== 'live'
                          ? `<span class="text-[10px] font-semibold text-slate-500 tabular-nums whitespace-nowrap" data-wait-since="${escapeHtml(sub.stageEnteredAt)}" data-wait-live="0">Waiting ${formatWaitingDuration(sub.stageEnteredAt)}</span>`
                          : ''
                      }
                    </div>
                  </td>
                  <td class="px-4 py-2.5 text-xs font-semibold text-slate-600 tabular-nums whitespace-nowrap">${formatDisplayDate(sub.createdAt)}</td>
                  <td class="px-4 py-2.5">
                    <div class="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        data-view-sub="${escapeHtml(sub.id)}"
                        class="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0854b8] hover:bg-[#063f8c] text-white text-xs font-bold whitespace-nowrap"
                      >
                        ${icon('eye', 'w-3.5 h-3.5')}
                        <span>View</span>
                      </button>
                      ${
                        canEdit
                          ? `
                        <button
                          type="button"
                          data-edit-sub="${escapeHtml(sub.id)}"
                          class="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0b62dc] hover:bg-[#0747a1] text-white text-xs font-bold whitespace-nowrap"
                        >
                          ${icon('pencil', 'w-3.5 h-3.5')}
                          <span>Edit</span>
                        </button>
                      `
                          : `
                        <button
                          type="button"
                          disabled
                          title="Blocked or suspended listings cannot be edited by members."
                          class="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-200 text-slate-500 text-xs font-bold cursor-not-allowed whitespace-nowrap"
                        >
                          ${icon('pencil', 'w-3.5 h-3.5')}
                          <span>Edit</span>
                        </button>
                      `
                      }
                      <button
                        type="button"
                        data-delete-sub="${escapeHtml(sub.id)}"
                        class="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#dc2626] hover:bg-[#b91c1c] text-white text-xs font-bold whitespace-nowrap"
                      >
                        ${icon('trash', 'w-3.5 h-3.5')}
                        <span>Delete</span>
                      </button>
                    </div>
                  </td>
                </tr>
              `;
            })
            .join('')}
        </tbody>
      </table>
    </div>
  `;
}

function renderSubmissionsFullPage(
  state: AppState,
  submissions: MemberSubmission[],
  mediaCache: Map<string, string>
): string {
  const filter = state.submissionStatusFilter;
  const filtered = filter === 'all' ? submissions : submissions.filter((s) => s.status === filter);
  const tabs: Array<{ id: 'all' | SubmissionStatus; label: string; count: number }> = [
    { id: 'all', label: 'All', count: submissions.length },
    { id: 'live', label: 'Live', count: submissions.filter((s) => s.status === 'live').length },
    { id: 'pending', label: 'Pending', count: submissions.filter((s) => s.status === 'pending').length },
    { id: 'blocked', label: 'Blocked', count: submissions.filter((s) => s.status === 'blocked').length },
    { id: 'suspended', label: 'Suspended', count: submissions.filter((s) => s.status === 'suspended').length },
  ];

  return `
    <div class="space-y-4">
      <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 class="text-2xl font-extrabold text-[#042454]">My Submissions</h1>
          <p class="text-sm text-slate-600 mt-1">Track your website, app, and business submissions and their review status.</p>
        </div>
        <div class="flex flex-wrap gap-2">
          <button type="button" data-dash-section="post-website" class="px-3.5 py-2 rounded-lg bg-[#0747a1] text-white text-xs font-bold">+ Website</button>
          <button type="button" data-dash-section="post-app" class="px-3.5 py-2 rounded-lg bg-[#109446] text-white text-xs font-bold">+ App</button>
          <button type="button" data-dash-section="post-business" class="px-3.5 py-2 rounded-lg bg-[#5e2b97] text-white text-xs font-bold">+ Business</button>
        </div>
      </div>

      <div class="flex flex-wrap gap-2" role="tablist" aria-label="Filter submissions by status">
        ${tabs
          .map(
            (tab) => `
          <button
            type="button"
            data-dash-filter="${tab.id}"
            class="px-3.5 py-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
              filter === tab.id
                ? 'bg-[#042454] text-white'
                : 'bg-white border border-slate-200 text-[#0f2544] hover:bg-slate-50'
            }"
          >
            ${tab.label} <span class="opacity-80 tabular-nums">(${tab.count})</span>
          </button>
        `
          )
          .join('')}
      </div>

      <div class="bg-white rounded-2xl border border-[#c9dcf6] shadow-sm overflow-hidden">
        ${renderSubmissionsTableBody(filtered, mediaCache, filter, false)}
      </div>
    </div>
  `;
}

function renderSeparatePostForm(
  type: ListingType,
  editing: MemberSubmission | null,
  imagePreviewUrl: string | null,
  statusMsg: { kind: 'error' | 'success' | 'info'; text: string } | null,
  controls?: PlatformControls,
  moderation?: MemberModeration | null
): string {
  const isClosed =
    !editing &&
    controls &&
    ((type === 'website' && !controls.websiteOpen) ||
      (type === 'app' && !controls.appOpen) ||
      (type === 'business' && !controls.businessOpen));
  const closureReason =
    type === 'website'
      ? controls?.websiteReason
      : type === 'app'
      ? controls?.appReason
      : controls?.businessReason;
  const modBlocked = !editing && moderation && moderation.status !== 'active';
  const accent = type === 'website' ? '#0747a1' : type === 'app' ? '#109446' : '#5e2b97';
  const heading = editing
    ? `Edit ${type === 'website' ? 'Website' : type === 'app' ? 'App' : 'Business'}`
    : type === 'website'
    ? 'Post a Website'
    : type === 'app'
    ? 'Post an App'
    : 'Post a Business';
  const submitLabel = editing
    ? 'SAVE CHANGES'
    : type === 'website'
    ? 'SUBMIT WEBSITE'
    : type === 'app'
    ? 'SUBMIT APP'
    : 'SUBMIT BUSINESS';
  const iconName = type === 'website' ? 'globe' : type === 'app' ? 'smartphone' : 'briefcase';

  return `
    <div class="max-w-3xl space-y-4">
      <div class="rounded-2xl text-white px-6 py-4 flex items-center justify-between gap-3 shadow-sm" style="background:${accent};">
        <div class="flex items-center gap-3">
          ${icon(iconName, 'w-7 h-7')}
          <div>
            <h1 class="text-xl sm:text-2xl font-extrabold">${heading}</h1>
            <p class="text-xs sm:text-sm text-white/90">
              ${
                editing
                  ? 'Update your listing details. Listing approval status remains controlled by the website owner.'
                  : 'New submissions are saved with Pending status until reviewed and approved by the website owner.'
              }
            </p>
          </div>
        </div>
        ${
          editing
            ? `<button type="button" id="btn-cancel-edit-sub" class="px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-bold whitespace-nowrap">Cancel</button>`
            : ''
        }
      </div>

      ${
        isClosed
          ? `<div class="rounded-xl p-4 bg-red-50 border border-red-300 text-red-900 text-sm font-semibold flex items-start gap-2.5">
              ${icon('alert-triangle', 'w-5 h-5 shrink-0 mt-0.5')}
              <div>
                <div>New ${type === 'website' ? 'website' : type === 'app' ? 'app' : 'business'} submissions are temporarily closed by the platform owner.</div>
                ${closureReason ? `<div class="text-xs font-normal mt-1">Reason: ${escapeHtml(closureReason)}</div>` : ''}
                <div class="text-xs font-normal mt-1">All existing pending and live listings remain safe and unaffected.</div>
              </div>
            </div>`
          : ''
      }
      ${
        modBlocked
          ? `<div class="rounded-xl p-4 bg-purple-50 border border-purple-300 text-purple-900 text-sm font-semibold">Your account is currently ${escapeHtml(moderation.status)}. New submissions are paused. Visit Appeals to contact the owner.</div>`
          : ''
      }
      ${
        controls?.reviewTargetText && !editing
          ? `<div class="rounded-xl p-3 bg-[#e8f2fd] border border-[#b9d2f2] text-xs font-semibold text-[#0747a1]">Review Target: ${escapeHtml(controls.reviewTargetText)}</div>`
          : ''
      }
      ${
        statusMsg
          ? `<div class="rounded-xl p-3.5 text-sm font-medium border ${
              statusMsg.kind === 'error'
                ? 'bg-red-50 border-red-200 text-red-800'
                : statusMsg.kind === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-[#e8f2fd] border-[#b9d2f2] text-[#0747a1]'
            }" role="status" aria-live="polite">${escapeHtml(statusMsg.text)}</div>`
          : ''
      }

      <form id="dashboard-submission-form" data-sub-type="${type}" class="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-7 space-y-4 ${isClosed || modBlocked ? 'opacity-65' : ''}" novalidate>
        ${
          type === 'website'
            ? `
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label for="dash-sub-name" class="block text-sm font-bold text-[#0f2544] mb-1">Website Name <span class="text-red-600">*</span></label>
              <input id="dash-sub-name" name="name" type="text" required value="${escapeHtml(editing?.name ?? '')}" placeholder="e.g., My Global Store" class="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:border-[#0b5fd6] focus:outline-none" />
            </div>
            <div>
              <label for="dash-sub-url" class="block text-sm font-bold text-[#0f2544] mb-1">Website URL <span class="text-red-600">*</span></label>
              <input id="dash-sub-url" name="url" type="url" required value="${escapeHtml(editing?.url ?? '')}" placeholder="https://example.com" class="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:border-[#0b5fd6] focus:outline-none" />
              <p class="text-[11px] text-slate-500 mt-1">We automatically look up the website's favicon when possible — uploading a logo is optional.</p>
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label for="dash-sub-cat" class="block text-sm font-bold text-[#0f2544] mb-1">Category (${CATEGORIES.length}) <span class="text-red-600">*</span></label>
              <select id="dash-sub-cat" name="categoryId" required class="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white focus:border-[#0b5fd6] focus:outline-none">
                <option value="">Select category...</option>
                ${CATEGORIES.map((c) => `<option value="${escapeHtml(c.id)}" ${editing?.categoryId === c.id ? 'selected' : ''}>${c.number}. ${escapeHtml(c.name)}</option>`).join('')}
              </select>
            </div>
            <div>
              <label for="dash-sub-country" class="block text-sm font-bold text-[#0f2544] mb-1">Country (195) <span class="text-red-600">*</span></label>
              <select id="dash-sub-country" name="countryCode" required class="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white focus:border-[#0b5fd6] focus:outline-none">
                <option value="">Select country...</option>
                ${COUNTRIES.map((c) => `<option value="${escapeHtml(c.code)}" ${editing?.countryCode === c.code ? 'selected' : ''}>${c.flag} ${escapeHtml(c.name)}</option>`).join('')}
              </select>
            </div>
          </div>

          <div>
            <label for="dash-sub-loc" class="block text-sm font-bold text-[#0f2544] mb-1">City or Location <span class="font-normal text-slate-500">(optional)</span></label>
            <input id="dash-sub-loc" name="location" type="text" value="${escapeHtml(editing?.location ?? '')}" placeholder="e.g., Madrid, London, Lagos" class="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:border-[#0b5fd6] focus:outline-none" />
          </div>

          <div>
            <label for="dash-sub-desc" class="block text-sm font-bold text-[#0f2544] mb-1">Website Description <span class="text-red-600">*</span></label>
            <textarea id="dash-sub-desc" name="description" rows="4" required placeholder="Describe what your website offers..." class="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:border-[#0b5fd6] focus:outline-none">${escapeHtml(editing?.description ?? '')}</textarea>
          </div>
        `
            : type === 'app'
            ? `
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label for="dash-sub-name" class="block text-sm font-bold text-[#0f2544] mb-1">App Name <span class="text-red-600">*</span></label>
              <input id="dash-sub-name" name="name" type="text" required value="${escapeHtml(editing?.name ?? '')}" placeholder="e.g., QuickTranslate Mobile" class="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:border-[#109446] focus:outline-none" />
            </div>
            <div>
              <label for="dash-sub-url" class="block text-sm font-bold text-[#0f2544] mb-1">App Link <span class="text-red-600">*</span></label>
              <input id="dash-sub-url" name="url" type="url" required value="${escapeHtml(editing?.url ?? '')}" placeholder="https://play.google.com/..." class="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:border-[#109446] focus:outline-none" />
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label for="dash-sub-cat" class="block text-sm font-bold text-[#0f2544] mb-1">App Category (${CATEGORIES.length}) <span class="text-red-600">*</span></label>
              <select id="dash-sub-cat" name="categoryId" required class="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white focus:border-[#109446] focus:outline-none">
                <option value="">Select category...</option>
                ${CATEGORIES.map((c) => `<option value="${escapeHtml(c.id)}" ${editing?.categoryId === c.id ? 'selected' : ''}>${c.number}. ${escapeHtml(c.name)}</option>`).join('')}
              </select>
            </div>
            <div>
              <label for="dash-sub-country" class="block text-sm font-bold text-[#0f2544] mb-1">Country (195) <span class="text-red-600">*</span></label>
              <select id="dash-sub-country" name="countryCode" required class="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white focus:border-[#109446] focus:outline-none">
                <option value="">Select country...</option>
                ${COUNTRIES.map((c) => `<option value="${escapeHtml(c.code)}" ${editing?.countryCode === c.code ? 'selected' : ''}>${c.flag} ${escapeHtml(c.name)}</option>`).join('')}
              </select>
            </div>
            <div>
              <label for="dash-sub-platform" class="block text-sm font-bold text-[#0f2544] mb-1">Platform</label>
              <select id="dash-sub-platform" name="platform" class="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white focus:border-[#109446] focus:outline-none">
                <option value="android-ios" ${!editing || editing.platform === 'android-ios' ? 'selected' : ''}>Android &amp; iOS</option>
                <option value="android" ${editing?.platform === 'android' ? 'selected' : ''}>Android</option>
                <option value="ios" ${editing?.platform === 'ios' ? 'selected' : ''}>iOS</option>
                <option value="web-pwa" ${editing?.platform === 'web-pwa' ? 'selected' : ''}>Web / PWA</option>
              </select>
            </div>
          </div>

          <div>
            <label for="dash-sub-desc" class="block text-sm font-bold text-[#0f2544] mb-1">About the App <span class="text-red-600">*</span></label>
            <textarea id="dash-sub-desc" name="description" rows="4" required placeholder="Explain what your app does and who it helps..." class="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:border-[#109446] focus:outline-none">${escapeHtml(editing?.description ?? '')}</textarea>
          </div>
        `
            : `
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label for="dash-sub-name" class="block text-sm font-bold text-[#0f2544] mb-1">Business Name <span class="text-red-600">*</span></label>
              <input id="dash-sub-name" name="name" type="text" required value="${escapeHtml(editing?.name ?? '')}" placeholder="Official business name" class="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:border-[#5e2b97] focus:outline-none" />
            </div>
            <div>
              <label for="dash-sub-cat" class="block text-sm font-bold text-[#0f2544] mb-1">Business Category (${CATEGORIES.length}) <span class="text-red-600">*</span></label>
              <select id="dash-sub-cat" name="categoryId" required class="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white focus:border-[#5e2b97] focus:outline-none">
                <option value="">Select category...</option>
                ${CATEGORIES.map((c) => `<option value="${escapeHtml(c.id)}" ${editing?.categoryId === c.id ? 'selected' : ''}>${c.number}. ${escapeHtml(c.name)}</option>`).join('')}
              </select>
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label for="dash-sub-country" class="block text-sm font-bold text-[#0f2544] mb-1">Country (195) <span class="text-red-600">*</span></label>
              <select id="dash-sub-country" name="countryCode" required class="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white focus:border-[#5e2b97] focus:outline-none">
                <option value="">Select country...</option>
                ${COUNTRIES.map((c) => `<option value="${escapeHtml(c.code)}" ${editing?.countryCode === c.code ? 'selected' : ''}>${c.flag} ${escapeHtml(c.name)}</option>`).join('')}
              </select>
            </div>
            <div>
              <label for="dash-sub-loc" class="block text-sm font-bold text-[#0f2544] mb-1">Business Location <span class="text-red-600">*</span></label>
              <input id="dash-sub-loc" name="location" type="text" required value="${escapeHtml(editing?.location ?? '')}" placeholder="City, area, or street address" class="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:border-[#5e2b97] focus:outline-none" />
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label for="dash-sub-url" class="block text-sm font-bold text-[#0f2544] mb-1">Business Website <span class="font-normal text-slate-500">(optional)</span></label>
              <input id="dash-sub-url" name="url" type="url" value="${escapeHtml(editing?.url ?? '')}" placeholder="https://business.example" class="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:border-[#5e2b97] focus:outline-none" />
            </div>
            <div>
              <label for="dash-sub-contact" class="block text-sm font-bold text-[#0f2544] mb-1">Contact Information <span class="text-red-600">*</span></label>
              <input id="dash-sub-contact" name="contactInfo" type="text" required value="${escapeHtml(editing?.contactInfo ?? '')}" placeholder="Phone number or public email" class="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:border-[#5e2b97] focus:outline-none" />
            </div>
          </div>

          <div>
            <label for="dash-sub-desc" class="block text-sm font-bold text-[#0f2544] mb-1">Business Description <span class="text-red-600">*</span></label>
            <textarea id="dash-sub-desc" name="description" rows="4" required placeholder="Describe your services, opening hours, and customers you serve..." class="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:border-[#5e2b97] focus:outline-none">${escapeHtml(editing?.description ?? '')}</textarea>
          </div>
        `
        }

        <!-- Optional Image Upload (never required!) -->
        <div class="rounded-xl bg-[#f4f7fb] border border-slate-200 p-4">
          <label for="dash-sub-image" class="block text-sm font-bold text-[#0f2544] mb-1">
            ${
              type === 'website'
                ? 'Optional Display / Cover Photograph'
                : type === 'app'
                ? 'Optional App Logo or Photograph'
                : 'Optional Business Photograph or Logo'
            }
          </label>
          <div class="flex flex-wrap items-center gap-3 mt-2">
            ${
              imagePreviewUrl
                ? `<img src="${escapeHtml(imagePreviewUrl)}" alt="Submission preview" class="w-20 h-14 rounded-lg object-cover border border-slate-300 bg-white" />`
                : `<div class="w-20 h-14 rounded-lg border border-dashed border-slate-300 bg-white flex items-center justify-center text-slate-400">${icon('upload', 'w-5 h-5')}</div>`
            }
            <div class="flex-1 min-w-[200px]">
              <input id="dash-sub-image" type="file" accept="image/png,image/jpeg,image/webp" class="text-xs text-slate-700 file:mr-3 file:py-2 file:px-3.5 file:rounded-lg file:border-0 file:bg-[#e8f2fd] file:text-[#0747a1] file:font-bold hover:file:bg-[#d8e9fc]" />
              <p class="text-[11px] text-slate-500 mt-1">Automatically resized for fast global loading. JPEG, PNG, or WebP.</p>
            </div>
            ${
              imagePreviewUrl
                ? `<button type="button" id="btn-remove-sub-image" class="text-xs font-bold text-red-700 hover:underline">Remove</button>`
                : ''
            }
          </div>
        </div>

        <div class="pt-2 flex flex-wrap items-center gap-3">
          <button type="submit" ${isClosed || modBlocked ? 'disabled' : ''} class="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-white text-sm font-extrabold uppercase tracking-wide shadow-sm transition-opacity hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed" style="background:${accent};">
            ${icon('send', 'w-4 h-4')}
            <span>${editing?.reviewStage === 'changes_requested' ? 'RESUBMIT FOR REVIEW' : submitLabel}</span>
          </button>
          <span class="text-xs text-slate-500">
            Status is reviewed separately by the website owner.
          </span>
        </div>
      </form>
    </div>
  `;
}

function renderAccountSettings(
  profile: MemberProfile,
  avatarUrl: string | null,
  user: User,
  statusMsg: { kind: 'error' | 'success' | 'info'; text: string } | null
): string {
  const fullName = `${profile.firstName} ${profile.lastName}`.trim();
  const isPasswordUser = user.providerData.some((p) => p.providerId === 'password');

  return `
    <div class="max-w-3xl space-y-5">
      <div>
        <h1 class="text-2xl font-extrabold text-[#042454]">Account Settings</h1>
        <p class="text-sm text-slate-600 mt-1">Update your private member profile, profile photo, and password.</p>
      </div>

      ${
        statusMsg
          ? `<div class="rounded-xl p-3.5 text-sm font-medium border ${
              statusMsg.kind === 'error'
                ? 'bg-red-50 border-red-200 text-red-800'
                : statusMsg.kind === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-[#e8f2fd] border-[#b9d2f2] text-[#0747a1]'
            }" role="status" aria-live="polite">${escapeHtml(statusMsg.text)}</div>`
          : ''
      }

      <form id="profile-settings-form" class="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-7 space-y-5">
        <div class="flex flex-wrap items-center gap-4 pb-5 border-b border-slate-200">
          ${renderAvatar(avatarUrl, fullName, profile.firstName, profile.lastName, 'w-20 h-20 border-2 border-[#c9dcf6]', 'text-xl')}
          <div class="space-y-1.5">
            <div class="text-sm font-bold text-[#0f2544]">Profile Photograph</div>
            <div class="flex flex-wrap items-center gap-2.5">
              <input id="settings-avatar-input" type="file" accept="image/png,image/jpeg,image/webp" class="text-xs text-slate-700 file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-[#e8f2fd] file:text-[#0747a1] file:font-bold hover:file:bg-[#d8e9fc]" />
              ${
                profile.hasAvatar
                  ? `<button type="button" id="btn-remove-avatar" class="text-xs font-bold text-red-700 hover:underline">Remove photo</button>`
                  : ''
              }
            </div>
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label for="set-first" class="block text-sm font-bold text-[#0f2544] mb-1">First Name <span class="text-red-600">*</span></label>
            <input id="set-first" name="firstName" type="text" required value="${escapeHtml(profile.firstName)}" class="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:border-[#0b5fd6] focus:outline-none" />
          </div>
          <div>
            <label for="set-last" class="block text-sm font-bold text-[#0f2544] mb-1">Second Name <span class="text-red-600">*</span></label>
            <input id="set-last" name="lastName" type="text" required value="${escapeHtml(profile.lastName)}" class="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:border-[#0b5fd6] focus:outline-none" />
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label class="block text-sm font-bold text-[#0f2544] mb-1">Registered Email Address</label>
            <input type="email" readonly value="${escapeHtml(profile.email)}" class="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 bg-slate-50 text-sm text-slate-600" />
            <div class="mt-1 text-xs font-semibold ${user.emailVerified ? 'text-[#109446]' : 'text-amber-700'}">
              ${user.emailVerified ? '✓ Email confirmed via secure link' : 'Email confirmation pending'}
            </div>
          </div>
          <div>
            <label for="set-country" class="block text-sm font-bold text-[#0f2544] mb-1">Country (195)</label>
            <select id="set-country" name="countryCode" class="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white focus:border-[#0b5fd6] focus:outline-none">
              ${COUNTRIES.map((c) => `<option value="${escapeHtml(c.code)}" ${profile.countryCode === c.code ? 'selected' : ''}>${c.flag} ${escapeHtml(c.name)}</option>`).join('')}
            </select>
          </div>
        </div>

        <button type="submit" class="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0854b8] hover:bg-[#063f8c] text-white text-sm font-bold">
          <span>Save Profile Changes</span>
        </button>
      </form>

      ${
        isPasswordUser
          ? `
        <form id="change-password-form" class="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-7 space-y-4">
          <div class="flex items-center gap-2 text-lg font-extrabold text-[#042454]">
            ${icon('key', 'w-5 h-5 text-[#0747a1]')}
            <span>Change Password</span>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label for="pw-current" class="block text-xs font-bold text-[#0f2544] mb-1">Current Password</label>
              <input id="pw-current" name="currentPassword" type="password" required autocomplete="current-password" class="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:border-[#0b5fd6] focus:outline-none" />
            </div>
            <div>
              <label for="pw-new" class="block text-xs font-bold text-[#0f2544] mb-1">New Password</label>
              <input id="pw-new" name="newPassword" type="password" required minlength="8" autocomplete="new-password" class="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:border-[#0b5fd6] focus:outline-none" />
            </div>
            <div>
              <label for="pw-confirm" class="block text-xs font-bold text-[#0f2544] mb-1">Confirm New Password</label>
              <input id="pw-confirm" name="confirmPassword" type="password" required minlength="8" autocomplete="new-password" class="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:border-[#0b5fd6] focus:outline-none" />
            </div>
          </div>
          <button type="submit" class="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#042454] hover:bg-[#0747a1] text-white text-sm font-bold">
            <span>Update Password</span>
          </button>
        </form>
      `
          : `
        <div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 text-sm text-slate-600">
          Your account signs in through <strong>Google</strong>. Password management is handled securely inside your Google Account settings.
        </div>
      `
      }
    </div>
  `;
}

function renderDocSection(title: string, sections: Array<{ heading: string; body: string[] }>): string {
  return `
    <div class="max-w-4xl space-y-4">
      <h1 class="text-2xl font-extrabold text-[#042454]">${escapeHtml(title)}</h1>
      <div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-5">
        ${sections
          .map(
            (s) => `
          <section>
            <h2 class="text-base font-extrabold text-[#0747a1]">${escapeHtml(s.heading)}</h2>
            ${s.body.map((p) => `<p class="mt-1.5 text-sm text-slate-700 leading-relaxed">${escapeHtml(p)}</p>`).join('')}
          </section>
        `
          )
          .join('')}
      </div>
    </div>
  `;
}

export function renderMemberDashboard(params: {
  state: AppState;
  user: User;
  profile: MemberProfile;
  avatarUrl: string | null;
  submissions: MemberSubmission[];
  mediaCache: Map<string, string>;
  pendingSubImagePreview: string | null;
  feedback: { kind: 'error' | 'success' | 'info'; text: string } | null;
  deleteConfirmId: string | null;
  controls?: PlatformControls;
  notifications?: MemberNotification[];
  moderation?: MemberModeration | null;
  appeals?: AppealRequest[];
  nowMs?: number;
}): string {
  const {
    state,
    user,
    profile,
    avatarUrl,
    submissions,
    mediaCache,
    pendingSubImagePreview,
    feedback,
    deleteConfirmId,
    controls,
    notifications = [],
    moderation = null,
    appeals = [],
    nowMs = Date.now(),
  } = params;
  const fullName = `${profile.firstName} ${profile.lastName}`.trim();
  const editingSub = state.editingSubmissionId
    ? submissions.find((s) => s.id === state.editingSubmissionId) ?? null
    : null;
  const viewingSub = state.viewingSubmissionId
    ? submissions.find((s) => s.id === state.viewingSubmissionId) ?? null
    : null;

  const isOwnerUser = Boolean(user.emailVerified && user.email?.toLowerCase() === OWNER_ADMIN_EMAIL.toLowerCase());
  const unreadNotifs = notifications.filter((n) => !n.read);
  const bellCount = unreadNotifs.length;

  let mainView = '';
  switch (state.dashboardSection) {
    case 'overview':
      mainView = renderOverview(state, profile, avatarUrl, submissions, mediaCache, user);
      break;
    case 'post-website':
      mainView = renderSeparatePostForm('website', editingSub?.type === 'website' ? editingSub : null, pendingSubImagePreview, feedback, controls, moderation);
      break;
    case 'post-app':
      mainView = renderSeparatePostForm('app', editingSub?.type === 'app' ? editingSub : null, pendingSubImagePreview, feedback, controls, moderation);
      break;
    case 'post-business':
      mainView = renderSeparatePostForm('business', editingSub?.type === 'business' ? editingSub : null, pendingSubImagePreview, feedback, controls, moderation);
      break;
    case 'submissions':
      mainView = renderSubmissionsFullPage(state, submissions, mediaCache);
      break;
    case 'notifications':
      mainView = `
        <div class="max-w-3xl space-y-4">
          <h1 class="text-2xl font-extrabold text-[#042454]">Notifications &amp; Messages</h1>
          <div class="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100 overflow-hidden">
            ${
              notifications.length > 0
                ? notifications
                    .map(
                      (n) => `<button type="button" data-read-notif="${escapeHtml(n.id)}" data-notif-link="${escapeHtml(n.linkSection)}" class="w-full text-left p-4 hover:bg-[#f6f9fe] ${n.read ? 'opacity-75' : 'bg-[#eef6ff]'}">
                        <div class="flex items-center justify-between gap-2">
                          <div class="text-sm font-extrabold text-[#042454]">${escapeHtml(n.title)}</div>
                          <span class="text-[11px] text-slate-500">${formatDisplayDate(n.createdAt)}</span>
                        </div>
                        <div class="text-xs text-slate-700 mt-1">${escapeHtml(n.message)}</div>
                      </button>`
                    )
                    .join('')
                : `<div class="p-8 text-center text-sm text-slate-500">No notifications yet.</div>`
            }
          </div>
        </div>
      `;
      break;
    case 'appeals':
      mainView = `
        <div class="max-w-3xl space-y-5">
          <div>
            <h1 class="text-2xl font-extrabold text-[#042454]">Account Status &amp; Appeals</h1>
            <p class="text-sm text-slate-600 mt-1">View any strikes or restrictions and submit an appeal directly to the platform owner.</p>
          </div>
          <div class="bg-white rounded-2xl border border-slate-200 p-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div class="text-xs font-bold text-slate-500 uppercase">Current Status</div>
              <div class="text-lg font-extrabold text-[#042454] capitalize">${escapeHtml(moderation?.status ?? 'active')}</div>
              ${moderation?.reason ? `<div class="text-xs text-slate-600 mt-0.5">${escapeHtml(moderation.reason)}</div>` : ''}
            </div>
            <div class="text-right">
              <div class="text-xs font-bold text-slate-500 uppercase">Strikes</div>
              <div class="text-2xl font-extrabold text-[#042454] tabular-nums">${moderation?.strikes ?? 0}</div>
            </div>
          </div>
          ${
            feedback
              ? `<div class="rounded-xl p-3 text-sm font-semibold border ${feedback.kind === 'error' ? 'bg-red-50 border-red-200 text-red-800' : 'bg-emerald-50 border-emerald-200 text-emerald-900'}">${escapeHtml(feedback.text)}</div>`
              : ''
          }
          <form id="member-appeal-form" class="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
            <h2 class="text-base font-extrabold text-[#042454]">Submit Appeal Request</h2>
            <textarea name="reason" rows="4" required minlength="15" maxlength="1500" placeholder="Explain clearly why you believe this strike, suspension, or restriction should be reviewed..." class="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:border-[#0b5fd6] focus:outline-none"></textarea>
            <button type="submit" class="px-5 py-2.5 rounded-xl bg-[#0854b8] text-white text-sm font-bold">Submit Appeal</button>
          </form>
          <div class="space-y-2.5">
            ${appeals
              .map(
                (a) => `<div class="bg-white rounded-xl border border-slate-200 p-4 space-y-1">
                  <div class="flex justify-between text-xs"><strong class="text-[#042454] uppercase">${escapeHtml(a.status)}</strong><span class="text-slate-500">${formatDisplayDate(a.createdAt)}</span></div>
                  <p class="text-xs text-slate-700">${escapeHtml(a.reason)}</p>
                  ${a.ownerResponse ? `<div class="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg p-2 mt-1"><strong>Owner Response:</strong> ${escapeHtml(a.ownerResponse)}</div>` : ''}
                </div>`
              )
              .join('')}
          </div>
        </div>
      `;
      break;
    case 'settings':
      mainView = renderAccountSettings(profile, avatarUrl, user, feedback);
      break;
    case 'help':
      mainView = renderDocSection('Help & Support', HELP_TOPICS);
      break;
    case 'privacy':
      mainView = renderDocSection('Privacy Policy', PRIVACY_SECTIONS);
      break;
    case 'terms':
      mainView = renderDocSection('Terms of Service', TERMS_SECTIONS);
      break;
  }

  return `
    <div class="min-h-screen flex flex-col bg-[#eef4fc] text-[#0f2544]">
      <!-- Top Member Dashboard Header -->
      <header class="sticky top-0 z-40 h-16 bg-white border-b border-slate-200 shadow-sm flex items-center justify-between px-3 sm:px-5 gap-3">
        <div class="flex items-center gap-3 min-w-0">
          <button
            type="button"
            id="dash-sidebar-toggle"
            class="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border border-slate-200 text-[#0747a1] hover:bg-slate-50 shrink-0"
            aria-label="Toggle dashboard menu"
          >
            ${icon(state.dashboardSidebarOpen ? 'x' : 'menu', 'w-5 h-5')}
          </button>

          <a href="#home" data-nav="home" class="flex items-center gap-2 shrink-0">
            <img src="${LOGO_SRC}" alt="LINK MY WORLD" class="h-10 sm:h-11 w-auto object-contain" />
            <div class="leading-tight hidden sm:block">
              <div class="font-display-brand italic font-extrabold text-lg text-[#063B8C] whitespace-nowrap">
                LINK <span class="text-[#eab308]">MY</span> WORLD
              </div>
              <div class="text-[10px] font-semibold text-[#0747a1] whitespace-nowrap">Connect • Discover • Grow</div>
            </div>
          </a>

          <div class="hidden md:block h-8 w-px bg-slate-200 mx-1"></div>
          <div class="hidden md:block text-xs font-semibold text-[#042454] leading-tight">
            <div>A Global Community.</div>
            <div class="text-[#0747a1]">A World of Opportunities.</div>
          </div>
        </div>

        <div class="flex items-center gap-2.5 sm:gap-4 shrink-0">
          <!-- Notification Bell -->
          <div class="relative">
            <button
              type="button"
              id="btn-toggle-notifications"
              class="relative w-10 h-10 rounded-full hover:bg-slate-100 flex items-center justify-center text-[#0747a1]"
              aria-label="Notifications"
            >
              ${icon('bell', 'w-5 h-5', 2.2)}
              ${
                bellCount > 0
                  ? `<span class="absolute top-1 right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#dc2626] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">${bellCount}</span>`
                  : ''
              }
            </button>
            ${
              state.notificationsOpen
                ? `
              <div class="absolute right-0 mt-2 w-80 bg-white rounded-xl border border-slate-200 shadow-xl z-50 overflow-hidden">
                <div class="bg-[#042454] text-white px-4 py-2.5 text-xs font-bold flex items-center justify-between">
                  <span>Notifications</span>
                  <button type="button" data-dash-section="notifications" class="underline text-blue-200 hover:text-white">View All</button>
                </div>
                <div class="max-h-72 overflow-y-auto divide-y divide-slate-100">
                  ${
                    notifications.length > 0
                      ? notifications
                          .slice(0, 6)
                          .map(
                            (n) => `
                        <button type="button" data-read-notif="${escapeHtml(n.id)}" data-notif-link="${escapeHtml(n.linkSection)}" class="w-full text-left px-4 py-3 hover:bg-slate-50 transition-colors ${n.read ? '' : 'bg-[#eef6ff]'}">
                          <div class="text-xs font-bold text-[#0f2544] truncate">${escapeHtml(n.title)}</div>
                          <div class="text-[11px] text-slate-600 mt-0.5 line-clamp-2">${escapeHtml(n.message)}</div>
                        </button>
                      `
                          )
                          .join('')
                      : `<div class="px-4 py-6 text-xs text-slate-600 text-center">No notifications yet. Updates appear here when your submissions are reviewed.</div>`
                  }
                </div>
              </div>
            `
                : ''
            }
          </div>

          <!-- Account Menu -->
          <div class="relative">
            <button
              type="button"
              id="btn-toggle-account-menu"
              class="flex items-center gap-2.5 rounded-full hover:bg-slate-50 pr-2 py-1 pl-1 transition-colors"
              aria-expanded="${state.accountMenuOpen ? 'true' : 'false'}"
            >
              ${renderAvatar(avatarUrl, fullName, profile.firstName, profile.lastName, 'w-9 h-9 border border-slate-200', 'text-xs')}
              <div class="hidden sm:block text-left leading-tight max-w-[160px]">
                <div class="text-xs font-extrabold text-[#042454] truncate">${escapeHtml(fullName)}</div>
                <div class="text-[11px] text-slate-500 truncate">${escapeHtml(profile.email)}</div>
              </div>
              ${icon('chevron-down', 'w-4 h-4 text-slate-500 hidden sm:block')}
            </button>
            ${
              state.accountMenuOpen
                ? `
              <div class="absolute right-0 mt-2 w-56 bg-white rounded-xl border border-slate-200 shadow-xl z-50 py-1.5 text-sm">
                ${
                  isOwnerUser
                    ? `<a href="#owner" data-nav="owner" class="w-full text-left px-4 py-2 hover:bg-amber-50 font-bold text-[#042454] flex items-center gap-2">
                        ${icon('crown', 'w-4 h-4 text-[#eab308]')}
                        <span>Owner Dashboard</span>
                      </a>`
                    : ''
                }
                <button type="button" data-dash-section="settings" class="w-full text-left px-4 py-2 hover:bg-slate-50 font-semibold text-[#0f2544] flex items-center gap-2">
                  ${icon('settings', 'w-4 h-4 text-[#0747a1]')}
                  <span>Account Settings</span>
                </button>
                <a href="#home" data-nav="home" class="w-full text-left px-4 py-2 hover:bg-slate-50 font-semibold text-[#0f2544] flex items-center gap-2">
                  ${icon('globe', 'w-4 h-4 text-[#0747a1]')}
                  <span>Public Website</span>
                </a>
                <div class="my-1 border-t border-slate-100"></div>
                <button type="button" id="btn-menu-logout" class="w-full text-left px-4 py-2 hover:bg-red-50 font-semibold text-red-700 flex items-center gap-2">
                  ${icon('log-out', 'w-4 h-4')}
                  <span>Log Out</span>
                </button>
              </div>
            `
                : ''
            }
          </div>
        </div>
      </header>

      <div class="flex flex-1 min-h-0 relative">
        <!-- Mobile Sidebar Backdrop -->
        ${
          state.dashboardSidebarOpen
            ? `<div id="dash-sidebar-backdrop" class="lg:hidden fixed inset-0 z-30 bg-black/50"></div>`
            : ''
        }

        <!-- Dark Navy Left Sidebar -->
        <aside
          class="${
            state.dashboardSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
          } fixed lg:static inset-y-0 left-0 z-30 w-60 shrink-0 bg-gradient-to-b from-[#042454] via-[#031d47] to-[#021536] text-white flex flex-col transition-transform duration-200 pt-16 lg:pt-0 shadow-xl lg:shadow-none overflow-y-auto"
          aria-label="Member dashboard navigation"
        >
          <!-- Member Summary -->
          <div class="p-4 flex items-center gap-3 border-b border-white/10">
            ${renderAvatar(avatarUrl, fullName, profile.firstName, profile.lastName, 'w-14 h-14 border-2 border-[#3b82f6]', 'text-lg')}
            <div class="min-w-0 leading-tight">
              <div class="text-xs font-bold flex items-center gap-1.5 ${state.isOnline ? 'text-emerald-300' : 'text-slate-300'}">
                <span class="w-2 h-2 rounded-full ${state.isOnline ? 'bg-emerald-400' : 'bg-slate-400'}"></span>
                <span>${state.isOnline ? 'Online' : 'Offline'}</span>
              </div>
              <div class="text-sm font-extrabold truncate mt-0.5">${escapeHtml(fullName)}</div>
              <div class="text-xs text-[#f8c91c] font-semibold flex items-center gap-1 mt-0.5">
                ${icon('star', 'w-3.5 h-3.5')}
                <span>Member</span>
              </div>
            </div>
          </div>

          <!-- 10 Sidebar Navigation Links -->
          <nav class="p-3 space-y-1 flex-1">
            ${renderSidebarNavItem('overview', state.dashboardSection, 'home', 'Dashboard')}
            ${renderSidebarNavItem('post-website', state.dashboardSection, 'globe', 'Post Website')}
            ${renderSidebarNavItem('post-app', state.dashboardSection, 'smartphone', 'Post App')}
            ${renderSidebarNavItem('post-business', state.dashboardSection, 'briefcase', 'Post Business')}
            <div class="my-2 border-t border-white/10"></div>
            ${renderSidebarNavItem('submissions', state.dashboardSection, 'list', 'My Submissions')}
            ${renderSidebarNavItem('notifications', state.dashboardSection, 'bell', 'Notifications')}
            ${renderSidebarNavItem('appeals', state.dashboardSection, 'alert-triangle', 'Appeals & Status')}
            ${renderSidebarNavItem('settings', state.dashboardSection, 'settings', 'Account Settings')}
            ${renderSidebarNavItem('help', state.dashboardSection, 'help-circle', 'Help & Support')}
            ${renderSidebarNavItem('privacy', state.dashboardSection, 'shield-check', 'Privacy Policy')}
            ${renderSidebarNavItem('terms', state.dashboardSection, 'file-text', 'Terms of Service')}
            <button
              type="button"
              id="btn-member-logout"
              class="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-semibold text-blue-100 hover:bg-red-500/20 hover:text-white transition-colors text-left"
            >
              ${icon('log-out', 'w-4 h-4 shrink-0', 2.2)}
              <span>Log Out</span>
            </button>
          </nav>

          <!-- Bottom Mini Brand Card -->
          <div class="p-3">
            <a href="#home" data-nav="home" class="block rounded-xl bg-gradient-to-br from-[#08469e] to-[#02193b] border border-blue-400/30 p-3 text-center hover:border-[#f8c91c]/60 transition-colors">
              <img src="${LOGO_SRC}" alt="LINK MY WORLD" class="h-12 w-auto mx-auto object-contain mb-1" />
              <div class="font-display-brand italic font-extrabold text-sm text-white">
                LINK <span class="text-[#f8c91c]">MY</span> WORLD
              </div>
              <div class="text-[10px] text-blue-100 font-semibold">Connect • Discover • Grow</div>
            </a>
          </div>
        </aside>

        <!-- Main Workspace -->
        <main class="flex-1 min-w-0 p-3 sm:p-5 lg:p-6">
          ${
            moderation && (moderation.status !== 'active' || moderation.strikes > 0)
              ? `<div class="mb-4 rounded-xl border p-3.5 text-xs font-semibold flex flex-wrap items-center justify-between gap-2 ${
                  moderation.status === 'banned'
                    ? 'bg-red-50 border-red-300 text-red-900'
                    : moderation.status === 'suspended'
                    ? 'bg-purple-50 border-purple-300 text-purple-900'
                    : 'bg-amber-50 border-amber-300 text-amber-900'
                }">
                  <span>Account Status: <strong class="uppercase">${escapeHtml(moderation.status)}</strong> · Strikes: <strong>${moderation.strikes}</strong>${moderation.reason ? ` — ${escapeHtml(moderation.reason)}` : ''}</span>
                  <button type="button" data-dash-section="appeals" class="underline font-bold">Submit Appeal →</button>
                </div>`
              : ''
          }
          ${mainView}
        </main>
      </div>

      <!-- View Submission Modal -->
      ${
        viewingSub
          ? `
        <div class="fixed inset-0 z-50 bg-[#042454]/65 flex items-center justify-center p-4" role="dialog" aria-modal="true" data-close-dash-modal="true">
          <div class="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden" onclick="event.stopPropagation()">
            <div class="bg-[#042454] text-white px-5 py-4 flex items-center justify-between gap-2">
              <h2 class="text-base font-extrabold truncate">${escapeHtml(viewingSub.name)}</h2>
              <button type="button" data-close-dash-modal="true" class="w-8 h-8 rounded-full hover:bg-white/20 flex items-center justify-center" aria-label="Close">
                ${icon('x', 'w-5 h-5')}
              </button>
            </div>
            <div class="p-5 space-y-4">
              <div class="flex flex-wrap items-center justify-between gap-2">
                ${renderStatusBadge(viewingSub.status)}
                <span class="text-xs font-semibold text-slate-500 tabular-nums">Submitted ${formatDisplayDate(viewingSub.createdAt)}</span>
              </div>
              <div class="rounded-xl bg-[#f4f7fb] border border-[#c9dcf6] p-3 text-xs space-y-1">
                <div class="font-extrabold text-[#042454]">Current Approval Stage: ${escapeHtml(APPROVAL_STAGE_BY_ID.get(viewingSub.reviewStage)?.label ?? viewingSub.reviewStage)}</div>
                <div class="text-slate-600">Stage entered: ${formatDisplayDate(viewingSub.stageEnteredAt)}</div>
                ${
                  viewingSub.status !== 'live'
                    ? `<div class="font-bold text-[#0747a1] tabular-nums" data-wait-since="${escapeHtml(viewingSub.stageEnteredAt)}" data-wait-live="0">Waiting Time: ${formatWaitingDuration(viewingSub.stageEnteredAt, nowMs)}</div>`
                    : `<div class="font-bold text-[#109446]">Published and Live globally.</div>`
                }
              </div>
              ${
                viewingSub.changesRequestedNote
                  ? `<div class="rounded-lg bg-amber-50 border border-amber-300 p-3 text-xs text-amber-950"><strong>Changes Requested:</strong> ${escapeHtml(viewingSub.changesRequestedNote)}</div>`
                  : ''
              }
              ${
                viewingSub.adminNote && viewingSub.adminNote !== viewingSub.changesRequestedNote
                  ? `<div class="rounded-lg bg-red-50 border border-red-200 p-3 text-xs text-red-900"><strong>Owner Review Note:</strong> ${escapeHtml(viewingSub.adminNote)}</div>`
                  : ''
              }
              <div class="flex items-start gap-3">
                ${renderSubmissionThumb(viewingSub, mediaCache)}
                <div class="text-xs text-slate-600 space-y-1 min-w-0">
                  <div><strong>Type:</strong> ${viewingSub.type === 'website' ? 'Website' : viewingSub.type === 'app' ? 'Mobile App' : 'Business'}</div>
                  <div><strong>Category:</strong> ${escapeHtml(viewingSub.categoryName)}</div>
                  <div><strong>Country:</strong> ${COUNTRY_BY_CODE.get(viewingSub.countryCode)?.flag ?? ''} ${escapeHtml(COUNTRY_BY_CODE.get(viewingSub.countryCode)?.name ?? viewingSub.countryCode)}</div>
                  ${viewingSub.location ? `<div><strong>Location:</strong> ${escapeHtml(viewingSub.location)}</div>` : ''}
                  ${viewingSub.contactInfo ? `<div><strong>Contact:</strong> ${escapeHtml(viewingSub.contactInfo)}</div>` : ''}
                  ${
                    viewingSub.url && isValidHttpUrl(viewingSub.url)
                      ? `<div class="truncate"><strong>Link:</strong> <a href="${escapeHtml(viewingSub.url)}" target="_blank" rel="noopener noreferrer" class="text-[#0747a1] hover:underline">${escapeHtml(viewingSub.url)}</a></div>`
                      : viewingSub.url
                      ? `<div class="truncate"><strong>Link:</strong> ${escapeHtml(viewingSub.url)}</div>`
                      : ''
                  }
                </div>
              </div>
              <p class="text-sm text-slate-700 leading-relaxed">${escapeHtml(viewingSub.description)}</p>
              <div class="flex justify-end gap-2 pt-2 border-t border-slate-100">
                ${
                  viewingSub.status === 'pending' || viewingSub.status === 'live'
                    ? `<button type="button" data-edit-sub="${escapeHtml(viewingSub.id)}" class="px-4 py-2 rounded-lg bg-[#0854b8] text-white text-xs font-bold">Edit</button>`
                    : ''
                }
                <button type="button" data-close-dash-modal="true" class="px-4 py-2 rounded-lg border border-slate-300 text-xs font-bold text-[#0f2544]">Close</button>
              </div>
            </div>
          </div>
        </div>
      `
          : ''
      }

      <!-- Delete Confirmation Modal -->
      ${
        deleteConfirmId
          ? `
        <div class="fixed inset-0 z-50 bg-[#042454]/65 flex items-center justify-center p-4" role="dialog" aria-modal="true" data-close-dash-modal="true">
          <div class="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6 text-center space-y-4" onclick="event.stopPropagation()">
            <div class="w-12 h-12 rounded-full bg-red-100 text-red-600 mx-auto flex items-center justify-center">
              ${icon('trash', 'w-6 h-6')}
            </div>
            <h2 class="text-lg font-extrabold text-[#042454]">Delete Submission?</h2>
            <p class="text-sm text-slate-600">This permanently removes the listing from your account. This action cannot be undone.</p>
            <div class="flex gap-2.5 pt-2">
              <button type="button" data-close-dash-modal="true" class="flex-1 py-2.5 rounded-lg border border-slate-300 text-sm font-bold text-[#0f2544]">Cancel</button>
              <button type="button" id="btn-confirm-delete-sub" data-confirm-id="${escapeHtml(deleteConfirmId)}" class="flex-1 py-2.5 rounded-lg bg-[#dc2626] hover:bg-[#b91c1c] text-white text-sm font-bold">Delete</button>
            </div>
          </div>
        </div>
      `
          : ''
      }
    </div>
  `;
}
