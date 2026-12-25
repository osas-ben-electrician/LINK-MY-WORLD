import type { User } from 'firebase/auth';
import type {
  ActivityLogEntry,
  Advertisement,
  AIConversation,
  AIMessage,
  AISettings,
  Announcement,
  AppealRequest,
  AppState,
  ContactMessage,
  MemberModeration,
  MemberProfile,
  MemberSubmission,
  OwnerSection,
  PlatformControls,
  ReviewStage,
  SupportTicket,
} from '../types';
import {
  APPROVAL_STAGE_BY_ID,
  APPROVAL_STAGES,
  formatWaitingDuration,
  OWNER_ADMIN_EMAIL,
} from '../constants';
import { CATEGORIES } from '../data/categories';
import { COUNTRIES, COUNTRY_BY_CODE } from '../data/countries';
import { LANGUAGE_OPTIONS } from '../data/i18n';
import { HELP_TOPICS } from '../data/legal';
import { icon, socialIcon } from './icons';
import { escapeHtml, isValidHttpUrl } from '../utils';
import heroEarthImg from '../assets/images/hero_earth_network_1798184863380.jpg';

const LOGO_SRC = '/logo-link-my-world.png';

export interface OwnerDashboardProps {
  state: AppState;
  user: User;
  avatarUrl: string | null;
  controls: PlatformControls;
  aiSettings: AISettings;
  submissions: MemberSubmission[];
  mediaCache: Map<string, string>;
  members: MemberProfile[];
  moderationMap: Map<string, MemberModeration>;
  logs: ActivityLogEntry[];
  conversations: AIConversation[];
  selectedConvMessages: AIMessage[];
  tickets: SupportTicket[];
  contactMessages: ContactMessage[];
  appeals: AppealRequest[];
  announcements: Announcement[];
  ads: Advertisement[];
  feedback: { kind: 'error' | 'success' | 'info'; text: string } | null;
  toggleConfirm: { type: 'website' | 'app' | 'business'; nextOpen: boolean } | null;
  deleteSubConfirmId: string | null;
  nowMs: number;
}

