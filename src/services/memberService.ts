import {
  EmailAuthProvider,
  createUserWithEmailAndPassword,
  reauthenticateWithCredential,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updatePassword,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Timestamp,
  type Unsubscribe,
} from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from './firebase';
import { APPROVAL_STAGE_BY_ID } from '../constants';
import type {
  AppealRequest,
  ContactTopic,
  ListingType,
  MemberModeration,
  MemberNotification,
  MemberProfile,
  MemberSubmission,
  PlatformControls,
  ReviewStage,
  SubmissionStatus,
} from '../types';

const PENDING_PROFILE_KEY = 'lmw_pending_member_profile';

export interface PendingRegistrationDraft {
  firstName: string;
  lastName: string;
  countryCode: string;
  avatarDataUrl: string | null;
}

export function deriveFaviconUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return '';
    if (!parsed.hostname || parsed.hostname === 'localhost') return '';
    return `https://www.google.com/s2/favicons?sz=128&domain=${encodeURIComponent(parsed.hostname)}`;
  } catch {
    return '';
  }
}

export function formatFriendlyAuthError(err: unknown): string {
  const code = typeof err === 'object' && err && 'code' in err ? String((err as { code: string }).code) : '';
  switch (code) {
    case 'auth/operation-not-allowed':
      return 'Email/Password sign-in is not yet enabled in the Firebase Console for this project. You can enable it under Authentication → Sign-in method, or use Continue with Google.';
    case 'auth/email-already-in-use':
      return 'An account with this email address already exists. Try signing in or using Forgot Password.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Incorrect email address or password. Please try again.';
    case 'auth/weak-password':
      return 'Please choose a stronger password (at least 8 characters recommended).';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a few minutes and try again.';
    case 'auth/popup-closed-by-user':
      return 'Sign-in window was closed before completing.';
    case 'auth/requires-recent-login':
      return 'For your security, please verify your current password to continue.';
    default:
      return err instanceof Error ? err.message : 'Something went wrong. Please try again.';
  }
}

export async function resizeImageToDataUrl(
  file: File,
  maxDimension: number,
  maxChars: number,
  quality = 0.78
): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please select a valid image file (JPEG, PNG, or WebP).');
  }
  if (file.size > 8 * 1024 * 1024) {
    throw new Error('Image file must be smaller than 8 MB.');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('Could not read the selected image file.'));
      image.src = objectUrl;
    });

    const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Image processing is not supported in this browser.');

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    let q = quality;
    let dataUrl = canvas.toDataURL('image/jpeg', q);
    while (dataUrl.length > maxChars && q > 0.35) {
      q -= 0.1;
      dataUrl = canvas.toDataURL('image/jpeg', q);
    }
    if (dataUrl.length > maxChars) {
      throw new Error('Image is still too large after compression. Please pick a simpler image.');
    }
    return dataUrl;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function registerMember(params: {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  countryCode: string;
  avatarDataUrl: string | null;
}): Promise<User> {
  const credential = await createUserWithEmailAndPassword(auth, params.email.trim(), params.password);
  const user = credential.user;

  await updateProfile(user, {
    displayName: `${params.firstName.trim()} ${params.lastName.trim()}`.trim(),
  });

  // Save non-sensitive profile draft locally until the user clicks the email confirmation link
  const draft: PendingRegistrationDraft = {
    firstName: params.firstName.trim().slice(0, 80),
    lastName: params.lastName.trim().slice(0, 80),
    countryCode: (params.countryCode || 'US').toUpperCase().slice(0, 2),
    avatarDataUrl: params.avatarDataUrl,
  };
  try {
    sessionStorage.setItem(PENDING_PROFILE_KEY, JSON.stringify(draft));
  } catch {
    // ignore storage errors
  }

  // Send secure email confirmation LINK (no confirmation codes)
  await sendEmailVerification(user, {
    url: `${window.location.origin}/#dashboard`,
  });

  return user;
}

export async function signInMember(email: string, password: string): Promise<User> {
  const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
  return credential.user;
}

export async function signInWithGoogleMember(): Promise<User> {
  const credential = await signInWithPopup(auth, googleProvider);
  return credential.user;
}

