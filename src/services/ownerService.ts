import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  type Timestamp,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import { APPROVAL_STAGE_BY_ID, OWNER_ADMIN_EMAIL } from '../constants';
import type {
  ActivityLogEntry,
  Advertisement,
  AIConversation,
  AIMessage,
  AISettings,
  Announcement,
  AppealRequest,
  ContactMessage,
  ContactTopic,
  ListingType,
  MemberModeration,
  MemberProfile,
  MemberSubmission,
  PlatformControls,
  ReviewStage,
  SubmissionStatus,
  SupportTicket,
} from '../types';

export function isAuthorizedOwner(user: User | null): boolean {
  if (!user || !user.emailVerified || !user.email) return false;
  return user.email.toLowerCase() === OWNER_ADMIN_EMAIL.toLowerCase();
}

function toIso(value: unknown): string {
  if (value && typeof value === 'object' && 'toDate' in value && typeof (value as Timestamp).toDate === 'function') {
    return (value as Timestamp).toDate().toISOString();
  }
  if (typeof value === 'string') return value;
  return new Date().toISOString();
}

function makeId(prefix: string): string {
  const rand = crypto.getRandomValues(new Uint8Array(6));
  const hex = Array.from(rand, (b) => b.toString(16).padStart(2, '0')).join('');
  return `${prefix}_${Date.now()}_${hex}`;
}

