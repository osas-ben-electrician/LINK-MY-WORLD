import { GoogleGenAI } from '@google/genai';

export interface AiCareHistoryItem {
  role: 'user' | 'assistant';
  text: string;
}

export interface AiCareSubmissionSummary {
  name: string;
  type: 'website' | 'app' | 'business';
  categoryName: string;
  status: string;
  reviewStageLabel: string;
  waitingTime: string;
  changesNote?: string;
}

export interface AiCareOperationalContext {
  websiteOpen?: boolean;
  websiteReason?: string;
  appOpen?: boolean;
  appReason?: string;
  businessOpen?: boolean;
  businessReason?: string;
  reviewTargetText?: string;
  knowledgeBase?: string;
  humanSupportOnline?: boolean;
  isSignedIn?: boolean;
  memberFirstName?: string;
  accountStatus?: string;
  strikeCount?: number;
  memberSubmissions?: AiCareSubmissionSummary[];
}

export interface AiCareRequestBody {
  message: string;
  history?: AiCareHistoryItem[];
  context?: AiCareOperationalContext;
}

export interface AiCareResponsePayload {
  reply: string;
  unresolved: boolean;
  shouldCreateTicket: boolean;
  escalateToOwner: boolean;
  suggestedAction: 'none' | 'create_ticket' | 'escalate' | 'open_auth' | 'open_dashboard' | 'open_submit' | 'open_appeal' | 'open_help';
}

