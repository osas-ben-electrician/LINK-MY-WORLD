import { onAuthStateChanged, type User } from 'firebase/auth';
import type { Unsubscribe } from 'firebase/firestore';
import type {
  ActivityLogEntry,
  Advertisement,
  AIConversation,
  AIMessage,
  AISettings,
  Announcement,
  AppealRequest,
  AppState,
  AuthViewMode,
  ContactMessage,
  ContactTopic,
  DashboardSection,
  LanguageCode,
  ListingType,
  MemberModeration,
  MemberNotification,
  MemberProfile,
  MemberSubmission,
  OwnerSection,
  PlatformControls,
  ReviewStage,
  RouteId,
  SubmissionStatus,
  SupportTicket,
  WorldRegion,
} from './types';
import { CATEGORIES, CATEGORY_BY_ID } from './data/categories';
import { formatWaitingDuration, OWNER_ADMIN_EMAIL } from './constants';
import { renderAppHtml } from './components/renderApp';
import { renderMemberDashboard } from './components/renderDashboard';
import { renderOwnerDashboard } from './components/renderOwnerDashboard';
import { renderAiCustomerCareWidget } from './components/renderAiWidget';
import { auth } from './services/firebase';
import {
  changeMemberPassword,
  createMemberSubmission,
  defaultPlatformControls,
  deleteMemberSubmission,
  ensureAndLoadMemberProfile,
  formatFriendlyAuthError,
  loadSubmissionImage,
  logOutMember,
  markMemberNotificationRead,
  refreshEmailVerification,
  registerMember,
  resendVerificationLink,
  resizeImageToDataUrl,
  sendMemberPasswordReset,
  signInMember,
  signInWithGoogleMember,
  submitMemberAppeal,
  submitPublicContactMessage,
  subscribeMemberAppeals,
  subscribeMemberModeration,
  subscribeMemberNotifications,
  subscribeMemberSubmissions,
  subscribePlatformControls,
  subscribePublicLiveSubmissions,
  updateMemberProfile,
  updateMemberSubmission,
} from './services/memberService';
import {
  advanceSubmissionStage,
  deleteAdvertisement,
  deleteAnnouncement,
  deleteContactMessage,
  deleteSubmissionAsOwner,
  downloadPlatformBackupJson,
  isAuthorizedOwner,
  respondToAppeal,
  respondToSupportTicket,
  saveAdvertisement,
  saveAiSettings,
  saveAnnouncement,
  savePlatformControls,
  sendOwnerReplyToConversation,
  subscribeAllOwnerData,
  subscribeConversationMessages,
  updateContactMessage,
  updateMemberModeration,
} from './services/ownerService';
import {
  askAiCustomerCare,
  createSupportTicket,
  defaultAiSettings,
  persistMemberAiTurn,
  subscribeAiSettings,
  type AiChatLocalMessage,
} from './services/aiCareService';
import { isValidEmail, isValidHttpUrl } from './utils';

const VALID_ROUTES = new Set<RouteId>([
  'home',
  'explore',
  'categories',
  'countries',
  'submit',
  'about',
  'contact',
  'privacy',
  'terms',
  'help',
  'faq',
  'auth',
  'dashboard',
  'owner',
]);

const VALID_LANGS = new Set<LanguageCode>(['en', 'es', 'fr', 'ar', 'pt', 'zh']);

const PAGE_TITLES: Record<RouteId, string> = {
  home: 'LINK MY WORLD – Connect • Discover • Grow | 195 Countries',
  explore: 'Explore Websites, Apps & Businesses – LINK MY WORLD',
  categories: `All ${CATEGORIES.length} Individual Categories – LINK MY WORLD`,
  countries: 'All 195 Countries Directory – LINK MY WORLD',
  submit: 'Submit Website, App or Business – LINK MY WORLD',
  about: 'About Us – LINK MY WORLD',
  contact: 'Contact Us – LINK MY WORLD',
  privacy: 'Privacy Policy – LINK MY WORLD',
  terms: 'Terms of Service – LINK MY WORLD',
  help: 'Help Centre – LINK MY WORLD',
  faq: 'Frequently Asked Questions – LINK MY WORLD',
  auth: 'Member Sign In & Registration – LINK MY WORLD',
  dashboard: 'Member Private Dashboard – LINK MY WORLD',
  owner: 'Owner Private Dashboard – LINK MY WORLD',
};

function getInitialLanguage(): LanguageCode {
  try {
    const saved = localStorage.getItem('lmw_language') as LanguageCode | null;
    if (saved && VALID_LANGS.has(saved)) return saved;
  } catch {
    // ignore storage errors
  }
  return 'en';
}