export async function sendMemberPasswordReset(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email.trim(), {
    url: `${window.location.origin}/#auth`,
  });
}

export async function resendVerificationLink(user: User): Promise<void> {
  await sendEmailVerification(user, {
    url: `${window.location.origin}/#dashboard`,
  });
}

export async function refreshEmailVerification(user: User): Promise<boolean> {
  await user.reload();
  await user.getIdToken(true);
  return Boolean(auth.currentUser?.emailVerified);
}

export async function changeMemberPassword(
  user: User,
  currentPassword: string,
  newPassword: string
): Promise<void> {
  if (!user.email) throw new Error('No email address is attached to this account.');
  const cred = EmailAuthProvider.credential(user.email, currentPassword);
  await reauthenticateWithCredential(user, cred);
  await updatePassword(user, newPassword);
}

export async function logOutMember(): Promise<void> {
  try {
    sessionStorage.removeItem(PENDING_PROFILE_KEY);
  } catch {
    // ignore
  }
  await signOut(auth);
}

function toIsoDate(value: unknown): string {
  if (value && typeof value === 'object' && 'toDate' in value && typeof (value as Timestamp).toDate === 'function') {
    return (value as Timestamp).toDate().toISOString();
  }
  if (typeof value === 'string') return value;
  return new Date().toISOString();
}

export async function ensureAndLoadMemberProfile(user: User): Promise<{
  profile: MemberProfile | null;
  avatarDataUrl: string | null;
}> {
  if (!user.emailVerified) {
    return { profile: null, avatarDataUrl: null };
  }

  const profileRef = doc(db, 'members', user.uid);
  const avatarRef = doc(db, 'member_avatars', user.uid);

  let profileSnap;
  try {
    profileSnap = await getDoc(profileRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `members/${user.uid}`);
  }

  let profile: MemberProfile;
  if (!profileSnap.exists()) {
    let draft: PendingRegistrationDraft | null = null;
    try {
      const raw = sessionStorage.getItem(PENDING_PROFILE_KEY);
      if (raw) draft = JSON.parse(raw) as PendingRegistrationDraft;
    } catch {
      draft = null;
    }

    const nameParts = (user.displayName || '').trim().split(/\s+/);
    const firstName = (draft?.firstName || nameParts[0] || 'Member').slice(0, 80);
    const lastName = (draft?.lastName || nameParts.slice(1).join(' ') || 'Account').slice(0, 80);
    const countryCode = (draft?.countryCode || 'US').toUpperCase().slice(0, 2);
    const hasAvatar = Boolean(draft?.avatarDataUrl);

    try {
      await setDoc(profileRef, {
        ownerId: user.uid,
        firstName,
        lastName,
        email: (user.email || '').slice(0, 200),
        countryCode,
        accountStatus: 'active',
        hasAvatar,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      if (draft?.avatarDataUrl) {
        await setDoc(avatarRef, {
          ownerId: user.uid,
          dataUrl: draft.avatarDataUrl,
          updatedAt: serverTimestamp(),
        });
      }
      sessionStorage.removeItem(PENDING_PROFILE_KEY);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `members/${user.uid}`);
    }

    profile = {
      ownerId: user.uid,
      firstName,
      lastName,
      email: user.email || '',
      countryCode,
      accountStatus: 'active',
      hasAvatar,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    return { profile, avatarDataUrl: draft?.avatarDataUrl || user.photoURL || null };
  }

  const data = profileSnap.data();
  profile = {
    ownerId: String(data.ownerId || user.uid),
    firstName: String(data.firstName || 'Member'),
    lastName: String(data.lastName || ''),
    email: String(data.email || user.email || ''),
    countryCode: String(data.countryCode || 'US'),
    accountStatus: 'active',
    hasAvatar: Boolean(data.hasAvatar),
    createdAt: toIsoDate(data.createdAt),
    updatedAt: toIsoDate(data.updatedAt),
  };

  let avatarDataUrl: string | null = user.photoURL || null;
  if (profile.hasAvatar) {
    try {
      const avatarSnap = await getDoc(avatarRef);
      if (avatarSnap.exists()) {
        avatarDataUrl = String(avatarSnap.data().dataUrl || '');
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `member_avatars/${user.uid}`);
    }
  }

  return { profile, avatarDataUrl };
}

export async function updateMemberProfile(
  user: User,
  updates: {
    firstName: string;
    lastName: string;
    countryCode: string;
    avatarDataUrl?: string | null;
    removeAvatar?: boolean;
  },
  currentHasAvatar: boolean
): Promise<{ hasAvatar: boolean }> {
  const firstName = updates.firstName.trim().slice(0, 80);
  const lastName = updates.lastName.trim().slice(0, 80);
  const countryCode = updates.countryCode.toUpperCase().slice(0, 2);

  let nextHasAvatar = currentHasAvatar;
  const avatarRef = doc(db, 'member_avatars', user.uid);

  if (updates.removeAvatar) {
    try {
      await deleteDoc(avatarRef);
      nextHasAvatar = false;
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `member_avatars/${user.uid}`);
    }
  } else if (updates.avatarDataUrl) {
    try {
      await setDoc(avatarRef, {
        ownerId: user.uid,
        dataUrl: updates.avatarDataUrl,
        updatedAt: serverTimestamp(),
      });
      nextHasAvatar = true;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `member_avatars/${user.uid}`);
    }
  }

  const profileRef = doc(db, 'members', user.uid);
  try {
    await updateDoc(profileRef, {
      firstName,
      lastName,
      countryCode,
      hasAvatar: nextHasAvatar,
      updatedAt: serverTimestamp(),
    });
    await updateProfile(user, { displayName: `${firstName} ${lastName}`.trim() });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `members/${user.uid}`);
  }

  return { hasAvatar: nextHasAvatar };
}

