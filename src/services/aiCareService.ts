import type { User } from 'firebase/auth';
import { doc, onSnapshot, serverTimestamp, setDoc, updateDoc, type Timestamp, type Unsubscribe } from 'firebase/firestore';
import { db } from './firebase';
import { APPROVAL_STAGE_BY_ID, DEFAULT_AI_WELCOME, formatWaitingDuration } from '../constants';
import { writeActivityLog } from './ownerService';
import type {
  AISettings,
  MemberModeration,
  MemberProfile,
  MemberSubmission,
  PlatformControls,
  SupportTicket,
} from '../types';

export interface AiChatLocalMessage {
  id: string;
  role: 'user' | 'assistant' | 'owner';
  text: string;
  createdAt: string;
  unresolved?: boolean;
  shouldCreateTicket?: boolean;
  escalateToOwner?: boolean;
  suggestedAction?: string;
}

export interface AiCareReplyResult {
  reply: string;
  unresolved: boolean;
  shouldCreateTicket: boolean;
  escalateToOwner: boolean;
  suggestedAction: string;
}

function toIso(value: unknown): string {
  if (value && typeof value === 'object' && 'toDate' in value && typeof (value as Timestamp).toDate === 'function') {
    return (value as Timestamp).toDate().toISOString();
  }
  if (typeof value === 'string') return value;
  return new Date().toISOString();
}

export function defaultAiSettings(): AISettings {
  return {
    welcomeMessage: DEFAULT_AI_WELCOME,
    knowledgeBase:
      'All submissions require owner review across 8 stages before going live. Email verification uses a secure confirmation link sent to the inbox — there are no 7-digit codes or ownership verification codes.',
    humanSupportOnline: false,
    updatedAt: '',
    updatedBy: '',
  };
}

export function subscribeAiSettings(onData: (settings: AISettings) => void): Unsubscribe {
  return onSnapshot(
    doc(db, 'ai_settings', 'config'),
    (snap) => {
      if (!snap.exists()) {
        onData(defaultAiSettings());
        return;
      }
      const d = snap.data();
      onData({
        welcomeMessage: String(d.welcomeMessage || DEFAULT_AI_WELCOME),
        knowledgeBase: String(d.knowledgeBase || ''),
        humanSupportOnline: Boolean(d.humanSupportOnline),
        updatedAt: d.updatedAt ? toIso(d.updatedAt) : '',
        updatedBy: String(d.updatedBy || ''),
      });
    },
    () => {
      onData(defaultAiSettings());
    }
  );
}

export async function askAiCustomerCare(params: {
  message: string;
  history: AiChatLocalMessage[];
  controls: PlatformControls;
  aiSettings: AISettings;
  user: User | null;
  profile: MemberProfile | null;
  moderation: MemberModeration | null;
  submissions: MemberSubmission[];
}): Promise<AiCareReplyResult> {
  const memberSubmissions = params.user
    ? params.submissions.slice(0, 12).map((s) => ({
        name: s.name,
        type: s.type,
        categoryName: s.categoryName,
        status: s.status,
        reviewStageLabel: APPROVAL_STAGE_BY_ID.get(s.reviewStage)?.label ?? s.reviewStage,
        waitingTime: formatWaitingDuration(s.stageEnteredAt),
        changesNote: s.changesRequestedNote || s.rejectionReason || s.adminNote || undefined,
      }))
    : undefined;

  const response = await fetch('/api/ai-care', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      message: params.message,
      history: params.history.slice(-10).map((m) => ({
        role: m.role === 'user' ? 'user' : 'assistant',
        text: m.text,
      })),
      context: {
        websiteOpen: params.controls.websiteOpen,
        websiteReason: params.controls.websiteReason,
        appOpen: params.controls.appOpen,
        appReason: params.controls.appReason,
        businessOpen: params.controls.businessOpen,
        businessReason: params.controls.businessReason,
        reviewTargetText: params.controls.reviewTargetText,
        knowledgeBase: params.aiSettings.knowledgeBase,
        humanSupportOnline: params.aiSettings.humanSupportOnline,
        isSignedIn: Boolean(params.user && params.user.emailVerified),
        memberFirstName: params.profile?.firstName || '',
        accountStatus: params.moderation?.status || 'active',
        strikeCount: params.moderation?.strikes || 0,
        memberSubmissions,
      },
    }),
  });

  const data = (await response.json().catch(() => ({}))) as Partial<AiCareReplyResult> & { error?: string };
  if (!response.ok) {
    throw new Error(data.error || 'Live AI Customer Care is temporarily unavailable. Please submit a support ticket.');
  }
  return {
    reply: String(data.reply || ''),
    unresolved: Boolean(data.unresolved),
    shouldCreateTicket: Boolean(data.shouldCreateTicket),
    escalateToOwner: Boolean(data.escalateToOwner),
    suggestedAction: String(data.suggestedAction || 'none'),
  };
}

export async function persistMemberAiTurn(params: {
  user: User;
  visitorName: string;
  convId: string;
  isNew: boolean;
  userText: string;
  assistantText: string;
  unresolved: boolean;
  escalated: boolean;
}): Promise<void> {
  const convRef = doc(db, 'ai_conversations', params.convId);
  const status = params.escalated ? 'escalated' : 'open';
  const now = Date.now();
  const userMsgId = `m_${now}_u`;
  const aiMsgId = `m_${now + 1}_a`;

  if (params.isNew) {
    await setDoc(convRef, {
      memberId: params.user.uid,
      memberEmail: (params.user.email || '').slice(0, 200),
      visitorName: params.visitorName.slice(0, 100),
      status,
      lastMessage: params.userText.slice(0, 400),
      unresolved: params.unresolved,
      escalated: params.escalated,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } else {
    await updateDoc(convRef, {
      status,
      lastMessage: params.userText.slice(0, 400),
      unresolved: params.unresolved,
      escalated: params.escalated,
      updatedAt: serverTimestamp(),
    });
  }

  await setDoc(doc(db, 'ai_conversations', params.convId, 'messages', userMsgId), {
    role: 'user',
    text: params.userText.slice(0, 3000),
    createdAt: serverTimestamp(),
  });
  await setDoc(doc(db, 'ai_conversations', params.convId, 'messages', aiMsgId), {
    role: 'assistant',
    text: params.assistantText.slice(0, 3000),
    createdAt: serverTimestamp(),
  });
}

export async function createSupportTicket(
  user: User,
  params: {
    subject: string;
    description: string;
    category: SupportTicket['category'];
    escalated: boolean;
    aiSummary?: string;
  }
): Promise<string> {
  const rand = crypto.getRandomValues(new Uint8Array(6));
  const hex = Array.from(rand, (b) => b.toString(16).padStart(2, '0')).join('');
  const ticketId = `tkt_${Date.now()}_${hex}`;

  await setDoc(doc(db, 'support_tickets', ticketId), {
    ownerId: user.uid,
    email: (user.email || '').slice(0, 200),
    subject: params.subject.trim().slice(0, 140),
    description: params.description.trim().slice(0, 2000),
    category: params.category,
    status: params.escalated ? 'escalated' : 'open',
    aiSummary: (params.aiSummary || '').slice(0, 600),
    ownerReply: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  await writeActivityLog({
    actorId: user.uid,
    actorEmail: user.email || '',
    action: 'ticket_created',
    targetType: 'support_ticket',
    targetId: ticketId,
    details: `${params.escalated ? '[ESCALATED] ' : ''}${params.subject.trim().slice(0, 100)}`,
  });

  return ticketId;
}