function formatDate(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function formatDateTime(iso?: string): string {
  if (!iso) return 'Never';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function relativeTime(iso: string, nowMs: number): string {
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return '';
  const mins = Math.max(0, Math.floor((nowMs - t) / 60_000));
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

function renderOwnerAvatar(avatarUrl: string | null, sizeClass: string, textClass = 'text-sm'): string {
  if (avatarUrl) {
    return `<img src="${escapeHtml(avatarUrl)}" alt="Osas Ben" class="${sizeClass} rounded-full object-cover bg-slate-100 shrink-0" referrerpolicy="no-referrer" />`;
  }
  return `<div class="${sizeClass} rounded-full bg-gradient-to-br from-[#0b5fd6] to-[#042454] text-white font-extrabold ${textClass} flex items-center justify-center shrink-0">OB</div>`;
}

function renderStatusPill(status: MemberSubmission['status']): string {
  switch (status) {
    case 'live':
      return `<span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#16a34a] text-white text-[11px] font-bold whitespace-nowrap">${icon('check-circle', 'w-3 h-3', 2.4)}Live</span>`;
    case 'pending':
      return `<span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#f59e0b] text-white text-[11px] font-bold whitespace-nowrap">${icon('clock', 'w-3 h-3', 2.4)}Pending</span>`;
    case 'blocked':
      return `<span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#dc2626] text-white text-[11px] font-bold whitespace-nowrap">${icon('ban', 'w-3 h-3', 2.4)}Blocked</span>`;
    case 'suspended':
      return `<span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#7e22ce] text-white text-[11px] font-bold whitespace-nowrap">${icon('pause', 'w-3 h-3', 2.4)}Suspended</span>`;
  }
}

function renderStageBadge(stage: ReviewStage): string {
  const meta = APPROVAL_STAGE_BY_ID.get(stage);
  return `<span class="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold whitespace-nowrap ${
    meta?.badgeClass ?? 'bg-slate-100 text-slate-800'
  }">${escapeHtml(meta?.shortLabel ?? stage)}</span>`;
}

function renderSubThumb(sub: MemberSubmission, mediaCache: Map<string, string>): string {
  const uploaded = sub.hasImage ? mediaCache.get(sub.id) : undefined;
  if (uploaded) {
    return `<img src="${escapeHtml(uploaded)}" alt="${escapeHtml(sub.name)}" class="w-11 h-8 rounded-lg object-cover border border-slate-200 bg-white shrink-0" />`;
  }
  if (sub.faviconUrl) {
    return `<div class="w-11 h-8 rounded-lg border border-slate-200 bg-white flex items-center justify-center shrink-0 overflow-hidden"><img src="${escapeHtml(sub.faviconUrl)}" alt="" class="w-5 h-5 object-contain" referrerpolicy="no-referrer" /></div>`;
  }
  const cls =
    sub.type === 'website'
      ? 'bg-[#e8f2fd] text-[#0747a1]'
      : sub.type === 'app'
      ? 'bg-[#e7f7ed] text-[#109446]'
      : 'bg-[#f2ebfa] text-[#5e2b97]';
  return `<div class="w-11 h-8 rounded-lg border border-slate-200 flex items-center justify-center shrink-0 ${cls}">${icon(
    sub.type === 'website' ? 'globe' : sub.type === 'app' ? 'smartphone' : 'store',
    'w-4 h-4'
  )}</div>`;
}

interface SidebarGroup {
  id: string;
  label: string;
  iconName: string;
  items: Array<{ section: OwnerSection; label: string; badge?: number }>;
}

function buildSidebarGroups(props: OwnerDashboardProps): SidebarGroup[] {
  const pendingCount = props.submissions.filter((s) => s.status === 'pending').length;
  const escalatedTickets = props.tickets.filter((t) => t.status === 'escalated' || t.status === 'open').length;
  const newContactCount = props.contactMessages.filter((m) => m.status === 'new').length;
  const pendingAppeals = props.appeals.filter((a) => a.status === 'pending').length;
  const closedCount =
    (props.controls.websiteOpen ? 0 : 1) +
    (props.controls.appOpen ? 0 : 1) +
    (props.controls.businessOpen ? 0 : 1);

  return [
    {
      id: 'submissions',
      label: 'Submission Management',
      iconName: 'layers',
      items: [
        { section: 'manage-websites', label: 'Manage Websites' },
        { section: 'manage-apps', label: 'Manage Apps' },
        { section: 'manage-businesses', label: 'Manage Businesses' },
        { section: 'approval-centre', label: 'Approval Centre', badge: pendingCount },
        { section: 'stage-first-review', label: 'First Review' },
        { section: 'stage-second-review', label: 'Second Review' },
        { section: 'stage-final-approval', label: 'Final Approval' },
        { section: 'stage-ready-live', label: 'Ready to GO LIVE' },
        { section: 'stage-live', label: 'Live Listings' },
        { section: 'stage-rejected', label: 'Rejected Listings' },
        { section: 'stage-blocked', label: 'Blocked Listings' },
        { section: 'stage-suspended', label: 'Suspended Listings' },
      ],
    },
    {
      id: 'controls',
      label: 'Access Control',
      iconName: 'power',
      items: [{ section: 'submission-controls', label: 'ON/OFF Switches', badge: closedCount }],
    },
    {
      id: 'ai',
      label: 'AI Customer Care',
      iconName: 'bot',
      items: [
        { section: 'ai-overview', label: 'AI Overview' },
        { section: 'ai-conversations', label: 'Live Conversations' },
        { section: 'ai-messages', label: 'Member Messages' },
        { section: 'ai-knowledge', label: 'AI Knowledge' },
        { section: 'ai-unresolved', label: 'Unresolved Questions' },
        { section: 'ai-escalated', label: 'Escalated Tickets', badge: escalatedTickets },
        { section: 'contact-inbox', label: 'Contact Us Inbox', badge: newContactCount },
        { section: 'ai-history', label: 'AI Activity History' },
        { section: 'ai-settings', label: 'Customer Care Settings' },
      ],
    },
    {
      id: 'accounts',
      label: 'Account Management',
      iconName: 'users',
      items: [
        { section: 'members', label: 'Registered Members' },
        { section: 'account-overview', label: 'Account Overview' },
        { section: 'moderation-strike', label: 'Strike Member' },
        { section: 'moderation-suspend', label: 'Suspend Member' },
        { section: 'moderation-ban', label: 'Ban Member' },
        { section: 'appeals', label: 'Appeal Requests', badge: pendingAppeals },
        { section: 'member-permissions', label: 'Member Permissions' },
        { section: 'email-controls', label: 'Email Controls' },
        { section: 'account-logs', label: 'Account Activity Log' },
      ],
    },
    {
      id: 'analytics',
      label: 'Reports & Analytics',
      iconName: 'bar-chart',
      items: [
        { section: 'analytics-overview', label: 'Platform Analytics' },
        { section: 'analytics-traffic', label: 'Traffic & Reach' },
        { section: 'analytics-apps', label: 'App Insights' },
        { section: 'analytics-businesses', label: 'Business Insights' },
        { section: 'analytics-countries', label: 'Country Analytics' },
        { section: 'analytics-categories', label: 'Category Analytics' },
        { section: 'analytics-reports', label: 'Export Reports' },
      ],
    },
    {
      id: 'platform',
      label: 'Platform Management',
      iconName: 'megaphone',
      items: [
        { section: 'ads', label: 'Advertisements' },
        { section: 'media', label: 'Media Library' },
        { section: 'announcements', label: 'Announcements' },
        { section: 'manage-countries-cats', label: 'Countries & Categories' },
        { section: 'seo-social', label: 'SEO & Social Sharing' },
        { section: 'email-notifications', label: 'Email Notifications' },
      ],
    },
    {
      id: 'security',
      label: 'Security & Settings',
      iconName: 'settings',
      items: [
        { section: 'security-history', label: 'Access History' },
        { section: 'owner-security', label: 'Owner Security' },
        { section: 'backup', label: 'Platform Backup' },
        { section: 'system-health', label: 'System Health' },
        { section: 'settings', label: 'Platform Settings' },
        { section: 'help', label: 'Help & Support' },
      ],
    },
  ];
}

function renderRealAnalyticsChart(submissions: MemberSubmission[]): string {
  const types: Array<{ key: 'website' | 'app' | 'business'; label: string }> = [
    { key: 'website', label: 'Websites' },
    { key: 'app', label: 'Apps' },
    { key: 'business', label: 'Businesses' },
  ];
  const counts = types.map((t) => ({
    label: t.label,
    live: submissions.filter((s) => s.type === t.key && s.status === 'live').length,
    pending: submissions.filter((s) => s.type === t.key && s.status === 'pending').length,
    flagged: submissions.filter((s) => s.type === t.key && (s.status === 'blocked' || s.status === 'suspended')).length,
  }));
  const maxVal = Math.max(4, ...counts.flatMap((c) => [c.live, c.pending, c.flagged]));

  return `
    <div class="space-y-3">
      <div class="h-[190px] flex items-end justify-around gap-4 px-4 pt-4 pb-2 border-b border-slate-200 bg-gradient-to-b from-white to-[#f6f9fe] rounded-lg">
        ${counts
          .map((c) => {
            const hLive = Math.round((c.live / maxVal) * 145);
            const hPending = Math.round((c.pending / maxVal) * 145);
            const hFlag = Math.round((c.flagged / maxVal) * 145);
            return `
              <div class="flex flex-col items-center gap-2 flex-1 max-w-[120px]">
                <div class="flex items-end gap-1.5 h-[145px]">
                  <div class="w-5 sm:w-6 rounded-t-md bg-[#0b62dc] transition-all" style="height:${Math.max(4, hLive)}px" title="${c.label} Live: ${c.live}"></div>
                  <div class="w-5 sm:w-6 rounded-t-md bg-[#16a34a] transition-all" style="height:${Math.max(4, hPending)}px" title="${c.label} Pending: ${c.pending}"></div>
                  <div class="w-5 sm:w-6 rounded-t-md bg-[#f59e0b] transition-all" style="height:${Math.max(4, hFlag)}px" title="${c.label} Flagged: ${c.flagged}"></div>
                </div>
                <div class="text-xs font-bold text-[#042454]">${c.label}</div>
                <div class="text-[10px] font-semibold text-slate-500 tabular-nums">${c.live + c.pending + c.flagged} total</div>
              </div>
            `;
          })
          .join('')}
      </div>
      <div class="flex flex-wrap items-center justify-center gap-5 text-xs font-semibold text-slate-700">
        <span class="inline-flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-full bg-[#0b62dc]"></span>Live</span>
        <span class="inline-flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-full bg-[#16a34a]"></span>Pending Review</span>
        <span class="inline-flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-full bg-[#f59e0b]"></span>Blocked / Suspended</span>
      </div>
      ${
        submissions.length === 0
          ? `<p class="text-[11px] text-center text-slate-500">Live Firestore chart — bars automatically rise as members submit websites, apps, and businesses.</p>`
          : ''
      }
    </div>
  `;
}

function renderSubmissionsTable(
  rows: MemberSubmission[],
  mediaCache: Map<string, string>,
  nowMs: number,
  emptyMsg: string
): string {
  if (rows.length === 0) {
    return `
      <div class="p-8 text-center">
        <div class="w-11 h-11 rounded-full bg-[#e8f2fd] text-[#0747a1] mx-auto flex items-center justify-center mb-2.5">
          ${icon('layers', 'w-5 h-5')}
        </div>
        <p class="text-sm font-bold text-[#042454]">${escapeHtml(emptyMsg)}</p>
        <p class="text-xs text-slate-500 mt-1">All entries shown here come strictly from live Firestore records.</p>
      </div>
    `;
  }

  return `
    <div class="overflow-x-auto">
      <table class="w-full text-left border-collapse min-w-[760px]">
        <thead>
          <tr class="bg-[#eef4fc] text-[#042454] text-xs font-bold border-b border-slate-200">
            <th class="px-3.5 py-2.5">Image</th>
            <th class="px-3.5 py-2.5">Name</th>
            <th class="px-3.5 py-2.5">Type</th>
            <th class="px-3.5 py-2.5">Category</th>
            <th class="px-3.5 py-2.5">Stage &amp; Waiting</th>
            <th class="px-3.5 py-2.5">Status</th>
            <th class="px-3.5 py-2.5">Date</th>
            <th class="px-3.5 py-2.5 text-right">Action</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-200 text-xs sm:text-sm">
          ${rows
            .map((sub) => {
              const typeLabel =
                sub.type === 'website' ? 'Website' : sub.type === 'app' ? 'App' : 'Business';
              const waitLabel =
                sub.status === 'live'
                  ? 'Published'
                  : formatWaitingDuration(sub.stageEnteredAt, nowMs);
              return `
                <tr class="hover:bg-[#f6f9fe]">
                  <td class="px-3.5 py-2">${renderSubThumb(sub, mediaCache)}</td>
                  <td class="px-3.5 py-2 font-bold text-[#0f2544] max-w-[180px]">
                    <div class="truncate">${escapeHtml(sub.name)}</div>
                    <div class="text-[10px] font-medium text-slate-500 truncate">${escapeHtml(
                      COUNTRY_BY_CODE.get(sub.countryCode)?.name ?? sub.countryCode
                    )}</div>
                  </td>
                  <td class="px-3.5 py-2 font-semibold text-slate-700">${typeLabel}</td>
                  <td class="px-3.5 py-2 text-slate-700 max-w-[130px] truncate">${escapeHtml(sub.categoryName)}</td>
                  <td class="px-3.5 py-2">
                    <div class="space-y-0.5">
                      ${renderStageBadge(sub.reviewStage)}
                      <div class="text-[10px] font-semibold text-slate-500 tabular-nums" data-wait-since="${escapeHtml(sub.stageEnteredAt)}" data-wait-live="${sub.status === 'live' ? '1' : '0'}">${
                        sub.status === 'live' ? 'Live' : `Waiting ${waitLabel}`
                      }</div>
                    </div>
                  </td>
                  <td class="px-3.5 py-2">${renderStatusPill(sub.status)}</td>
                  <td class="px-3.5 py-2 text-xs text-slate-600 tabular-nums whitespace-nowrap">${formatDate(sub.createdAt)}</td>
                  <td class="px-3.5 py-2">
                    <div class="flex items-center justify-end gap-1.5">
                      <button type="button" data-owner-view-sub="${escapeHtml(sub.id)}" class="px-2.5 py-1.5 rounded-lg bg-[#0854b8] hover:bg-[#063f8c] text-white text-[11px] font-bold whitespace-nowrap">Review</button>
                      <button type="button" data-owner-del-sub="${escapeHtml(sub.id)}" class="px-2.5 py-1.5 rounded-lg bg-[#dc2626] hover:bg-[#b91c1c] text-white text-[11px] font-bold whitespace-nowrap">Delete</button>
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

function renderOwnerOverview(props: OwnerDashboardProps): string {
  const { submissions, logs, mediaCache, nowMs, controls, tickets, appeals } = props;
  const totalCount = submissions.length;
  const liveCount = submissions.filter((s) => s.status === 'live').length;
  const pendingCount = submissions.filter((s) => s.status === 'pending').length;
  const blockedCount = submissions.filter((s) => s.status === 'blocked').length;
  const suspendedCount = submissions.filter((s) => s.status === 'suspended').length;
  const recentLogs = logs.slice(0, 6);
  const latestSubs = submissions.slice(0, 5);
  const closedSwitches = [
    !controls.websiteOpen ? 'Websites' : '',
    !controls.appOpen ? 'Apps' : '',
    !controls.businessOpen ? 'Businesses' : '',
  ].filter(Boolean);

  return `
    <!-- Welcome Banner matching exact reference -->
    <section class="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#043b94] via-[#0b62dc] to-[#084db3] text-white px-5 sm:px-7 py-5 sm:py-6 shadow-sm">
      <img src="${heroEarthImg}" alt="" aria-hidden="true" class="pointer-events-none absolute inset-y-0 right-10 h-full w-1/2 object-cover opacity-30 mix-blend-screen hidden sm:block" />
      <div class="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 class="font-display-brand italic font-extrabold text-2xl sm:text-3xl lg:text-[34px] leading-tight">
            Welcome, <span class="text-[#f8c91c]">Osas Ben!</span>
          </h1>
          <p class="mt-1 text-sm sm:text-[15px] text-blue-50 font-medium">
            Manage your platform, review submissions and grow your global audience.
          </p>
        </div>
        <div class="inline-flex items-center gap-2 bg-white text-[#042454] px-4 py-2 rounded-full text-xs sm:text-sm font-bold shadow-sm self-start sm:self-auto whitespace-nowrap tabular-nums">
          ${icon('calendar', 'w-4 h-4 text-[#0747a1]', 2.2)}
          <span>${new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
        </div>
      </div>
    </section>

    ${
      closedSwitches.length > 0
        ? `<div class="mt-3 rounded-xl bg-amber-50 border border-amber-300 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-amber-900">
            <span class="inline-flex items-center gap-2">${icon('alert-triangle', 'w-4 h-4')}<span>Submissions currently turned OFF for: ${escapeHtml(closedSwitches.join(', '))}</span></span>
            <button type="button" data-owner-section="submission-controls" class="underline hover:text-[#042454]">Manage Access Switches →</button>
          </div>`
        : ''
    }

    <!-- 5 Colourful Statistics Cards (Real Live Totals) -->
    <section class="mt-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3" aria-label="Platform statistics">
      <button type="button" data-owner-section="approval-centre" class="rounded-xl bg-gradient-to-br from-[#0d6ef0] to-[#0652c2] text-white px-4 py-3.5 shadow-sm flex items-center gap-3 text-left hover:brightness-105 transition">
        <div class="w-10 h-10 rounded-full bg-white/15 flex items-center justify-center shrink-0">${icon('globe', 'w-6 h-6')}</div>
        <div class="leading-tight min-w-0">
          <div class="text-2xl font-extrabold tabular-nums">${totalCount}</div>
          <div class="text-xs font-semibold text-blue-50 truncate">Total Listings</div>
        </div>
      </button>
      <button type="button" data-owner-section="stage-live" class="rounded-xl bg-gradient-to-br from-[#20b34f] to-[#128a39] text-white px-4 py-3.5 shadow-sm flex items-center gap-3 text-left hover:brightness-105 transition">
        <div class="w-10 h-10 rounded-full bg-white/15 flex items-center justify-center shrink-0">${icon('check-circle', 'w-6 h-6')}</div>
        <div class="leading-tight min-w-0">
          <div class="text-2xl font-extrabold tabular-nums">${liveCount}</div>
          <div class="text-xs font-semibold text-green-50 truncate">Live</div>
        </div>
      </button>
      <button type="button" data-owner-section="approval-centre" class="rounded-xl bg-gradient-to-br from-[#f8a918] to-[#df8307] text-white px-4 py-3.5 shadow-sm flex items-center gap-3 text-left hover:brightness-105 transition">
        <div class="w-10 h-10 rounded-full bg-white/15 flex items-center justify-center shrink-0">${icon('clock', 'w-6 h-6')}</div>
        <div class="leading-tight min-w-0">
          <div class="text-2xl font-extrabold tabular-nums">${pendingCount}</div>
          <div class="text-xs font-semibold text-amber-50 truncate">Pending</div>
        </div>
      </button>
      <button type="button" data-owner-section="stage-blocked" class="rounded-xl bg-gradient-to-br from-[#ee2b2b] to-[#c41414] text-white px-4 py-3.5 shadow-sm flex items-center gap-3 text-left hover:brightness-105 transition">
        <div class="w-10 h-10 rounded-full bg-white/15 flex items-center justify-center shrink-0">${icon('ban', 'w-6 h-6')}</div>
        <div class="leading-tight min-w-0">
          <div class="text-2xl font-extrabold tabular-nums">${blockedCount}</div>
          <div class="text-xs font-semibold text-red-50 truncate">Blocked</div>
        </div>
      </button>
      <button type="button" data-owner-section="stage-suspended" class="col-span-2 sm:col-span-1 rounded-xl bg-gradient-to-br from-[#9333ea] to-[#6b21a8] text-white px-4 py-3.5 shadow-sm flex items-center gap-3 text-left hover:brightness-105 transition">
        <div class="w-10 h-10 rounded-full bg-white/15 flex items-center justify-center shrink-0">${icon('pause', 'w-5 h-5')}</div>
        <div class="leading-tight min-w-0">
          <div class="text-2xl font-extrabold tabular-nums">${suspendedCount}</div>
          <div class="text-xs font-semibold text-purple-50 truncate">Suspended</div>
        </div>
      </button>
    </section>

    <!-- Row 2: Platform Analytics + Recent Activities + Quick Actions -->
    <section class="mt-4 grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
      <div class="xl:col-span-5 bg-white rounded-2xl border border-[#c9dcf6] shadow-sm p-4 sm:p-5 flex flex-col">
        <div class="flex items-center justify-between gap-2 mb-3">
          <h2 class="text-base font-extrabold text-[#042454] inline-flex items-center gap-2">
            <span class="text-[#0747a1]">${icon('bar-chart', 'w-5 h-5')}</span>
            <span>Platform Analytics</span>
          </h2>
          <span class="px-2.5 py-1 rounded-full bg-[#eef4fc] text-[#0747a1] text-[11px] font-bold">Live Data</span>
        </div>
        ${renderRealAnalyticsChart(submissions)}
      </div>

      <div class="xl:col-span-4 bg-white rounded-2xl border border-[#c9dcf6] shadow-sm p-4 sm:p-5 flex flex-col">
        <div class="flex items-center justify-between gap-2 mb-3">
          <h2 class="text-base font-extrabold text-[#042454] inline-flex items-center gap-2">
            <span class="text-[#eab308]">${icon('zap', 'w-5 h-5')}</span>
            <span>Recent Activities</span>
          </h2>
          <button type="button" data-owner-section="account-logs" class="text-xs font-bold text-[#0747a1] hover:underline whitespace-nowrap">View All →</button>
        </div>
        <div class="space-y-2.5 flex-1">
          ${
            recentLogs.length > 0
              ? recentLogs
                  .map(
                    (l) => `
                  <div class="flex items-start gap-2.5 pb-2 border-b border-slate-100 last:border-0">
                    <div class="w-7 h-7 rounded-full bg-[#e8f2fd] text-[#0747a1] flex items-center justify-center shrink-0 mt-0.5">${icon('check-circle', 'w-4 h-4')}</div>
                    <div class="min-w-0 flex-1 leading-snug">
                      <div class="text-xs font-bold text-[#0f2544] truncate">${escapeHtml(l.details || l.action)}</div>
                      <div class="text-[11px] text-slate-500">${escapeHtml(l.actorEmail)} · ${relativeTime(l.createdAt, nowMs)}</div>
                    </div>
                  </div>
                `
                  )
                  .join('')
              : `<div class="h-full flex flex-col items-center justify-center text-center py-6 text-xs text-slate-500">
                  ${icon('clock', 'w-6 h-6 text-slate-400 mb-2')}
                  <div>No activity records yet.</div>
                  <div class="mt-0.5">Submissions, moderation changes, and switch updates appear here live.</div>
                </div>`
          }
        </div>
      </div>

      <div class="xl:col-span-3 bg-white rounded-2xl border border-[#c9dcf6] shadow-sm p-4 sm:p-5 flex flex-col">
        <h2 class="text-base font-extrabold text-[#042454] inline-flex items-center gap-2 mb-3">
          <span class="text-[#0747a1]">${icon('rocket', 'w-5 h-5')}</span>
          <span>Quick Actions</span>
        </h2>
        <div class="space-y-2.5 flex-1 flex flex-col justify-center">
          <button type="button" data-owner-section="manage-websites" class="w-full rounded-xl bg-gradient-to-r from-[#0d6ef0] to-[#0652c2] text-white px-4 py-3.5 flex items-center gap-3 text-left shadow-sm hover:brightness-105 transition">
            ${icon('globe', 'w-7 h-7 shrink-0')}
            <div class="leading-tight min-w-0">
              <div class="text-sm font-extrabold">Manage Websites</div>
              <div class="text-[11px] text-blue-100">View &amp; manage websites</div>
            </div>
          </button>
          <button type="button" data-owner-section="manage-apps" class="w-full rounded-xl bg-gradient-to-r from-[#20b34f] to-[#128a39] text-white px-4 py-3.5 flex items-center gap-3 text-left shadow-sm hover:brightness-105 transition">
            ${icon('smartphone', 'w-7 h-7 shrink-0')}
            <div class="leading-tight min-w-0">
              <div class="text-sm font-extrabold">Manage Apps</div>
              <div class="text-[11px] text-green-100">View &amp; manage apps</div>
            </div>
          </button>
          <button type="button" data-owner-section="manage-businesses" class="w-full rounded-xl bg-gradient-to-r from-[#9333ea] to-[#6b21a8] text-white px-4 py-3.5 flex items-center gap-3 text-left shadow-sm hover:brightness-105 transition">
            ${icon('briefcase', 'w-7 h-7 shrink-0')}
            <div class="leading-tight min-w-0">
              <div class="text-sm font-extrabold">Manage Businesses</div>
              <div class="text-[11px] text-purple-100">View &amp; manage businesses</div>
            </div>
          </button>
        </div>
      </div>
    </section>

    <!-- Row 3: Latest Submissions + Earnings (Future) & Grow Your Platform -->
    <section class="mt-4 grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
      <div class="xl:col-span-9 bg-white rounded-2xl border border-[#c9dcf6] shadow-sm overflow-hidden flex flex-col">
        <div class="bg-[#042454] text-white px-4 sm:px-5 py-3 flex items-center justify-between gap-2">
          <h2 class="text-sm sm:text-base font-extrabold inline-flex items-center gap-2">
            <span class="text-[#f8c91c]">${icon('star', 'w-4 h-4')}</span>
            <span>Latest Submissions</span>
          </h2>
          <button type="button" data-owner-section="approval-centre" class="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#0b5fd6] hover:bg-[#0e6ff7] text-white text-xs font-bold whitespace-nowrap">
            <span>View All Submissions →</span>
          </button>
        </div>
        ${renderSubmissionsTable(latestSubs, mediaCache, nowMs, 'No submissions received yet.')}
      </div>

      <div class="xl:col-span-3 space-y-4 flex flex-col">
        <!-- Earnings (Future) Card -->
        <div class="bg-gradient-to-b from-[#edfdf2] to-white rounded-2xl border border-[#8bdba5] shadow-sm p-4 space-y-2.5">
          <div class="flex items-center gap-2 text-sm font-extrabold text-[#109446]">
            ${icon('wallet', 'w-5 h-5')}
            <span>Your Earnings (Future)</span>
          </div>
          <div class="flex items-baseline justify-between gap-2">
            <div>
              <div class="text-3xl font-extrabold text-[#042454] tabular-nums">€0.00</div>
              <div class="text-xs font-semibold text-slate-600">Total Revenue</div>
            </div>
            <div class="text-sm font-extrabold text-[#109446] tabular-nums">↑ 0%</div>
          </div>
          <button type="button" data-owner-section="ads" class="w-full py-2 rounded-lg bg-[#16a34a] hover:bg-[#128a39] text-white text-xs font-extrabold transition-colors">
            View Details
          </button>
        </div>

        <!-- Grow Your Platform / Advertising Card -->
        <div class="rounded-2xl bg-gradient-to-br from-[#042454] via-[#0747a1] to-[#0b62dc] text-white p-4 shadow-sm flex-1 flex flex-col justify-between gap-3">
          <div class="flex items-start justify-between gap-2">
            <div>
              <h3 class="text-base font-extrabold text-[#f8c91c]">Grow Your Platform</h3>
              <p class="text-xs text-blue-100 mt-1 leading-relaxed">
                Manage platform announcements, ads, and premium placement options.
              </p>
            </div>
            <div class="text-[#f8c91c] shrink-0">${icon('megaphone', 'w-10 h-10')}</div>
          </div>
          <button type="button" data-owner-section="ads" class="self-start px-4 py-2 rounded-lg bg-[#f8c91c] hover:brightness-105 text-[#042454] text-xs font-extrabold transition">
            Start Advertising
          </button>
        </div>
      </div>
    </section>

    <!-- Bottom 4 Information Cards + Language -->
    <section class="mt-4 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-12 gap-3.5 items-center">
      <div class="xl:col-span-3 bg-white rounded-xl border border-slate-200 shadow-sm p-4 flex items-center gap-3">
        <div class="text-[#0747a1] shrink-0">${icon('shield-check', 'w-8 h-8')}</div>
        <div class="leading-snug">
          <div class="text-sm font-extrabold text-[#042454]">Secure Platform</div>
          <div class="text-xs text-slate-600">Owner-only server-enforced rules</div>
        </div>
      </div>
      <div class="xl:col-span-3 bg-white rounded-xl border border-slate-200 shadow-sm p-4 flex items-center gap-3">
        <div class="text-[#0b5fd6] shrink-0">${icon('globe', 'w-8 h-8')}</div>
        <div class="leading-snug">
          <div class="text-sm font-extrabold text-[#042454]">Global Reach</div>
          <div class="text-xs text-slate-600">195 countries · ${CATEGORIES.length} categories</div>
        </div>
      </div>
      <button type="button" data-owner-section="ai-overview" class="xl:col-span-2 bg-white rounded-xl border border-slate-200 hover:border-[#0b5fd6] shadow-sm p-4 flex items-center gap-2.5 text-left transition-colors">
        <div class="text-[#0b5fd6] shrink-0">${icon('headphones', 'w-7 h-7')}</div>
        <div class="leading-snug min-w-0">
          <div class="text-xs font-extrabold text-[#042454] truncate">AI Customer Care</div>
          <div class="text-[11px] text-[#0747a1] font-semibold truncate">${tickets.filter((t) => t.status !== 'resolved').length} open ticket(s)</div>
        </div>
      </button>
      <button type="button" data-owner-section="appeals" class="xl:col-span-2 bg-white rounded-xl border border-slate-200 hover:border-[#0b5fd6] shadow-sm p-4 flex items-center gap-2.5 text-left transition-colors">
        <div class="text-[#eab308] shrink-0">${icon('star', 'w-7 h-7')}</div>
        <div class="leading-snug min-w-0">
          <div class="text-xs font-extrabold text-[#042454] truncate">Trusted Community</div>
          <div class="text-[11px] text-slate-600 truncate">${appeals.filter((a) => a.status === 'pending').length} pending appeal(s)</div>
        </div>
      </button>
      <div class="xl:col-span-2 flex xl:justify-end">
        <div class="relative w-full xl:w-auto">
          <select id="owner-lang-select" class="w-full appearance-none bg-white border border-slate-300 text-[#042454] text-xs font-bold pl-8 pr-7 py-2.5 rounded-lg">
            ${LANGUAGE_OPTIONS.map((o) => `<option value="${o.code}" ${props.state.language === o.code ? 'selected' : ''}>${escapeHtml(o.label)}</option>`).join('')}
          </select>
          <span class="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[#0747a1]">${icon('globe', 'w-4 h-4')}</span>
          <span class="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-[#0747a1]">${icon('chevron-down', 'w-3.5 h-3.5')}</span>
        </div>
      </div>
    </section>
  `;
}

function renderSubmissionAccessControls(props: OwnerDashboardProps): string {
  const { controls } = props;
  const cards: Array<{
    type: 'website' | 'app' | 'business';
    title: string;
    desc: string;
    open: boolean;
    reason: string;
    updatedAt: string;
    updatedBy: string;
    accent: string;
    iconName: string;
  }> = [
    {
      type: 'website',
      title: 'Website Submission',
      desc: 'Controls whether members can create new website submissions. Existing, pending, and live websites stay untouched.',
      open: controls.websiteOpen,
      reason: controls.websiteReason,
      updatedAt: controls.websiteUpdatedAt,
      updatedBy: controls.websiteUpdatedBy,
      accent: '#0747a1',
      iconName: 'globe',
    },
    {
      type: 'app',
      title: 'App Submission',
      desc: 'Controls whether members can create new mobile application submissions. Existing apps remain visible and editable.',
      open: controls.appOpen,
      reason: controls.appReason,
      updatedAt: controls.appUpdatedAt,
      updatedBy: controls.appUpdatedBy,
      accent: '#109446',
      iconName: 'smartphone',
    },
    {
      type: 'business',
      title: 'Business Submission',
      desc: 'Controls whether members can create new business listings. Turning OFF blocks new creates server-side via Firestore rules.',
      open: controls.businessOpen,
      reason: controls.businessReason,
      updatedAt: controls.businessUpdatedAt,
      updatedBy: controls.businessUpdatedBy,
      accent: '#5e2b97',
      iconName: 'briefcase',
    },
  ];

  return `
    <div class="space-y-5">
      <div>
        <h1 class="text-2xl font-extrabold text-[#042454]">Submission Access Control</h1>
        <p class="text-sm text-slate-600 mt-1">
          Three independent ON/OFF switches strictly enforced on the public website, Member Dashboard, AI Customer Care Assistant, and Firestore server security rules.
        </p>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-3 gap-4">
        ${cards
          .map(
            (c) => `
          <div class="bg-white rounded-2xl border ${c.open ? 'border-emerald-300' : 'border-red-300'} shadow-sm p-5 flex flex-col gap-4">
            <div class="flex items-start justify-between gap-3">
              <div class="flex items-center gap-3">
                <div class="w-11 h-11 rounded-xl text-white flex items-center justify-center shrink-0" style="background:${c.accent};">${icon(c.iconName, 'w-6 h-6')}</div>
                <div>
                  <h2 class="text-base font-extrabold text-[#042454]">${c.title}</h2>
                  <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-extrabold ${
                    c.open ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'
                  }">${c.open ? '● OPEN (ON)' : '● CLOSED (OFF)'}</span>
                </div>
              </div>
            </div>
            <p class="text-xs text-slate-600 leading-relaxed">${c.desc}</p>
            <div class="space-y-2 text-[11px] text-slate-600 bg-slate-50 rounded-xl p-3 border border-slate-200">
              <div><strong>Closure Reason:</strong> ${c.reason ? escapeHtml(c.reason) : 'None specified'}</div>
              <div><strong>Last Changed:</strong> ${formatDateTime(c.updatedAt)}</div>
              <div><strong>Changed By:</strong> ${escapeHtml(c.updatedBy || 'Default (Open)')}</div>
            </div>
            <div class="mt-auto pt-1 flex gap-2">
              <button
                type="button"
                data-toggle-control="${c.type}"
                data-next-open="${c.open ? '0' : '1'}"
                class="flex-1 py-2.5 px-4 rounded-xl text-xs font-extrabold uppercase tracking-wide text-white transition-opacity hover:opacity-90 ${
                  c.open ? 'bg-[#dc2626]' : 'bg-[#16a34a]'
                }"
              >
                ${c.open ? 'Turn OFF Submissions' : 'Turn ON Submissions'}
              </button>
            </div>
          </div>
        `
          )
          .join('')}
      </div>

      <form id="owner-review-target-form" class="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-3 max-w-2xl">
        <h2 class="text-base font-extrabold text-[#042454]">Optional Review Target Notice</h2>
        <p class="text-xs text-slate-600">
          Shown to members and the AI Customer Care Assistant only when you choose to publish a genuine review target. Leave blank to avoid promising fixed deadlines.
        </p>
        <input name="reviewTargetText" type="text" maxlength="240" value="${escapeHtml(controls.reviewTargetText)}" placeholder="e.g., Typical initial review is 2–5 business days." class="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:border-[#0b5fd6] focus:outline-none" />
        <button type="submit" class="px-5 py-2 rounded-lg bg-[#0854b8] text-white text-xs font-bold">Save Review Target</button>
      </form>
    </div>
  `;
}

function renderAiSection(props: OwnerDashboardProps): string {
  const { state, aiSettings, conversations, selectedConvMessages, tickets, logs } = props;
  const openTickets = tickets.filter((t) => t.status === 'open' || t.status === 'escalated' || t.status === 'in_progress');
  const unresolvedConvs = conversations.filter((c) => c.unresolved);
  const selectedConv = state.ownerSelectedConvId
    ? conversations.find((c) => c.id === state.ownerSelectedConvId) ?? null
    : null;

  if (state.ownerSection === 'ai-knowledge' || state.ownerSection === 'ai-settings') {
    return `
      <div class="max-w-3xl space-y-4">
        <div>
          <h1 class="text-2xl font-extrabold text-[#042454]">AI Knowledge &amp; Customer Care Settings</h1>
          <p class="text-sm text-slate-600 mt-1">Control what the Live AI Customer Care Assistant says, its approved operational knowledge, and honest human-agent availability.</p>
        </div>
        <form id="owner-ai-settings-form" class="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
          <div>
            <label class="block text-sm font-bold text-[#0f2544] mb-1">Friendly Welcome Message</label>
            <textarea name="welcomeMessage" rows="3" required maxlength="500" class="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:border-[#0b5fd6] focus:outline-none">${escapeHtml(aiSettings.welcomeMessage)}</textarea>
          </div>
          <div>
            <label class="block text-sm font-bold text-[#0f2544] mb-1">Approved Knowledge &amp; Support Instructions</label>
            <textarea name="knowledgeBase" rows="7" maxlength="3000" placeholder="Add approved platform policies, submission tips, or FAQs..." class="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:border-[#0b5fd6] focus:outline-none">${escapeHtml(aiSettings.knowledgeBase)}</textarea>
          </div>
          <label class="flex items-start gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
            <input type="checkbox" name="humanSupportOnline" value="1" ${aiSettings.humanSupportOnline ? 'checked' : ''} class="mt-0.5" />
            <div class="text-xs">
              <div class="font-bold text-[#042454]">Human / Owner Support Currently Available</div>
              <div class="text-slate-600">When unchecked, the AI honestly tells users no human agent is live right now and offers a support ticket.</div>
            </div>
          </label>
          <button type="submit" class="px-5 py-2.5 rounded-xl bg-[#0854b8] text-white text-sm font-bold">Save AI Settings</button>
        </form>
      </div>
    `;
  }

  if (state.ownerSection === 'ai-conversations' || state.ownerSection === 'ai-messages' || state.ownerSection === 'ai-unresolved') {
    const list = state.ownerSection === 'ai-unresolved' ? unresolvedConvs : conversations;
    return `
      <div class="space-y-4">
        <div>
          <h1 class="text-2xl font-extrabold text-[#042454]">${
            state.ownerSection === 'ai-unresolved' ? 'Unresolved AI Questions' : 'AI Customer Care Conversations'
          }</h1>
          <p class="text-sm text-slate-600 mt-1">Read real member conversations and send direct Owner replies right into their support thread.</p>
        </div>
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div class="lg:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden divide-y divide-slate-100 max-h-[540px] overflow-y-auto">
            ${
              list.length > 0
                ? list
                    .map(
                      (c) => `
                    <button type="button" data-owner-select-conv="${escapeHtml(c.id)}" class="w-full text-left p-4 hover:bg-[#f6f9fe] ${
                        state.ownerSelectedConvId === c.id ? 'bg-[#e8f2fd]' : ''
                      }">
                      <div class="flex items-center justify-between gap-2">
                        <span class="text-xs font-extrabold text-[#042454] truncate">${escapeHtml(c.visitorName)}</span>
                        <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          c.escalated ? 'bg-red-100 text-red-800' : c.unresolved ? 'bg-amber-100 text-amber-800' : 'bg-blue-100 text-blue-800'
                        }">${escapeHtml(c.status)}</span>
                      </div>
                      <div class="text-[11px] text-slate-500 truncate">${escapeHtml(c.memberEmail)}</div>
                      <div class="text-xs text-slate-700 mt-1 line-clamp-2">${escapeHtml(c.lastMessage)}</div>
                    </button>
                  `
                    )
                    .join('')
                : `<div class="p-8 text-center text-xs text-slate-500">No conversations recorded yet. Signed-in members' AI chats save here automatically.</div>`
            }
          </div>
          <div class="lg:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-sm p-4 flex flex-col min-h-[380px]">
            ${
              selectedConv
                ? `
              <div class="pb-3 mb-3 border-b border-slate-200 flex items-center justify-between gap-2">
                <div>
                  <div class="text-sm font-extrabold text-[#042454]">${escapeHtml(selectedConv.visitorName)}</div>
                  <div class="text-xs text-slate-500">${escapeHtml(selectedConv.memberEmail)}</div>
                </div>
                <span class="text-xs font-bold uppercase text-[#0747a1]">${escapeHtml(selectedConv.status)}</span>
              </div>
              <div class="flex-1 overflow-y-auto space-y-2.5 max-h-[340px] pr-1">
                ${selectedConvMessages
                  .map(
                    (m) => `
                  <div class="rounded-xl p-3 text-xs ${
                    m.role === 'user'
                      ? 'bg-[#e8f2fd] text-[#042454] ml-6'
                      : m.role === 'owner'
                      ? 'bg-emerald-50 border border-emerald-200 text-emerald-950 mr-6'
                      : 'bg-slate-50 border border-slate-200 text-slate-800 mr-6'
                  }">
                    <div class="text-[10px] font-extrabold uppercase opacity-70 mb-0.5">${escapeHtml(m.role)}</div>
                    <div>${escapeHtml(m.text)}</div>
                  </div>
                `
                  )
                  .join('')}
              </div>
              <form id="owner-conv-reply-form" data-conv-id="${escapeHtml(selectedConv.id)}" class="mt-3 pt-3 border-t border-slate-200 flex gap-2">
                <input name="reply" type="text" required maxlength="2000" placeholder="Send a direct owner reply..." class="flex-1 px-3 py-2 rounded-lg border border-slate-300 text-xs focus:border-[#0b5fd6] focus:outline-none" />
                <button type="submit" class="px-4 py-2 rounded-lg bg-[#109446] text-white text-xs font-bold">Send</button>
              </form>
            `
                : `<div class="m-auto text-center text-xs text-slate-500">Select a conversation on the left to inspect messages and reply directly.</div>`
            }
          </div>
        </div>
      </div>
    `;
  }

  if (state.ownerSection === 'ai-escalated') {
    return `
      <div class="space-y-4">
        <h1 class="text-2xl font-extrabold text-[#042454]">Escalated &amp; Support Tickets (${tickets.length})</h1>
        <div class="space-y-3">
          ${
            tickets.length > 0
              ? tickets
                  .map(
                    (t) => `
                  <div class="bg-white rounded-2xl border ${t.status === 'escalated' ? 'border-red-300' : 'border-slate-200'} shadow-sm p-5 space-y-3">
                    <div class="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div class="text-sm font-extrabold text-[#042454]">${escapeHtml(t.subject)}</div>
                        <div class="text-xs text-slate-500">${escapeHtml(t.email)} · ${escapeHtml(t.category)} · ${formatDateTime(t.createdAt)}</div>
                      </div>
                      <span class="px-2.5 py-1 rounded-full text-[11px] font-bold uppercase ${
                        t.status === 'escalated'
                          ? 'bg-red-100 text-red-800'
                          : t.status === 'resolved'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                      }">${escapeHtml(t.status.replace('_', ' '))}</span>
                    </div>
                    <p class="text-xs text-slate-700 leading-relaxed">${escapeHtml(t.description)}</p>
                    <form class="owner-ticket-reply-form flex flex-col sm:flex-row gap-2" data-ticket-id="${escapeHtml(t.id)}">
                      <select name="status" class="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs">
                        <option value="open" ${t.status === 'open' ? 'selected' : ''}>Open</option>
                        <option value="in_progress" ${t.status === 'in_progress' ? 'selected' : ''}>In Progress</option>
                        <option value="escalated" ${t.status === 'escalated' ? 'selected' : ''}>Escalated</option>
                        <option value="resolved" ${t.status === 'resolved' ? 'selected' : ''}>Resolved</option>
                      </select>
                      <input name="reply" type="text" value="${escapeHtml(t.ownerReply)}" placeholder="Write response sent to member..." class="flex-1 px-3 py-2 rounded-lg border border-slate-300 text-xs" />
                      <button type="submit" class="px-4 py-2 rounded-lg bg-[#0854b8] text-white text-xs font-bold whitespace-nowrap">Update Ticket</button>
                    </form>
                  </div>
                `
                  )
                  .join('')
              : `<div class="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">No support tickets yet.</div>`
          }
        </div>
      </div>
    `;
  }

  if (state.ownerSection === 'contact-inbox') {
    const msgs = props.contactMessages;
    return `
      <div class="space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 class="text-2xl font-extrabold text-[#042454]">Contact Us Inbox (${msgs.length})</h1>
            <p class="text-sm text-slate-600 mt-1">Messages submitted from the public Contact Us page by visitors and members.</p>
          </div>
          <span class="px-3 py-1 rounded-full bg-[#e8f2fd] text-[#0747a1] text-xs font-extrabold">${msgs.filter((m) => m.status === 'new').length} new</span>
        </div>
        <div class="space-y-3">
          ${
            msgs.length > 0
              ? msgs
                  .map(
                    (m) => `
                  <div class="bg-white rounded-2xl border ${m.status === 'new' ? 'border-[#0b5fd6]' : 'border-slate-200'} shadow-sm p-5 space-y-3">
                    <div class="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div class="text-sm font-extrabold text-[#042454]">${escapeHtml(m.name)} <span class="font-medium text-slate-500">&lt;${escapeHtml(m.email)}&gt;</span></div>
                        <div class="text-xs text-slate-500 mt-0.5 capitalize">${escapeHtml(m.topic)} · ${formatDateTime(m.createdAt)}</div>
                      </div>
                      <div class="flex items-center gap-2">
                        <span class="px-2.5 py-1 rounded-full text-[11px] font-bold uppercase ${
                          m.status === 'new'
                            ? 'bg-blue-100 text-blue-800'
                            : m.status === 'resolved'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-slate-100 text-slate-700'
                        }">${escapeHtml(m.status)}</span>
                        <button type="button" data-owner-delete-contact="${escapeHtml(m.id)}" class="px-2.5 py-1 rounded-lg border border-red-200 text-red-700 hover:bg-red-50 text-[11px] font-bold">Delete</button>
                      </div>
                    </div>
                    <p class="text-sm text-slate-800 leading-relaxed bg-slate-50 rounded-xl p-3 border border-slate-200 whitespace-pre-line">${escapeHtml(m.message)}</p>
                    <form class="owner-contact-update-form flex flex-col sm:flex-row gap-2" data-contact-id="${escapeHtml(m.id)}">
                      <select name="status" class="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs">
                        <option value="new" ${m.status === 'new' ? 'selected' : ''}>New</option>
                        <option value="read" ${m.status === 'read' ? 'selected' : ''}>Read</option>
                        <option value="resolved" ${m.status === 'resolved' ? 'selected' : ''}>Resolved</option>
                      </select>
                      <input name="ownerNote" type="text" maxlength="1000" value="${escapeHtml(m.ownerNote)}" placeholder="Internal owner note..." class="flex-1 px-3 py-2 rounded-lg border border-slate-300 text-xs" />
                      <button type="submit" class="px-4 py-2 rounded-lg bg-[#0854b8] text-white text-xs font-bold whitespace-nowrap">Save Update</button>
                    </form>
                  </div>
                `
                  )
                  .join('')
              : `<div class="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">No Contact Us messages received yet.</div>`
          }
        </div>
      </div>
    `;
  }

  if (state.ownerSection === 'ai-history') {
    const aiLogs = logs.filter((l) => l.action.includes('ai') || l.action.includes('ticket') || l.action.includes('support'));
    return `
      <div class="space-y-4">
        <h1 class="text-2xl font-extrabold text-[#042454]">AI Activity History</h1>
        <div class="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100">
          ${
            aiLogs.length > 0
              ? aiLogs.map((l) => `<div class="p-4 text-xs"><strong class="text-[#042454]">${escapeHtml(l.action)}</strong> — ${escapeHtml(l.details)} <span class="text-slate-500">(${formatDateTime(l.createdAt)})</span></div>`).join('')
              : `<div class="p-8 text-center text-sm text-slate-500">No AI or support activity logs recorded yet.</div>`
          }
        </div>
      </div>
    `;
  }

  // ai-overview
  return `
    <div class="space-y-5">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 class="text-2xl font-extrabold text-[#042454]">AI Customer Care Overview</h1>
          <p class="text-sm text-slate-600 mt-1">Server-side Gemini assistant protecting platform data while helping visitors and members 24/7.</p>
        </div>
        <button type="button" data-owner-section="ai-knowledge" class="px-4 py-2 rounded-lg bg-[#0854b8] text-white text-xs font-bold">Edit AI Instructions</button>
      </div>
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div class="bg-white rounded-xl border border-slate-200 p-4"><div class="text-2xl font-extrabold text-[#0747a1] tabular-nums">${conversations.length}</div><div class="text-xs font-bold text-slate-600">Saved Conversations</div></div>
        <div class="bg-white rounded-xl border border-slate-200 p-4"><div class="text-2xl font-extrabold text-amber-600 tabular-nums">${unresolvedConvs.length}</div><div class="text-xs font-bold text-slate-600">Unresolved</div></div>
        <div class="bg-white rounded-xl border border-slate-200 p-4"><div class="text-2xl font-extrabold text-red-600 tabular-nums">${openTickets.length}</div><div class="text-xs font-bold text-slate-600">Open / Escalated Tickets</div></div>
        <div class="bg-white rounded-xl border border-slate-200 p-4"><div class="text-sm font-extrabold ${aiSettings.humanSupportOnline ? 'text-[#109446]' : 'text-slate-600'}">${aiSettings.humanSupportOnline ? 'ONLINE' : 'OFFLINE'}</div><div class="text-xs font-bold text-slate-600 mt-1">Human Agent Notice</div></div>
      </div>
      <div class="bg-white rounded-2xl border border-slate-200 p-5 flex flex-wrap gap-2">
        <button type="button" data-owner-section="ai-conversations" class="px-4 py-2 rounded-lg bg-[#0854b8] text-white text-xs font-bold">View Conversations</button>
        <button type="button" data-owner-section="ai-escalated" class="px-4 py-2 rounded-lg bg-[#dc2626] text-white text-xs font-bold">Manage Escalated Tickets</button>
        <button type="button" data-owner-section="ai-settings" class="px-4 py-2 rounded-lg border border-slate-300 text-[#042454] text-xs font-bold">Settings</button>
      </div>
    </div>
  `;
}

function renderAccountsAndModeration(props: OwnerDashboardProps): string {
  const { state, members, moderationMap, appeals, logs } = props;

  if (state.ownerSection === 'appeals') {
    return `
      <div class="space-y-4">
        <h1 class="text-2xl font-extrabold text-[#042454]">Appeal Requests (${appeals.length})</h1>
        <div class="space-y-3">
          ${
            appeals.length > 0
              ? appeals
                  .map(
                    (a) => `
                  <div class="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
                    <div class="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div class="text-sm font-extrabold text-[#042454]">${escapeHtml(a.email)}</div>
                        <div class="text-xs text-slate-500">Submitted ${formatDateTime(a.createdAt)}</div>
                      </div>
                      <span class="px-2.5 py-1 rounded-full text-[11px] font-bold uppercase ${
                        a.status === 'approved' ? 'bg-emerald-100 text-emerald-800' : a.status === 'rejected' ? 'bg-red-100 text-red-800' : 'bg-amber-100 text-amber-800'
                      }">${escapeHtml(a.status)}</span>
                    </div>
                    <p class="text-xs text-slate-700">${escapeHtml(a.reason)}</p>
                    <form class="owner-appeal-form flex flex-col sm:flex-row gap-2" data-appeal-id="${escapeHtml(a.id)}">
                      <input name="response" type="text" value="${escapeHtml(a.ownerResponse)}" placeholder="Write decision note to member..." class="flex-1 px-3 py-2 rounded-lg border border-slate-300 text-xs" />
                      <button type="submit" name="decision" value="approved" class="px-3.5 py-2 rounded-lg bg-[#16a34a] text-white text-xs font-bold">Approve &amp; Restore</button>
                      <button type="submit" name="decision" value="rejected" class="px-3.5 py-2 rounded-lg bg-[#dc2626] text-white text-xs font-bold">Reject</button>
                    </form>
                  </div>
                `
                  )
                  .join('')
              : `<div class="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">No appeal requests submitted yet.</div>`
          }
        </div>
      </div>
    `;
  }

  if (state.ownerSection === 'account-logs' || state.ownerSection === 'security-history') {
    return `
      <div class="space-y-4">
        <h1 class="text-2xl font-extrabold text-[#042454]">${state.ownerSection === 'security-history' ? 'Security & Access History' : 'Account Activity Log'}</h1>
        <div class="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
          <table class="w-full text-left border-collapse min-w-[680px]">
            <thead><tr class="bg-[#eef4fc] text-[#042454] text-xs font-bold border-b border-slate-200"><th class="px-4 py-2.5">Date</th><th class="px-4 py-2.5">Actor</th><th class="px-4 py-2.5">Action</th><th class="px-4 py-2.5">Details</th></tr></thead>
            <tbody class="divide-y divide-slate-100 text-xs">
              ${
                logs.length > 0
                  ? logs.map((l) => `<tr><td class="px-4 py-2.5 whitespace-nowrap tabular-nums">${formatDateTime(l.createdAt)}</td><td class="px-4 py-2.5">${escapeHtml(l.actorEmail)}</td><td class="px-4 py-2.5 font-bold text-[#0747a1]">${escapeHtml(l.action)}</td><td class="px-4 py-2.5">${escapeHtml(l.details)}</td></tr>`).join('')
                  : `<tr><td colspan="4" class="px-4 py-8 text-center text-slate-500">No audit entries yet.</td></tr>`
              }
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  if (state.ownerSection === 'member-permissions' || state.ownerSection === 'email-controls') {
    return `
      <div class="max-w-3xl space-y-4">
        <h1 class="text-2xl font-extrabold text-[#042454]">${state.ownerSection === 'email-controls' ? 'Email Controls' : 'Member Permissions'}</h1>
        <div class="bg-white rounded-2xl border border-slate-200 p-6 space-y-3 text-sm text-slate-700 leading-relaxed">
          ${
            state.ownerSection === 'email-controls'
              ? `<p>Member email verification uses Firebase Authentication's <strong>secure email confirmation link</strong> (no 7-digit codes, no ownership verification codes). Password reset links are handled natively by Firebase Auth.</p>
                 <p class="text-xs text-slate-600">To customize sender branding or SMTP templates, configure Authentication → Templates in the Firebase Console.</p>`
              : `<p>Every verified member can edit only their own profile and own listings. Members <strong>cannot</strong> approve listings, set status to Live, edit moderation notes, view other members' private data, or access the Owner Dashboard.</p>
                 <p>Only <strong>${escapeHtml(OWNER_ADMIN_EMAIL)}</strong> with a verified email is permitted by Firestore server security rules to perform owner actions.</p>`
          }
        </div>
      </div>
    `;
  }

  const modeTitle =
    state.ownerSection === 'moderation-strike'
      ? 'Issue Strike to Member'
      : state.ownerSection === 'moderation-suspend'
      ? 'Suspend Member Account'
      : state.ownerSection === 'moderation-ban'
      ? 'Ban Member Account'
      : 'Registered Members';

  return `
    <div class="space-y-4">
      <h1 class="text-2xl font-extrabold text-[#042454]">${modeTitle} (${members.length})</h1>
      <div class="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
        <table class="w-full text-left border-collapse min-w-[780px]">
          <thead>
            <tr class="bg-[#eef4fc] text-[#042454] text-xs font-bold border-b border-slate-200">
              <th class="px-4 py-2.5">Member</th>
              <th class="px-4 py-2.5">Country</th>
              <th class="px-4 py-2.5">Status</th>
              <th class="px-4 py-2.5">Strikes</th>
              <th class="px-4 py-2.5">Moderation Action</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 text-xs">
            ${
              members.length > 0
                ? members
                    .map((m) => {
                      const mod = moderationMap.get(m.ownerId);
                      const status = mod?.status ?? 'active';
                      const strikes = mod?.strikes ?? 0;
                      return `
                        <tr>
                          <td class="px-4 py-3"><div class="font-bold text-[#0f2544]">${escapeHtml(m.firstName)} ${escapeHtml(m.lastName)}</div><div class="text-slate-500">${escapeHtml(m.email)}</div></td>
                          <td class="px-4 py-3">${COUNTRY_BY_CODE.get(m.countryCode)?.flag ?? ''} ${escapeHtml(COUNTRY_BY_CODE.get(m.countryCode)?.name ?? m.countryCode)}</td>
                          <td class="px-4 py-3"><span class="px-2 py-0.5 rounded-full font-bold uppercase text-[10px] ${
                            status === 'active' ? 'bg-emerald-100 text-emerald-800' : status === 'suspended' ? 'bg-purple-100 text-purple-800' : 'bg-red-100 text-red-800'
                          }">${status}</span></td>
                          <td class="px-4 py-3 font-extrabold tabular-nums">${strikes}</td>
                          <td class="px-4 py-3">
                            <form class="owner-mod-form flex flex-wrap gap-1.5 items-center" data-member-id="${escapeHtml(m.ownerId)}" data-member-email="${escapeHtml(m.email)}" data-current-strikes="${strikes}">
                              <input name="reason" type="text" placeholder="Reason (optional)" class="px-2.5 py-1.5 rounded border border-slate-300 text-[11px] w-40" />
                              <button type="submit" name="modAction" value="strike" class="px-2.5 py-1.5 rounded bg-amber-500 text-white font-bold text-[11px]">+1 Strike</button>
                              <button type="submit" name="modAction" value="suspended" class="px-2.5 py-1.5 rounded bg-purple-700 text-white font-bold text-[11px]">Suspend</button>
                              <button type="submit" name="modAction" value="banned" class="px-2.5 py-1.5 rounded bg-red-600 text-white font-bold text-[11px]">Ban</button>
                              <button type="submit" name="modAction" value="active" class="px-2.5 py-1.5 rounded bg-emerald-600 text-white font-bold text-[11px]">Restore</button>
                            </form>
                          </td>
                        </tr>
                      `;
                    })
                    .join('')
                : `<tr><td colspan="5" class="px-4 py-8 text-center text-slate-500">No registered members yet.</td></tr>`
            }
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function renderPlatformSection(props: OwnerDashboardProps): string {
  const { state, announcements, ads, submissions, members } = props;

  if (state.ownerSection === 'announcements') {
    return `
      <div class="space-y-5 max-w-4xl">
        <h1 class="text-2xl font-extrabold text-[#042454]">Announcements</h1>
        <form id="owner-announcement-form" class="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
          <input name="title" type="text" required maxlength="120" placeholder="Announcement headline" class="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm" />
          <textarea name="body" rows="3" required maxlength="1000" placeholder="Write message for LINK MY WORLD visitors and members..." class="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"></textarea>
          <button type="submit" class="px-5 py-2 rounded-lg bg-[#0854b8] text-white text-xs font-bold">Publish Announcement</button>
        </form>
        <div class="space-y-2.5">
          ${
            announcements.length > 0
              ? announcements.map((a) => `<div class="bg-white rounded-xl border border-slate-200 p-4 flex items-start justify-between gap-3"><div><div class="text-sm font-extrabold text-[#042454]">${escapeHtml(a.title)}</div><p class="text-xs text-slate-600 mt-1">${escapeHtml(a.body)}</p></div><button type="button" data-owner-del-ann="${escapeHtml(a.id)}" class="px-2.5 py-1 rounded bg-red-100 text-red-700 text-xs font-bold">Delete</button></div>`).join('')
              : `<div class="bg-white rounded-xl border border-slate-200 p-6 text-center text-xs text-slate-500">No announcements published yet.</div>`
          }
        </div>
      </div>
    `;
  }

  if (state.ownerSection === 'ads') {
    return `
      <div class="space-y-5 max-w-4xl">
        <h1 class="text-2xl font-extrabold text-[#042454]">Advertisement Manager</h1>
        <p class="text-sm text-slate-600">Revenue/monetization tools are marked <strong>Future</strong> (€0.00). Manage internal promotion slots honestly here.</p>
        <form id="owner-ad-form" class="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input name="title" type="text" required maxlength="100" placeholder="Ad Title" class="px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm" />
            <select name="placement" class="px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-sm">
              <option value="home_banner">Home Banner</option>
              <option value="directory_sidebar">Directory Sidebar</option>
              <option value="featured_slot">Featured Slot</option>
            </select>
          </div>
          <input name="targetUrl" type="url" placeholder="https://example.com (optional)" class="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm" />
          <textarea name="description" rows="2" maxlength="300" placeholder="Short description" class="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"></textarea>
          <button type="submit" class="px-5 py-2 rounded-lg bg-[#109446] text-white text-xs font-bold">Create Ad Slot</button>
        </form>
        <div class="space-y-2.5">
          ${
            ads.length > 0
              ? ads.map((ad) => `<div class="bg-white rounded-xl border border-slate-200 p-4 flex items-center justify-between gap-3"><div><div class="text-sm font-extrabold text-[#042454]">${escapeHtml(ad.title)} <span class="text-xs font-normal text-slate-500">(${escapeHtml(ad.placement)})</span></div><div class="text-xs text-slate-600">${escapeHtml(ad.description)}</div></div><button type="button" data-owner-del-ad="${escapeHtml(ad.id)}" class="px-2.5 py-1 rounded bg-red-100 text-red-700 text-xs font-bold">Delete</button></div>`).join('')
              : `<div class="bg-white rounded-xl border border-slate-200 p-6 text-center text-xs text-slate-500">No advertisement slots configured yet.</div>`
          }
        </div>
      </div>
    `;
  }

  if (state.ownerSection === 'backup') {
    return `
      <div class="max-w-2xl space-y-4">
        <h1 class="text-2xl font-extrabold text-[#042454]">Platform Backup Export</h1>
        <div class="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <p class="text-sm text-slate-700">Download a real JSON snapshot of all currently loaded submissions (${submissions.length}), members (${members.length}), controls, announcements, ads, tickets, and audit logs.</p>
          <button type="button" id="btn-owner-download-backup" class="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0854b8] text-white text-sm font-bold">
            ${icon('download', 'w-4 h-4')}
            <span>Download JSON Backup</span>
          </button>
        </div>
      </div>
    `;
  }

  if (state.ownerSection === 'system-health') {
    return `
      <div class="max-w-3xl space-y-4">
        <h1 class="text-2xl font-extrabold text-[#042454]">System Health</h1>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div class="bg-white rounded-xl border border-slate-200 p-4"><div class="text-xs font-bold text-slate-500">Network</div><div class="text-base font-extrabold ${props.state.isOnline ? 'text-[#109446]' : 'text-red-600'}">${props.state.isOnline ? 'Online' : 'Offline'}</div></div>
          <div class="bg-white rounded-xl border border-slate-200 p-4"><div class="text-xs font-bold text-slate-500">Owner Identity Check</div><div class="text-base font-extrabold text-[#109446]">Verified (${escapeHtml(OWNER_ADMIN_EMAIL)})</div></div>
          <div class="bg-white rounded-xl border border-slate-200 p-4"><div class="text-xs font-bold text-slate-500">Countries Loaded</div><div class="text-base font-extrabold text-[#042454]">${COUNTRIES.length} sovereign countries</div></div>
          <div class="bg-white rounded-xl border border-slate-200 p-4"><div class="text-xs font-bold text-slate-500">Categories Loaded</div><div class="text-base font-extrabold text-[#042454]">${CATEGORIES.length} numbered categories</div></div>
        </div>
      </div>
    `;
  }

  if (state.ownerSection === 'analytics-countries' || state.ownerSection === 'analytics-categories' || state.ownerSection === 'analytics-overview' || state.ownerSection === 'analytics-traffic' || state.ownerSection === 'analytics-apps' || state.ownerSection === 'analytics-businesses' || state.ownerSection === 'analytics-reports') {
    const byCountry = new Map<string, number>();
    const byCat = new Map<string, number>();
    submissions.forEach((s) => {
      byCountry.set(s.countryCode, (byCountry.get(s.countryCode) ?? 0) + 1);
      byCat.set(s.categoryName, (byCat.get(s.categoryName) ?? 0) + 1);
    });
    const topCountries = [...byCountry.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12);
    const topCats = [...byCat.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12);

    return `
      <div class="space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h1 class="text-2xl font-extrabold text-[#042454]">Reports &amp; Analytics</h1>
          <button type="button" id="btn-owner-download-backup" class="px-4 py-2 rounded-lg bg-[#0854b8] text-white text-xs font-bold">Export JSON Report</button>
        </div>
        <div class="bg-white rounded-2xl border border-slate-200 p-5">${renderRealAnalyticsChart(submissions)}</div>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div class="bg-white rounded-2xl border border-slate-200 p-5">
            <h2 class="text-sm font-extrabold text-[#042454] mb-3">Submissions by Country</h2>
            ${topCountries.length ? topCountries.map(([code, cnt]) => `<div class="flex justify-between text-xs py-1.5 border-b border-slate-100"><span>${COUNTRY_BY_CODE.get(code)?.flag ?? ''} ${escapeHtml(COUNTRY_BY_CODE.get(code)?.name ?? code)}</span><strong class="tabular-nums">${cnt}</strong></div>`).join('') : '<p class="text-xs text-slate-500">No submissions recorded yet.</p>'}
          </div>
          <div class="bg-white rounded-2xl border border-slate-200 p-5">
            <h2 class="text-sm font-extrabold text-[#042454] mb-3">Submissions by Category</h2>
            ${topCats.length ? topCats.map(([name, cnt]) => `<div class="flex justify-between text-xs py-1.5 border-b border-slate-100"><span>${escapeHtml(name)}</span><strong class="tabular-nums">${cnt}</strong></div>`).join('') : '<p class="text-xs text-slate-500">No submissions recorded yet.</p>'}
          </div>
        </div>
      </div>
    `;
  }

  return `
    <div class="max-w-3xl space-y-4">
      <h1 class="text-2xl font-extrabold text-[#042454] capitalize">${escapeHtml(state.ownerSection.replace(/-/g, ' '))}</h1>
      <div class="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 text-sm text-slate-700 leading-relaxed">
        ${
          state.ownerSection === 'help'
            ? HELP_TOPICS.map((t) => `<div><h2 class="font-extrabold text-[#0747a1]">${escapeHtml(t.heading)}</h2>${t.body.map((b) => `<p class="text-xs mt-1">${escapeHtml(b)}</p>`).join('')}</div>`).join('')
            : state.ownerSection === 'seo-social'
            ? `<p>Open Graph metadata, Twitter/X cards, favicon assets, and 1200×630 social preview image (<code>/og-image.jpg</code>) are active on the public site using the official LINK MY WORLD logo.</p>`
            : state.ownerSection === 'manage-countries-cats'
            ? `<p><strong>${COUNTRIES.length}</strong> sovereign countries and <strong>${CATEGORIES.length}</strong> individually numbered, unmerged categories are active across Explore, Categories, Countries, and all submission forms.</p>`
            : state.ownerSection === 'owner-security'
            ? `<p>Owner Dashboard access is enforced strictly by Firestore server security rules checking <code>request.auth.token.email == '${escapeHtml(OWNER_ADMIN_EMAIL)}'</code> and <code>email_verified == true</code>.</p>`
            : `<p>This panel manages LINK MY WORLD platform settings connected to live Firestore data. Core configuration is active and protected by server-side security rules.</p>`
        }
      </div>
    </div>
  `;
}

function renderMainContent(props: OwnerDashboardProps): string {
  const { state, submissions, mediaCache, nowMs } = props;
  const s = state.ownerSection;

  if (s === 'overview') return renderOwnerOverview(props);
  if (s === 'submission-controls') return renderSubmissionAccessControls(props);
  if (s.startsWith('ai-') || s === 'contact-inbox') return renderAiSection(props);
  if (['members', 'account-overview', 'moderation-strike', 'moderation-suspend', 'moderation-ban', 'appeals', 'member-permissions', 'email-controls', 'account-logs', 'security-history'].includes(s)) {
    return renderAccountsAndModeration(props);
  }
  if (s === 'manage-websites') {
    return `<div class="space-y-4"><h1 class="text-2xl font-extrabold text-[#042454]">Manage Websites</h1><div class="bg-white rounded-2xl border border-[#c9dcf6] overflow-hidden">${renderSubmissionsTable(submissions.filter((x) => x.type === 'website'), mediaCache, nowMs, 'No website submissions yet.')}</div></div>`;
  }
  if (s === 'manage-apps') {
    return `<div class="space-y-4"><h1 class="text-2xl font-extrabold text-[#042454]">Manage Mobile Apps</h1><div class="bg-white rounded-2xl border border-[#c9dcf6] overflow-hidden">${renderSubmissionsTable(submissions.filter((x) => x.type === 'app'), mediaCache, nowMs, 'No app submissions yet.')}</div></div>`;
  }
  if (s === 'manage-businesses') {
    return `<div class="space-y-4"><h1 class="text-2xl font-extrabold text-[#042454]">Manage Businesses</h1><div class="bg-white rounded-2xl border border-[#c9dcf6] overflow-hidden">${renderSubmissionsTable(submissions.filter((x) => x.type === 'business'), mediaCache, nowMs, 'No business submissions yet.')}</div></div>`;
  }
  if (s === 'approval-centre' || s.startsWith('stage-')) {
    const filterMap: Partial<Record<OwnerSection, (x: MemberSubmission) => boolean>> = {
      'approval-centre': (x) => x.status === 'pending',
      'stage-first-review': (x) => ['submission_received', 'waiting_first_review', 'first_review_completed'].includes(x.reviewStage),
      'stage-second-review': (x) => ['waiting_second_review', 'second_review_completed'].includes(x.reviewStage),
      'stage-final-approval': (x) => x.reviewStage === 'waiting_final_approval',
      'stage-ready-live': (x) => x.reviewStage === 'approved',
      'stage-live': (x) => x.status === 'live',
      'stage-rejected': (x) => x.reviewStage === 'rejected',
      'stage-blocked': (x) => x.status === 'blocked' && x.reviewStage !== 'rejected',
      'stage-suspended': (x) => x.status === 'suspended',
    };
    const rows = submissions.filter(filterMap[s] ?? (() => true));
    return `<div class="space-y-4"><h1 class="text-2xl font-extrabold text-[#042454] capitalize">${escapeHtml(s.replace(/^stage-/, '').replace(/-/g, ' '))} (${rows.length})</h1><div class="bg-white rounded-2xl border border-[#c9dcf6] overflow-hidden">${renderSubmissionsTable(rows, mediaCache, nowMs, 'No submissions currently in this stage.')}</div></div>`;
  }
  return renderPlatformSection(props);
}

export function renderOwnerDashboard(props: OwnerDashboardProps): string {
  const { state, avatarUrl, submissions, mediaCache, feedback, toggleConfirm, deleteSubConfirmId, nowMs, tickets, appeals } = props;
  const groups = buildSidebarGroups(props);
  const bellCount =
    submissions.filter((s) => s.status === 'pending').length +
    tickets.filter((t) => t.status === 'escalated' || t.status === 'open').length +
    props.contactMessages.filter((m) => m.status === 'new').length +
    appeals.filter((a) => a.status === 'pending').length;

  const viewingSub = state.ownerViewingSubId
    ? submissions.find((s) => s.id === state.ownerViewingSubId) ?? null
    : null;

  return `
    <div class="min-h-screen flex flex-col bg-[#eef4fc] text-[#0f2544]">
      <!-- Top Header matching exact reference -->
      <header class="sticky top-0 z-40 h-16 bg-white border-b border-slate-200 shadow-sm flex items-center justify-between px-3 sm:px-5 gap-3">
        <div class="flex items-center gap-3 min-w-0">
          <button type="button" id="owner-sidebar-toggle" class="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border border-slate-200 text-[#0747a1]" aria-label="Toggle owner menu">
            ${icon(state.ownerSidebarOpen ? 'x' : 'menu', 'w-5 h-5')}
          </button>
          <a href="#home" data-nav="home" class="flex items-center gap-2 shrink-0">
            <img src="${LOGO_SRC}" alt="LINK MY WORLD" class="h-10 sm:h-11 w-auto object-contain" />
            <div class="leading-tight hidden sm:block">
              <div class="font-display-brand italic font-extrabold text-lg text-[#063B8C] whitespace-nowrap">LINK <span class="text-[#eab308]">MY</span> WORLD</div>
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
          <div class="relative">
            <button type="button" id="btn-owner-notif" class="relative w-10 h-10 rounded-full hover:bg-slate-100 flex items-center justify-center text-[#0747a1]" aria-label="Owner alerts">
              ${icon('bell', 'w-5 h-5', 2.2)}
              ${bellCount > 0 ? `<span class="absolute top-1 right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#dc2626] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">${bellCount}</span>` : ''}
            </button>
            ${
              state.ownerNotificationsOpen
                ? `<div class="absolute right-0 mt-2 w-72 bg-white rounded-xl border border-slate-200 shadow-xl z-50 overflow-hidden text-xs">
                    <div class="bg-[#042454] text-white px-4 py-2.5 font-bold">Pending Owner Actions</div>
                    <div class="divide-y divide-slate-100">
                      <button type="button" data-owner-section="approval-centre" class="w-full text-left px-4 py-3 hover:bg-slate-50 flex justify-between"><span>Pending Submissions</span><strong>${submissions.filter((s) => s.status === 'pending').length}</strong></button>
                      <button type="button" data-owner-section="ai-escalated" class="w-full text-left px-4 py-3 hover:bg-slate-50 flex justify-between"><span>Open / Escalated Tickets</span><strong>${tickets.filter((t) => t.status === 'escalated' || t.status === 'open').length}</strong></button>
                      <button type="button" data-owner-section="contact-inbox" class="w-full text-left px-4 py-3 hover:bg-slate-50 flex justify-between"><span>New Contact Messages</span><strong>${props.contactMessages.filter((m) => m.status === 'new').length}</strong></button>
                      <button type="button" data-owner-section="appeals" class="w-full text-left px-4 py-3 hover:bg-slate-50 flex justify-between"><span>Pending Appeals</span><strong>${appeals.filter((a) => a.status === 'pending').length}</strong></button>
                    </div>
                  </div>`
                : ''
            }
          </div>

          <div class="relative">
            <button type="button" id="btn-owner-acct" class="flex items-center gap-2.5 rounded-full hover:bg-slate-50 pr-2 py-1 pl-1">
              ${renderOwnerAvatar(avatarUrl, 'w-9 h-9 border border-slate-200', 'text-xs')}
              <div class="hidden sm:block text-left leading-tight">
                <div class="text-xs font-extrabold text-[#042454]">Osas Ben</div>
                <div class="text-[11px] text-slate-500">${escapeHtml(OWNER_ADMIN_EMAIL)}</div>
              </div>
              ${icon('chevron-down', 'w-4 h-4 text-slate-500 hidden sm:block')}
            </button>
            ${
              state.ownerAccountMenuOpen
                ? `<div class="absolute right-0 mt-2 w-56 bg-white rounded-xl border border-slate-200 shadow-xl z-50 py-1.5 text-sm">
                    <a href="#dashboard" data-nav="dashboard" class="w-full text-left px-4 py-2 hover:bg-slate-50 font-semibold text-[#0f2544] flex items-center gap-2">${icon('user', 'w-4 h-4 text-[#0747a1]')}<span>Member View</span></a>
                    <a href="#home" data-nav="home" class="w-full text-left px-4 py-2 hover:bg-slate-50 font-semibold text-[#0f2544] flex items-center gap-2">${icon('globe', 'w-4 h-4 text-[#0747a1]')}<span>Public Website</span></a>
                    <div class="my-1 border-t border-slate-100"></div>
                    <button type="button" id="btn-owner-logout-menu" class="w-full text-left px-4 py-2 hover:bg-red-50 font-semibold text-red-700 flex items-center gap-2">${icon('log-out', 'w-4 h-4')}<span>Sign Out</span></button>
                  </div>`
                : ''
            }
          </div>
        </div>
      </header>

      <div class="flex flex-1 min-h-0 relative">
        ${state.ownerSidebarOpen ? `<div id="owner-sidebar-backdrop" class="lg:hidden fixed inset-0 z-30 bg-black/50"></div>` : ''}

        <!-- Dark Navy Collapsible Left Sidebar -->
        <aside class="${
          state.ownerSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        } fixed lg:static inset-y-0 left-0 z-30 w-64 shrink-0 bg-gradient-to-b from-[#042454] via-[#031d47] to-[#021536] text-white flex flex-col transition-transform duration-200 pt-16 lg:pt-0 overflow-y-auto">
          <!-- Owner Summary -->
          <div class="p-4 flex items-center gap-3 border-b border-white/10">
            ${renderOwnerAvatar(avatarUrl, 'w-14 h-14 border-2 border-[#3b82f6]', 'text-lg')}
            <div class="min-w-0 leading-tight">
              <div class="text-xs font-bold flex items-center gap-1.5 text-emerald-300">
                <span class="w-2 h-2 rounded-full bg-emerald-400"></span>
                <span>Online</span>
              </div>
              <div class="text-sm font-extrabold truncate mt-0.5">Osas Ben</div>
              <div class="text-xs text-[#f8c91c] font-bold flex items-center gap-1 mt-0.5">${icon('crown', 'w-3.5 h-3.5')}<span>Owner</span></div>
            </div>
          </div>

          <nav class="p-2.5 space-y-1 flex-1" aria-label="Owner dashboard navigation">
            <button type="button" data-owner-section="overview" class="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-colors text-left ${
              state.ownerSection === 'overview' ? 'bg-[#0b66f5] text-white' : 'text-blue-100 hover:bg-white/10'
            }">${icon('home', 'w-4 h-4')}<span>Dashboard</span></button>

            ${groups
              .map((g) => {
                const isExpanded =
                  state.ownerExpandedGroup === g.id ||
                  g.items.some((it) => it.section === state.ownerSection);
                const totalBadge = g.items.reduce((sum, it) => sum + (it.badge ?? 0), 0);
                return `
                  <div class="pt-0.5">
                    <button type="button" data-owner-group="${g.id}" class="w-full flex items-center justify-between gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-colors text-left ${
                      isExpanded ? 'bg-[#08469e] text-white' : 'text-blue-100 hover:bg-white/10'
                    }">
                      <span class="inline-flex items-center gap-2.5 min-w-0">${icon(g.iconName, 'w-4 h-4 shrink-0')}<span class="truncate">${escapeHtml(g.label)}</span></span>
                      <span class="flex items-center gap-1.5 shrink-0">
                        ${totalBadge > 0 ? `<span class="px-1.5 py-0.5 rounded-full bg-[#dc2626] text-[10px] font-bold text-white tabular-nums">${totalBadge}</span>` : ''}
                        ${icon('chevron-down', `w-3.5 h-3.5 transition-transform ${isExpanded ? 'rotate-180' : ''}`)}
                      </span>
                    </button>
                    ${
                      isExpanded
                        ? `<div class="mt-1 ml-3 pl-3 border-l border-white/15 space-y-0.5">
                            ${g.items
                              .map(
                                (it) => `
                              <button type="button" data-owner-section="${it.section}" class="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-left ${
                                  state.ownerSection === it.section ? 'bg-white/15 text-[#f8c91c]' : 'text-blue-100/90 hover:bg-white/10'
                                }">
                                <span class="truncate">${escapeHtml(it.label)}</span>
                                ${it.badge ? `<span class="px-1.5 rounded-full bg-[#dc2626] text-white text-[10px] font-bold tabular-nums">${it.badge}</span>` : ''}
                              </button>
                            `
                              )
                              .join('')}
                          </div>`
                        : ''
                    }
                  </div>
                `;
              })
              .join('')}

            <button type="button" id="btn-owner-logout" class="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-bold text-blue-100 hover:bg-red-500/20 text-left mt-2">
              ${icon('log-out', 'w-4 h-4')}<span>Sign Out</span>
            </button>
          </nav>

          <div class="p-3">
            <a href="#home" data-nav="home" class="block rounded-xl bg-gradient-to-br from-[#08469e] to-[#02193b] border border-blue-400/30 p-3 text-center">
              <img src="${LOGO_SRC}" alt="LINK MY WORLD" class="h-11 w-auto mx-auto object-contain mb-1" />
              <div class="font-display-brand italic font-extrabold text-sm text-white">LINK <span class="text-[#f8c91c]">MY</span> WORLD</div>
              <div class="text-[10px] text-blue-100 font-semibold">Connect • Discover • Grow</div>
            </a>
          </div>
        </aside>

        <main class="flex-1 min-w-0 p-3 sm:p-5 lg:p-6">
          ${
            feedback
              ? `<div class="mb-4 rounded-xl p-3.5 text-sm font-semibold border ${
                  feedback.kind === 'error'
                    ? 'bg-red-50 border-red-200 text-red-800'
                    : feedback.kind === 'success'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : 'bg-[#e8f2fd] border-[#b9d2f2] text-[#0747a1]'
                }">${escapeHtml(feedback.text)}</div>`
              : ''
          }
          ${renderMainContent(props)}
        </main>
      </div>

      <!-- Footer matching exact reference -->
      <footer class="bg-[#042454] text-white px-4 sm:px-6 py-3.5 flex flex-col md:flex-row items-center justify-between gap-3 text-xs">
        <div class="text-blue-200">© 2026 Link My World. All rights reserved.</div>
        <div class="flex flex-wrap justify-center gap-x-3 gap-y-1 text-blue-100">
          <a href="#privacy" data-nav="privacy" class="hover:text-[#f8c91c]">Privacy Policy</a><span>|</span>
          <a href="#terms" data-nav="terms" class="hover:text-[#f8c91c]">Terms of Service</a><span>|</span>
          <a href="#about" data-nav="about" class="hover:text-[#f8c91c]">About Us</a><span>|</span>
          <a href="#contact" data-nav="contact" class="hover:text-[#f8c91c]">Contact</a><span>|</span>
          <a href="#help" data-nav="help" class="hover:text-[#f8c91c]">Help</a><span>|</span>
          <a href="#faq" data-nav="faq" class="hover:text-[#f8c91c]">FAQ</a>
        </div>
        <div class="flex items-center gap-1.5">
          <span class="text-blue-200 mr-1">Follow Us:</span>
          <a href="https://facebook.com" target="_blank" rel="noopener noreferrer" class="w-6 h-6 rounded-full bg-[#1877f2] flex items-center justify-center">${socialIcon('facebook')}</a>
          <a href="https://youtube.com" target="_blank" rel="noopener noreferrer" class="w-6 h-6 rounded-full bg-[#ff0000] flex items-center justify-center">${socialIcon('youtube')}</a>
          <a href="https://instagram.com" target="_blank" rel="noopener noreferrer" class="w-6 h-6 rounded-full bg-[#dd2a7b] flex items-center justify-center">${socialIcon('instagram')}</a>
          <a href="https://x.com" target="_blank" rel="noopener noreferrer" class="w-6 h-6 rounded-full bg-[#111] border border-white/20 flex items-center justify-center">${socialIcon('x')}</a>
          <a href="https://linkedin.com" target="_blank" rel="noopener noreferrer" class="w-6 h-6 rounded-full bg-[#0a66c2] flex items-center justify-center">${socialIcon('linkedin')}</a>
        </div>
      </footer>

      <!-- Owner 8-Stage Submission Review Modal -->
      ${
        viewingSub
          ? `<div class="fixed inset-0 z-50 bg-[#042454]/70 flex items-center justify-center p-4" data-close-owner-modal="1">
              <div class="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto" onclick="event.stopPropagation()">
                <div class="bg-[#042454] text-white px-5 py-4 flex items-center justify-between gap-2 sticky top-0">
                  <div>
                    <h2 class="text-base font-extrabold">${escapeHtml(viewingSub.name)}</h2>
                    <div class="text-[11px] text-blue-200">${escapeHtml(viewingSub.type.toUpperCase())} · Waiting ${viewingSub.status === 'live' ? 'Published' : formatWaitingDuration(viewingSub.stageEnteredAt, nowMs)}</div>
                  </div>
                  <button type="button" data-close-owner-modal="1" class="w-8 h-8 rounded-full hover:bg-white/20 flex items-center justify-center">${icon('x', 'w-5 h-5')}</button>
                </div>
                <div class="p-5 space-y-4">
                  <div class="flex flex-wrap items-center gap-2">${renderStatusPill(viewingSub.status)} ${renderStageBadge(viewingSub.reviewStage)}</div>
                  <div class="flex items-start gap-3">
                    ${renderSubThumb(viewingSub, mediaCache)}
                    <div class="text-xs text-slate-600 space-y-1">
                      <div><strong>Category:</strong> ${escapeHtml(viewingSub.categoryName)}</div>
                      <div><strong>Country:</strong> ${escapeHtml(COUNTRY_BY_CODE.get(viewingSub.countryCode)?.name ?? viewingSub.countryCode)}</div>
                      ${
                        viewingSub.url && isValidHttpUrl(viewingSub.url)
                          ? `<div><strong>URL:</strong> <a href="${escapeHtml(viewingSub.url)}" target="_blank" rel="noopener noreferrer" class="text-[#0747a1] hover:underline">${escapeHtml(viewingSub.url)}</a></div>`
                          : viewingSub.url
                          ? `<div><strong>URL:</strong> ${escapeHtml(viewingSub.url)}</div>`
                          : ''
                      }
                      ${viewingSub.contactInfo ? `<div><strong>Contact:</strong> ${escapeHtml(viewingSub.contactInfo)}</div>` : ''}
                    </div>
                  </div>
                  <p class="text-xs text-slate-700 leading-relaxed bg-slate-50 rounded-xl p-3 border border-slate-200">${escapeHtml(viewingSub.description)}</p>

                  <!-- 8-Stage Approval Pipeline -->
                  <form id="owner-stage-form" data-sub-id="${escapeHtml(viewingSub.id)}" class="space-y-3 border-t border-slate-200 pt-4">
                    <label class="block text-xs font-extrabold text-[#042454]">Owner Review Note / Reason (sent to member notification)</label>
                    <textarea name="note" rows="2" maxlength="500" placeholder="Optional note, or required explanation for Changes Requested / Rejection / Block..." class="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs">${escapeHtml(viewingSub.changesRequestedNote || viewingSub.rejectionReason || viewingSub.adminNote)}</textarea>
                    <div class="text-[11px] font-bold text-slate-500">Advance Through 8-Stage Workflow:</div>
                    <div class="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                      ${APPROVAL_STAGES.filter((st) => st.isPipeline)
                        .map(
                          (st) => `<button type="submit" name="nextStage" value="${st.id}" class="px-2.5 py-2 rounded-lg text-[10px] font-extrabold border ${
                            st.id === 'go_live'
                              ? 'bg-[#16a34a] border-[#15803d] text-white'
                              : viewingSub.reviewStage === st.id
                              ? 'bg-[#042454] border-[#042454] text-[#f8c91c]'
                              : 'bg-slate-50 border-slate-300 text-[#0f2544] hover:bg-[#e8f2fd]'
                          }">${escapeHtml(st.label)}</button>`
                        )
                        .join('')}
                    </div>
                    <div class="flex flex-wrap gap-2 pt-2">
                      <button type="submit" name="nextStage" value="changes_requested" class="px-3 py-2 rounded-lg bg-amber-500 text-white text-xs font-bold">Request Changes</button>
                      <button type="submit" name="nextStage" value="rejected" class="px-3 py-2 rounded-lg bg-red-700 text-white text-xs font-bold">Reject</button>
                      <button type="submit" name="nextStage" value="blocked" class="px-3 py-2 rounded-lg bg-[#dc2626] text-white text-xs font-bold">Block</button>
                      <button type="submit" name="nextStage" value="suspended" class="px-3 py-2 rounded-lg bg-[#7e22ce] text-white text-xs font-bold">Suspend</button>
                    </div>
                  </form>
                </div>
              </div>
            </div>`
          : ''
      }

      <!-- Confirmation Modal for Submission ON/OFF Switch -->
      ${
        toggleConfirm
          ? `<div class="fixed inset-0 z-50 bg-[#042454]/70 flex items-center justify-center p-4" data-close-owner-modal="1">
              <form id="owner-confirm-toggle-form" data-ctrl-type="${toggleConfirm.type}" data-next-open="${toggleConfirm.nextOpen ? '1' : '0'}" class="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 space-y-4" onclick="event.stopPropagation()">
                <h2 class="text-lg font-extrabold text-[#042454]">${toggleConfirm.nextOpen ? 'Turn ON' : 'Turn OFF'} ${toggleConfirm.type === 'website' ? 'Website' : toggleConfirm.type === 'app' ? 'App' : 'Business'} Submissions?</h2>
                <p class="text-xs text-slate-600 leading-relaxed">
                  ${
                    toggleConfirm.nextOpen
                      ? 'Verified members will immediately be able to submit new listings of this type again.'
                      : 'New submissions of this type will be blocked immediately on the website, Member Dashboard, and Firestore rules. All existing pending and live listings stay completely safe.'
                  }
                </p>
                ${
                  !toggleConfirm.nextOpen
                    ? `<div><label class="block text-xs font-bold text-[#0f2544] mb-1">Optional Public Closure Reason</label><input name="reason" type="text" maxlength="300" placeholder="e.g., Temporarily paused during maintenance." class="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs" /></div>`
                    : ''
                }
                <div class="flex gap-2 justify-end pt-2">
                  <button type="button" data-close-owner-modal="1" class="px-4 py-2 rounded-lg border border-slate-300 text-xs font-bold">Cancel</button>
                  <button type="submit" class="px-4 py-2 rounded-lg text-white text-xs font-bold ${toggleConfirm.nextOpen ? 'bg-[#16a34a]' : 'bg-[#dc2626]'}">Confirm Change</button>
                </div>
              </form>
            </div>`
          : ''
      }

      <!-- Delete Submission Confirmation -->
      ${
        deleteSubConfirmId
          ? `<div class="fixed inset-0 z-50 bg-[#042454]/70 flex items-center justify-center p-4" data-close-owner-modal="1">
              <div class="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6 text-center space-y-4" onclick="event.stopPropagation()">
                <h2 class="text-lg font-extrabold text-[#042454]">Delete Submission?</h2>
                <p class="text-xs text-slate-600">This permanently removes the listing and its uploaded image from Firestore.</p>
                <div class="flex gap-2">
                  <button type="button" data-close-owner-modal="1" class="flex-1 py-2 rounded-lg border border-slate-300 text-xs font-bold">Cancel</button>
                  <button type="button" id="btn-owner-confirm-del-sub" data-sub-id="${escapeHtml(deleteSubConfirmId)}" class="flex-1 py-2 rounded-lg bg-[#dc2626] text-white text-xs font-bold">Delete</button>
                </div>
              </div>
            </div>`
          : ''
      }
    </div>
  `;
}