function generateSubmissionId(): string {
  const rand = crypto.getRandomValues(new Uint8Array(8));
  const hex = Array.from(rand, (b) => b.toString(16).padStart(2, '0')).join('');
  return `sub_${Date.now()}_${hex}`;
}

export interface SubmissionInput {
  type: ListingType;
  name: string;
  url: string;
  description: string;
  categoryId: string;
  categoryName: string;
  countryCode: string;
  location: string;
  contactInfo: string;
  platform: '' | 'android' | 'ios' | 'android-ios' | 'web-pwa';
  imageDataUrl?: string | null;
}

export async function createMemberSubmission(
  user: User,
  input: SubmissionInput
): Promise<string> {
  const submissionId = generateSubmissionId();
  const cleanUrl = input.url.trim().slice(0, 500);
  const faviconUrl = input.type === 'business' ? '' : deriveFaviconUrl(cleanUrl);
  const hasImage = Boolean(input.imageDataUrl);

  const subRef = doc(db, 'submissions', submissionId);
  try {
    await setDoc(subRef, {
      ownerId: user.uid,
      type: input.type,
      name: input.name.trim().slice(0, 120),
      url: cleanUrl,
      faviconUrl,
      description: input.description.trim().slice(0, 1200),
      categoryId: input.categoryId.trim().slice(0, 80),
      categoryName: input.categoryName.trim().slice(0, 100),
      countryCode: input.countryCode.toUpperCase().slice(0, 2),
      location: input.location.trim().slice(0, 120),
      contactInfo: input.contactInfo.trim().slice(0, 200),
      platform: input.platform,
      hasImage,
      status: 'pending', // Strictly Pending until owner approves
      reviewStage: 'submission_received',
      stageEnteredAt: serverTimestamp(),
      adminNote: '',
      changesRequestedNote: '',
      rejectionReason: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `submissions/${submissionId}`);
  }

  try {
    await setDoc(doc(db, 'member_notifications', `ntf_${Date.now()}_${submissionId.slice(-6)}`), {
      ownerId: user.uid,
      title: 'Submission Received',
      message: `"${input.name.trim().slice(0, 80)}" was received and is waiting for first review.`,
      linkSection: 'submissions',
      type: 'submission',
      read: false,
      createdAt: serverTimestamp(),
    });
    await setDoc(doc(db, 'activity_logs', `log_${Date.now()}_${submissionId.slice(-6)}`), {
      actorId: user.uid,
      actorEmail: (user.email || '').slice(0, 200),
      action: 'submission_created',
      targetType: input.type,
      targetId: submissionId,
      details: `New ${input.type} submitted: "${input.name.trim().slice(0, 100)}"`,
      createdAt: serverTimestamp(),
    });
  } catch {
    // Non-blocking audit/notification write
  }

  if (input.imageDataUrl) {
    const mediaRef = doc(db, 'submission_media', submissionId);
    try {
      await setDoc(mediaRef, {
        ownerId: user.uid,
        dataUrl: input.imageDataUrl,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `submission_media/${submissionId}`);
    }
  }

  return submissionId;
}

export async function updateMemberSubmission(
  user: User,
  submissionId: string,
  input: SubmissionInput,
  currentHasImage: boolean,
  removeImage = false,
  resubmitAfterChanges = false
): Promise<void> {
  const cleanUrl = input.url.trim().slice(0, 500);
  const faviconUrl = input.type === 'business' ? '' : deriveFaviconUrl(cleanUrl);
  let nextHasImage = currentHasImage;

  const mediaRef = doc(db, 'submission_media', submissionId);
  if (removeImage) {
    try {
      await deleteDoc(mediaRef);
      nextHasImage = false;
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `submission_media/${submissionId}`);
    }
  } else if (input.imageDataUrl) {
    try {
      await setDoc(mediaRef, {
        ownerId: user.uid,
        dataUrl: input.imageDataUrl,
        updatedAt: serverTimestamp(),
      });
      nextHasImage = true;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `submission_media/${submissionId}`);
    }
  }

  const payload: Record<string, unknown> = {
    name: input.name.trim().slice(0, 120),
    url: cleanUrl,
    faviconUrl,
    description: input.description.trim().slice(0, 1200),
    categoryId: input.categoryId.trim().slice(0, 80),
    categoryName: input.categoryName.trim().slice(0, 100),
    countryCode: input.countryCode.toUpperCase().slice(0, 2),
    location: input.location.trim().slice(0, 120),
    contactInfo: input.contactInfo.trim().slice(0, 200),
    platform: input.platform,
    hasImage: nextHasImage,
    updatedAt: serverTimestamp(),
  };

  if (resubmitAfterChanges) {
    payload.reviewStage = 'waiting_first_review';
    payload.stageEnteredAt = serverTimestamp();
  }

  const subRef = doc(db, 'submissions', submissionId);
  try {
    await updateDoc(subRef, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `submissions/${submissionId}`);
  }

  if (resubmitAfterChanges) {
    try {
      await setDoc(doc(db, 'activity_logs', `log_${Date.now()}_${submissionId.slice(-6)}`), {
        actorId: user.uid,
        actorEmail: (user.email || '').slice(0, 200),
        action: 'submission_resubmitted',
        targetType: input.type,
        targetId: submissionId,
        details: `Member resubmitted "${input.name.trim().slice(0, 100)}" after changes requested.`,
        createdAt: serverTimestamp(),
      });
    } catch {
      // non-blocking
    }
  }
}