export async function writeActivityLog(params: {
  actorId: string;
  actorEmail: string;
  action: string;
  targetType: string;
  targetId: string;
  details: string;
}): Promise<void> {
  const id = makeId('log');
  try {
    await setDoc(doc(db, 'activity_logs', id), {
      actorId: params.actorId.slice(0, 128),
      actorEmail: params.actorEmail.slice(0, 200),
      action: params.action.slice(0, 80),
      targetType: params.targetType.slice(0, 60),
      targetId: params.targetId.slice(0, 128),
      details: params.details.slice(0, 500),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    console.warn('Activity log write skipped:', err instanceof Error ? err.message : String(err));
  }
}

export async function createMemberNotification(params: {
  ownerId: string;
  title: string;
  message: string;
  linkSection: string;
  type: 'account' | 'submission' | 'moderation' | 'appeal' | 'announcement' | 'support';
}): Promise<void> {
  const id = makeId('ntf');
  try {
    await setDoc(doc(db, 'member_notifications', id), {
      ownerId: params.ownerId,
      title: params.title.slice(0, 120),
      message: params.message.slice(0, 500),
      linkSection: params.linkSection.slice(0, 60),
      type: params.type,
      read: false,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    console.warn('Notification write skipped:', err instanceof Error ? err.message : String(err));
  }
}

export function mapOwnerSubmissionDoc(id: string, data: Record<string, unknown>): MemberSubmission {
  const statusRaw = String(data.status || 'pending');
  const status: SubmissionStatus =
    statusRaw === 'live' || statusRaw === 'blocked' || statusRaw === 'suspended' ? statusRaw : 'pending';
  const typeRaw = String(data.type || 'website');
  const type: ListingType = typeRaw === 'app' || typeRaw === 'business' ? typeRaw : 'website';
  const platformRaw = String(data.platform || '');
  const platform =
    platformRaw === 'android' ||
    platformRaw === 'ios' ||
    platformRaw === 'android-ios' ||
    platformRaw === 'web-pwa'
      ? platformRaw
      : '';
  const createdAt = toIso(data.createdAt);
  const rawStage = String(data.reviewStage || '');
  const fallbackStage: ReviewStage =
    status === 'live'
      ? 'go_live'
      : status === 'blocked'
      ? 'blocked'
      : status === 'suspended'
      ? 'suspended'
      : 'waiting_first_review';
  const reviewStage = (APPROVAL_STAGE_BY_ID.has(rawStage as ReviewStage)
    ? rawStage
    : fallbackStage) as ReviewStage;

  return {
    id,
    ownerId: String(data.ownerId || ''),
    type,
    name: String(data.name || ''),
    url: String(data.url || ''),
    faviconUrl: String(data.faviconUrl || ''),
    description: String(data.description || ''),
    categoryId: String(data.categoryId || ''),
    categoryName: String(data.categoryName || ''),
    countryCode: String(data.countryCode || ''),
    location: String(data.location || ''),
    contactInfo: String(data.contactInfo || ''),
    platform,
    hasImage: Boolean(data.hasImage),
    status,
    reviewStage,
    stageEnteredAt: data.stageEnteredAt ? toIso(data.stageEnteredAt) : createdAt,
    adminNote: String(data.adminNote || ''),
    changesRequestedNote: String(data.changesRequestedNote || ''),
    rejectionReason: String(data.rejectionReason || ''),
    createdAt,
    updatedAt: toIso(data.updatedAt),
  };
}

export async function savePlatformControls(
  owner: User,
  next: {
    websiteOpen: boolean;
    websiteReason: string;
    appOpen: boolean;
    appReason: string;
    businessOpen: boolean;
    businessReason: string;
    reviewTargetText: string;
    changedLabel: string;
  },
  prev: PlatformControls
): Promise<void> {
  const email = owner.email || OWNER_ADMIN_EMAIL;
  const websiteChanged = next.websiteOpen !== prev.websiteOpen || next.websiteReason !== prev.websiteReason;
  const appChanged = next.appOpen !== prev.appOpen || next.appReason !== prev.appReason;
  const bizChanged = next.businessOpen !== prev.businessOpen || next.businessReason !== prev.businessReason;

  try {
    await setDoc(doc(db, 'platform_controls', 'submissions'), {
      websiteOpen: next.websiteOpen,
      websiteReason: next.websiteReason.trim().slice(0, 300),
      websiteUpdatedAt: websiteChanged ? serverTimestamp() : new Date(prev.websiteUpdatedAt || Date.now()),
      websiteUpdatedBy: websiteChanged ? email : prev.websiteUpdatedBy || email,
      appOpen: next.appOpen,
      appReason: next.appReason.trim().slice(0, 300),
      appUpdatedAt: appChanged ? serverTimestamp() : new Date(prev.appUpdatedAt || Date.now()),
      appUpdatedBy: appChanged ? email : prev.appUpdatedBy || email,
      businessOpen: next.businessOpen,
      businessReason: next.businessReason.trim().slice(0, 300),
      businessUpdatedAt: bizChanged ? serverTimestamp() : new Date(prev.businessUpdatedAt || Date.now()),
      businessUpdatedBy: bizChanged ? email : prev.businessUpdatedBy || email,
      reviewTargetText: next.reviewTargetText.trim().slice(0, 240),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'platform_controls/submissions');
  }

  await writeActivityLog({
    actorId: owner.uid,
    actorEmail: email,
    action: 'submission_controls_updated',
    targetType: 'platform_controls',
    targetId: 'submissions',
    details: next.changedLabel,
  });
}

export async function advanceSubmissionStage(
  owner: User,
  submission: MemberSubmission,
  nextStage: ReviewStage,
  note = ''
): Promise<void> {
  let nextStatus: SubmissionStatus = 'pending';
  if (nextStage === 'go_live') nextStatus = 'live';
  else if (nextStage === 'blocked' || nextStage === 'rejected') nextStatus = 'blocked';
  else if (nextStage === 'suspended') nextStatus = 'suspended';

  const cleanNote = note.trim().slice(0, 500);
  const stageMeta = APPROVAL_STAGE_BY_ID.get(nextStage);

  try {
    await updateDoc(doc(db, 'submissions', submission.id), {
      status: nextStatus,
      reviewStage: nextStage,
      stageEnteredAt: serverTimestamp(),
      adminNote: cleanNote || (nextStage === 'go_live' ? '' : submission.adminNote),
      changesRequestedNote: nextStage === 'changes_requested' ? cleanNote : '',
      rejectionReason: nextStage === 'rejected' || nextStage === 'blocked' ? cleanNote : '',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `submissions/${submission.id}`);
  }

  await createMemberNotification({
    ownerId: submission.ownerId,
    title: `${submission.name} — ${stageMeta?.shortLabel ?? nextStage}`,
    message:
      nextStage === 'go_live'
        ? `Congratulations! "${submission.name}" has passed final review and is now LIVE on LINK MY WORLD.`
        : nextStage === 'changes_requested'
        ? `The owner requested changes for "${submission.name}": ${cleanNote || 'Please review and resubmit.'}`
        : `Your submission "${submission.name}" moved to stage: ${stageMeta?.label ?? nextStage}.${cleanNote ? ` Note: ${cleanNote}` : ''}`,
    linkSection: 'submissions',
    type: nextStage === 'blocked' || nextStage === 'suspended' ? 'moderation' : 'submission',
  });

  await writeActivityLog({
    actorId: owner.uid,
    actorEmail: owner.email || OWNER_ADMIN_EMAIL,
    action: nextStage === 'go_live' ? 'listing_go_live' : `stage_${nextStage}`,
    targetType: submission.type,
    targetId: submission.id,
    details: `${submission.name} → ${stageMeta?.label ?? nextStage}${cleanNote ? ` (${cleanNote.slice(0, 120)})` : ''}`,
  });
}

export async function deleteSubmissionAsOwner(
  owner: User,
  submission: MemberSubmission
): Promise<void> {
  if (submission.hasImage) {
    try {
      await deleteDoc(doc(db, 'submission_media', submission.id));
    } catch {
      // ignore if missing
    }
  }
  try {
    await deleteDoc(doc(db, 'submissions', submission.id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `submissions/${submission.id}`);
  }
  await writeActivityLog({
    actorId: owner.uid,
    actorEmail: owner.email || OWNER_ADMIN_EMAIL,
    action: 'listing_deleted',
    targetType: submission.type,
    targetId: submission.id,
    details: `Deleted listing "${submission.name}"`,
  });
}

export async function updateMemberModeration(
  owner: User,
  params: {
    memberId: string;
    memberEmail: string;
    strikes: number;
    status: 'active' | 'suspended' | 'banned';
    reason: string;
  }
): Promise<void> {
  const safeStrikes = Math.max(0, Math.min(20, Math.floor(params.strikes)));
  const cleanReason = params.reason.trim().slice(0, 500);
  const email = owner.email || OWNER_ADMIN_EMAIL;

  try {
    await setDoc(doc(db, 'member_moderation', params.memberId), {
      memberId: params.memberId,
      strikes: safeStrikes,
      status: params.status,
      reason: cleanReason,
      updatedAt: serverTimestamp(),
      updatedBy: email,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `member_moderation/${params.memberId}`);
  }

  await createMemberNotification({
    ownerId: params.memberId,
    title:
      params.status === 'banned'
        ? 'Account Banned'
        : params.status === 'suspended'
        ? 'Account Suspended'
        : `Account Notice (${safeStrikes} Strike${safeStrikes === 1 ? '' : 's'})`,
    message: `${cleanReason || `Account status updated to ${params.status}.`} You may submit an Appeal Request inside your dashboard.`,
    linkSection: 'appeals',
    type: 'moderation',
  });

  await writeActivityLog({
    actorId: owner.uid,
    actorEmail: email,
    action: `member_${params.status}`,
    targetType: 'member',
    targetId: params.memberId,
    details: `${params.memberEmail}: status=${params.status}, strikes=${safeStrikes}${cleanReason ? ` (${cleanReason.slice(0, 120)})` : ''}`,
  });
}

export async function respondToAppeal(
  owner: User,
  appeal: AppealRequest,
  decision: 'approved' | 'rejected',
  responseText: string
): Promise<void> {
  const cleanResponse = responseText.trim().slice(0, 1000);
  try {
    await updateDoc(doc(db, 'appeals', appeal.id), {
      status: decision,
      ownerResponse: cleanResponse,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `appeals/${appeal.id}`);
  }

  if (decision === 'approved') {
    try {
      await setDoc(doc(db, 'member_moderation', appeal.ownerId), {
        memberId: appeal.ownerId,
        strikes: 0,
        status: 'active',
        reason: `Appeal approved: ${cleanResponse.slice(0, 200)}`,
        updatedAt: serverTimestamp(),
        updatedBy: owner.email || OWNER_ADMIN_EMAIL,
      });
    } catch {
      // non-fatal if moderation record needs manual adjustment
    }
  }

  await createMemberNotification({
    ownerId: appeal.ownerId,
    title: `Appeal ${decision === 'approved' ? 'Approved' : 'Reviewed'}`,
    message: cleanResponse || `Your appeal request has been marked as ${decision}.`,
    linkSection: 'appeals',
    type: 'appeal',
  });

  await writeActivityLog({
    actorId: owner.uid,
    actorEmail: owner.email || OWNER_ADMIN_EMAIL,
    action: `appeal_${decision}`,
    targetType: 'appeal',
    targetId: appeal.id,
    details: `${appeal.email} appeal ${decision}`,
  });
}

export async function saveAiSettings(
  owner: User,
  settings: { welcomeMessage: string; knowledgeBase: string; humanSupportOnline: boolean }
): Promise<void> {
  const email = owner.email || OWNER_ADMIN_EMAIL;
  try {
    await setDoc(doc(db, 'ai_settings', 'config'), {
      welcomeMessage: settings.welcomeMessage.trim().slice(0, 500),
      knowledgeBase: settings.knowledgeBase.trim().slice(0, 3000),
      humanSupportOnline: settings.humanSupportOnline,
      updatedAt: serverTimestamp(),
      updatedBy: email,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'ai_settings/config');
  }

  await writeActivityLog({
    actorId: owner.uid,
    actorEmail: email,
    action: 'ai_settings_updated',
    targetType: 'ai_settings',
    targetId: 'config',
    details: `Updated AI Customer Care instructions (humanSupportOnline=${settings.humanSupportOnline})`,
  });
}

export async function respondToSupportTicket(
  owner: User,
  ticket: SupportTicket,
  status: SupportTicket['status'],
  reply: string
): Promise<void> {
  const cleanReply = reply.trim().slice(0, 2000);
  try {
    await updateDoc(doc(db, 'support_tickets', ticket.id), {
      status,
      ownerReply: cleanReply,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `support_tickets/${ticket.id}`);
  }

  if (ticket.ownerId) {
    await createMemberNotification({
      ownerId: ticket.ownerId,
      title: `Support Ticket: ${ticket.subject.slice(0, 60)}`,
      message: cleanReply || `Ticket status updated to ${status.replace('_', ' ')}.`,
      linkSection: 'help',
      type: 'support',
    });
  }

  await writeActivityLog({
    actorId: owner.uid,
    actorEmail: owner.email || OWNER_ADMIN_EMAIL,
    action: 'ticket_updated',
    targetType: 'support_ticket',
    targetId: ticket.id,
    details: `${ticket.subject} → ${status}`,
  });
}

export async function sendOwnerReplyToConversation(
  owner: User,
  conv: AIConversation,
  text: string
): Promise<void> {
  const msgId = makeId('msg');
  await setDoc(doc(db, 'ai_conversations', conv.id, 'messages', msgId), {
    role: 'owner',
    text: text.trim().slice(0, 3000),
    createdAt: serverTimestamp(),
  });
  await updateDoc(doc(db, 'ai_conversations', conv.id), {
    status: 'open',
    unresolved: false,
    escalated: false,
    updatedAt: serverTimestamp(),
  });
  if (conv.memberId) {
    await createMemberNotification({
      ownerId: conv.memberId,
      title: 'Message from Platform Owner',
      message: text.trim().slice(0, 240),
      linkSection: 'help',
      type: 'support',
    });
  }
  await writeActivityLog({
    actorId: owner.uid,
    actorEmail: owner.email || OWNER_ADMIN_EMAIL,
    action: 'owner_support_reply',
    targetType: 'ai_conversation',
    targetId: conv.id,
    details: `Replied to ${conv.memberEmail || conv.visitorName}`,
  });
}

export async function saveAnnouncement(
  owner: User,
  params: { title: string; body: string; active: boolean }
): Promise<void> {
  const id = makeId('ann');
  await setDoc(doc(db, 'announcements', id), {
    title: params.title.trim().slice(0, 120),
    body: params.body.trim().slice(0, 1000),
    active: params.active,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  await writeActivityLog({
    actorId: owner.uid,
    actorEmail: owner.email || OWNER_ADMIN_EMAIL,
    action: 'announcement_created',
    targetType: 'announcement',
    targetId: id,
    details: params.title.trim().slice(0, 120),
  });
}

export async function toggleAnnouncementActive(ann: Announcement): Promise<void> {
  await updateDoc(doc(db, 'announcements', ann.id), {
    active: !ann.active,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteAnnouncement(annId: string): Promise<void> {
  await deleteDoc(doc(db, 'announcements', annId));
}

export async function saveAdvertisement(
  owner: User,
  params: {
    title: string;
    description: string;
    targetUrl: string;
    placement: Advertisement['placement'];
    active: boolean;
  }
): Promise<void> {
  const id = makeId('ad');
  await setDoc(doc(db, 'advertisements', id), {
    title: params.title.trim().slice(0, 100),
    description: params.description.trim().slice(0, 300),
    targetUrl: params.targetUrl.trim().slice(0, 500),
    placement: params.placement,
    active: params.active,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  await writeActivityLog({
    actorId: owner.uid,
    actorEmail: owner.email || OWNER_ADMIN_EMAIL,
    action: 'ad_created',
    targetType: 'advertisement',
    targetId: id,
    details: params.title.trim().slice(0, 100),
  });
}

export async function deleteAdvertisement(adId: string): Promise<void> {
  await deleteDoc(doc(db, 'advertisements', adId));
}

export async function updateContactMessage(
  owner: User,
  msg: ContactMessage,
  status: ContactMessage['status'],
  ownerNote: string
): Promise<void> {
  const cleanNote = ownerNote.trim().slice(0, 1000);
  try {
    await updateDoc(doc(db, 'contact_messages', msg.id), {
      status,
      ownerNote: cleanNote,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `contact_messages/${msg.id}`);
  }
  await writeActivityLog({
    actorId: owner.uid,
    actorEmail: owner.email || OWNER_ADMIN_EMAIL,
    action: 'contact_message_updated',
    targetType: 'contact_message',
    targetId: msg.id,
    details: `${msg.name} (${msg.topic}) → ${status}`,
  });
}

export async function deleteContactMessage(owner: User, msgId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'contact_messages', msgId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `contact_messages/${msgId}`);
  }
  await writeActivityLog({
    actorId: owner.uid,
    actorEmail: owner.email || OWNER_ADMIN_EMAIL,
    action: 'contact_message_deleted',
    targetType: 'contact_message',
    targetId: msgId,
    details: `Deleted contact message ${msgId}`,
  });
}

export function subscribeAllOwnerData(callbacks: {
  onSubmissions: (rows: MemberSubmission[]) => void;
  onMembers: (rows: MemberProfile[]) => void;
  onModeration: (map: Map<string, MemberModeration>) => void;
  onLogs: (rows: ActivityLogEntry[]) => void;
  onConversations: (rows: AIConversation[]) => void;
  onTickets: (rows: SupportTicket[]) => void;
  onContactMessages: (rows: ContactMessage[]) => void;
  onAppeals: (rows: AppealRequest[]) => void;
  onAnnouncements: (rows: Announcement[]) => void;
  onAds: (rows: Advertisement[]) => void;
}): Unsubscribe[] {
  const unsubs: Unsubscribe[] = [];

  unsubs.push(
    onSnapshot(query(collection(db, 'submissions'), limit(250)), (snap) => {
      const rows = snap.docs.map((d) => mapOwnerSubmissionDoc(d.id, d.data()));
      rows.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
      callbacks.onSubmissions(rows);
    })
  );

  unsubs.push(
    onSnapshot(query(collection(db, 'members'), limit(200)), (snap) => {
      const rows: MemberProfile[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          ownerId: String(data.ownerId || d.id),
          firstName: String(data.firstName || 'Member'),
          lastName: String(data.lastName || ''),
          email: String(data.email || ''),
          countryCode: String(data.countryCode || 'US'),
          accountStatus: 'active',
          hasAvatar: Boolean(data.hasAvatar),
          createdAt: toIso(data.createdAt),
          updatedAt: toIso(data.updatedAt),
        };
      });
      rows.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
      callbacks.onMembers(rows);
    })
  );

  unsubs.push(
    onSnapshot(query(collection(db, 'member_moderation'), limit(200)), (snap) => {
      const map = new Map<string, MemberModeration>();
      snap.docs.forEach((d) => {
        const data = d.data();
        const statusRaw = String(data.status || 'active');
        map.set(d.id, {
          memberId: d.id,
          strikes: typeof data.strikes === 'number' ? data.strikes : 0,
          status: statusRaw === 'suspended' || statusRaw === 'banned' ? statusRaw : 'active',
          reason: String(data.reason || ''),
          updatedAt: toIso(data.updatedAt),
          updatedBy: String(data.updatedBy || ''),
        });
      });
      callbacks.onModeration(map);
    })
  );

  unsubs.push(
    onSnapshot(query(collection(db, 'activity_logs'), limit(150)), (snap) => {
      const rows: ActivityLogEntry[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          actorId: String(data.actorId || ''),
          actorEmail: String(data.actorEmail || ''),
          action: String(data.action || ''),
          targetType: String(data.targetType || ''),
          targetId: String(data.targetId || ''),
          details: String(data.details || ''),
          createdAt: toIso(data.createdAt),
        };
      });
      rows.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
      callbacks.onLogs(rows);
    })
  );

  unsubs.push(
    onSnapshot(query(collection(db, 'ai_conversations'), limit(100)), (snap) => {
      const rows: AIConversation[] = snap.docs.map((d) => {
        const data = d.data();
        const statusRaw = String(data.status || 'open');
        return {
          id: d.id,
          memberId: String(data.memberId || ''),
          memberEmail: String(data.memberEmail || ''),
          visitorName: String(data.visitorName || 'Member'),
          status: statusRaw === 'resolved' || statusRaw === 'escalated' ? statusRaw : 'open',
          lastMessage: String(data.lastMessage || ''),
          unresolved: Boolean(data.unresolved),
          escalated: Boolean(data.escalated),
          createdAt: toIso(data.createdAt),
          updatedAt: toIso(data.updatedAt),
        };
      });
      rows.sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1));
      callbacks.onConversations(rows);
    })
  );

  unsubs.push(
    onSnapshot(query(collection(db, 'support_tickets'), limit(100)), (snap) => {
      const rows: SupportTicket[] = snap.docs.map((d) => {
        const data = d.data();
        const catRaw = String(data.category || 'general');
        const statusRaw = String(data.status || 'open');
        return {
          id: d.id,
          ownerId: String(data.ownerId || ''),
          email: String(data.email || ''),
          subject: String(data.subject || ''),
          description: String(data.description || ''),
          category: (['general', 'account', 'submission', 'technical', 'appeal', 'escalated'].includes(catRaw)
            ? catRaw
            : 'general') as SupportTicket['category'],
          status: (['open', 'in_progress', 'escalated', 'resolved'].includes(statusRaw)
            ? statusRaw
            : 'open') as SupportTicket['status'],
          aiSummary: String(data.aiSummary || ''),
          ownerReply: String(data.ownerReply || ''),
          createdAt: toIso(data.createdAt),
          updatedAt: toIso(data.updatedAt),
        };
      });
      rows.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
      callbacks.onTickets(rows);
    })
  );

  unsubs.push(
    onSnapshot(query(collection(db, 'appeals'), limit(100)), (snap) => {
      const rows: AppealRequest[] = snap.docs.map((d) => {
        const data = d.data();
        const statusRaw = String(data.status || 'pending');
        return {
          id: d.id,
          ownerId: String(data.ownerId || ''),
          email: String(data.email || ''),
          reason: String(data.reason || ''),
          status: statusRaw === 'approved' || statusRaw === 'rejected' ? statusRaw : 'pending',
          ownerResponse: String(data.ownerResponse || ''),
          createdAt: toIso(data.createdAt),
          updatedAt: toIso(data.updatedAt),
        };
      });
      rows.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
      callbacks.onAppeals(rows);
    })
  );

  unsubs.push(
    onSnapshot(query(collection(db, 'announcements'), limit(50)), (snap) => {
      const rows: Announcement[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          title: String(data.title || ''),
          body: String(data.body || ''),
          active: Boolean(data.active),
          createdAt: toIso(data.createdAt),
          updatedAt: toIso(data.updatedAt),
        };
      });
      rows.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
      callbacks.onAnnouncements(rows);
    })
  );

  unsubs.push(
    onSnapshot(query(collection(db, 'advertisements'), limit(50)), (snap) => {
      const rows: Advertisement[] = snap.docs.map((d) => {
        const data = d.data();
        const p = String(data.placement || 'home_banner');
        return {
          id: d.id,
          title: String(data.title || ''),
          description: String(data.description || ''),
          targetUrl: String(data.targetUrl || ''),
          placement: (['home_banner', 'directory_sidebar', 'featured_slot'].includes(p)
            ? p
            : 'home_banner') as Advertisement['placement'],
          active: Boolean(data.active),
          createdAt: toIso(data.createdAt),
          updatedAt: toIso(data.updatedAt),
        };
      });
      rows.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
      callbacks.onAds(rows);
    })
  );

  unsubs.push(
    onSnapshot(query(collection(db, 'contact_messages'), limit(150)), (snap) => {
      const validTopics: ContactTopic[] = ['general', 'submission', 'technical', 'privacy', 'partnership', 'other'];
      const rows: ContactMessage[] = snap.docs.map((d) => {
        const data = d.data();
        const topicRaw = String(data.topic || 'general') as ContactTopic;
        const statusRaw = String(data.status || 'new');
        return {
          id: d.id,
          name: String(data.name || ''),
          email: String(data.email || ''),
          topic: validTopics.includes(topicRaw) ? topicRaw : 'general',
          message: String(data.message || ''),
          status: statusRaw === 'read' || statusRaw === 'resolved' ? statusRaw : 'new',
          ownerNote: String(data.ownerNote || ''),
          createdAt: toIso(data.createdAt),
          updatedAt: toIso(data.updatedAt),
        };
      });
      rows.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
      callbacks.onContactMessages(rows);
    })
  );

  return unsubs;
}

export function subscribeConversationMessages(
  convId: string,
  onData: (rows: AIMessage[]) => void
): Unsubscribe {
  return onSnapshot(query(collection(db, 'ai_conversations', convId, 'messages'), limit(80)), (snap) => {
    const rows: AIMessage[] = snap.docs.map((d) => {
      const data = d.data();
      const roleRaw = String(data.role || 'user');
      return {
        id: d.id,
        role: roleRaw === 'assistant' || roleRaw === 'owner' ? roleRaw : 'user',
        text: String(data.text || ''),
        createdAt: toIso(data.createdAt),
      };
    });
    rows.sort((a, b) => (a.createdAt > b.createdAt ? 1 : -1));
    onData(rows);
  });
}

export function downloadPlatformBackupJson(payload: Record<string, unknown>): void {
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `link-my-world-backup-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