function parseHashListingId(): string | null {
  const raw = window.location.hash.replace(/^#/, '').split('?')[0];
  if (raw.startsWith('listing/')) {
    const id = decodeURIComponent(raw.slice('listing/'.length)).trim();
    return /^[a-zA-Z0-9_-]{1,128}$/.test(id) ? id : null;
  }
  return null;
}

function parseRouteFromHash(): RouteId {
  const raw = window.location.hash.replace(/^#/, '').split('?')[0];
  if (raw.startsWith('listing/')) return 'explore';
  return VALID_ROUTES.has(raw as RouteId) ? (raw as RouteId) : 'home';
}

const state: AppState = {
  route: parseRouteFromHash(),
  searchQuery: '',
  selectedType: 'all',
  selectedCategoryId: '',
  selectedCountryCode: '',
  exploreSort: 'newest',
  exploreVisibleCount: 12,
  homeVisibleCount: { website: 8, app: 8, business: 8 },
  categorySearch: '',
  categoryLetter: 'all',
  countrySearch: '',
  countryRegion: 'all',
  submitType: 'website',
  language: getInitialLanguage(),
  mobileMenuOpen: false,
  authModal: null,
  selectedListingId: null,
  selectedLiveListingId: parseHashListingId(),
  authReady: false,
  isOnline: typeof navigator !== 'undefined' ? navigator.onLine : true,
  authView: 'signin',
  dashboardSection: 'overview',
  dashboardSidebarOpen: false,
  notificationsOpen: false,
  accountMenuOpen: false,
  editingSubmissionId: null,
  viewingSubmissionId: null,
  submissionStatusFilter: 'all',
  ownerSection: 'overview',
  ownerSidebarOpen: false,
  ownerNotificationsOpen: false,
  ownerAccountMenuOpen: false,
  ownerExpandedGroup: '',
  ownerViewingSubId: null,
  ownerSelectedConvId: null,
  aiWidgetOpen: false,
  aiTicketFormOpen: false,
};

// Runtime Firebase & UI caches
let currentUser: User | null = null;
let memberProfile: MemberProfile | null = null;
let memberAvatarUrl: string | null = null;
let memberSubmissions: MemberSubmission[] = [];
let memberNotifications: MemberNotification[] = [];
let memberModeration: MemberModeration | null = null;
let memberAppeals: AppealRequest[] = [];
const memberMediaCache = new Map<string, string>();
let publicLiveSubmissions: MemberSubmission[] = [];
let publicLiveLoaded = false;
const publicMediaCache = new Map<string, string>();
let platformControls: PlatformControls = defaultPlatformControls();
let aiSettings: AISettings = defaultAiSettings();

// Owner Dashboard live caches
let ownerSubmissions: MemberSubmission[] = [];
const ownerMediaCache = new Map<string, string>();
let ownerMembers: MemberProfile[] = [];
let ownerModerationMap = new Map<string, MemberModeration>();
let ownerLogs: ActivityLogEntry[] = [];
let ownerConversations: AIConversation[] = [];
let ownerSelectedConvMessages: AIMessage[] = [];
let ownerTickets: SupportTicket[] = [];
let ownerContactMessages: ContactMessage[] = [];
let ownerAppeals: AppealRequest[] = [];
let ownerAnnouncements: Announcement[] = [];
let ownerAds: Advertisement[] = [];

// Subscriptions
let unsubSubmissions: Unsubscribe | null = null;
let unsubNotifications: Unsubscribe | null = null;
let unsubModeration: Unsubscribe | null = null;
let unsubAppeals: Unsubscribe | null = null;
let ownerUnsubs: Unsubscribe[] = [];
let unsubConvMsgs: Unsubscribe | null = null;
let lastContactSentAt = 0;

// Transient form state
let authAvatarPreview: string | null = null;
let authFeedback: { kind: 'error' | 'success' | 'info'; text: string } | null = null;
let dashFeedback: { kind: 'error' | 'success' | 'info'; text: string } | null = null;
let ownerFeedback: { kind: 'error' | 'success' | 'info'; text: string } | null = null;
let pendingSubImageDataUrl: string | null = null;
let removeSubImageFlag = false;
let deleteConfirmId: string | null = null;
let ownerToggleConfirm: { type: 'website' | 'app' | 'business'; nextOpen: boolean } | null = null;
let ownerDeleteSubId: string | null = null;

// AI Customer Care widget state (separate mount to preserve focus)
const AI_SESSION_KEY = 'lmw_ai_chat_history';
let aiMessages: AiChatLocalMessage[] = loadSessionAiHistory();
let aiConvId: string | null = null;
let aiBusy = false;
let aiErrorText: string | null = null;
let aiTicketFeedback: { kind: 'error' | 'success'; text: string } | null = null;

const root = document.getElementById('root')!;
const aiMount = document.createElement('div');
aiMount.id = 'ai-widget-mount';
document.body.appendChild(aiMount);

function loadSessionAiHistory(): AiChatLocalMessage[] {
  try {
    const raw = sessionStorage.getItem(AI_SESSION_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed.slice(-24);
    }
  } catch {
    // ignore
  }
  return [];
}

function saveSessionAiHistory(): void {
  try {
    sessionStorage.setItem(AI_SESSION_KEY, JSON.stringify(aiMessages.slice(-24)));
  } catch {
    // ignore
  }
}

function renderAiWidget(): void {
  // Hide floating bubble inside Owner Dashboard where AI management lives directly
  if (state.route === 'owner') {
    aiMount.innerHTML = '';
    return;
  }
  aiMount.innerHTML = renderAiCustomerCareWidget({
    state,
    user: currentUser,
    aiSettings,
    controls: platformControls,
    messages: aiMessages,
    busy: aiBusy,
    errorText: aiErrorText,
    ticketFeedback: aiTicketFeedback,
  });
  bindAiWidgetControls();
  const scrollBox = document.getElementById('ai-care-messages');
  if (scrollBox) scrollBox.scrollTop = scrollBox.scrollHeight;
}

function render(preserveFocusId?: string, selectionStart?: number | null): void {
  document.title = PAGE_TITLES[state.route];
  document.documentElement.lang = state.language;
  document.documentElement.dir =
    state.route === 'dashboard' || state.route === 'owner'
      ? 'ltr'
      : state.language === 'ar'
      ? 'rtl'
      : 'ltr';

  // Protect Owner Private Dashboard strictly
  if (state.route === 'owner') {
    if (!state.authReady) {
      root.innerHTML = `<div class="min-h-screen flex items-center justify-center bg-[#eef4fc] text-[#0747a1] font-bold text-sm">Verifying authorized owner session...</div>`;
      renderAiWidget();
      return;
    }
    if (!isAuthorizedOwner(currentUser)) {
      cleanupOwnerListeners();
      root.innerHTML = `
        <div class="min-h-screen bg-[#eef4fc] flex items-center justify-center p-4">
          <div class="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-md w-full p-7 text-center space-y-4">
            <img src="/logo-link-my-world.png" alt="LINK MY WORLD" class="h-14 mx-auto object-contain" />
            <h1 class="text-xl font-extrabold text-[#042454]">Owner Access Restricted</h1>
            <p class="text-sm text-slate-600 leading-relaxed">
              The LINK MY WORLD Owner Dashboard is strictly reserved for the verified authorized owner account (<strong>${OWNER_ADMIN_EMAIL}</strong>). Server-side Firestore rules enforce this restriction.
            </p>
            <div class="flex gap-2.5 justify-center pt-2">
              <button type="button" data-nav="home" class="px-4 py-2.5 rounded-lg border border-slate-300 text-sm font-bold text-[#0f2544]">Public Home</button>
              <button type="button" data-open-auth="signin" class="px-4 py-2.5 rounded-lg bg-[#0854b8] text-white text-sm font-bold">Owner Sign In</button>
            </div>
          </div>
        </div>
      `;
      renderAiWidget();
      return;
    }

    ensureOwnerListeners();
    root.innerHTML = renderOwnerDashboard({
      state,
      user: currentUser!,
      avatarUrl: memberAvatarUrl ?? currentUser!.photoURL ?? null,
      controls: platformControls,
      aiSettings,
      submissions: ownerSubmissions,
      mediaCache: ownerMediaCache,
      members: ownerMembers,
      moderationMap: ownerModerationMap,
      logs: ownerLogs,
      conversations: ownerConversations,
      selectedConvMessages: ownerSelectedConvMessages,
      tickets: ownerTickets,
      contactMessages: ownerContactMessages,
      appeals: ownerAppeals,
      announcements: ownerAnnouncements,
      ads: ownerAds,
      feedback: ownerFeedback,
      toggleConfirm: ownerToggleConfirm,
      deleteSubConfirmId: ownerDeleteSubId,
      nowMs: Date.now(),
    });
    bindDynamicControls();
    renderAiWidget();
    return;
  }

  // Protect the private Member Dashboard route
  if (state.route === 'dashboard') {
    if (!state.authReady) {
      root.innerHTML = `<div class="min-h-screen flex items-center justify-center bg-[#eef4fc] text-[#0747a1] font-bold text-sm">Loading your secure dashboard...</div>`;
      renderAiWidget();
      return;
    }
    if (!currentUser || !currentUser.emailVerified || !memberProfile) {
      root.innerHTML = renderAppHtml(
        { ...state, route: 'auth' },
        {
          currentUser,
          memberProfile,
          authAvatarPreview,
          authFeedback:
            authFeedback ??
            (currentUser && !currentUser.emailVerified
              ? null
              : { kind: 'info', text: 'Please sign in or create an account to access your private Member Dashboard.' }),
          publicLive: publicLiveSubmissions,
          publicMediaCache,
          liveLoaded: publicLiveLoaded,
          controls: platformControls,
        }
      );
      bindDynamicControls();
      renderAiWidget();
      return;
    }

    const editingSub = state.editingSubmissionId
      ? memberSubmissions.find((s) => s.id === state.editingSubmissionId) ?? null
      : null;
    const previewUrl = removeSubImageFlag
      ? null
      : pendingSubImageDataUrl ?? (editingSub?.hasImage ? memberMediaCache.get(editingSub.id) ?? null : null);

    root.innerHTML = renderMemberDashboard({
      state,
      user: currentUser,
      profile: memberProfile,
      avatarUrl: memberAvatarUrl,
      submissions: memberSubmissions,
      mediaCache: memberMediaCache,
      pendingSubImagePreview: previewUrl,
      feedback: dashFeedback,
      deleteConfirmId,
      controls: platformControls,
      notifications: memberNotifications,
      moderation: memberModeration,
      appeals: memberAppeals,
      nowMs: Date.now(),
    });
    bindDynamicControls();
    renderAiWidget();
    return;
  }

  root.innerHTML = renderAppHtml(state, {
    currentUser,
    memberProfile,
    authAvatarPreview,
    authFeedback,
    publicLive: publicLiveSubmissions,
    publicMediaCache,
    liveLoaded: publicLiveLoaded,
    controls: platformControls,
  });
  bindDynamicControls();
  renderAiWidget();

  if (preserveFocusId) {
    const el = document.getElementById(preserveFocusId) as HTMLInputElement | null;
    if (el) {
      el.focus();
      if (typeof selectionStart === 'number') {
        try {
          el.setSelectionRange(selectionStart, selectionStart);
        } catch {
          // ignore
        }
      }
    }
  }
}

function navigate(route: RouteId, scrollTop = true): void {
  state.route = route;
  state.mobileMenuOpen = false;
  state.dashboardSidebarOpen = false;
  state.notificationsOpen = false;
  state.accountMenuOpen = false;
  state.ownerSidebarOpen = false;
  state.ownerNotificationsOpen = false;
  state.ownerAccountMenuOpen = false;
  state.authModal = null;
  state.selectedListingId = null;
  state.selectedLiveListingId = null;

  const targetHash = `#${route}`;
  if (window.location.hash !== targetHash) {
    window.history.pushState(null, '', targetHash);
  }
  render();
  if (scrollTop) {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}

function cleanupMemberListener(): void {
  if (unsubSubmissions) {
    unsubSubmissions();
    unsubSubmissions = null;
  }
  if (unsubNotifications) {
    unsubNotifications();
    unsubNotifications = null;
  }
  if (unsubModeration) {
    unsubModeration();
    unsubModeration = null;
  }
  if (unsubAppeals) {
    unsubAppeals();
    unsubAppeals = null;
  }
  memberSubmissions = [];
  memberNotifications = [];
  memberModeration = null;
  memberAppeals = [];
  memberProfile = null;
  memberAvatarUrl = null;
  memberMediaCache.clear();
  aiConvId = null;
}

function cleanupOwnerListeners(): void {
  ownerUnsubs.forEach((u) => u());
  ownerUnsubs = [];
  if (unsubConvMsgs) {
    unsubConvMsgs();
    unsubConvMsgs = null;
  }
  ownerSubmissions = [];
  ownerMediaCache.clear();
  ownerMembers = [];
  ownerModerationMap = new Map();
  ownerLogs = [];
  ownerConversations = [];
  ownerSelectedConvMessages = [];
  ownerTickets = [];
  ownerContactMessages = [];
  ownerAppeals = [];
  ownerAnnouncements = [];
  ownerAds = [];
}

function ensureOwnerListeners(): void {
  if (ownerUnsubs.length > 0 || !isAuthorizedOwner(currentUser)) return;
  ownerUnsubs = subscribeAllOwnerData({
    onSubmissions: (rows) => {
      ownerSubmissions = rows;
      rows.forEach((r) => {
        if (r.hasImage && !ownerMediaCache.has(r.id)) {
          loadSubmissionImage(r.id).then((url) => {
            if (url) {
              ownerMediaCache.set(r.id, url);
              if (state.route === 'owner') render();
            }
          });
        }
      });
      if (state.route === 'owner') render();
    },
    onMembers: (rows) => {
      ownerMembers = rows;
      if (state.route === 'owner') render();
    },
    onModeration: (map) => {
      ownerModerationMap = map;
      if (state.route === 'owner') render();
    },
    onLogs: (rows) => {
      ownerLogs = rows;
      if (state.route === 'owner') render();
    },
    onConversations: (rows) => {
      ownerConversations = rows;
      if (state.route === 'owner') render();
    },
    onTickets: (rows) => {
      ownerTickets = rows;
      if (state.route === 'owner') render();
    },
    onContactMessages: (rows) => {
      ownerContactMessages = rows;
      if (state.route === 'owner') render();
    },
    onAppeals: (rows) => {
      ownerAppeals = rows;
      if (state.route === 'owner') render();
    },
    onAnnouncements: (rows) => {
      ownerAnnouncements = rows;
      if (state.route === 'owner') render();
    },
    onAds: (rows) => {
      ownerAds = rows;
      if (state.route === 'owner') render();
    },
  });
}

async function hydrateMemberData(user: User): Promise<void> {
  if (!user.emailVerified) {
    cleanupMemberListener();
    cleanupOwnerListeners();
    render();
    return;
  }
  try {
    const loaded = await ensureAndLoadMemberProfile(user);
    memberProfile = loaded.profile;
    memberAvatarUrl = loaded.avatarDataUrl;
  } catch (err) {
    authFeedback = { kind: 'error', text: formatFriendlyAuthError(err) };
    render();
    return;
  }

  if (unsubSubmissions) unsubSubmissions();
  unsubSubmissions = subscribeMemberSubmissions(user.uid, (rows) => {
    memberSubmissions = rows;
    rows.forEach((row) => {
      if (row.hasImage && !memberMediaCache.has(row.id)) {
        loadSubmissionImage(row.id).then((url) => {
          if (url) {
            memberMediaCache.set(row.id, url);
            if (state.route === 'dashboard') render();
          }
        });
      }
    });
    if (state.route === 'dashboard') render();
  });

  if (unsubNotifications) unsubNotifications();
  unsubNotifications = subscribeMemberNotifications(user.uid, (rows) => {
    memberNotifications = rows;
    if (state.route === 'dashboard') render();
  });

  if (unsubModeration) unsubModeration();
  unsubModeration = subscribeMemberModeration(user.uid, (mod) => {
    memberModeration = mod;
    if (state.route === 'dashboard') render();
  });

  if (unsubAppeals) unsubAppeals();
  unsubAppeals = subscribeMemberAppeals(user.uid, (rows) => {
    memberAppeals = rows;
    if (state.route === 'dashboard') render();
  });

  if (state.route === 'auth') {
    if (isAuthorizedOwner(user)) {
      state.route = 'owner';
      window.history.replaceState(null, '', '#owner');
    } else {
      state.route = 'dashboard';
      window.history.replaceState(null, '', '#dashboard');
    }
  }
  render();
}

function startPublicLiveSubscription(): void {
  subscribePublicLiveSubmissions(
    (rows) => {
      publicLiveLoaded = true;
      publicLiveSubmissions = rows;
      const liveIds = new Set(rows.map((r) => r.id));
      for (const cachedId of Array.from(publicMediaCache.keys())) {
        if (!liveIds.has(cachedId)) publicMediaCache.delete(cachedId);
      }
      if (state.selectedLiveListingId && !liveIds.has(state.selectedLiveListingId)) {
        state.selectedLiveListingId = null;
        if (window.location.hash.startsWith('#listing/')) {
          window.history.replaceState(null, '', `#${state.route}`);
        }
      }
      rows.forEach((row) => {
        if (row.hasImage && !publicMediaCache.has(row.id)) {
          loadSubmissionImage(row.id).then((url) => {
            if (url && publicLiveSubmissions.some((s) => s.id === row.id)) {
              publicMediaCache.set(row.id, url);
              if (state.route === 'home' || state.route === 'explore' || state.selectedLiveListingId === row.id) {
                render();
              }
            }
          });
        }
      });
      if (state.route === 'home' || state.route === 'explore' || state.selectedLiveListingId) {
        render();
      }
    },
    () => {
      publicLiveLoaded = true;
      if (state.route === 'home' || state.route === 'explore') render();
    }
  );
}

async function sendAiUserMessage(rawText: string): Promise<void> {
  const message = rawText.trim();
  if (!message || aiBusy) return;

  const nowIso = new Date().toISOString();
  aiMessages.push({
    id: `u_${Date.now()}`,
    role: 'user',
    text: message,
    createdAt: nowIso,
  });
  aiBusy = true;
  aiErrorText = null;
  saveSessionAiHistory();
  renderAiWidget();

  try {
    const result = await askAiCustomerCare({
      message,
      history: aiMessages.slice(0, -1),
      controls: platformControls,
      aiSettings,
      user: currentUser,
      profile: memberProfile,
      moderation: memberModeration,
      submissions: memberSubmissions,
    });

    aiMessages.push({
      id: `a_${Date.now()}`,
      role: 'assistant',
      text: result.reply,
      createdAt: new Date().toISOString(),
      unresolved: result.unresolved,
      shouldCreateTicket: result.shouldCreateTicket,
      escalateToOwner: result.escalateToOwner,
      suggestedAction: result.suggestedAction,
    });
    saveSessionAiHistory();

    // Persist signed-in member conversation securely to Firestore
    if (currentUser && currentUser.emailVerified) {
      const isNew = !aiConvId;
      if (!aiConvId) {
        aiConvId = `conv_${currentUser.uid}_${Date.now()}`;
      }
      persistMemberAiTurn({
        user: currentUser,
        visitorName: memberProfile ? `${memberProfile.firstName} ${memberProfile.lastName}`.trim() : currentUser.displayName || 'Member',
        convId: aiConvId,
        isNew,
        userText: message,
        assistantText: result.reply,
        unresolved: result.unresolved,
        escalated: result.escalateToOwner,
      }).catch(() => {
        // non-blocking persistence error
      });
    }
  } catch (err) {
    aiErrorText = err instanceof Error ? err.message : 'Unable to reach AI Customer Care.';
  } finally {
    aiBusy = false;
    renderAiWidget();
  }
}

function bindAiWidgetControls(): void {
  const openBtn = document.getElementById('btn-open-ai-widget');
  if (openBtn) {
    openBtn.addEventListener('click', () => {
      state.aiWidgetOpen = true;
      aiErrorText = null;
      renderAiWidget();
    });
  }
  const closeBtn = document.getElementById('btn-close-ai-widget');
  if (closeBtn) {
    closeBtn.addEventListener('click', () => {
      state.aiWidgetOpen = false;
      renderAiWidget();
    });
  }
  const toggleTicketBtn = document.getElementById('btn-toggle-ai-ticket');
  if (toggleTicketBtn) {
    toggleTicketBtn.addEventListener('click', () => {
      state.aiTicketFormOpen = !state.aiTicketFormOpen;
      aiTicketFeedback = null;
      renderAiWidget();
    });
  }
  const aiForm = document.getElementById('ai-care-form') as HTMLFormElement | null;
  if (aiForm) {
    aiForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const input = document.getElementById('ai-care-input') as HTMLTextAreaElement | null;
      if (input && input.value.trim()) {
        const val = input.value;
        input.value = '';
        void sendAiUserMessage(val);
      }
    });
    const input = document.getElementById('ai-care-input') as HTMLTextAreaElement | null;
    if (input) {
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
          e.preventDefault();
          if (input.value.trim()) {
            const val = input.value;
            input.value = '';
            void sendAiUserMessage(val);
          }
        }
      });
    }
  }
  const ticketForm = document.getElementById('ai-ticket-form') as HTMLFormElement | null;
  if (ticketForm && currentUser && currentUser.emailVerified) {
    ticketForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const data = new FormData(ticketForm);
      const subject = String(data.get('subject') ?? '').trim();
      const description = String(data.get('description') ?? '').trim();
      const category = String(data.get('category') ?? 'general') as SupportTicket['category'];
      const escalate = Boolean(data.get('escalate')) || category === 'escalated';
      if (subject.length < 3 || description.length < 10) {
        aiTicketFeedback = { kind: 'error', text: 'Please enter a subject (3+ chars) and details (10+ chars).' };
        renderAiWidget();
        return;
      }
      try {
        await createSupportTicket(currentUser!, {
          subject,
          description,
          category,
          escalated: escalate,
          aiSummary: aiMessages.slice(-4).map((m) => `${m.role}: ${m.text.slice(0, 100)}`).join(' | '),
        });
        aiTicketFeedback = {
          kind: 'success',
          text: escalate
            ? 'Escalated ticket submitted to the platform owner. You will receive a notification when reviewed.'
            : 'Support ticket submitted successfully.',
        };
        ticketForm.reset();
      } catch (err) {
        aiTicketFeedback = { kind: 'error', text: err instanceof Error ? err.message : 'Could not submit ticket.' };
      }
      renderAiWidget();
    });
  }
}