export async function deleteMemberSubmission(
  submissionId: string,
  hasImage: boolean
): Promise<void> {
  if (hasImage) {
    try {
      await deleteDoc(doc(db, 'submission_media', submissionId));
    } catch {
      // ignore if media already absent
    }
  }
  try {
    await deleteDoc(doc(db, 'submissions', submissionId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `submissions/${submissionId}`);
  }
}

export async function loadSubmissionImage(submissionId: string): Promise<string | null> {
  try {
    const snap = await getDoc(doc(db, 'submission_media', submissionId));
    if (snap.exists()) {
      return String(snap.data().dataUrl || '');
    }
    return null;
  } catch {
    return null;
  }
}

function mapSubmissionDoc(id: string, data: Record<string, unknown>): MemberSubmission {
  const statusRaw = String(data.status || 'pending');
  const status: SubmissionStatus =
    statusRaw === 'live' || statusRaw === 'blocked' || statusRaw === 'suspended'
      ? statusRaw
      : 'pending';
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

  const createdAt = toIsoDate(data.createdAt);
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
    stageEnteredAt: data.stageEnteredAt ? toIsoDate(data.stageEnteredAt) : createdAt,
    adminNote: String(data.adminNote || ''),
    changesRequestedNote: String(data.changesRequestedNote || ''),
    rejectionReason: String(data.rejectionReason || ''),
    createdAt,
    updatedAt: toIsoDate(data.updatedAt),
  };
}

