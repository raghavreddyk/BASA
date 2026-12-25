export type UserRole = 'guest' | 'host' | 'approver' | 'cooccupant' | 'verifier' | 'admin';

export type VerifiedGender = 'female' | 'male' | 'non_binary';

export type AudienceRule = 'unrestricted' | 'women_only' | 'men_only';

export type ListingType = 'PG Bed' | 'Co-living' | 'Studio Flat' | 'Flat';

export type ListingStatus =
  | 'pending_approver'
  | 'pending_admin'
  | 'active'
  | 'paused'
  | 'rejected'
  | 'removed';

export type BookingState =
  | 'requested'
  | 'countered'
  | 'confirmed'
  | 'paid'
  | 'checked_in'
  | 'completed'
  | 'declined'
  | 'cancelled'
  | 'refunded';

export type PayoutLineState = 'held' | 'released' | 'frozen' | 'refunded';

export type MediaKind = 'room' | 'washroom' | 'entrance' | 'pan_clip';

export const FIXED_AMENITIES = [
  'Wi-Fi',
  'Air Conditioning',
  'Linen Provided',
  'Meals Included',
  'Hot Water',
  'Power Backup',
  'Laundry',
  'Shared Kitchen',
  '24/7 Security',
  'CCTV',
  'Work Desk',
  'Covered Parking',
] as const;

export const BENGALURU_AREAS = [
  'Koramangala',
  'Indiranagar',
  'HSR Layout',
  'Whitefield',
  'BTM Layout',
  'Electronic City',
  'Marathahalli',
  'Jayanagar',
  'Yelahanka',
] as const;

export const REVIEW_TAGS = [
  'Spotless room',
  'Fast gate check-in',
  'Warm host',
  'Fresh linen',
  'Quiet for work',
  'Great meals',
  'Accurate photos',
  'Safe neighbourhood',
] as const;

export interface NestUser {
  id: string;
  name: string;
  phone: string;
  verified: boolean;
  kycProviderRef: string | null;
  kycLast4: string | null;
  verifiedAttribute: VerifiedGender | null;
  professionalProfileUrl: string | null;
  roles: UserRole[];
  trustScore: number;
  completedStays: number;
  onTimeStreak: number;
  guestRating: number;
  guestReviewCount: number;
  suspended: boolean;
  deviceId?: string;
  admin2faEnabled?: boolean;
  createdAt: string;
}

export interface LiveMediaItem {
  id: string;
  kind: MediaKind;
  url: string;
  capturedLive: true;
  captureTime: string;
  locationCheck: {
    verified: boolean;
    area: string;
    lat?: number;
    lng?: number;
  };
}

export interface NestListing {
  id: string;
  hostId: string;
  hostName: string;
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
  approverId: string | null;
  approverApproved: boolean;
  cooccupantId: string | null;
  status: ListingStatus;
  rating: number;
  reviewCount: number;
  hostTrustScore: number;
  hostCompletedStays: number;
  linenReadyForNextStay: boolean;
  checkInInstructions: string;
  houseRules: string[];
  createdAt: string;
}

export interface OfferEvent {
  by: 'guest' | 'host';
  userId: string;
  amount: number;
  note?: string;
  at: string;
}

export interface PriceLines {
  nightlyRate: number;
  nights: number;
  staySubtotal: number;
  guestFee: number;
  protectionFee: number;
  gstAmount: number;
  taxInclusive: boolean;
  grandTotal: number;
}

export interface PayoutLine {
  party: 'host' | 'approver' | 'cooccupant' | 'platform';
  userId: string | null;
  label: string;
  pct: number;
  amount: number;
  state: PayoutLineState;
}

export interface MismatchReport {
  id: string;
  reason: string;
  details: string;
  photoUrl: string | null;
  createdAt: string;
  status: 'open' | 'resolved_refund' | 'resolved_partial_refund' | 'dismissed';
  refundAmount?: number;
  resolutionNote?: string;
  resolvedAt?: string;
  resolvedBy?: string;
}

export interface NestBooking {
  id: string;
  listingId: string;
  listingTitle: string;
  listingArea: string;
  listingType: ListingType;
  guestId: string;
  guestName: string;
  guestRating: number;
  guestCompletedStays: number;
  guestOnTimeStreak: number;
  hostId: string;
  hostName: string;
  approverId: string | null;
  cooccupantId: string | null;
  checkInDate: string; // YYYY-MM-DD
  nights: number;
  listPricePerNight: number;
  offerPricePerNight: number;
  counterRoundsUsed: number;
  offerHistory: OfferEvent[];
  includeProtection: boolean;
  priceLines: PriceLines;
  payoutLines: PayoutLine[];
  state: BookingState;
  paidAt: string | null;
  checkedInAt: string | null;
  holdEndAt: string | null;
  checkInSelfieUrl: string | null;
  checkInUnitPhotoUrl: string | null;
  verifierCheckedOutAt: string | null;
  hostCheckedOutAt: string | null;
  linenCollectedForWash: boolean;
  isOverstay: boolean;
  mismatchReport: MismatchReport | null;
  cancellationRefundAmount: number | null;
  invoiceNumber: string;
  checkInInstructions: string;
  createdAt: string;
}