aiMount.addEventListener('click', (event) => {
  const target = event.target as HTMLElement | null;
  if (!target) return;
  const chip = target.closest('[data-ai-chip]') as HTMLElement | null;
  if (chip) {
    void sendAiUserMessage(chip.dataset.aiChip || '');
    return;
  }
  const prefill = target.closest('[data-open-ai-ticket-prefill]') as HTMLElement | null;
  if (prefill) {
    state.aiTicketFormOpen = true;
    aiTicketFeedback = null;
    renderAiWidget();
    return;
  }
  const openAuth = target.closest('[data-open-auth]') as HTMLElement | null;
  if (openAuth) {
    state.aiWidgetOpen = false;
    state.authView = openAuth.dataset.openAuth === 'signup' ? 'register' : 'signin';
    navigate('auth');
  }
});

function bindDynamicControls(): void {
  // Public mobile menu
  const mobileToggle = document.getElementById('mobile-menu-toggle');
  if (mobileToggle) {
    mobileToggle.addEventListener('click', () => {
      state.mobileMenuOpen = !state.mobileMenuOpen;
      render();
    });
  }

  // Dashboard mobile sidebar toggle
  const dashToggle = document.getElementById('dash-sidebar-toggle');
  if (dashToggle) {
    dashToggle.addEventListener('click', () => {
      state.dashboardSidebarOpen = !state.dashboardSidebarOpen;
      render();
    });
  }
  const dashBackdrop = document.getElementById('dash-sidebar-backdrop');
  if (dashBackdrop) {
    dashBackdrop.addEventListener('click', () => {
      state.dashboardSidebarOpen = false;
      render();
    });
  }

  // Owner mobile sidebar toggle
  const ownerToggle = document.getElementById('owner-sidebar-toggle');
  if (ownerToggle) {
    ownerToggle.addEventListener('click', () => {
      state.ownerSidebarOpen = !state.ownerSidebarOpen;
      render();
    });
  }
  const ownerBackdrop = document.getElementById('owner-sidebar-backdrop');
  if (ownerBackdrop) {
    ownerBackdrop.addEventListener('click', () => {
      state.ownerSidebarOpen = false;
      render();
    });
  }

  // Member Notifications & Account Menu toggles
  const notifBtn = document.getElementById('btn-toggle-notifications');
  if (notifBtn) {
    notifBtn.addEventListener('click', () => {
      state.notificationsOpen = !state.notificationsOpen;
      state.accountMenuOpen = false;
      render();
    });
  }
  const acctBtn = document.getElementById('btn-toggle-account-menu');
  if (acctBtn) {
    acctBtn.addEventListener('click', () => {
      state.accountMenuOpen = !state.accountMenuOpen;
      state.notificationsOpen = false;
      render();
    });
  }

  // Owner Notifications & Account Menu toggles
  const ownerNotifBtn = document.getElementById('btn-owner-notif');
  if (ownerNotifBtn) {
    ownerNotifBtn.addEventListener('click', () => {
      state.ownerNotificationsOpen = !state.ownerNotificationsOpen;
      state.ownerAccountMenuOpen = false;
      render();
    });
  }
  const ownerAcctBtn = document.getElementById('btn-owner-acct');
  if (ownerAcctBtn) {
    ownerAcctBtn.addEventListener('click', () => {
      state.ownerAccountMenuOpen = !state.ownerAccountMenuOpen;
      state.ownerNotificationsOpen = false;
      render();
    });
  }

  // Hero search form
  const heroSearchForm = document.getElementById('hero-search-form') as HTMLFormElement | null;
  if (heroSearchForm) {
    heroSearchForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const input = document.getElementById('hero-search-input') as HTMLInputElement | null;
      state.searchQuery = input ? input.value : '';
      state.selectedType = 'all';
      state.selectedCategoryId = '';
      state.selectedCountryCode = '';
      navigate('explore');
    });
  }

  // Public explore live filters
  const exploreSearch = document.getElementById('explore-search-input') as HTMLInputElement | null;
  if (exploreSearch) {
    exploreSearch.addEventListener('input', () => {
      const pos = exploreSearch.selectionStart;
      state.searchQuery = exploreSearch.value;
      state.exploreVisibleCount = 12;
      render('explore-search-input', pos);
    });
  }
  const exploreCat = document.getElementById('explore-category-select') as HTMLSelectElement | null;
  if (exploreCat) {
    exploreCat.addEventListener('change', () => {
      state.selectedCategoryId = exploreCat.value;
      state.exploreVisibleCount = 12;
      render();
    });
  }
  const exploreCountry = document.getElementById('explore-country-select') as HTMLSelectElement | null;
  if (exploreCountry) {
    exploreCountry.addEventListener('change', () => {
      state.selectedCountryCode = exploreCountry.value;
      state.exploreVisibleCount = 12;
      render();
    });
  }
  const exploreSort = document.getElementById('explore-sort-select') as HTMLSelectElement | null;
  if (exploreSort) {
    exploreSort.addEventListener('change', () => {
      const val = exploreSort.value;
      state.exploreSort = val === 'oldest' || val === 'name' ? val : 'newest';
      render();
    });
  }
  const exploreLoadMore = document.getElementById('explore-load-more');
  if (exploreLoadMore) {
    exploreLoadMore.addEventListener('click', () => {
      state.exploreVisibleCount += 12;
      render();
    });
  }
  ['explore-clear-filters', 'explore-clear-filters-empty'].forEach((id) => {
    const btn = document.getElementById(id);
    if (btn) {
      btn.addEventListener('click', () => {
        state.searchQuery = '';
        state.selectedType = 'all';
        state.selectedCategoryId = '';
        state.selectedCountryCode = '';
        state.exploreSort = 'newest';
        state.exploreVisibleCount = 12;
        render();
      });
    }
  });

  // Categories & Countries live search
  const categorySearch = document.getElementById('category-search-input') as HTMLInputElement | null;
  if (categorySearch) {
    categorySearch.addEventListener('input', () => {
      const pos = categorySearch.selectionStart;
      state.categorySearch = categorySearch.value;
      render('category-search-input', pos);
    });
  }
  const countrySearch = document.getElementById('country-search-input') as HTMLInputElement | null;
  if (countrySearch) {
    countrySearch.addEventListener('input', () => {
      const pos = countrySearch.selectionStart;
      state.countrySearch = countrySearch.value;
      render('country-search-input', pos);
    });
  }

  // Language selectors (public footer + owner dashboard)
  ['footer-language-select', 'owner-lang-select'].forEach((id) => {
    const langSelect = document.getElementById(id) as HTMLSelectElement | null;
    if (langSelect) {
      langSelect.addEventListener('change', () => {
        const next = langSelect.value as LanguageCode;
        if (VALID_LANGS.has(next)) {
          state.language = next;
          try {
            localStorage.setItem('lmw_language', next);
          } catch {
            // ignore
          }
          render();
        }
      });
    }
  });

  // ── Auth Forms ─────────────────────────────────────────────────
  const regPhoto = document.getElementById('reg-photo') as HTMLInputElement | null;
  if (regPhoto) {
    regPhoto.addEventListener('change', async () => {
      const file = regPhoto.files?.[0];
      if (!file) return;
      try {
        authAvatarPreview = await resizeImageToDataUrl(file, 160, 75000, 0.78);
        authFeedback = null;
      } catch (err) {
        authFeedback = { kind: 'error', text: err instanceof Error ? err.message : 'Invalid photo.' };
      }
      render();
    });
  }

  const registerForm = document.getElementById('member-register-form') as HTMLFormElement | null;
  if (registerForm) {
    registerForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const data = new FormData(registerForm);
      const firstName = String(data.get('firstName') ?? '').trim();
      const lastName = String(data.get('lastName') ?? '').trim();
      const email = String(data.get('email') ?? '').trim();
      const confirmEmail = String(data.get('confirmEmail') ?? '').trim();
      const password = String(data.get('password') ?? '');
      const confirmPassword = String(data.get('confirmPassword') ?? '');
      const countryCode = String(data.get('countryCode') ?? 'US');

      if (!firstName || !lastName) {
        authFeedback = { kind: 'error', text: 'Please enter both your First Name and Second Name.' };
        render();
        return;
      }
      if (!isValidEmail(email)) {
        authFeedback = { kind: 'error', text: 'Please enter a valid email address.' };
        render();
        return;
      }
      if (email.toLowerCase() !== confirmEmail.toLowerCase()) {
        authFeedback = { kind: 'error', text: 'Both email addresses must match.' };
        render();
        return;
      }
      if (password.length < 8) {
        authFeedback = { kind: 'error', text: 'Password must be at least 8 characters long.' };
        render();
        return;
      }
      if (password !== confirmPassword) {
        authFeedback = { kind: 'error', text: 'Both password entries must match.' };
        render();
        return;
      }

      authFeedback = { kind: 'info', text: 'Creating your account and sending confirmation link...' };
      render();

      try {
        await registerMember({
          firstName,
          lastName,
          email,
          password,
          countryCode,
          avatarDataUrl: authAvatarPreview,
        });
        authAvatarPreview = null;
        authFeedback = {
          kind: 'success',
          text: 'Account created! Please click the secure confirmation link sent to your email address.',
        };
      } catch (err) {
        authFeedback = { kind: 'error', text: formatFriendlyAuthError(err) };
      }
      render();
    });
  }

  const signInForm = document.getElementById('member-signin-form') as HTMLFormElement | null;
  if (signInForm) {
    signInForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const data = new FormData(signInForm);
      const email = String(data.get('email') ?? '').trim();
      const password = String(data.get('password') ?? '');
      if (!isValidEmail(email) || !password) {
        authFeedback = { kind: 'error', text: 'Please enter your registered email address and password.' };
        render();
        return;
      }
      try {
        const user = await signInMember(email, password);
        authFeedback = null;
        if (!user.emailVerified) {
          authFeedback = {
            kind: 'info',
            text: 'Your email address is not yet confirmed. Click the confirmation link sent to your inbox, then press refresh.',
          };
          render();
        } else if (isAuthorizedOwner(user)) {
          navigate('owner');
        } else {
          navigate('dashboard');
        }
      } catch (err) {
        authFeedback = { kind: 'error', text: formatFriendlyAuthError(err) };
        render();
      }
    });
  }

  const googleBtn = document.getElementById('btn-google-signin');
  if (googleBtn) {
    googleBtn.addEventListener('click', async () => {
      try {
        const user = await signInWithGoogleMember();
        authFeedback = null;
        navigate(isAuthorizedOwner(user) ? 'owner' : 'dashboard');
      } catch (err) {
        authFeedback = { kind: 'error', text: formatFriendlyAuthError(err) };
        render();
      }
    });
  }

  const forgotForm = document.getElementById('member-forgot-form') as HTMLFormElement | null;
  if (forgotForm) {
    forgotForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = String(new FormData(forgotForm).get('email') ?? '').trim();
      if (!isValidEmail(email)) {
        authFeedback = { kind: 'error', text: 'Please enter a valid registered email address.' };
        render();
        return;
      }
      try {
        await sendMemberPasswordReset(email);
        authFeedback = {
          kind: 'success',
          text: 'If an account exists for that email, a secure password reset link has been sent to your inbox.',
        };
      } catch (err) {
        authFeedback = { kind: 'error', text: formatFriendlyAuthError(err) };
      }
      render();
    });
  }

  const refreshVerifyBtn = document.getElementById('btn-refresh-verification');
  if (refreshVerifyBtn) {
    refreshVerifyBtn.addEventListener('click', async () => {
      if (!currentUser) return;
      try {
        const verified = await refreshEmailVerification(currentUser);
        if (verified) {
          authFeedback = null;
          await hydrateMemberData(currentUser);
          navigate(isAuthorizedOwner(currentUser) ? 'owner' : 'dashboard');
        } else {
          authFeedback = {
            kind: 'info',
            text: 'Email confirmation link has not been clicked yet. Please check your inbox and try again.',
          };
          render();
        }
      } catch (err) {
        authFeedback = { kind: 'error', text: formatFriendlyAuthError(err) };
        render();
      }
    });
  }

  const resendVerifyBtn = document.getElementById('btn-resend-verification');
  if (resendVerifyBtn) {
    resendVerifyBtn.addEventListener('click', async () => {
      if (!currentUser) return;
      try {
        await resendVerificationLink(currentUser);
        authFeedback = {
          kind: 'success',
          text: `A fresh confirmation link has been sent to ${currentUser.email}.`,
        };
      } catch (err) {
        authFeedback = { kind: 'error', text: formatFriendlyAuthError(err) };
      }
      render();
    });
  }

  ['btn-member-logout', 'btn-menu-logout', 'btn-owner-logout', 'btn-owner-logout-menu'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener('click', async () => {
        await logOutMember();
        cleanupMemberListener();
        cleanupOwnerListeners();
        authFeedback = null;
        dashFeedback = null;
        ownerFeedback = null;
        navigate('home');
      });
    }
  });

  // ── Member Dashboard Forms ─────────────────────────────────────
  const subImageInput = document.getElementById('dash-sub-image') as HTMLInputElement | null;
  if (subImageInput) {
    subImageInput.addEventListener('change', async () => {
      const file = subImageInput.files?.[0];
      if (!file) return;
      try {
        pendingSubImageDataUrl = await resizeImageToDataUrl(file, 640, 140000, 0.78);
        removeSubImageFlag = false;
        dashFeedback = null;
      } catch (err) {
        dashFeedback = { kind: 'error', text: err instanceof Error ? err.message : 'Invalid image file.' };
      }
      render();
    });
  }

  const removeSubImgBtn = document.getElementById('btn-remove-sub-image');
  if (removeSubImgBtn) {
    removeSubImgBtn.addEventListener('click', () => {
      pendingSubImageDataUrl = null;
      removeSubImageFlag = true;
      render();
    });
  }

  const cancelEditBtn = document.getElementById('btn-cancel-edit-sub');
  if (cancelEditBtn) {
    cancelEditBtn.addEventListener('click', () => {
      state.editingSubmissionId = null;
      pendingSubImageDataUrl = null;
      removeSubImageFlag = false;
      dashFeedback = null;
      state.dashboardSection = 'submissions';
      render();
    });
  }

  const dashSubForm = document.getElementById('dashboard-submission-form') as HTMLFormElement | null;
  if (dashSubForm && currentUser) {
    dashSubForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const type = (dashSubForm.dataset.subType as ListingType) || 'website';
      const data = new FormData(dashSubForm);
      const name = String(data.get('name') ?? '').trim();
      const url = String(data.get('url') ?? '').trim();
      const categoryId = String(data.get('categoryId') ?? '').trim();
      const countryCode = String(data.get('countryCode') ?? '').trim();
      const location = String(data.get('location') ?? '').trim();
      const contactInfo = String(data.get('contactInfo') ?? '').trim();
      const description = String(data.get('description') ?? '').trim();
      const platformRaw = String(data.get('platform') ?? '');
      const platform: '' | 'android' | 'ios' | 'android-ios' | 'web-pwa' =
        platformRaw === 'android' ||
        platformRaw === 'ios' ||
        platformRaw === 'android-ios' ||
        platformRaw === 'web-pwa'
          ? platformRaw
          : '';

      if (name.length < 2) {
        dashFeedback = { kind: 'error', text: 'Please enter a valid name (at least 2 characters).' };
        render();
        return;
      }
      if (type !== 'business' && !url) {
        dashFeedback = { kind: 'error', text: 'Please provide a valid URL starting with https:// or http://.' };
        render();
        return;
      }
      if (url && !isValidHttpUrl(url)) {
        dashFeedback = { kind: 'error', text: 'Links must start with https:// or http://.' };
        render();
        return;
      }
      if (!categoryId || !CATEGORY_BY_ID.has(categoryId)) {
        dashFeedback = { kind: 'error', text: 'Please select an individual category.' };
        render();
        return;
      }
      if (!countryCode) {
        dashFeedback = { kind: 'error', text: 'Please select one country from the 195-country list.' };
        render();
        return;
      }
      if (type === 'business' && !location) {
        dashFeedback = { kind: 'error', text: 'Please provide your business location.' };
        render();
        return;
      }
      if (type === 'business' && !contactInfo) {
        dashFeedback = { kind: 'error', text: 'Please provide public contact information for your business.' };
        render();
        return;
      }
      if (description.length < 15) {
        dashFeedback = { kind: 'error', text: 'Please write a short description (at least 15 characters).' };
        render();
        return;
      }

      const categoryName = CATEGORY_BY_ID.get(categoryId)!.name;
      const input = {
        type,
        name,
        url,
        description,
        categoryId,
        categoryName,
        countryCode,
        location,
        contactInfo,
        platform,
        imageDataUrl: pendingSubImageDataUrl,
      };

      try {
        if (state.editingSubmissionId) {
          const existing = memberSubmissions.find((s) => s.id === state.editingSubmissionId);
          if (!existing) throw new Error('Submission not found.');
          const resubmit = existing.reviewStage === 'changes_requested';
          await updateMemberSubmission(
            currentUser!,
            existing.id,
            input,
            existing.hasImage,
            removeSubImageFlag,
            resubmit
          );
          if (pendingSubImageDataUrl) memberMediaCache.set(existing.id, pendingSubImageDataUrl);
          if (removeSubImageFlag) memberMediaCache.delete(existing.id);
          state.editingSubmissionId = null;
          pendingSubImageDataUrl = null;
          removeSubImageFlag = false;
          dashFeedback = {
            kind: 'success',
            text: resubmit
              ? 'Changes saved and listing resubmitted for review!'
              : 'Your listing changes have been saved.',
          };
          state.dashboardSection = 'submissions';
        } else {
          const newId = await createMemberSubmission(currentUser!, input);
          if (pendingSubImageDataUrl) memberMediaCache.set(newId, pendingSubImageDataUrl);
          pendingSubImageDataUrl = null;
          removeSubImageFlag = false;
          dashFeedback = {
            kind: 'success',
            text: 'Submission received (Stage 1). Waiting timer started — it will go live only after final owner approval.',
          };
          state.dashboardSection = 'overview';
        }
      } catch (err) {
        dashFeedback = { kind: 'error', text: err instanceof Error ? err.message : 'Could not save submission.' };
      }
      render();
    });
  }

  const appealForm = document.getElementById('member-appeal-form') as HTMLFormElement | null;
  if (appealForm && currentUser) {
    appealForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const reason = String(new FormData(appealForm).get('reason') ?? '').trim();
      if (reason.length < 15) {
        dashFeedback = { kind: 'error', text: 'Please explain your appeal (at least 15 characters).' };
        render();
        return;
      }
      try {
        await submitMemberAppeal(currentUser!, reason);
        dashFeedback = { kind: 'success', text: 'Appeal request submitted to the platform owner.' };
        appealForm.reset();
      } catch (err) {
        dashFeedback = { kind: 'error', text: err instanceof Error ? err.message : 'Could not submit appeal.' };
      }
      render();
    });
  }

  const confirmDelBtn = document.getElementById('btn-confirm-delete-sub');
  if (confirmDelBtn) {
    confirmDelBtn.addEventListener('click', async () => {
      const id = confirmDelBtn.dataset.confirmId;
      if (!id) return;
      const target = memberSubmissions.find((s) => s.id === id);
      try {
        await deleteMemberSubmission(id, Boolean(target?.hasImage));
        memberMediaCache.delete(id);
        deleteConfirmId = null;
        dashFeedback = { kind: 'success', text: 'Submission deleted.' };
      } catch (err) {
        dashFeedback = { kind: 'error', text: err instanceof Error ? err.message : 'Could not delete submission.' };
      }
      render();
    });
  }

  // Profile Settings & Avatar Upload
  const settingsAvatarInput = document.getElementById('settings-avatar-input') as HTMLInputElement | null;
  if (settingsAvatarInput && currentUser && memberProfile) {
    settingsAvatarInput.addEventListener('change', async () => {
      const file = settingsAvatarInput.files?.[0];
      if (!file) return;
      try {
        const dataUrl = await resizeImageToDataUrl(file, 160, 75000, 0.78);
        const res = await updateMemberProfile(
          currentUser!,
          {
            firstName: memberProfile!.firstName,
            lastName: memberProfile!.lastName,
            countryCode: memberProfile!.countryCode,
            avatarDataUrl: dataUrl,
          },
          memberProfile!.hasAvatar
        );
        memberProfile!.hasAvatar = res.hasAvatar;
        memberAvatarUrl = dataUrl;
        dashFeedback = { kind: 'success', text: 'Profile photo updated.' };
      } catch (err) {
        dashFeedback = { kind: 'error', text: err instanceof Error ? err.message : 'Could not update photo.' };
      }
      render();
    });
  }

  const removeAvatarBtn = document.getElementById('btn-remove-avatar');
  if (removeAvatarBtn && currentUser && memberProfile) {
    removeAvatarBtn.addEventListener('click', async () => {
      try {
        await updateMemberProfile(
          currentUser!,
          {
            firstName: memberProfile!.firstName,
            lastName: memberProfile!.lastName,
            countryCode: memberProfile!.countryCode,
            removeAvatar: true,
          },
          memberProfile!.hasAvatar
        );
        memberProfile!.hasAvatar = false;
        memberAvatarUrl = currentUser!.photoURL || null;
        dashFeedback = { kind: 'success', text: 'Profile photo removed.' };
      } catch (err) {
        dashFeedback = { kind: 'error', text: err instanceof Error ? err.message : 'Could not remove photo.' };
      }
      render();
    });
  }

  const profileForm = document.getElementById('profile-settings-form') as HTMLFormElement | null;
  if (profileForm && currentUser && memberProfile) {
    profileForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const data = new FormData(profileForm);
      const firstName = String(data.get('firstName') ?? '').trim();
      const lastName = String(data.get('lastName') ?? '').trim();
      const countryCode = String(data.get('countryCode') ?? 'US');
      if (!firstName || !lastName) {
        dashFeedback = { kind: 'error', text: 'First Name and Second Name cannot be empty.' };
        render();
        return;
      }
      try {
        await updateMemberProfile(
          currentUser!,
          { firstName, lastName, countryCode },
          memberProfile!.hasAvatar
        );
        memberProfile = { ...memberProfile!, firstName, lastName, countryCode };
        dashFeedback = { kind: 'success', text: 'Your profile details have been saved.' };
      } catch (err) {
        dashFeedback = { kind: 'error', text: formatFriendlyAuthError(err) };
      }
      render();
    });
  }

  const changePwForm = document.getElementById('change-password-form') as HTMLFormElement | null;
  if (changePwForm && currentUser) {
    changePwForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const data = new FormData(changePwForm);
      const currentPw = String(data.get('currentPassword') ?? '');
      const newPw = String(data.get('newPassword') ?? '');
      const confirmPw = String(data.get('confirmPassword') ?? '');
      if (newPw.length < 8) {
        dashFeedback = { kind: 'error', text: 'New password must be at least 8 characters long.' };
        render();
        return;
      }
      if (newPw !== confirmPw) {
        dashFeedback = { kind: 'error', text: 'New password entries must match.' };
        render();
        return;
      }
      try {
        await changeMemberPassword(currentUser!, currentPw, newPw);
        dashFeedback = { kind: 'success', text: 'Password updated successfully.' };
        changePwForm.reset();
      } catch (err) {
        dashFeedback = { kind: 'error', text: formatFriendlyAuthError(err) };
      }
      render();
    });
  }

  // ── Owner Dashboard Forms ──────────────────────────────────────
  const ownerStageForm = document.getElementById('owner-stage-form') as HTMLFormElement | null;
  if (ownerStageForm && currentUser && isAuthorizedOwner(currentUser)) {
    ownerStageForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const submitter = (e as SubmitEvent).submitter as HTMLButtonElement | null;
      const nextStage = submitter?.value as ReviewStage | undefined;
      const subId = ownerStageForm.dataset.subId;
      const target = ownerSubmissions.find((s) => s.id === subId);
      if (!nextStage || !target) return;
      const note = String(new FormData(ownerStageForm).get('note') ?? '').trim();
      try {
        await advanceSubmissionStage(currentUser!, target, nextStage, note);
        state.ownerViewingSubId = null;
        ownerFeedback = {
          kind: 'success',
          text: nextStage === 'go_live' ? `"${target.name}" is now LIVE publicly!` : `Stage updated for "${target.name}".`,
        };
      } catch (err) {
        ownerFeedback = { kind: 'error', text: err instanceof Error ? err.message : 'Could not update stage.' };
      }
      render();
    });
  }

  const ownerConfirmToggleForm = document.getElementById('owner-confirm-toggle-form') as HTMLFormElement | null;
  if (ownerConfirmToggleForm && currentUser && isAuthorizedOwner(currentUser)) {
    ownerConfirmToggleForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const type = ownerConfirmToggleForm.dataset.ctrlType as 'website' | 'app' | 'business';
      const nextOpen = ownerConfirmToggleForm.dataset.nextOpen === '1';
      const reason = String(new FormData(ownerConfirmToggleForm).get('reason') ?? '').trim();
      const nextState = {
        websiteOpen: type === 'website' ? nextOpen : platformControls.websiteOpen,
        websiteReason: type === 'website' ? (nextOpen ? '' : reason) : platformControls.websiteReason,
        appOpen: type === 'app' ? nextOpen : platformControls.appOpen,
        appReason: type === 'app' ? (nextOpen ? '' : reason) : platformControls.appReason,
        businessOpen: type === 'business' ? nextOpen : platformControls.businessOpen,
        businessReason: type === 'business' ? (nextOpen ? '' : reason) : platformControls.businessReason,
        reviewTargetText: platformControls.reviewTargetText,
        changedLabel: `${type.toUpperCase()} submissions turned ${nextOpen ? 'ON' : 'OFF'}${reason ? ` (${reason})` : ''}`,
      };
      try {
        await savePlatformControls(currentUser!, nextState, platformControls);
        ownerToggleConfirm = null;
        ownerFeedback = { kind: 'success', text: nextState.changedLabel };
      } catch (err) {
        ownerFeedback = { kind: 'error', text: err instanceof Error ? err.message : 'Could not update switch.' };
      }
      render();
    });
  }

  const reviewTargetForm = document.getElementById('owner-review-target-form') as HTMLFormElement | null;
  if (reviewTargetForm && currentUser && isAuthorizedOwner(currentUser)) {
    reviewTargetForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const reviewTargetText = String(new FormData(reviewTargetForm).get('reviewTargetText') ?? '').trim();
      try {
        await savePlatformControls(
          currentUser!,
          {
            websiteOpen: platformControls.websiteOpen,
            websiteReason: platformControls.websiteReason,
            appOpen: platformControls.appOpen,
            appReason: platformControls.appReason,
            businessOpen: platformControls.businessOpen,
            businessReason: platformControls.businessReason,
            reviewTargetText,
            changedLabel: reviewTargetText ? `Updated review target notice` : `Cleared review target notice`,
          },
          platformControls
        );
        ownerFeedback = { kind: 'success', text: 'Review target notice saved.' };
      } catch (err) {
        ownerFeedback = { kind: 'error', text: err instanceof Error ? err.message : 'Could not save notice.' };
      }
      render();
    });
  }

  const ownerDelBtn = document.getElementById('btn-owner-confirm-del-sub');
  if (ownerDelBtn && currentUser && isAuthorizedOwner(currentUser)) {
    ownerDelBtn.addEventListener('click', async () => {
      const subId = ownerDelBtn.dataset.subId;
      const target = ownerSubmissions.find((s) => s.id === subId);
      if (!target) return;
      try {
        await deleteSubmissionAsOwner(currentUser!, target);
        ownerDeleteSubId = null;
        ownerFeedback = { kind: 'success', text: `Deleted "${target.name}".` };
      } catch (err) {
        ownerFeedback = { kind: 'error', text: err instanceof Error ? err.message : 'Could not delete submission.' };
      }
      render();
    });
  }

  const aiSettingsForm = document.getElementById('owner-ai-settings-form') as HTMLFormElement | null;
  if (aiSettingsForm && currentUser && isAuthorizedOwner(currentUser)) {
    aiSettingsForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const data = new FormData(aiSettingsForm);
      try {
        await saveAiSettings(currentUser!, {
          welcomeMessage: String(data.get('welcomeMessage') ?? ''),
          knowledgeBase: String(data.get('knowledgeBase') ?? ''),
          humanSupportOnline: Boolean(data.get('humanSupportOnline')),
        });
        ownerFeedback = { kind: 'success', text: 'AI Customer Care knowledge and settings saved.' };
      } catch (err) {
        ownerFeedback = { kind: 'error', text: err instanceof Error ? err.message : 'Could not save AI settings.' };
      }
      render();
    });
  }

  const convReplyForm = document.getElementById('owner-conv-reply-form') as HTMLFormElement | null;
  if (convReplyForm && currentUser && isAuthorizedOwner(currentUser)) {
    convReplyForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const convId = convReplyForm.dataset.convId;
      const conv = ownerConversations.find((c) => c.id === convId);
      const reply = String(new FormData(convReplyForm).get('reply') ?? '').trim();
      if (!conv || !reply) return;
      try {
        await sendOwnerReplyToConversation(currentUser!, conv, reply);
        ownerFeedback = { kind: 'success', text: 'Owner reply sent to member.' };
        convReplyForm.reset();
      } catch (err) {
        ownerFeedback = { kind: 'error', text: err instanceof Error ? err.message : 'Could not send reply.' };
      }
      render();
    });
  }

  document.querySelectorAll('.owner-ticket-reply-form').forEach((formEl) => {
    formEl.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!currentUser || !isAuthorizedOwner(currentUser)) return;
      const f = formEl as HTMLFormElement;
      const ticket = ownerTickets.find((t) => t.id === f.dataset.ticketId);
      if (!ticket) return;
      const data = new FormData(f);
      try {
        await respondToSupportTicket(
          currentUser!,
          ticket,
          String(data.get('status') ?? 'open') as SupportTicket['status'],
          String(data.get('reply') ?? '')
        );
        ownerFeedback = { kind: 'success', text: `Updated ticket "${ticket.subject}".` };
      } catch (err) {
        ownerFeedback = { kind: 'error', text: err instanceof Error ? err.message : 'Could not update ticket.' };
      }
      render();
    });
  });

  document.querySelectorAll('.owner-mod-form').forEach((formEl) => {
    formEl.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!currentUser || !isAuthorizedOwner(currentUser)) return;
      const f = formEl as HTMLFormElement;
      const submitter = (e as SubmitEvent).submitter as HTMLButtonElement | null;
      const modAction = submitter?.value || 'strike';
      const memberId = f.dataset.memberId || '';
      const memberEmail = f.dataset.memberEmail || '';
      const currentStrikes = Number(f.dataset.currentStrikes || 0);
      const reason = String(new FormData(f).get('reason') ?? '').trim();
      const strikes = modAction === 'strike' ? currentStrikes + 1 : modAction === 'active' ? 0 : currentStrikes;
      const status: 'active' | 'suspended' | 'banned' =
        modAction === 'suspended' ? 'suspended' : modAction === 'banned' ? 'banned' : 'active';
      try {
        await updateMemberModeration(currentUser!, {
          memberId,
          memberEmail,
          strikes,
          status,
          reason,
        });
        ownerFeedback = { kind: 'success', text: `Updated account moderation for ${memberEmail}.` };
      } catch (err) {
        ownerFeedback = { kind: 'error', text: err instanceof Error ? err.message : 'Could not update moderation.' };
      }
      render();
    });
  });

  document.querySelectorAll('.owner-appeal-form').forEach((formEl) => {
    formEl.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!currentUser || !isAuthorizedOwner(currentUser)) return;
      const f = formEl as HTMLFormElement;
      const submitter = (e as SubmitEvent).submitter as HTMLButtonElement | null;
      const decision = submitter?.value === 'approved' ? 'approved' : 'rejected';
      const appeal = ownerAppeals.find((a) => a.id === f.dataset.appealId);
      if (!appeal) return;
      const responseText = String(new FormData(f).get('response') ?? '').trim();
      try {
        await respondToAppeal(currentUser!, appeal, decision, responseText);
        ownerFeedback = { kind: 'success', text: `Appeal ${decision} for ${appeal.email}.` };
      } catch (err) {
        ownerFeedback = { kind: 'error', text: err instanceof Error ? err.message : 'Could not update appeal.' };
      }
      render();
    });
  });

  const annForm = document.getElementById('owner-announcement-form') as HTMLFormElement | null;
  if (annForm && currentUser && isAuthorizedOwner(currentUser)) {
    annForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const data = new FormData(annForm);
      try {
        await saveAnnouncement(currentUser!, {
          title: String(data.get('title') ?? ''),
          body: String(data.get('body') ?? ''),
          active: true,
        });
        ownerFeedback = { kind: 'success', text: 'Announcement published.' };
        annForm.reset();
      } catch (err) {
        ownerFeedback = { kind: 'error', text: err instanceof Error ? err.message : 'Could not publish announcement.' };
      }
      render();
    });
  }

  const adForm = document.getElementById('owner-ad-form') as HTMLFormElement | null;
  if (adForm && currentUser && isAuthorizedOwner(currentUser)) {
    adForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const data = new FormData(adForm);
      const targetUrl = String(data.get('targetUrl') ?? '').trim();
      if (targetUrl && !isValidHttpUrl(targetUrl)) {
        ownerFeedback = { kind: 'error', text: 'Ad URL must start with https:// or http://.' };
        render();
        return;
      }
      try {
        await saveAdvertisement(currentUser!, {
          title: String(data.get('title') ?? ''),
          description: String(data.get('description') ?? ''),
          targetUrl,
          placement: String(data.get('placement') ?? 'home_banner') as Advertisement['placement'],
          active: true,
        });
        ownerFeedback = { kind: 'success', text: 'Advertisement slot saved.' };
        adForm.reset();
      } catch (err) {
        ownerFeedback = { kind: 'error', text: err instanceof Error ? err.message : 'Could not save advertisement.' };
      }
      render();
    });
  }

  const backupBtn = document.getElementById('btn-owner-download-backup');
  if (backupBtn) {
    backupBtn.addEventListener('click', () => {
      downloadPlatformBackupJson({
        exportedAt: new Date().toISOString(),
        platform: 'LINK MY WORLD',
        controls: platformControls,
        aiSettings,
        submissions: ownerSubmissions,
        members: ownerMembers,
        tickets: ownerTickets,
        contactMessages: ownerContactMessages,
        appeals: ownerAppeals,
        announcements: ownerAnnouncements,
        advertisements: ownerAds,
        logs: ownerLogs,
      });
      ownerFeedback = { kind: 'success', text: 'Backup JSON downloaded.' };
      render();
    });
  }

  // Owner Contact Us inbox update forms
  document.querySelectorAll<HTMLFormElement>('.owner-contact-update-form').forEach((form) => {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!currentUser || !isAuthorizedOwner(currentUser)) return;
      const msgId = form.dataset.contactId;
      const msg = ownerContactMessages.find((m) => m.id === msgId);
      if (!msg) return;
      const data = new FormData(form);
      const statusRaw = String(data.get('status') ?? 'read');
      const status: ContactMessage['status'] =
        statusRaw === 'new' || statusRaw === 'resolved' ? statusRaw : 'read';
      const ownerNote = String(data.get('ownerNote') ?? '').trim();
      try {
        await updateContactMessage(currentUser, msg, status, ownerNote);
        ownerFeedback = { kind: 'success', text: `Updated message from ${msg.name}.` };
      } catch (err) {
        ownerFeedback = { kind: 'error', text: err instanceof Error ? err.message : 'Could not update message.' };
      }
      render();
    });
  });

  // Public contact form persisted to Firestore contact_messages inbox
  const contactForm = document.getElementById('contact-form') as HTMLFormElement | null;
  if (contactForm) {
    contactForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const feedback = document.getElementById('contact-form-feedback');
      const submitBtn = document.getElementById('contact-submit-btn') as HTMLButtonElement | null;
      if (!feedback) return;
      const data = new FormData(contactForm);
      const honeypot = String(data.get('website') ?? '').trim();
      if (honeypot) {
        contactForm.reset();
        return;
      }
      const name = String(data.get('name') ?? '').trim();
      const email = String(data.get('email') ?? '').trim();
      const topicRaw = String(data.get('topic') ?? 'general').trim() as ContactTopic;
      const message = String(data.get('message') ?? '').trim();
      feedback.classList.remove('hidden', 'bg-red-50', 'text-red-800', 'border-red-200', 'bg-emerald-50', 'text-emerald-900', 'border-emerald-200');
      feedback.classList.add('border');

      if (Date.now() - lastContactSentAt < 15_000) {
        feedback.classList.add('bg-red-50', 'text-red-800', 'border-red-200');
        feedback.textContent = 'Please wait a few seconds before sending another message.';
        return;
      }
      if (name.length < 2) {
        feedback.classList.add('bg-red-50', 'text-red-800', 'border-red-200');
        feedback.textContent = 'Please enter your name (at least 2 characters).';
        return;
      }
      if (!isValidEmail(email)) {
        feedback.classList.add('bg-red-50', 'text-red-800', 'border-red-200');
        feedback.textContent = 'Please enter a valid email address.';
        return;
      }
      if (message.length < 10) {
        feedback.classList.add('bg-red-50', 'text-red-800', 'border-red-200');
        feedback.textContent = 'Please enter a message of at least 10 characters.';
        return;
      }

      if (submitBtn) submitBtn.disabled = true;
      try {
        await submitPublicContactMessage({ name, email, topic: topicRaw, message });
        lastContactSentAt = Date.now();
        contactForm.reset();
        feedback.classList.add('bg-emerald-50', 'text-emerald-900', 'border-emerald-200');
        feedback.textContent = 'Message sent! Your inquiry has been delivered to our platform owner support inbox.';
      } catch (err) {
        feedback.classList.add('bg-red-50', 'text-red-800', 'border-red-200');
        feedback.textContent = err instanceof Error ? `Could not send message: ${err.message}` : 'Could not send message right now. Please try again.';
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    });
  }
}

