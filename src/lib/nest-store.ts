import { create } from 'zustand';
import {
  type AudienceRule,
  type ListingType,
  type LiveMediaItem,
  type NestBooking,
  type NestConfig,
  type NestListing,
  type NestSnapshot,
  type NestUser,
  type ReviewSubRatings,
  type VerifiedGender,
} from './nest-types';

const USER_STORAGE_KEY = 'basa_auth_user_id';
const ADMIN_2FA_KEY = 'basa_admin_2fa_verified';
const SNAPSHOT_CACHE_KEY = 'basa_offline_snapshot';
const DEVICE_ID_KEY = 'basa_device_id';

function getOrCreateDeviceId(): string {
  if (typeof window === 'undefined') return 'ssr-device';
  let id = localStorage.getItem(DEVICE_ID_KEY);
  if (!id) {
    id = `dev-${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem(DEVICE_ID_KEY, id);
  }
  return id;
}

function readCachedSnapshot(): NestSnapshot | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(SNAPSHOT_CACHE_KEY);
    return raw ? (JSON.parse(raw) as NestSnapshot) : null;
  } catch {
    return null;
  }
}

async function apiJson<T>(
  path: string,
  options: { method?: string; body?: unknown; userId?: string | null } = {}
): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (options.userId) headers['x-nest-user-id'] = options.userId;

  const res = await fetch(`/api/nest${path}`, {
    method: options.method ?? 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}

interface NestStoreState {
  snapshot: NestSnapshot | null;
  currentUserId: string | null;
  admin2faVerified: boolean;
  loading: boolean;
  initialized: boolean;
  offline: boolean;
  error: string | null;

  init: () => Promise<void>;
  refresh: (overrideUserId?: string | null) => Promise<void>;
  setCurrentUser: (userId: string | null) => Promise<void>;
  verifyAdmin2fa: (code: string) => boolean;
  signOut: () => Promise<void>;
  trackFunnel: (event: 'landing' | 'search' | 'view') => void;

  // Auth & Profile
  sendOtp: (phone: string) => Promise<{ sent: boolean; demoCode: string }>;
  verifyOtp: (
    phone: string,
    code: string,
    name?: string,
    role?: 'guest' | 'host' | 'admin'
  ) => Promise<NestUser>;
  completeKyc: (payload: {
    fullName: string;
    idLast4: string;
    verifiedAttribute: VerifiedGender;
    professionalProfileUrl?: string;
  }) => Promise<NestUser>;
  updateProfile: (payload: {
    name?: string;
    professionalProfileUrl?: string | null;
    enableHostRole?: boolean;
  }) => Promise<NestUser>;
  requestDataDeletion: () => Promise<void>;

  // Listings & Discovery
  toggleSaved: (listingId: string, forceSave?: boolean) => Promise<boolean>;
  createListing: (payload: {
    type: ListingType;
    area: string;
    title: string;
    description: string;
    pricePerNight: number;
    minNights: number;
    audienceRule: AudienceRule;
    hostIsOccupant: boolean;
    amenities: string[];
    linenProvided: boolean;
    media: LiveMediaItem[];
    requiresApprover: boolean;
    approverId?: string | null;
    cooccupantId?: string | null;
    checkInInstructions: string;
    houseRules?: string[];
  }) => Promise<NestListing>;
  updateListing: (
    listingId: string,
    payload: {
      title?: string;
      pricePerNight?: number;
      minNights?: number;
      status?: 'active' | 'paused' | 'removed';
      linenProvided?: boolean;
      checkInInstructions?: string;
    }
  ) => Promise<{ listing: NestListing; warning: string | null }>;
  approverDecision: (listingId: string, approve: boolean) => Promise<void>;

  // Bookings & Stay lifecycle
  createOffer: (payload: {
    listingId: string;
    checkInDate: string;
    nights: number;
    offerPricePerNight: number;
    includeProtection: boolean;
    note?: string;
  }) => Promise<NestBooking>;
  respondToOffer: (
    bookingId: string,
    action: 'accept' | 'counter' | 'decline',
    counterAmount?: number,
    note?: string
  ) => Promise<NestBooking>;
  payBooking: (bookingId: string) => Promise<NestBooking>;
  checkIn: (bookingId: string, selfieUrl: string, unitPhotoUrl: string) => Promise<NestBooking>;
  reportMismatch: (
    bookingId: string,
    reason: string,
    details: string,
    photoUrl?: string | null
  ) => Promise<NestBooking>;
  cancelBooking: (bookingId: string) => Promise<NestBooking>;
  confirmCheckout: (
    bookingId: string,
    role: 'verifier' | 'host',
    options?: { linenCollectedForWash?: boolean; isOverstay?: boolean }
  ) => Promise<NestBooking>;
  releasePayout: (bookingId: string) => Promise<NestBooking>;

  // Reviews & Notifications
  createReview: (payload: {
    bookingId: string;
    stars: number;
    subRatings?: ReviewSubRatings;
    tags: string[];
    text: string;
  }) => Promise<void>;
  replyToReview: (reviewId: string, text: string) => Promise<void>;
  markNotificationsRead: () => Promise<void>;

  // Admin actions
  adminReviewListing: (listingId: string, approve: boolean, note?: string) => Promise<void>;
  adminResolveDispute: (
    bookingId: string,
    resolution: 'full_refund' | 'partial_refund' | 'dismiss',
    partialAmount?: number,
    note?: string
  ) => Promise<void>;
  adminToggleSuspendUser: (targetUserId: string) => Promise<void>;
  adminUpdateConfig: (patch: Partial<NestConfig>) => Promise<void>;
}

export const useNestStore = create<NestStoreState>((set, get) => ({
  snapshot: readCachedSnapshot(),
  currentUserId:
    typeof window !== 'undefined' ? localStorage.getItem(USER_STORAGE_KEY) || null : null,
  admin2faVerified:
    typeof window !== 'undefined' ? sessionStorage.getItem(ADMIN_2FA_KEY) === 'true' : false,
  loading: false,
  initialized: false,
  offline: typeof navigator !== 'undefined' ? !navigator.onLine : false,
  error: null,

  init: async () => {
    if (get().initialized) return;
    if (typeof window !== 'undefined') {
      window.addEventListener('online', () => {
        set({ offline: false });
        void get().refresh();
      });
      window.addEventListener('offline', () => set({ offline: true }));
    }
    await get().refresh();
    set({ initialized: true });
  },

  refresh: async (overrideUserId) => {
    const uid = overrideUserId !== undefined ? overrideUserId : get().currentUserId;
    set({ loading: true, error: null });
    try {
      const snapshot = await apiJson<NestSnapshot>('/snapshot', { userId: uid });
      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem(SNAPSHOT_CACHE_KEY, JSON.stringify(snapshot));
        } catch {
          // ignore quota errors
        }
      }
      set({ snapshot, loading: false, offline: false });
    } catch (err) {
      set({
        loading: false,
        offline: typeof navigator !== 'undefined' ? !navigator.onLine : false,
        error: err instanceof Error ? err.message : 'Unable to reach server',
      });
    }
  },

  setCurrentUser: async (userId) => {
    if (typeof window !== 'undefined') {
      if (userId) localStorage.setItem(USER_STORAGE_KEY, userId);
      else localStorage.removeItem(USER_STORAGE_KEY);
      sessionStorage.removeItem(ADMIN_2FA_KEY);
    }
    set({ currentUserId: userId, admin2faVerified: false });
    await get().refresh(userId);
  },

  verifyAdmin2fa: (code: string) => {
    if (code.trim() === '246810' || code.trim() === '123456') {
      if (typeof window !== 'undefined') sessionStorage.setItem(ADMIN_2FA_KEY, 'true');
      set({ admin2faVerified: true });
      return true;
    }
    return false;
  },

  signOut: async () => {
    await get().setCurrentUser(null);
  },

  trackFunnel: (event) => {
    fetch('/api/nest/funnel', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ event }),
    }).catch(() => {});
  },

  sendOtp: async (phone) => apiJson('/auth/send-otp', { method: 'POST', body: { phone } }),

  verifyOtp: async (phone, code, name, role = 'guest') => {
    const user = await apiJson<NestUser>('/auth/verify-otp', {
      method: 'POST',
      body: { phone, code, name, deviceId: getOrCreateDeviceId(), role },
    });
    await get().setCurrentUser(user.id);
    return user;
  },

  completeKyc: async (payload) => {
    const uid = get().currentUserId;
    const user = await apiJson<NestUser>('/auth/kyc', {
      method: 'POST',
      body: payload,
      userId: uid,
    });
    await get().refresh();
    return user;
  },

  updateProfile: async (payload) => {
    const uid = get().currentUserId;
    const user = await apiJson<NestUser>('/profile', {
      method: 'PATCH',
      body: payload,
      userId: uid,
    });
    await get().refresh();
    return user;
  },

  requestDataDeletion: async () => {
    await apiJson('/profile/delete-request', { method: 'POST', userId: get().currentUserId });
    await get().refresh();
  },

  toggleSaved: async (listingId, forceSave) => {
    const uid = get().currentUserId;
    if (!uid) throw new Error('Please sign in to save listings.');
    const res = await apiJson<{ saved: boolean }>('/saved/toggle', {
      method: 'POST',
      body: { listingId, forceSave },
      userId: uid,
    });
    await get().refresh();
    return res.saved;
  },

  createListing: async (payload) => {
    const listing = await apiJson<NestListing>('/listings', {
      method: 'POST',
      body: payload,
      userId: get().currentUserId,
    });
    await get().refresh();
    return listing;
  },

  updateListing: async (listingId, payload) => {
    const result = await apiJson<{ listing: NestListing; warning: string | null }>(
      `/listings/${listingId}`,
      {
        method: 'PATCH',
        body: payload,
        userId: get().currentUserId,
      }
    );
    await get().refresh();
    return result;
  },

  approverDecision: async (listingId, approve) => {
    await apiJson(`/listings/${listingId}/approver-decision`, {
      method: 'POST',
      body: { approve },
      userId: get().currentUserId,
    });
    await get().refresh();
  },

  createOffer: async (payload) => {
    const booking = await apiJson<NestBooking>('/bookings/offer', {
      method: 'POST',
      body: payload,
      userId: get().currentUserId,
    });
    await get().refresh();
    return booking;
  },

  respondToOffer: async (bookingId, action, counterAmount, note) => {
    const booking = await apiJson<NestBooking>(`/bookings/${bookingId}/respond`, {
      method: 'POST',
      body: { action, counterAmount, note },
      userId: get().currentUserId,
    });
    await get().refresh();
    return booking;
  },

  payBooking: async (bookingId) => {
    const booking = await apiJson<NestBooking>(`/bookings/${bookingId}/pay`, {
      method: 'POST',
      userId: get().currentUserId,
    });
    await get().refresh();
    return booking;
  },

  checkIn: async (bookingId, selfieUrl, unitPhotoUrl) => {
    const booking = await apiJson<NestBooking>(`/bookings/${bookingId}/checkin`, {
      method: 'POST',
      body: { selfieUrl, unitPhotoUrl },
      userId: get().currentUserId,
    });
    await get().refresh();
    return booking;
  },

  reportMismatch: async (bookingId, reason, details, photoUrl) => {
    const booking = await apiJson<NestBooking>(`/bookings/${bookingId}/mismatch`, {
      method: 'POST',
      body: { reason, details, photoUrl },
      userId: get().currentUserId,
    });
    await get().refresh();
    return booking;
  },

  cancelBooking: async (bookingId) => {
    const booking = await apiJson<NestBooking>(`/bookings/${bookingId}/cancel`, {
      method: 'POST',
      userId: get().currentUserId,
    });
    await get().refresh();
    return booking;
  },

  confirmCheckout: async (bookingId, role, options) => {
    const booking = await apiJson<NestBooking>(`/bookings/${bookingId}/checkout`, {
      method: 'POST',
      body: { role, ...options },
      userId: get().currentUserId,
    });
    await get().refresh();
    return booking;
  },

  releasePayout: async (bookingId) => {
    const booking = await apiJson<NestBooking>(`/bookings/${bookingId}/release-payout`, {
      method: 'POST',
      userId: get().currentUserId,
    });
    await get().refresh();
    return booking;
  },

  createReview: async (payload) => {
    await apiJson('/reviews', {
      method: 'POST',
      body: payload,
      userId: get().currentUserId,
    });
    await get().refresh();
  },

  replyToReview: async (reviewId, text) => {
    await apiJson(`/reviews/${reviewId}/reply`, {
      method: 'POST',
      body: { text },
      userId: get().currentUserId,
    });
    await get().refresh();
  },

  markNotificationsRead: async () => {
    if (!get().currentUserId) return;
    await apiJson('/notifications/read-all', {
      method: 'POST',
      userId: get().currentUserId,
    });
    await get().refresh();
  },

  adminReviewListing: async (listingId, approve, note) => {
    await apiJson(`/admin/listings/${listingId}/review`, {
      method: 'POST',
      body: { approve, note },
      userId: get().currentUserId,
    });
    await get().refresh();
  },

  adminResolveDispute: async (bookingId, resolution, partialAmount, note) => {
    await apiJson(`/admin/disputes/${bookingId}/resolve`, {
      method: 'POST',
      body: { resolution, partialAmount, note },
      userId: get().currentUserId,
    });
    await get().refresh();
  },

  adminToggleSuspendUser: async (targetUserId) => {
    await apiJson(`/admin/users/${targetUserId}/toggle-suspend`, {
      method: 'POST',
      userId: get().currentUserId,
    });
    await get().refresh();
  },

  adminUpdateConfig: async (patch) => {
    await apiJson('/admin/config', {
      method: 'PATCH',
      body: patch,
      userId: get().currentUserId,
    });
    await get().refresh();
  },
}));

export function useCurrentUser(): NestUser | null {
  const snapshot = useNestStore((s) => s.snapshot);
  const currentUserId = useNestStore((s) => s.currentUserId);
  if (!snapshot || !currentUserId) return null;
  return snapshot.users.find((u) => u.id === currentUserId) ?? null;
}
