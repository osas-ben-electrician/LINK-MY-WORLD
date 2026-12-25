export const OWNER_ADMIN_EMAIL = 'osasben2266@gmail.com';

export interface ReviewStageMeta {
  id:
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
  step: number;
  label: string;
  shortLabel: string;
  badgeClass: string;
  isPipeline: boolean;
}

export const APPROVAL_STAGES: ReviewStageMeta[] = [
  {
    id: 'submission_received',
    step: 1,
    label: '1. Submission Received',
    shortLabel: 'Received',
    badgeClass: 'bg-sky-100 text-sky-900 border border-sky-200',
    isPipeline: true,
  },
  {
    id: 'waiting_first_review',
    step: 2,
    label: '2. Waiting for First Review',
    shortLabel: 'Wait 1st Review',
    badgeClass: 'bg-amber-100 text-amber-900 border border-amber-200',
    isPipeline: true,
  },
  {
    id: 'first_review_completed',
    step: 3,
    label: '3. First Review Completed',
    shortLabel: '1st Review Done',
    badgeClass: 'bg-blue-100 text-blue-900 border border-blue-200',
    isPipeline: true,
  },
  {
    id: 'waiting_second_review',
    step: 4,
    label: '4. Waiting for Second Review',
    shortLabel: 'Wait 2nd Review',
    badgeClass: 'bg-amber-100 text-amber-900 border border-amber-200',
    isPipeline: true,
  },
  {
    id: 'second_review_completed',
    step: 5,
    label: '5. Second Review Completed',
    shortLabel: '2nd Review Done',
    badgeClass: 'bg-indigo-100 text-indigo-900 border border-indigo-200',
    isPipeline: true,
  },
  {
    id: 'waiting_final_approval',
    step: 6,
    label: '6. Waiting for Final Approval',
    shortLabel: 'Wait Final',
    badgeClass: 'bg-orange-100 text-orange-900 border border-orange-200',
    isPipeline: true,
  },
  {
    id: 'approved',
    step: 7,
    label: '7. Approved (Ready to GO LIVE)',
    shortLabel: 'Approved',
    badgeClass: 'bg-teal-100 text-teal-900 border border-teal-200',
    isPipeline: true,
  },
  {
    id: 'go_live',
    step: 8,
    label: '8. GO LIVE',
    shortLabel: 'Live',
    badgeClass: 'bg-[#16a34a] text-white border border-[#15803d]',
    isPipeline: true,
  },
  {
    id: 'changes_requested',
    step: 0,
    label: 'Changes Requested',
    shortLabel: 'Changes Needed',
    badgeClass: 'bg-amber-500 text-white border border-amber-600',
    isPipeline: false,
  },
  {
    id: 'rejected',
    step: 0,
    label: 'Rejected',
    shortLabel: 'Rejected',
    badgeClass: 'bg-red-700 text-white border border-red-800',
    isPipeline: false,
  },
  {
    id: 'blocked',
    step: 0,
    label: 'Blocked',
    shortLabel: 'Blocked',
    badgeClass: 'bg-[#dc2626] text-white border border-red-700',
    isPipeline: false,
  },
  {
    id: 'suspended',
    step: 0,
    label: 'Suspended',
    shortLabel: 'Suspended',
    badgeClass: 'bg-[#7e22ce] text-white border border-purple-800',
    isPipeline: false,
  },
];

export const APPROVAL_STAGE_BY_ID = new Map(APPROVAL_STAGES.map((s) => [s.id, s]));

export const DEFAULT_AI_WELCOME =
  'Hello! I am the LINK MY WORLD AI Customer Care Assistant. I can help you with creating an account, submitting a website, app, or business, checking approval stages and waiting times, handling edits or appeals, and answering platform questions. Note: I am an AI assistant — if your issue needs the platform owner, I can help create a support ticket or escalate it.';

export function formatWaitingDuration(fromIso: string, nowMs = Date.now()): string {
  const start = new Date(fromIso).getTime();
  if (Number.isNaN(start)) return 'Just now';
  const diffMs = Math.max(0, nowMs - start);
  const totalMinutes = Math.floor(diffMs / 60_000);
  if (totalMinutes < 1) return 'Less than 1 min';
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;
  if (days > 0) return `${days}d ${hours}h ${minutes}m`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}