// Delegated clicks
root.addEventListener('click', (event) => {
  const target = event.target as HTMLElement | null;
  if (!target) return;

  const navEl = target.closest('[data-nav]') as HTMLElement | null;
  if (navEl) {
    event.preventDefault();
    const route = navEl.dataset.nav as RouteId;
    if (VALID_ROUTES.has(route)) {
      if (route === 'home') {
        state.searchQuery = '';
        state.selectedCategoryId = '';
        state.selectedCountryCode = '';
        state.selectedType = 'all';
      }
      navigate(route);
    }
    return;
  }

  const openAuthEl = target.closest('[data-open-auth]') as HTMLElement | null;
  if (openAuthEl) {
    state.authView = openAuthEl.dataset.openAuth === 'signup' ? 'register' : 'signin';
    authFeedback = null;
    navigate('auth');
    return;
  }

  const authTabEl = target.closest('[data-auth-tab]') as HTMLElement | null;
  if (authTabEl) {
    state.authView = (authTabEl.dataset.authTab as AuthViewMode) ?? 'signin';
    authFeedback = null;
    render();
    return;
  }

  // Owner sidebar group / section clicks
  const ownerGroupEl = target.closest('[data-owner-group]') as HTMLElement | null;
  if (ownerGroupEl) {
    const grp = ownerGroupEl.dataset.ownerGroup || '';
    state.ownerExpandedGroup = state.ownerExpandedGroup === grp ? '' : grp;
    render();
    return;
  }

  const ownerSecEl = target.closest('[data-owner-section]') as HTMLElement | null;
  if (ownerSecEl) {
    state.ownerSection = (ownerSecEl.dataset.ownerSection as OwnerSection) ?? 'overview';
    state.ownerSidebarOpen = false;
    state.ownerNotificationsOpen = false;
    state.ownerAccountMenuOpen = false;
    ownerFeedback = null;
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }

  const ownerViewSubEl = target.closest('[data-owner-view-sub]') as HTMLElement | null;
  if (ownerViewSubEl) {
    state.ownerViewingSubId = ownerViewSubEl.dataset.ownerViewSub ?? null;
    render();
    return;
  }

  const ownerDelSubEl = target.closest('[data-owner-del-sub]') as HTMLElement | null;
  if (ownerDelSubEl) {
    ownerDeleteSubId = ownerDelSubEl.dataset.ownerDelSub ?? null;
    render();
    return;
  }

  const toggleCtrlEl = target.closest('[data-toggle-control]') as HTMLElement | null;
  if (toggleCtrlEl) {
    const type = toggleCtrlEl.dataset.toggleControl as 'website' | 'app' | 'business';
    const nextOpen = toggleCtrlEl.dataset.nextOpen === '1';
    ownerToggleConfirm = { type, nextOpen };
    render();
    return;
  }

  const closeOwnerModal = target.closest('[data-close-owner-modal]') as HTMLElement | null;
  if (closeOwnerModal) {
    state.ownerViewingSubId = null;
    ownerToggleConfirm = null;
    ownerDeleteSubId = null;
    render();
    return;
  }

  const ownerSelConv = target.closest('[data-owner-select-conv]') as HTMLElement | null;
  if (ownerSelConv) {
    const convId = ownerSelConv.dataset.ownerSelectConv ?? null;
    state.ownerSelectedConvId = convId;
    if (unsubConvMsgs) {
      unsubConvMsgs();
      unsubConvMsgs = null;
    }
    if (convId) {
      unsubConvMsgs = subscribeConversationMessages(convId, (msgs) => {
        ownerSelectedConvMessages = msgs;
        if (state.route === 'owner') render();
      });
    }
    render();
    return;
  }

  const delAnnEl = target.closest('[data-owner-del-ann]') as HTMLElement | null;
  if (delAnnEl && isAuthorizedOwner(currentUser)) {
    deleteAnnouncement(delAnnEl.dataset.ownerDelAnn || '').then(() => {
      ownerFeedback = { kind: 'success', text: 'Announcement deleted.' };
      render();
    });
    return;
  }

  const delAdEl = target.closest('[data-owner-del-ad]') as HTMLElement | null;
  if (delAdEl && isAuthorizedOwner(currentUser)) {
    deleteAdvertisement(delAdEl.dataset.ownerDelAd || '').then(() => {
      ownerFeedback = { kind: 'success', text: 'Advertisement removed.' };
      render();
    });
    return;
  }

  // Member notification click
  const readNotifEl = target.closest('[data-read-notif]') as HTMLElement | null;
  if (readNotifEl) {
    const notifId = readNotifEl.dataset.readNotif || '';
    const link = (readNotifEl.dataset.notifLink || 'overview') as DashboardSection;
    void markMemberNotificationRead(notifId);
    state.notificationsOpen = false;
    state.dashboardSection = link;
    render();
    return;
  }

  const dashSectionEl = target.closest('[data-dash-section]') as HTMLElement | null;
  if (dashSectionEl) {
    const next = dashSectionEl.dataset.dashSection as DashboardSection;
    state.dashboardSection = next;
    state.dashboardSidebarOpen = false;
    state.accountMenuOpen = false;
    state.notificationsOpen = false;
    if (next !== 'post-website' && next !== 'post-app' && next !== 'post-business') {
      state.editingSubmissionId = null;
      pendingSubImageDataUrl = null;
      removeSubImageFlag = false;
    }
    dashFeedback = null;
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }

  const dashFilterEl = target.closest('[data-dash-filter]') as HTMLElement | null;
  if (dashFilterEl) {
    state.submissionStatusFilter = (dashFilterEl.dataset.dashFilter as 'all' | SubmissionStatus) ?? 'all';
    state.dashboardSection = 'submissions';
    state.dashboardSidebarOpen = false;
    render();
    return;
  }

  const viewSubEl = target.closest('[data-view-sub]') as HTMLElement | null;
  if (viewSubEl) {
    state.viewingSubmissionId = viewSubEl.dataset.viewSub ?? null;
    state.notificationsOpen = false;
    render();
    return;
  }

  const editSubEl = target.closest('[data-edit-sub]') as HTMLElement | null;
  if (editSubEl) {
    const id = editSubEl.dataset.editSub;
    const sub = memberSubmissions.find((s) => s.id === id);
    if (sub && (sub.status === 'pending' || sub.status === 'live')) {
      state.editingSubmissionId = sub.id;
      state.viewingSubmissionId = null;
      pendingSubImageDataUrl = null;
      removeSubImageFlag = false;
      dashFeedback = null;
      state.dashboardSection =
        sub.type === 'website' ? 'post-website' : sub.type === 'app' ? 'post-app' : 'post-business';
      render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    return;
  }

  const deleteSubEl = target.closest('[data-delete-sub]') as HTMLElement | null;
  if (deleteSubEl) {
    deleteConfirmId = deleteSubEl.dataset.deleteSub ?? null;
    render();
    return;
  }

  const closeDashModalEl = target.closest('[data-close-dash-modal]') as HTMLElement | null;
  if (closeDashModalEl) {
    state.viewingSubmissionId = null;
    deleteConfirmId = null;
    render();
    return;
  }

  const openSubmitEl = target.closest('[data-open-submit]') as HTMLElement | null;
  if (openSubmitEl) {
    const type = (openSubmitEl.dataset.openSubmit as ListingType) ?? 'website';
    if (currentUser && currentUser.emailVerified && memberProfile) {
      state.editingSubmissionId = null;
      pendingSubImageDataUrl = null;
      removeSubImageFlag = false;
      dashFeedback = null;
      state.dashboardSection =
        type === 'website' ? 'post-website' : type === 'app' ? 'post-app' : 'post-business';
      navigate('dashboard');
    } else {
      state.authView = 'register';
      authFeedback = {
        kind: 'info',
        text: 'Create a free member account or sign in to submit your website, mobile app, or business.',
      };
      navigate('auth');
    }
    return;
  }

  const catSelectEl = target.closest('[data-category-select]') as HTMLElement | null;
  if (catSelectEl) {
    state.selectedCategoryId = catSelectEl.dataset.categorySelect ?? '';
    state.selectedType = 'all';
    state.selectedCountryCode = '';
    state.searchQuery = '';
    state.exploreVisibleCount = 12;
    navigate('explore');
    return;
  }

  const countrySelectEl = target.closest('[data-country-select]') as HTMLElement | null;
  if (countrySelectEl) {
    state.selectedCountryCode = countrySelectEl.dataset.countrySelect ?? '';
    state.selectedCategoryId = '';
    state.selectedType = 'all';
    state.searchQuery = '';
    state.exploreVisibleCount = 12;
    navigate('explore');
    return;
  }

  const viewTypeEl = target.closest('[data-view-type]') as HTMLElement | null;
  if (viewTypeEl) {
    state.selectedType = (viewTypeEl.dataset.viewType as ListingType) ?? 'all';
    state.selectedCategoryId = '';
    state.selectedCountryCode = '';
    state.searchQuery = '';
    state.exploreVisibleCount = 12;
    navigate('explore');
    return;
  }

  const filterTypeEl = target.closest('[data-filter-type]') as HTMLElement | null;
  if (filterTypeEl) {
    state.selectedType = (filterTypeEl.dataset.filterType as AppState['selectedType']) ?? 'all';
    state.exploreVisibleCount = 12;
    render();
    return;
  }

  const homeLoadMoreEl = target.closest('[data-home-load-more]') as HTMLElement | null;
  if (homeLoadMoreEl) {
    const type = (homeLoadMoreEl.dataset.homeLoadMore as ListingType) ?? 'website';
    state.homeVisibleCount = {
      ...state.homeVisibleCount,
      [type]: (state.homeVisibleCount[type] || 8) + 8,
    };
    render();
    return;
  }

  const submitTabEl = target.closest('[data-submit-tab]') as HTMLElement | null;
  if (submitTabEl) {
    const type = (submitTabEl.dataset.submitTab as ListingType) ?? 'website';
    state.submitType = type;
    render();
    return;
  }

  const submitGoDashEl = target.closest('[data-submit-go-dashboard]') as HTMLElement | null;
  if (submitGoDashEl) {
    const type = (submitGoDashEl.dataset.submitGoDashboard as ListingType) ?? 'website';
    state.editingSubmissionId = null;
    pendingSubImageDataUrl = null;
    removeSubImageFlag = false;
    dashFeedback = null;
    state.dashboardSection =
      type === 'website' ? 'post-website' : type === 'app' ? 'post-app' : 'post-business';
    navigate('dashboard');
    return;
  }

  const submitAuthEl = target.closest('[data-submit-auth]') as HTMLElement | null;
  if (submitAuthEl) {
    const mode = submitAuthEl.dataset.submitAuth === 'signin' ? 'signin' : 'register';
    state.authView = mode;
    state.authModal = null;
    authFeedback = {
      kind: 'info',
      text:
        mode === 'register'
          ? 'Create a free member account to submit your website, mobile app, or business.'
          : 'Sign in to access your Member Dashboard and manage your submissions.',
    };
    navigate('auth');
    return;
  }

  const ownerDelContactEl = target.closest('[data-owner-delete-contact]') as HTMLElement | null;
  if (ownerDelContactEl && currentUser && isAuthorizedOwner(currentUser)) {
    const msgId = ownerDelContactEl.dataset.ownerDeleteContact || '';
    if (msgId) {
      void deleteContactMessage(currentUser, msgId)
        .then(() => {
          ownerFeedback = { kind: 'success', text: 'Contact message deleted.' };
          render();
        })
        .catch((err) => {
          ownerFeedback = { kind: 'error', text: err instanceof Error ? err.message : 'Could not delete message.' };
          render();
        });
    }
    return;
  }

  const catLetterEl = target.closest('[data-cat-letter]') as HTMLElement | null;
  if (catLetterEl) {
    state.categoryLetter = catLetterEl.dataset.catLetter ?? 'all';
    render();
    return;
  }

  const countryRegionEl = target.closest('[data-country-region]') as HTMLElement | null;
  if (countryRegionEl) {
    state.countryRegion = (countryRegionEl.dataset.countryRegion as 'all' | WorldRegion) ?? 'all';
    render();
    return;
  }

  const openLiveListingEl = target.closest('[data-open-live-listing]') as HTMLElement | null;
  if (openLiveListingEl) {
    const id = openLiveListingEl.dataset.openLiveListing ?? null;
    if (id) {
      state.selectedLiveListingId = id;
      window.history.pushState(null, '', `#listing/${encodeURIComponent(id)}`);
      render();
    }
    return;
  }

  const copyListingLinkEl = target.closest('[data-copy-listing-link]') as HTMLElement | null;
  if (copyListingLinkEl) {
    const id = copyListingLinkEl.dataset.copyListingLink || '';
    const shareUrl = `${window.location.origin}/#listing/${encodeURIComponent(id)}`;
    const fb = document.getElementById('copy-listing-feedback');
    if (navigator.clipboard?.writeText) {
      void navigator.clipboard
        .writeText(shareUrl)
        .then(() => {
          if (fb) {
            fb.classList.remove('hidden');
            fb.textContent = 'Shareable listing link copied!';
          }
        })
        .catch(() => {
          if (fb) {
            fb.classList.remove('hidden');
            fb.textContent = shareUrl;
          }
        });
    } else if (fb) {
      fb.classList.remove('hidden');
      fb.textContent = shareUrl;
    }
    return;
  }

  const openListingEl = target.closest('[data-open-listing]') as HTMLElement | null;
  if (openListingEl) {
    state.selectedListingId = openListingEl.dataset.openListing ?? null;
    render();
    return;
  }

  const closeModalEl = target.closest('[data-close-modal]') as HTMLElement | null;
  if (closeModalEl) {
    state.authModal = null;
    state.selectedListingId = null;
    if (state.selectedLiveListingId) {
      state.selectedLiveListingId = null;
      if (window.location.hash.startsWith('#listing/')) {
        window.history.replaceState(null, '', `#${state.route}`);
      }
    }
    render();
  }
});

// Live Online / Offline indicator
window.addEventListener('online', () => {
  state.isOnline = true;
  if (state.route === 'dashboard' || state.route === 'owner') render();
});
window.addEventListener('offline', () => {
  state.isOnline = false;
  if (state.route === 'dashboard' || state.route === 'owner') render();
});

// Escape key closes open popovers/modals
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    state.authModal = null;
    state.selectedListingId = null;
    if (state.selectedLiveListingId) {
      state.selectedLiveListingId = null;
      if (window.location.hash.startsWith('#listing/')) {
        window.history.replaceState(null, '', `#${state.route}`);
      }
    }
    state.viewingSubmissionId = null;
    deleteConfirmId = null;
    state.ownerViewingSubId = null;
    ownerToggleConfirm = null;
    ownerDeleteSubId = null;
    state.mobileMenuOpen = false;
    state.dashboardSidebarOpen = false;
    state.notificationsOpen = false;
    state.accountMenuOpen = false;
    state.ownerSidebarOpen = false;
    state.ownerNotificationsOpen = false;
    state.ownerAccountMenuOpen = false;
    state.aiWidgetOpen = false;
    render();
  }
});