const RATE_WINDOW_MS = 60_000;
const RATE_MAX_REQUESTS = 30;
const ipHits = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(clientKey: string): boolean {
  const now = Date.now();
  const entry = ipHits.get(clientKey);
  if (!entry || entry.resetAt <= now) {
    ipHits.set(clientKey, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return true;
  }
  if (entry.count >= RATE_MAX_REQUESTS) {
    return false;
  }
  entry.count += 1;
  return true;
}

function clampStr(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function redactPotentialSecrets(text: string): string {
  return text
    .replace(/(password|passwd|secret|api[_\s-]?key|token)\s*[:=]\s*\S+/gi, '$1: [redacted]')
    .replace(/AIza[0-9A-Za-z\-_]{20,}/g, '[redacted-key]')
    .replace(/sk-[0-9A-Za-z\-_]{20,}/g, '[redacted-key]');
}

function buildSystemInstruction(ctx: AiCareOperationalContext): string {
  const websiteStatus =
    ctx.websiteOpen === false
      ? `CLOSED${ctx.websiteReason ? ` (Reason: ${clampStr(ctx.websiteReason, 200)})` : ''}`
      : 'OPEN';
  const appStatus =
    ctx.appOpen === false
      ? `CLOSED${ctx.appReason ? ` (Reason: ${clampStr(ctx.appReason, 200)})` : ''}`
      : 'OPEN';
  const bizStatus =
    ctx.businessOpen === false
      ? `CLOSED${ctx.businessReason ? ` (Reason: ${clampStr(ctx.businessReason, 200)})` : ''}`
      : 'OPEN';

  const humanStatus = ctx.humanSupportOnline
    ? 'The platform owner has indicated human support may be available to review escalated tickets.'
    : 'Human support is currently offline/unavailable live. Be completely honest — never pretend a human agent is online or actively typing. Offer to create a support ticket or escalate to the owner for follow-up.';

  const reviewTargetLine = ctx.reviewTargetText
    ? `Owner-configured review guidance: ${clampStr(ctx.reviewTargetText, 240)}`
    : 'No fixed approval deadline is published. Never invent or guarantee an approval timeframe or deadline.';

  const knowledgeLine = ctx.knowledgeBase
    ? `\nApproved Owner Knowledge & Support Instructions:\n${clampStr(ctx.knowledgeBase, 2500)}\n`
    : '';

  let memberLine = '\nVisitor Status: Not signed in. Do not claim to see any private account or submission details. Guide them to sign in or create an account if they ask about a specific personal submission.';
  if (ctx.isSignedIn) {
    const subs = Array.isArray(ctx.memberSubmissions) ? ctx.memberSubmissions.slice(0, 12) : [];
    const subLines =
      subs.length > 0
        ? subs
            .map(
              (s) =>
                `- "${clampStr(s.name, 80)}" (${s.type}, ${clampStr(s.categoryName, 60)}): status=${clampStr(s.status, 30)}, stage="${clampStr(s.reviewStageLabel, 60)}", waiting="${clampStr(s.waitingTime, 50)}"${
                  s.changesNote ? `, owner_note="${clampStr(s.changesNote, 200)}"` : ''
                }`
            )
            .join('\n')
        : '- No submissions found yet for this account.';

    memberLine = `\nSigned-In Member Context (their own non-sensitive data only — share only with this member):
- First Name: ${clampStr(ctx.memberFirstName, 60) || 'Member'}
- Account Status: ${clampStr(ctx.accountStatus, 30) || 'active'}
- Strikes: ${typeof ctx.strikeCount === 'number' ? Math.max(0, Math.min(20, Math.floor(ctx.strikeCount))) : 0}
- Member's Submissions:\n${subLines}`;
  }

  return `You are the official Live AI Customer Care Assistant for **LINK MY WORLD** (slogan: "Connect • Discover • Grow").

Platform Facts (strictly accurate):
- LINK MY WORLD is an international directory platform covering **195 countries** and **125 separately numbered, unmerged categories**.
- Three strictly separate submission types exist: **Websites**, **Mobile Applications**, and **Businesses**.
- Registration requires: First Name, Second Name, Email Address, Confirm Email Address, Password (8+ chars), Confirm Password, and optional Profile Photo.
- Email confirmation uses a **secure email confirmation LINK** sent to the member's inbox. **There is NO 7-digit code, NO generated confirmation code, NO ownership verification code, and NO code-entry box anywhere.**
- Forgot Password sends a secure reset link via the Sign In → Forgot Password form.
- Every new submission starts as **Pending** and moves through the **8-stage owner approval workflow**:
  1. Submission Received
  2. Waiting for First Review
  3. First Review Completed
  4. Waiting for Second Review
  5. Second Review Completed
  6. Waiting for Final Approval
  7. Approved
  8. GO LIVE (only the owner's final GO LIVE action publishes a listing publicly!)
- If the owner marks a listing "Changes Requested", the member sees the owner's note and can edit and resubmit directly from their Member Dashboard.
- Strikes, suspensions, and bans are managed exclusively by the platform owner. Affected members can submit an Appeal Request inside their Member Dashboard.
- Image/logo uploads are optional for submissions (JPEG, PNG, WebP — automatically resized). Websites also look up favicons when available.

Current Live Submission Access Status:
- Website Submissions: ${websiteStatus}
- App Submissions: ${appStatus}
- Business Submissions: ${bizStatus}
${reviewTargetLine}
${humanStatus}
${knowledgeLine}
${memberLine}

Strict Guardrails & Honesty Rules:
1. Be warm, concise, structured, step-by-step, and genuinely helpful in plain English (match the user's language if they write in another language).
2. NEVER reveal passwords, secret keys, API keys, private records, payment details, or other members' data.
3. NEVER approve, reject, suspend, ban, strike, edit accounts, or claim you performed an administrative action. You can ONLY explain, guide, suggest tickets, or recommend escalation to the owner.
4. NEVER fabricate fake statistics, fake review times, fake approval promises, or fake human agents.
5. Clearly state you are the LINK MY WORLD AI Customer Care Assistant.
6. Respond ONLY with a valid JSON object matching this exact schema (no markdown fences):
{
  "reply": "helpful step-by-step response",
  "unresolved": false,
  "shouldCreateTicket": false,
  "escalateToOwner": false,
  "suggestedAction": "none"
}
Allowed values for "suggestedAction": "none", "create_ticket", "escalate", "open_auth", "open_dashboard", "open_submit", "open_appeal", "open_help".
Set "unresolved": true and "shouldCreateTicket": true if the issue needs owner investigation, technical debugging you cannot confirm, or account/appeal review. Set "escalateToOwner": true for urgent bans, appeals, security reports, bugs, or explicit requests to reach the owner.`;
}

function parseAiJson(raw: string): AiCareResponsePayload {
  const cleaned = raw.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
  const allowedActions = new Set<AiCareResponsePayload['suggestedAction']>([
    'none',
    'create_ticket',
    'escalate',
    'open_auth',
    'open_dashboard',
    'open_submit',
    'open_appeal',
    'open_help',
  ]);
  try {
    const parsed = JSON.parse(cleaned) as Partial<AiCareResponsePayload>;
    if (typeof parsed.reply === 'string' && parsed.reply.trim()) {
      const action =
        typeof parsed.suggestedAction === 'string' &&
        allowedActions.has(parsed.suggestedAction as AiCareResponsePayload['suggestedAction'])
          ? (parsed.suggestedAction as AiCareResponsePayload['suggestedAction'])
          : 'none';
      return {
        reply: parsed.reply.trim().slice(0, 3000),
        unresolved: Boolean(parsed.unresolved),
        shouldCreateTicket: Boolean(parsed.shouldCreateTicket),
        escalateToOwner: Boolean(parsed.escalateToOwner),
        suggestedAction: action,
      };
    }
  } catch {
    // Fallback to raw plain text reply when model doesn't wrap JSON strictly
  }
  return {
    reply: cleaned.slice(0, 3000) || 'I am sorry, I could not generate a complete answer just now. Would you like to create a support ticket for the owner?',
    unresolved: false,
    shouldCreateTicket: false,
    escalateToOwner: false,
    suggestedAction: 'none',
  };
}

export async function processAiCareRequest(
  body: unknown,
  clientIp: string
): Promise<{ status: number; payload: AiCareResponsePayload | { error: string } }> {
  if (!checkRateLimit(clientIp || 'unknown')) {
    return {
      status: 429,
      payload: { error: 'Too many messages sent in a short time. Please wait a moment and try again.' },
    };
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || !apiKey.trim()) {
    return {
      status: 503,
      payload: {
        error:
          'Live AI Customer Care is not yet configured with a server-side Gemini API key. You can still submit a support ticket directly to the platform owner.',
      },
    };
  }

  if (!body || typeof body !== 'object') {
    return { status: 400, payload: { error: 'Invalid request body.' } };
  }

  const req = body as Partial<AiCareRequestBody>;
  const rawMessage = clampStr(req.message, 1500);
  if (!rawMessage) {
    return { status: 400, payload: { error: 'Please enter a message before sending.' } };
  }

  const safeMessage = redactPotentialSecrets(rawMessage);
  const rawHistory = Array.isArray(req.history) ? req.history.slice(-10) : [];
  const historyLines = rawHistory
    .filter((h) => h && (h.role === 'user' || h.role === 'assistant') && typeof h.text === 'string')
    .map((h) => `${h.role === 'user' ? 'User' : 'Assistant'}: ${redactPotentialSecrets(clampStr(h.text, 800))}`);

  const combinedInput =
    historyLines.length > 0
      ? `Recent conversation:\n${historyLines.join('\n')}\n\nLatest user message:\n${safeMessage}`
      : safeMessage;

  const ctx = req.context && typeof req.context === 'object' ? req.context : {};
  const systemInstruction = buildSystemInstruction(ctx);

  try {
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: combinedInput,
      system_instruction: systemInstruction,
      store: false,
    });

    const rawText = interaction.output_text || '';
    if (!rawText.trim()) {
      return {
        status: 502,
        payload: {
          error: 'The AI assistant returned an empty response. Please try again or create a support ticket.',
        },
      };
    }

    return {
      status: 200,
      payload: parseAiJson(rawText),
    };
  } catch (err) {
    console.error('AI Customer Care Gemini API error:', err instanceof Error ? err.message : String(err));
    return {
      status: 502,
      payload: {
        error:
          'Unable to reach the Live AI Customer Care service right now. Please try again shortly or submit a support ticket to the owner.',
      },
    };
  }
}