export interface ReviewSubRatings {
  cleanliness: number;
  mealsAndLinen: number;
  hostVibe: number;
  gateAndVerificationSpeed: number;
}

export interface NestReview {
  id: string;
  bookingId: string;
  listingId: string;
  authorId: string;
  authorName: string;
  targetUserId: string;
  direction: 'guest_to_host' | 'host_to_guest';
  stars: number;
  subRatings?: ReviewSubRatings;
  tags: string[];
  text: string;
  reply?: {
    text: string;
    repliedAt: string;
    repliedBy: string;
  };
  createdAt: string;
}

export interface SavedItem {
  userId: string;
  listingId: string;
  createdAt: string;
}

export interface RewardTierConfig {
  tier: 'Bronze' | 'Silver' | 'Gold';
  staysRequired: number;
  streakRequired: number;
  rewardLabel: string;
  voucherValue: number;
}

export interface NestReward {
  id: string;
  userId: string;
  tier: 'Bronze' | 'Silver' | 'Gold';
  rewardLabel: string;
  voucherCode: string;
  state: 'unlocked' | 'claimed';
  createdAt: string;
}

export interface NestNotification {
  id: string;
  userId: string;
  type: 'offer' | 'counter' | 'payment' | 'checkin' | 'checkout' | 'dispute' | 'approval' | 'reward';
  title: string;
  body: string;
  deepLink: string;
  channel: 'in_app' | 'push' | 'whatsapp_sms';
  read: boolean;
  createdAt: string;
}

export interface RefundPolicyRule {
  hoursBeforeCheckIn: number;
  refundPct: number;
  label: string;
}

export interface NestConfig {
  host_share_pct: number;
  approver_share_pct: number;
  cooccupant_share_pct: number;
  platform_fee_pct: number;
  guest_fee_amount: number;
  protection_amount: number;
  offer_band_min_pct: number;
  offer_band_max_pct: number;
  max_counter_rounds: number;
  payout_hold_hours: number;
  min_nights_options: number[];
  top_rated_min_reviews: number;
  top_rated_min_avg: number;
  streak_reset_rule: 'late_checkout_or_overstay' | 'overstay_only' | 'manual_review';
  reward_tiers: RewardTierConfig[];
  seasonal_price_cap_multiple: number;
  points_caps: number;
  points_expiry_months: number;
  refund_policy: RefundPolicyRule[];
  tax_inclusive: boolean;
  gst_pct: number;
  changedBy: string;
  changedAt: string;
}

export interface AuditLogEntry {
  id: string;
  actorId: string;
  actorName: string;
  action: string;
  target: string;
  details: string;
  timestamp: string;
}

export interface FunnelMetrics {
  landingVisits: number;
  searches: number;
  listingViews: number;
  offersSent: number;
  offersAccepted: number;
  paymentsCompleted: number;
  completedStays: number;
  activeListingsCount: number;
  offerAcceptanceRate: number;
  repeatGuestRate: number;
  averageRating: number;
  disputeRate: number;
  avgPayoutHoldHours: number;
}

export interface NestSnapshot {
  users: NestUser[];
  listings: NestListing[];
  bookings: NestBooking[];
  reviews: NestReview[];
  savedItems: SavedItem[];
  rewards: NestReward[];
  notifications: NestNotification[];
  config: NestConfig;
  auditLog: AuditLogEntry[];
  metrics: FunnelMetrics;
}

/**
 * Pure audience-visibility predicate enforced across search, swipe, saved, and direct links.
 * PRD FR-23 & Acceptance Criterion:
 * "A guest never sees a listing whose audience rule excludes them, in search, swipe, saved or direct link."
 */
