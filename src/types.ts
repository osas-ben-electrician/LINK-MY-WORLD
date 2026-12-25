export type WorldRegion = 'Africa' | 'Americas' | 'Asia' | 'Europe' | 'Oceania';

export interface Country {
  code: string;
  name: string;
  flag: string;
  region: WorldRegion;
}

export interface Category {
  number: number;
  id: string;
  name: string;
  icon: string;
  color: string;
  bgTint: string;
  featured?: boolean;
  shortLabel?: string;
}

export type ListingType = 'website' | 'app' | 'business';

export interface ListingItem {
  id: string;
  type: ListingType;
  name: string;
  categoryId: string;
  categoryLabel: string;
  countryCode: string;
  location?: string;
  description: string;
  displayUrl: string;
  imageSrc?: string;
  visualPreset:
    | 'real-estate'
    | 'technology'
    | 'travel'
    | 'health-web'
    | 'app-chat'
    | 'app-video'
    | 'app-media'
    | 'app-maps'
    | 'biz-shop'
    | 'biz-restaurant'
    | 'biz-clinic'
    | 'biz-salon';
  isDemo: true;
  featuredOnHome?: boolean;
}

export type RouteId =
  | 'home'
  | 'explore'
  | 'categories'
  | 'countries'
  | 'submit'
  | 'about'
  | 'contact'
  | 'privacy'
  | 'terms'
  | 'help'
  | 'faq'
  | 'auth'
  | 'dashboard'
  | 'owner';

export type DashboardSection =
  | 'overview'
  | 'post-website'
  | 'post-app'
  | 'post-business'
  | 'submissions'
  | 'notifications'
  | 'appeals'
  | 'settings'
  | 'help'
  | 'privacy'
  | 'terms';

export type OwnerSection =
  | 'overview'
  | 'manage-websites'
  | 'manage-apps'
  | 'manage-businesses'
  | 'approval-centre'
  | 'stage-first-review'
  | 'stage-second-review'
  | 'stage-final-approval'
  | 'stage-ready-live'
  | 'stage-live'
  | 'stage-rejected'
  | 'stage-blocked'
  | 'stage-suspended'
  | 'submission-controls'
  | 'ai-overview'
  | 'ai-conversations'
  | 'ai-messages'
  | 'ai-knowledge'
  | 'ai-unresolved'
  | 'ai-escalated'
  | 'contact-inbox'
  | 'ai-history'
  | 'ai-settings'
  | 'members'
  | 'account-overview'
  | 'moderation-strike'
  | 'moderation-suspend'
  | 'moderation-ban'
  | 'appeals'
  | 'member-permissions'
  | 'email-controls'
  | 'account-logs'
  | 'analytics-overview'
  | 'analytics-traffic'
  | 'analytics-apps'
  | 'analytics-businesses'
  | 'analytics-countries'
  | 'analytics-categories'
  | 'analytics-reports'
  | 'ads'
  | 'media'
  | 'announcements'
  | 'manage-countries-cats'
  | 'seo-social'
  | 'email-notifications'
  | 'security-history'
  | 'owner-security'
  | 'backup'
  | 'system-health'
  | 'settings'
  | 'help';

export type SubmissionStatus = 'pending' | 'live' | 'blocked' | 'suspended';

export type ReviewStage =
  | 'submission_received'
  | 'waiting_first_review'
  | 'first_review_completed'
  | 'waiting_second_review'
  | 'second_review_completed'
  | 'waiting_final_approval'
  | 'approved'
  | 'go_live'
  | 'changes_requested'
  | 'rejected'
  | 'blocked'
  | 'suspended';