export function subscribeMemberSubmissions(
  uid: string,
  onData: (items: MemberSubmission[]) => void
): Unsubscribe {
  const q = query(
    collection(db, 'submissions'),
    where('ownerId', '==', uid),
    limit(100)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const rows = snapshot.docs.map((d) => mapSubmissionDoc(d.id, d.data()));
      rows.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
      onData(rows);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'submissions');
    }
  );
}

function sortLiveNewestFirst(rows: MemberSubmission[]): MemberSubmission[] {
  return rows.sort((a, b) => {
    const tA = a.createdAt || a.updatedAt;
    const tB = b.createdAt || b.updatedAt;
    if (tA !== tB) return tA < tB ? 1 : -1;
    return a.name.localeCompare(b.name);
  });
}

export async function loadPublicLiveSubmissions(): Promise<MemberSubmission[]> {
  try {
    const q = query(
      collection(db, 'submissions'),
      where('status', '==', 'live'),
      limit(250)
    );
    const snap = await getDocs(q);
    return sortLiveNewestFirst(snap.docs.map((d) => mapSubmissionDoc(d.id, d.data())));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'submissions');
  }
}

export function subscribePublicLiveSubmissions(
  onData: (rows: MemberSubmission[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const q = query(
    collection(db, 'submissions'),
    where('status', '==', 'live'),
    limit(250)
  );
  return onSnapshot(
    q,
    (snap) => {
      const rows = sortLiveNewestFirst(snap.docs.map((d) => mapSubmissionDoc(d.id, d.data())));
      onData(rows);
    },
    (err) => {
      console.warn('Public live directory subscription warning:', err instanceof Error ? err.message : String(err));
      if (onError) onError(err);
    }
  );
}

export async function submitPublicContactMessage(params: {
  name: string;
  email: string;
  topic: ContactTopic;
  message: string;
}): Promise<string> {
  const rand = crypto.getRandomValues(new Uint8Array(6));
  const hex = Array.from(rand, (b) => b.toString(16).padStart(2, '0')).join('');
  const msgId = `msg_${Date.now()}_${hex}`;
  const validTopics: ContactTopic[] = ['general', 'submission', 'technical', 'privacy', 'partnership', 'other'];
  const safeTopic: ContactTopic = validTopics.includes(params.topic) ? params.topic : 'general';
  try {
    await setDoc(doc(db, 'contact_messages', msgId), {
      name: params.name.trim().slice(0, 100),
      email: params.email.trim().slice(0, 200),
      topic: safeTopic,
      message: params.message.trim().slice(0, 2000),
      status: 'new',
      ownerNote: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return msgId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `contact_messages/${msgId}`);
  }
}

export function defaultPlatformControls(): PlatformControls {
  return {
    websiteOpen: true,
    websiteReason: '',
    websiteUpdatedAt: '',
    websiteUpdatedBy: '',
    appOpen: true,
    appReason: '',
    appUpdatedAt: '',
    appUpdatedBy: '',
    businessOpen: true,
    businessReason: '',
    businessUpdatedAt: '',
    businessUpdatedBy: '',
    reviewTargetText: '',
    updatedAt: '',
  };
}

export function subscribePlatformControls(
  onData: (controls: PlatformControls) => void
): Unsubscribe {
  return onSnapshot(
    doc(db, 'platform_controls', 'submissions'),
    (snap) => {
      if (!snap.exists()) {
        onData(defaultPlatformControls());
        return;
      }
      const d = snap.data();
      onData({
        websiteOpen: d.websiteOpen !== false,
        websiteReason: String(d.websiteReason || ''),
        websiteUpdatedAt: d.websiteUpdatedAt ? toIsoDate(d.websiteUpdatedAt) : '',
        websiteUpdatedBy: String(d.websiteUpdatedBy || ''),
        appOpen: d.appOpen !== false,
        appReason: String(d.appReason || ''),
        appUpdatedAt: d.appUpdatedAt ? toIsoDate(d.appUpdatedAt) : '',
        appUpdatedBy: String(d.appUpdatedBy || ''),
        businessOpen: d.businessOpen !== false,
        businessReason: String(d.businessReason || ''),
        businessUpdatedAt: d.businessUpdatedAt ? toIsoDate(d.businessUpdatedAt) : '',
        businessUpdatedBy: String(d.businessUpdatedBy || ''),
        reviewTargetText: String(d.reviewTargetText || ''),
        updatedAt: d.updatedAt ? toIsoDate(d.updatedAt) : '',
      });
    },
    () => {
      onData(defaultPlatformControls());
    }
  );
}

export function subscribeMemberNotifications(
  uid: string,
  onData: (rows: MemberNotification[]) => void
): Unsubscribe {
  const q = query(collection(db, 'member_notifications'), where('ownerId', '==', uid), limit(50));
  return onSnapshot(
    q,
    (snap) => {
      const rows: MemberNotification[] = snap.docs.map((d) => {
        const data = d.data();
        const typeRaw = String(data.type || 'submission');
        return {
          id: d.id,
          ownerId: String(data.ownerId || uid),
          title: String(data.title || 'Notification'),
          message: String(data.message || ''),
          linkSection: String(data.linkSection || 'overview'),
          type: (['account', 'submission', 'moderation', 'appeal', 'announcement', 'support'].includes(typeRaw)
            ? typeRaw
            : 'submission') as MemberNotification['type'],
          read: Boolean(data.read),
          createdAt: toIsoDate(data.createdAt),
        };
      });
      rows.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
      onData(rows);
    },
    () => onData([])
  );
}

export async function markMemberNotificationRead(notifId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'member_notifications', notifId), { read: true });
  } catch {
    // ignore
  }
}