export function canUserSeeListing(listing: NestListing, user: NestUser | null): boolean {
  if (listing.status === 'removed' || listing.status === 'rejected') {
    if (!user) return false;
    return user.roles.includes('admin') || listing.hostId === user.id;
  }

  // Non-active listings are only visible to host, assigned approver, verifier, or admin
  if (listing.status !== 'active') {
    if (!user) return false;
    return (
      user.roles.includes('admin') ||
      listing.hostId === user.id ||
      listing.approverId === user.id ||
      user.roles.includes('verifier')
    );
  }

  // Elevated roles viewing their own or operational listings
  if (
    user &&
    (user.roles.includes('admin') ||
      listing.hostId === user.id ||
      listing.approverId === user.id ||
      listing.cooccupantId === user.id ||
      user.roles.includes('verifier'))
  ) {
    return true;
  }

  if (listing.audienceRule === 'unrestricted') {
    return true;
  }

  // Unverified guests see unrestricted listings only
  if (!user || !user.verified || !user.verifiedAttribute) {
    return false;
  }

  if (listing.audienceRule === 'women_only') {
    return user.verifiedAttribute === 'female';
  }

  if (listing.audienceRule === 'men_only') {
    return user.verifiedAttribute === 'male';
  }

  return false;
}

export function isListingTopRated(listing: NestListing, config: NestConfig): boolean {
  return (
    listing.reviewCount >= config.top_rated_min_reviews &&
    listing.rating >= config.top_rated_min_avg
  );
}

export function isListingNewHost(listing: NestListing): boolean {
  return listing.reviewCount < 3 || listing.hostCompletedStays < 3;
}

export function computeTrustScore(user: Pick<NestUser, 'verified' | 'professionalProfileUrl' | 'completedStays' | 'guestRating' | 'onTimeStreak'>): number {
  let score = 0;
  if (user.verified) score += 40;
  if (user.professionalProfileUrl && user.professionalProfileUrl.trim().length > 0) score += 10;
  score += Math.min(25, user.completedStays * 5);
  if (user.guestRating > 0) {
    score += Math.round((user.guestRating / 5) * 15);
  }
  score += Math.min(10, user.onTimeStreak * 2);
  return Math.min(100, Math.max(0, score));
}

export function computePriceLines(
  nightlyRate: number,
  nights: number,
  includeProtection: boolean,
  config: NestConfig
): PriceLines {
  const staySubtotal = Math.round(nightlyRate * nights);
  const guestFee = config.guest_fee_amount;
  const protectionFee = includeProtection ? config.protection_amount : 0;
  const taxableBase = staySubtotal + guestFee + protectionFee;
  let gstAmount: number;
  let grandTotal: number;

  if (config.tax_inclusive) {
    gstAmount = Math.round((taxableBase * config.gst_pct) / (100 + config.gst_pct));
    grandTotal = taxableBase;
  } else {
    gstAmount = Math.round((taxableBase * config.gst_pct) / 100);
    grandTotal = taxableBase + gstAmount;
  }

  return {
    nightlyRate,
    nights,
    staySubtotal,
    guestFee,
    protectionFee,
    gstAmount,
    taxInclusive: config.tax_inclusive,
    grandTotal,
  };
}

export function computePayoutLines(
  staySubtotal: number,
  hostId: string,
  hostName: string,
  approverId: string | null,
  cooccupantId: string | null,
  config: NestConfig,
  initialState: PayoutLineState = 'held'
): PayoutLine[] {
  const platformPct = config.platform_fee_pct;
  const approverPct = approverId ? config.approver_share_pct : 0;
  const cooccupantPct = cooccupantId ? config.cooccupant_share_pct : 0;
  // Remaining share goes to host (keeps total 100% even when approver/cooccupant isn't attached)
  const effectiveHostPct = Math.max(0, 100 - platformPct - approverPct - cooccupantPct);

  const lines: PayoutLine[] = [
    {
      party: 'host',
      userId: hostId,
      label: `Host (${hostName})`,
      pct: effectiveHostPct,
      amount: Math.round((staySubtotal * effectiveHostPct) / 100),
      state: initialState,
    },
  ];

  if (approverId && approverPct > 0) {
    lines.push({
      party: 'approver',
      userId: approverId,
      label: 'Property Approver',
      pct: approverPct,
      amount: Math.round((staySubtotal * approverPct) / 100),
      state: initialState,
    });
  }

  if (cooccupantId && cooccupantPct > 0) {
    lines.push({
      party: 'cooccupant',
      userId: cooccupantId,
      label: 'Co-occupant',
      pct: cooccupantPct,
      amount: Math.round((staySubtotal * cooccupantPct) / 100),
      state: initialState,
    });
  }

  lines.push({
    party: 'platform',
    userId: null,
    label: 'Platform Fee',
    pct: platformPct,
    amount: Math.round((staySubtotal * platformPct) / 100),
    state: initialState,
  });

  return lines;
}

export function getAudienceLabel(rule: AudienceRule): string {
  switch (rule) {
    case 'women_only':
      return 'Women Only';
    case 'men_only':
      return 'Men Only';
    default:
      return 'Unrestricted';
  }
}
