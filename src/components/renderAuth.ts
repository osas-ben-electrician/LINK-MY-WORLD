import type { User } from 'firebase/auth';
import type { AppState } from '../types';
import { COUNTRIES } from '../data/countries';
import { icon } from './icons';
import { escapeHtml } from '../utils';

const LOGO_SRC = '/logo-link-my-world.png';

export function renderAuthPage(
  state: AppState,
  currentUser: User | null,
  avatarPreviewUrl: string | null,
  statusMsg: { kind: 'error' | 'success' | 'info'; text: string } | null
): string {
  const feedbackBanner = statusMsg
    ? `
      <div
        class="rounded-xl p-3.5 text-sm font-medium border ${
          statusMsg.kind === 'error'
            ? 'bg-red-50 border-red-200 text-red-800'
            : statusMsg.kind === 'success'
            ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
            : 'bg-[#e8f2fd] border-[#b9d2f2] text-[#0747a1]'
        }"
        role="status"
        aria-live="polite"
      >
        ${escapeHtml(statusMsg.text)}
      </div>
    `
    : '';

  // Email Confirmation Link Screen (NO confirmation codes / NO 7-digit codes)
  if (currentUser && !currentUser.emailVerified) {
    return `
      <div class="min-h-[calc(100vh-140px)] flex items-center justify-center px-4 py-10 bg-gradient-to-br from-[#eef4fc] via-[#f4f7fb] to-[#e6f0fc]">
        <div class="w-full max-w-lg bg-white rounded-2xl border border-slate-200 shadow-lg overflow-hidden">
          <div class="bg-[#0747a1] text-white px-6 py-5 text-center">
            <img src="${LOGO_SRC}" alt="LINK MY WORLD" class="h-14 w-auto mx-auto object-contain mb-2" />
            <h1 class="text-2xl font-extrabold tracking-tight">Confirm Your Email Address</h1>
            <p class="text-sm text-blue-100 mt-1">Secure email link verification</p>
          </div>
          <div class="p-6 sm:p-8 space-y-5">
            ${feedbackBanner}
            <div class="rounded-xl bg-[#e8f2fd] border border-[#b9d2f2] p-4 flex items-start gap-3">
              <span class="text-[#0747a1] shrink-0 mt-0.5">${icon('mail', 'w-5 h-5')}</span>
              <div class="text-sm text-[#0f2544] leading-relaxed">
                We sent a confirmation <strong>link</strong> to <strong>${escapeHtml(currentUser.email || '')}</strong>. Open your inbox (and spam/junk folder), click the confirmation link, and then press the refresh button below to open your Member Private Dashboard.
              </div>
            </div>
            <p class="text-xs text-slate-600 text-center">
              No manual confirmation code is required — simply click the secure link in your email.
            </p>
            <div class="space-y-2.5">
              <button
                type="button"
                id="btn-refresh-verification"
                class="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#109446] hover:bg-[#0c7a39] text-white font-bold text-sm transition-colors shadow-sm"
              >
                ${icon('refresh-cw', 'w-4 h-4')}
                <span>I've Confirmed My Email — Open Dashboard</span>
              </button>
              <button
                type="button"
                id="btn-resend-verification"
                class="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#0854b8] hover:bg-[#063f8c] text-white font-semibold text-sm transition-colors"
              >
                ${icon('mail', 'w-4 h-4')}
                <span>Resend Confirmation Link</span>
              </button>
              <button
                type="button"
                id="btn-member-logout"
                class="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl border border-slate-300 hover:bg-slate-50 text-[#0f2544] font-semibold text-sm transition-colors"
              >
                ${icon('log-out', 'w-4 h-4')}
                <span>Log Out</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  const mode = state.authView;

  return `
    <div class="min-h-[calc(100vh-140px)] flex items-center justify-center px-4 py-10 bg-gradient-to-br from-[#eef4fc] via-[#f4f7fb] to-[#e6f0fc]">
      <div class="w-full max-w-xl bg-white rounded-2xl border border-slate-200 shadow-lg overflow-hidden">
        <div class="bg-gradient-to-r from-[#042454] via-[#0747a1] to-[#0b5fd6] text-white px-6 py-6 text-center">
          <img src="${LOGO_SRC}" alt="LINK MY WORLD official logo" class="h-14 w-auto mx-auto object-contain mb-2" />
          <h1 class="font-display-brand italic font-extrabold text-2xl sm:text-3xl tracking-tight">
            ${
              mode === 'register'
                ? 'Create Member Account'
                : mode === 'forgot'
                ? 'Reset Your Password'
                : 'Member Sign In'
            }
          </h1>
          <p class="text-sm text-blue-100 mt-1">
            ${
              mode === 'register'
                ? 'Join LINK MY WORLD and manage your websites, apps & businesses.'
                : mode === 'forgot'
                ? 'Enter your registered email to receive a secure password reset link.'
                : 'Access your private LINK MY WORLD Member Dashboard.'
            }
          </p>
        </div>

        <div class="px-6 pt-5 flex gap-2 border-b border-slate-200 bg-slate-50">
          <button
            type="button"
            data-auth-tab="signin"
            class="flex-1 py-2.5 text-sm font-bold border-b-2 transition-colors ${
              mode === 'signin'
                ? 'border-[#0747a1] text-[#0747a1]'
                : 'border-transparent text-slate-600 hover:text-[#0747a1]'
            }"
          >
            Sign In
          </button>
          <button
            type="button"
            data-auth-tab="register"
            class="flex-1 py-2.5 text-sm font-bold border-b-2 transition-colors ${
              mode === 'register'
                ? 'border-[#109446] text-[#109446]'
                : 'border-transparent text-slate-600 hover:text-[#109446]'
            }"
          >
            Create Account
          </button>
        </div>

        <div class="p-6 sm:p-7 space-y-5">
          ${feedbackBanner}

          ${
            mode === 'signin'
              ? `
            <form id="member-signin-form" class="space-y-4" novalidate>
              <div>
                <label for="login-email" class="block text-sm font-bold text-[#0f2544] mb-1.5">Email Address</label>
                <input id="login-email" name="email" type="email" required autocomplete="email" placeholder="you@example.com" class="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:border-[#0b5fd6] focus:outline-none" />
              </div>
              <div>
                <div class="flex items-center justify-between mb-1.5">
                  <label for="login-password" class="block text-sm font-bold text-[#0f2544]">Password</label>
                  <button type="button" data-auth-tab="forgot" class="text-xs font-bold text-[#0747a1] hover:underline">Forgot Password?</button>
                </div>
                <input id="login-password" name="password" type="password" required autocomplete="current-password" placeholder="Enter your password" class="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:border-[#0b5fd6] focus:outline-none" />
              </div>
              <button type="submit" class="w-full py-3 rounded-xl bg-[#0854b8] hover:bg-[#063f8c] text-white font-bold text-sm transition-colors shadow-sm">
                Sign In to Dashboard
              </button>
            </form>

            <div class="relative py-1">
              <div class="absolute inset-0 flex items-center"><div class="w-full border-t border-slate-200"></div></div>
              <div class="relative flex justify-center text-xs"><span class="bg-white px-3 text-slate-500 font-semibold">or</span></div>
            </div>

            <button
              type="button"
              id="btn-google-signin"
              class="w-full inline-flex items-center justify-center gap-2.5 py-2.5 px-4 rounded-xl border border-slate-300 hover:bg-slate-50 text-[#0f2544] font-bold text-sm transition-colors"
            >
              <svg viewBox="0 0 24 24" class="w-4 h-4" aria-hidden="true">
                <path fill="#4285F4" d="M22.5 12.2c0-.7-.1-1.4-.2-2H12v3.9h5.9a5.1 5.1 0 0 1-2.2 3.3v2.7h3.5c2.1-1.9 3.3-4.7 3.3-7.9z"/>
                <path fill="#34A853" d="M12 23c3 0 5.5-1 7.3-2.7l-3.5-2.7c-1 .7-2.2 1.1-3.8 1.1-2.9 0-5.4-2-6.3-4.6H2.1v2.8A11 11 0 0 0 12 23z"/>
                <path fill="#FBBC05" d="M5.7 14.1a6.6 6.6 0 0 1 0-4.2V7.1H2.1a11 11 0 0 0 0 9.8l3.6-2.8z"/>
                <path fill="#EA4335" d="M12 5.4c1.6 0 3.1.6 4.2 1.6l3.2-3.2A10.9 10.9 0 0 0 12 1a11 11 0 0 0-9.9 6.1l3.6 2.8c.9-2.6 3.4-4.5 6.3-4.5z"/>
              </svg>
              <span>Continue with Google</span>
            </button>
          `
              : mode === 'register'
              ? `
            <form id="member-register-form" class="space-y-4" novalidate>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label for="reg-first" class="block text-sm font-bold text-[#0f2544] mb-1">First Name <span class="text-red-600">*</span></label>
                  <input id="reg-first" name="firstName" type="text" required autocomplete="given-name" placeholder="First name" class="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:border-[#0b5fd6] focus:outline-none" />
                </div>
                <div>
                  <label for="reg-last" class="block text-sm font-bold text-[#0f2544] mb-1">Second Name <span class="text-red-600">*</span></label>
                  <input id="reg-last" name="lastName" type="text" required autocomplete="family-name" placeholder="Second name" class="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:border-[#0b5fd6] focus:outline-none" />
                </div>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label for="reg-email" class="block text-sm font-bold text-[#0f2544] mb-1">Email Address <span class="text-red-600">*</span></label>
                  <input id="reg-email" name="email" type="email" required autocomplete="email" placeholder="you@example.com" class="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:border-[#0b5fd6] focus:outline-none" />
                </div>
                <div>
                  <label for="reg-email-confirm" class="block text-sm font-bold text-[#0f2544] mb-1">Confirm Email Address <span class="text-red-600">*</span></label>
                  <input id="reg-email-confirm" name="confirmEmail" type="email" required autocomplete="email" placeholder="Re-enter email" class="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:border-[#0b5fd6] focus:outline-none" />
                </div>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label for="reg-pass" class="block text-sm font-bold text-[#0f2544] mb-1">Create Password <span class="text-red-600">*</span></label>
                  <input id="reg-pass" name="password" type="password" required minlength="8" autocomplete="new-password" placeholder="At least 8 characters" class="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:border-[#0b5fd6] focus:outline-none" />
                </div>
                <div>
                  <label for="reg-pass-confirm" class="block text-sm font-bold text-[#0f2544] mb-1">Confirm Password <span class="text-red-600">*</span></label>
                  <input id="reg-pass-confirm" name="confirmPassword" type="password" required minlength="8" autocomplete="new-password" placeholder="Re-enter password" class="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:border-[#0b5fd6] focus:outline-none" />
                </div>
              </div>

              <div>
                <label for="reg-country" class="block text-sm font-bold text-[#0f2544] mb-1">Country (195)</label>
                <select id="reg-country" name="countryCode" class="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white focus:border-[#0b5fd6] focus:outline-none">
                  ${COUNTRIES.map((c) => `<option value="${escapeHtml(c.code)}" ${c.code === 'US' ? 'selected' : ''}>${c.flag} ${escapeHtml(c.name)}</option>`).join('')}
                </select>
              </div>

              <div>
                <label for="reg-photo" class="block text-sm font-bold text-[#0f2544] mb-1">Profile Photo <span class="font-normal text-slate-500">(optional)</span></label>
                <div class="flex items-center gap-3">
                  <div class="w-12 h-12 rounded-full border border-slate-200 bg-slate-100 overflow-hidden flex items-center justify-center shrink-0 text-slate-500">
                    ${
                      avatarPreviewUrl
                        ? `<img src="${escapeHtml(avatarPreviewUrl)}" alt="Profile preview" class="w-full h-full object-cover" />`
                        : icon('user', 'w-6 h-6')
                    }
                  </div>
                  <input id="reg-photo" type="file" accept="image/png,image/jpeg,image/webp" class="text-xs text-slate-700 file:mr-3 file:py-2 file:px-3.5 file:rounded-lg file:border-0 file:bg-[#e8f2fd] file:text-[#0747a1] file:font-bold hover:file:bg-[#d8e9fc]" />
                </div>
              </div>

              <button type="submit" class="w-full py-3 rounded-xl bg-[#109446] hover:bg-[#0c7a39] text-white font-bold text-sm transition-colors shadow-sm">
                Create Account
              </button>
              <p class="text-xs text-slate-500 text-center">
                A secure confirmation link will be emailed to verify your account before opening your dashboard.
              </p>
            </form>

            <div class="text-center text-sm text-slate-600 pt-1">
              Already have an account?
              <button type="button" data-auth-tab="signin" class="font-bold text-[#0747a1] hover:underline ml-1">Sign In</button>
            </div>
          `
              : `
            <form id="member-forgot-form" class="space-y-4" novalidate>
              <div>
                <label for="forgot-email" class="block text-sm font-bold text-[#0f2544] mb-1.5">Registered Email Address</label>
                <input id="forgot-email" name="email" type="email" required autocomplete="email" placeholder="you@example.com" class="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:border-[#0b5fd6] focus:outline-none" />
              </div>
              <button type="submit" class="w-full py-3 rounded-xl bg-[#0854b8] hover:bg-[#063f8c] text-white font-bold text-sm transition-colors shadow-sm">
                Send Password Reset Link
              </button>
            </form>
            <div class="text-center text-sm text-slate-600">
              Remembered your password?
              <button type="button" data-auth-tab="signin" class="font-bold text-[#0747a1] hover:underline ml-1">Back to Sign In</button>
            </div>
          `
          }
        </div>
      </div>
    </div>
  `;
}