export function subscribeMemberModeration(
  uid: string,
  onData: (mod: MemberModeration | null) => void
): Unsubscribe {
  return onSnapshot(
    doc(db, 'member_moderation', uid),
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      const data = snap.data();
      const statusRaw = String(data.status || 'active');
      onData({
        memberId: uid,
        strikes: typeof data.strikes === 'number' ? data.strikes : 0,
        status: statusRaw === 'suspended' || statusRaw === 'banned' ? statusRaw : 'active',
        reason: String(data.reason || ''),
        updatedAt: toIsoDate(data.updatedAt),
        updatedBy: String(data.updatedBy || ''),
      });
    },
    () => onData(null)
  );
}

export function subscribeMemberAppeals(
  uid: string,
  onData: (rows: AppealRequest[]) => void
): Unsubscribe {
  const q = query(collection(db, 'appeals'), where('ownerId', '==', uid), limit(30));
  return onSnapshot(
    q,
    (snap) => {
      const rows: AppealRequest[] = snap.docs.map((d) => {
        const data = d.data();
        const statusRaw = String(data.status || 'pending');
        return {
          id: d.id,
          ownerId: String(data.ownerId || uid),
          email: String(data.email || ''),
          reason: String(data.reason || ''),
          status: statusRaw === 'approved' || statusRaw === 'rejected' ? statusRaw : 'pending',
          ownerResponse: String(data.ownerResponse || ''),
          createdAt: toIsoDate(data.createdAt),
          updatedAt: toIsoDate(data.updatedAt),
        };
      });
      rows.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
      onData(rows);
    },
    () => onData([])
  );
}

export async function submitMemberAppeal(user: User, reason: string): Promise<void> {
  const rand = crypto.getRandomValues(new Uint8Array(6));
  const hex = Array.from(rand, (b) => b.toString(16).padStart(2, '0')).join('');
  const appealId = `apl_${Date.now()}_${hex}`;
  await setDoc(doc(db, 'appeals', appealId), {
    ownerId: user.uid,
    email: (user.email || '').slice(0, 200),
    reason: reason.trim().slice(0, 1500),
    status: 'pending',
    ownerResponse: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  try {
    await setDoc(doc(db, 'activity_logs', `log_${Date.now()}_${hex}`), {
      actorId: user.uid,
      actorEmail: (user.email || '').slice(0, 200),
      action: 'appeal_submitted',
      targetType: 'appeal',
      targetId: appealId,
      details: `Member submitted appeal request`,
      createdAt: serverTimestamp(),
    });
  } catch {
    // non-blocking
  }
}