export interface MemberProfile {
  ownerId: string;
  firstName: string;
  lastName: string;
  email: string;
  countryCode: string;
  accountStatus: 'active';
  hasAvatar: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface MemberSubmission {
  id: string;
  ownerId: string;
  type: ListingType;
  name: string;
  url: string;
  faviconUrl: string;
  description: string;
  categoryId: string;
  categoryName: string;
  countryCode: string;
  location: string;
  contactInfo: string;
  platform: '' | 'android' | 'ios' | 'android-ios' | 'web-pwa';
  hasImage: boolean;
  status: SubmissionStatus;
  reviewStage: ReviewStage;
  stageEnteredAt: string;
  adminNote: string;
  changesRequestedNote: string;
  rejectionReason: string;
  createdAt: string;
  updatedAt: string;
}

export interface PlatformControls {
  websiteOpen: boolean;
  websiteReason: string;
  websiteUpdatedAt: string;
  websiteUpdatedBy: string;
  appOpen: boolean;
  appReason: string;
  appUpdatedAt: string;
  appUpdatedBy: string;
  businessOpen: boolean;
  businessReason: string;
  businessUpdatedAt: string;
  businessUpdatedBy: string;
  reviewTargetText: string;
  updatedAt: string;
}

export interface ActivityLogEntry {
  id: string;
  actorId: string;
  actorEmail: string;
  action: string;
  targetType: string;
  targetId: string;
  details: string;
  createdAt: string;
}

export interface MemberNotification {
  id: string;
  ownerId: string;
  title: string;
  message: string;
  linkSection: string;
  type: 'account' | 'submission' | 'moderation' | 'appeal' | 'announcement' | 'support';
  read: boolean;
  createdAt: string;
}

export interface AISettings {
  welcomeMessage: string;
  knowledgeBase: string;
  humanSupportOnline: boolean;
  updatedAt: string;
  updatedBy: string;
}

export interface AIMessage {
  id: string;
  role: 'user' | 'assistant' | 'owner';
  text: string;
  createdAt: string;
}

export interface AIConversation {
  id: string;
  memberId: string;
  memberEmail: string;
  visitorName: string;
  status: 'open' | 'resolved' | 'escalated';
  lastMessage: string;
  unresolved: boolean;
  escalated: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SupportTicket {
  id: string;
  ownerId: string;
  email: string;
  subject: string;
  description: string;
  category: 'general' | 'account' | 'submission' | 'technical' | 'appeal' | 'escalated';
  status: 'open' | 'in_progress' | 'escalated' | 'resolved';
  aiSummary: string;
  ownerReply: string;
  createdAt: string;
  updatedAt: string;
}

export type ContactTopic = 'general' | 'submission' | 'technical' | 'privacy' | 'partnership' | 'other';

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  topic: ContactTopic;
  message: string;
  status: 'new' | 'read' | 'resolved';
  ownerNote: string;
  createdAt: string;
  updatedAt: string;
}

export interface MemberModeration {
  memberId: string;
  strikes: number;
  status: 'active' | 'suspended' | 'banned';
  reason: string;
  updatedAt: string;
  updatedBy: string;
}

export interface AppealRequest {
  id: string;
  ownerId: string;
  email: string;
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
  ownerResponse: string;
  createdAt: string;
  updatedAt: string;
}

export interface Announcement {
  id: string;
  title: string;
  body: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Advertisement {
  id: string;
  title: string;
  description: string;
  targetUrl: string;
  placement: 'home_banner' | 'directory_sidebar' | 'featured_slot';
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export type AuthViewMode = 'signin' | 'register' | 'forgot';

export type LanguageCode = 'en' | 'es' | 'fr' | 'ar' | 'pt' | 'zh';

export interface AppState {
  route: RouteId;
  searchQuery: string;
  selectedType: 'all' | ListingType;
  selectedCategoryId: string;
  selectedCountryCode: string;
  exploreSort: 'newest' | 'oldest' | 'name';
  exploreVisibleCount: number;
  homeVisibleCount: Record<ListingType, number>;
  categorySearch: string;
  categoryLetter: string;
  countrySearch: string;
  countryRegion: 'all' | WorldRegion;
  submitType: ListingType;
  language: LanguageCode;
  mobileMenuOpen: boolean;
  authModal: null | 'signin' | 'signup';
  selectedListingId: string | null;
  selectedLiveListingId: string | null;
  authReady: boolean;
  isOnline: boolean;
  authView: AuthViewMode;
  dashboardSection: DashboardSection;
  dashboardSidebarOpen: boolean;
  notificationsOpen: boolean;
  accountMenuOpen: boolean;
  editingSubmissionId: string | null;
  viewingSubmissionId: string | null;
  submissionStatusFilter: 'all' | SubmissionStatus;
  ownerSection: OwnerSection;
  ownerSidebarOpen: boolean;
  ownerNotificationsOpen: boolean;
  ownerAccountMenuOpen: boolean;
  ownerExpandedGroup: string;
  ownerViewingSubId: string | null;
  ownerSelectedConvId: string | null;
  aiWidgetOpen: boolean;
  aiTicketFormOpen: boolean;
}