// Browser hash navigation
window.addEventListener('hashchange', () => {
  const hashListingId = parseHashListingId();
  if (hashListingId) {
    state.selectedLiveListingId = hashListingId;
  } else {
    state.route = parseRouteFromHash();
    state.selectedLiveListingId = null;
  }
  state.authModal = null;
  state.selectedListingId = null;
  state.viewingSubmissionId = null;
  deleteConfirmId = null;
  state.ownerViewingSubId = null;
  ownerToggleConfirm = null;
  ownerDeleteSubId = null;
  state.mobileMenuOpen = false;
  render();
});

// Update elapsed waiting timer labels every 60s without rebuilding active inputs
setInterval(() => {
  const nowMs = Date.now();
  document.querySelectorAll<HTMLElement>('[data-wait-since]').forEach((el) => {
    if (el.dataset.waitLive === '1') return;
    const since = el.dataset.waitSince || '';
    if (since) {
      el.textContent = el.textContent?.startsWith('Waiting Time:')
        ? `Waiting Time: ${formatWaitingDuration(since, nowMs)}`
        : `Waiting ${formatWaitingDuration(since, nowMs)}`;
    }
  });
}, 60_000);

// Global subscriptions: live submission ON/OFF controls + AI Customer Care settings
subscribePlatformControls((ctrl) => {
  platformControls = ctrl;
  if (state.route === 'home' || state.route === 'dashboard' || state.route === 'owner') {
    render();
  } else {
    renderAiWidget();
  }
});

subscribeAiSettings((settings) => {
  aiSettings = settings;
  renderAiWidget();
  if (state.route === 'owner') render();
});

// Subscribe to Firebase Auth readiness
onAuthStateChanged(auth, async (user) => {
  currentUser = user;
  state.authReady = true;
  if (user) {
    await hydrateMemberData(user);
  } else {
    cleanupMemberListener();
    cleanupOwnerListeners();
    render();
  }
});

// Real-time subscription to approved Live public listings (homepage, Explore, search, categories, countries)
startPublicLiveSubscription();

// Initial render
render();
