import type { User } from 'firebase/auth';
import type { AISettings, AppState, PlatformControls } from '../types';
import type { AiChatLocalMessage } from '../services/aiCareService';
import { icon } from './icons';
import { escapeHtml } from '../utils';

function formatMessageText(text: string): string {
  return escapeHtml(text).replace(/\n/g, '<br />');
}

export function renderAiCustomerCareWidget(params: {
  state: AppState;
  user: User | null;
  aiSettings: AISettings;
  controls: PlatformControls;
  messages: AiChatLocalMessage[];
  busy: boolean;
  errorText: string | null;
  ticketFeedback: { kind: 'error' | 'success'; text: string } | null;
}): string {
  const { state, user, aiSettings, controls, messages, busy, errorText, ticketFeedback } = params;

  const closedBadges: string[] = [];
  if (!controls.websiteOpen) closedBadges.push('Websites Closed');
  if (!controls.appOpen) closedBadges.push('Apps Closed');
  if (!controls.businessOpen) closedBadges.push('Businesses Closed');

  const quickChips = [
    'How do I create an account?',
    'How do I submit my website, app, or business?',
    'Why is my submission pending?',
    'How do strikes and appeals work?',
  ];

  if (!state.aiWidgetOpen) {
    return `
      <button
        type="button"
        id="btn-open-ai-widget"
        class="fixed bottom-5 right-5 z-50 inline-flex items-center gap-2.5 px-4 py-3 rounded-full bg-gradient-to-r from-[#042454] via-[#0747a1] to-[#0b62dc] text-white shadow-2xl border border-white/25 hover:brightness-110 transition-all"
        aria-label="Open Live AI Customer Care"
      >
        <span class="w-8 h-8 rounded-full bg-[#f8c91c] text-[#042454] flex items-center justify-center shrink-0">
          ${icon('bot', 'w-5 h-5', 2.3)}
        </span>
        <span class="text-xs sm:text-sm font-extrabold pr-1 whitespace-nowrap">AI Customer Care</span>
      </button>
    `;
  }

  return `
    <aside
      id="ai-care-widget"
      class="fixed bottom-4 right-4 z-50 w-[calc(100vw-2rem)] max-w-[390px] h-[min(600px,calc(100vh-2rem))] bg-white rounded-2xl shadow-2xl border border-[#b9d2f2] flex flex-col overflow-hidden text-[#0f2544]"
      role="dialog"
      aria-label="LINK MY WORLD Live AI Customer Care"
    >
      <!-- Header -->
      <div class="bg-gradient-to-r from-[#042454] via-[#0747a1] to-[#0b62dc] text-white px-4 py-3 flex items-center justify-between gap-2 shrink-0">
        <div class="flex items-center gap-2.5 min-w-0">
          <div class="w-9 h-9 rounded-full bg-[#f8c91c] text-[#042454] flex items-center justify-center shrink-0">
            ${icon('bot', 'w-5 h-5', 2.2)}
          </div>
          <div class="min-w-0 leading-tight">
            <div class="text-sm font-extrabold truncate">AI Customer Care</div>
            <div class="text-[11px] text-blue-100 truncate">
              ${
                aiSettings.humanSupportOnline
                  ? 'AI Assistant · Owner support active'
                  : 'AI Assistant · Human support offline'
              }
            </div>
          </div>
        </div>
        <div class="flex items-center gap-1 shrink-0">
          <button
            type="button"
            id="btn-toggle-ai-ticket"
            class="px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-[11px] font-bold whitespace-nowrap"
            title="Create a support ticket or escalate to owner"
          >
            ${state.aiTicketFormOpen ? 'Back to Chat' : 'Ticket'}
          </button>
          <button
            type="button"
            id="btn-close-ai-widget"
            class="w-8 h-8 rounded-full hover:bg-white/20 flex items-center justify-center"
            aria-label="Close AI Customer Care"
          >
            ${icon('x', 'w-5 h-5')}
          </button>
        </div>
      </div>

      ${
        closedBadges.length > 0
          ? `<div class="bg-amber-50 border-b border-amber-200 px-3 py-1.5 text-[11px] font-bold text-amber-900 flex items-center gap-1.5 shrink-0">
              ${icon('alert-triangle', 'w-3.5 h-3.5 shrink-0')}
              <span class="truncate">Submission status: ${escapeHtml(closedBadges.join(' · '))}</span>
            </div>`
          : ''
      }

      ${
        state.aiTicketFormOpen
          ? `
        <div class="flex-1 overflow-y-auto p-4 space-y-3 bg-[#f6f9fe]">
          <div>
            <h3 class="text-sm font-extrabold text-[#042454]">Support Ticket / Escalate to Owner</h3>
            <p class="text-xs text-slate-600 mt-0.5">
              ${
                aiSettings.humanSupportOnline
                  ? 'Submit your case for owner review.'
                  : 'No human agent is live right now. Submit a ticket and the platform owner will review it in the Owner Dashboard.'
              }
            </p>
          </div>
          ${
            ticketFeedback
              ? `<div class="rounded-lg p-2.5 text-xs font-semibold border ${
                  ticketFeedback.kind === 'success'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : 'bg-red-50 border-red-200 text-red-800'
                }">${escapeHtml(ticketFeedback.text)}</div>`
              : ''
          }
          ${
            user && user.emailVerified
              ? `
            <form id="ai-ticket-form" class="space-y-3">
              <div>
                <label class="block text-xs font-bold text-[#0f2544] mb-1">Category</label>
                <select name="category" class="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs focus:border-[#0b5fd6] focus:outline-none">
                  <option value="general">General Question</option>
                  <option value="account">Account / Sign In</option>
                  <option value="submission">Submission / Approval Stage</option>
                  <option value="technical">Technical Issue</option>
                  <option value="appeal">Strike / Suspension / Appeal</option>
                  <option value="escalated">Urgent — Escalate to Owner</option>
                </select>
              </div>
              <div>
                <label class="block text-xs font-bold text-[#0f2544] mb-1">Subject</label>
                <input name="subject" type="text" required minlength="3" maxlength="140" placeholder="Short summary of your issue" class="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs focus:border-[#0b5fd6] focus:outline-none" />
              </div>
              <div>
                <label class="block text-xs font-bold text-[#0f2544] mb-1">Details</label>
                <textarea name="description" rows="4" required minlength="10" maxlength="2000" placeholder="Describe what happened or what you need help with..." class="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs focus:border-[#0b5fd6] focus:outline-none"></textarea>
              </div>
              <label class="flex items-center gap-2 text-xs font-semibold text-[#0f2544]">
                <input type="checkbox" name="escalate" value="1" class="rounded border-slate-300" />
                <span>Mark as Escalated for urgent owner attention</span>
              </label>
              <button type="submit" class="w-full py-2.5 rounded-lg bg-[#0854b8] hover:bg-[#063f8c] text-white text-xs font-extrabold uppercase">
                Submit Support Ticket
              </button>
            </form>
          `
              : `
            <div class="rounded-xl bg-white border border-slate-200 p-4 text-center space-y-3">
              <p class="text-xs text-slate-700 leading-relaxed">
                To protect your privacy and link tickets securely to your account, please sign in with your verified email address first.
              </p>
              <button type="button" data-open-auth="signin" class="w-full py-2 rounded-lg bg-[#0854b8] text-white text-xs font-bold">
                Sign In to Submit Ticket
              </button>
            </div>
          `
          }
        </div>
      `
          : `
        <!-- Messages -->
        <div id="ai-care-messages" class="flex-1 overflow-y-auto p-3.5 space-y-3 bg-[#f6f9fe]">
          <div class="flex items-start gap-2">
            <div class="w-7 h-7 rounded-full bg-[#0747a1] text-white flex items-center justify-center shrink-0 mt-0.5">
              ${icon('bot', 'w-4 h-4')}
            </div>
            <div class="rounded-2xl rounded-tl-sm bg-white border border-slate-200 px-3 py-2.5 text-xs text-[#0f2544] leading-relaxed shadow-sm">
              ${formatMessageText(aiSettings.welcomeMessage)}
            </div>
          </div>

          ${
            messages.length === 0
              ? `
            <div class="pt-1 space-y-1.5">
              <div class="text-[11px] font-bold text-slate-500 px-1">Quick questions:</div>
              <div class="flex flex-wrap gap-1.5">
                ${quickChips
                  .map(
                    (chip) => `
                  <button
                    type="button"
                    data-ai-chip="${escapeHtml(chip)}"
                    class="px-2.5 py-1.5 rounded-lg bg-white border border-[#c9dcf6] hover:border-[#0747a1] text-[11px] font-semibold text-[#0747a1] text-left transition-colors"
                  >
                    ${escapeHtml(chip)}
                  </button>
                `
                  )
                  .join('')}
              </div>
            </div>
          `
              : messages
                  .map((m) => {
                    if (m.role === 'user') {
                      return `
                        <div class="flex justify-end">
                          <div class="max-w-[85%] rounded-2xl rounded-tr-sm bg-[#0854b8] text-white px-3 py-2 text-xs leading-relaxed shadow-sm">
                            ${formatMessageText(m.text)}
                          </div>
                        </div>
                      `;
                    }
                    const isOwner = m.role === 'owner';
                    return `
                      <div class="flex items-start gap-2">
                        <div class="w-7 h-7 rounded-full ${isOwner ? 'bg-[#109446]' : 'bg-[#0747a1]'} text-white flex items-center justify-center shrink-0 mt-0.5">
                          ${icon(isOwner ? 'crown' : 'bot', 'w-4 h-4')}
                        </div>
                        <div class="max-w-[85%] space-y-1.5">
                          <div class="rounded-2xl rounded-tl-sm bg-white border ${isOwner ? 'border-emerald-300' : 'border-slate-200'} px-3 py-2.5 text-xs text-[#0f2544] leading-relaxed shadow-sm">
                            ${isOwner ? '<div class="text-[10px] font-extrabold text-[#109446] uppercase mb-1">Platform Owner Reply</div>' : ''}
                            ${formatMessageText(m.text)}
                          </div>
                          ${
                            m.shouldCreateTicket || m.escalateToOwner
                              ? `<button type="button" data-open-ai-ticket-prefill="${escapeHtml(m.text.slice(0, 100))}" class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-900 text-[11px] font-bold">
                                  ${icon('mail', 'w-3 h-3')}
                                  <span>${m.escalateToOwner ? 'Escalate to Owner' : 'Create Support Ticket'}</span>
                                </button>`
                              : ''
                          }
                        </div>
                      </div>
                    `;
                  })
                  .join('')
          }

          ${
            busy
              ? `<div class="flex items-center gap-2 text-xs text-slate-600 pl-9">
                  <span class="w-2 h-2 rounded-full bg-[#0b5fd6] animate-pulse"></span>
                  <span>AI Assistant is thinking...</span>
                </div>`
              : ''
          }
          ${
            errorText
              ? `<div class="rounded-xl bg-red-50 border border-red-200 p-2.5 text-xs text-red-800 font-medium">${escapeHtml(errorText)}</div>`
              : ''
          }
        </div>

        <!-- Input Bar -->
        <form id="ai-care-form" class="p-3 bg-white border-t border-slate-200 flex items-end gap-2 shrink-0">
          <label for="ai-care-input" class="sr-only">Message AI Customer Care</label>
          <textarea
            id="ai-care-input"
            name="message"
            rows="1"
            maxlength="1500"
            placeholder="Ask about accounts, submissions, stages..."
            class="flex-1 resize-none max-h-24 px-3 py-2 rounded-xl border border-slate-300 text-xs focus:border-[#0b5fd6] focus:outline-none"
            ${busy ? 'disabled' : ''}
          ></textarea>
          <button
            type="submit"
            class="w-10 h-10 rounded-xl bg-[#0854b8] hover:bg-[#063f8c] text-white flex items-center justify-center shrink-0 disabled:opacity-50"
            aria-label="Send message"
            ${busy ? 'disabled' : ''}
          >
            ${icon('send', 'w-4 h-4')}
          </button>
        </form>
      `
      }
    </aside>
  `;
}
