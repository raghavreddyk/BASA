import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import {
  type AuditLogEntry,
  type AudienceRule,
  type BookingState,
  type FunnelMetrics,
  type ListingStatus,
  type ListingType,
  type LiveMediaItem,
  type NestBooking,
  type NestConfig,
  type NestListing,
  type NestNotification,
  type NestReview,
  type NestReward,
  type NestSnapshot,
  type NestUser,
  type ReviewSubRatings,
  type SavedItem,
  type VerifiedGender,
  canUserSeeListing,
  computePayoutLines,
  computePriceLines,
  computeTrustScore,
} from '../lib/nest-types';

const DB_PATH = join(process.cwd(), '.data', 'nest-db.json');

interface NestDatabase {
  users: NestUser[];
  listings: NestListing[];
  bookings: NestBooking[];
  reviews: NestReview[];
  savedItems: SavedItem[];
  rewards: NestReward[];
  notifications: NestNotification[];
  config: NestConfig;
  auditLog: AuditLogEntry[];
  funnelCounters: {
    landingVisits: number;
    searches: number;
    listingViews: number;
  };
}

// In-memory OTP & rate-limit tables (short-lived session state)
const pendingOtps = new Map<string, { code: string; expiresAt: number }>();
const rateLimitBuckets = new Map<string, number[]>();

export function checkRateLimit(key: string, maxRequests: number, windowMs: number): boolean {
  const now = Date.now();
  const timestamps = (rateLimitBuckets.get(key) ?? []).filter((t) => now - t < windowMs);
  if (timestamps.length >= maxRequests) {
    rateLimitBuckets.set(key, timestamps);
    return false;
  }
  timestamps.push(now);
  rateLimitBuckets.set(key, timestamps);
  return true;
}

function defaultConfig(): NestConfig {
  return {
    host_share_pct: 75,
    approver_share_pct: 10,
    cooccupant_share_pct: 5,
    platform_fee_pct: 10,
    guest_fee_amount: 49,
    protection_amount: 79,
    offer_band_min_pct: 85,
    offer_band_max_pct: 115,
    max_counter_rounds: 2,
    payout_hold_hours: 12,
    min_nights_options: [1, 2, 3, 5, 7, 14],
    top_rated_min_reviews: 10,
    top_rated_min_avg: 4.7,
    streak_reset_rule: 'late_checkout_or_overstay',
    reward_tiers: [
      {
        tier: 'Bronze',
        staysRequired: 2,
        streakRequired: 2,
        rewardLabel: '₹200 Stay Voucher',
        voucherValue: 200,
      },
      {
        tier: 'Silver',
        staysRequired: 5,
        streakRequired: 4,
        rewardLabel: '₹500 Stay Voucher + Priority Gate Check-in',
        voucherValue: 500,
      },
      {
        tier: 'Gold',
        staysRequired: 10,
        streakRequired: 8,
        rewardLabel: '₹1,200 Stay Voucher + Free Stay Protection',
        voucherValue: 1200,
      },
    ],
    seasonal_price_cap_multiple: 1.5,
    points_caps: 5000,
    points_expiry_months: 12,
    refund_policy: [
      { hoursBeforeCheckIn: 48, refundPct: 100, label: '48+ hours before check-in' },
      { hoursBeforeCheckIn: 24, refundPct: 50, label: '24–48 hours before check-in' },
      { hoursBeforeCheckIn: 0, refundPct: 0, label: 'Less than 24 hours before check-in' },
    ],
    tax_inclusive: false,
    gst_pct: 12,
    changedBy: 'System Seed',
    changedAt: '2026-11-23T09:00:00.000Z',
  };
}

function makeMedia(prefix: string, mainUrl: string, area: string): LiveMediaItem[] {
  const baseTime = '2026-11-20T10:15:00.000Z';
  return [
    {
      id: `${prefix}-room`,
      kind: 'room',
      url: mainUrl,
      capturedLive: true,
      captureTime: baseTime,
      locationCheck: { verified: true, area, lat: 12.9352, lng: 77.6245 },
    },
    {
      id: `${prefix}-washroom`,
      kind: 'washroom',
      url: '/airo-assets/images/pages/properties/detail-interior',
      capturedLive: true,
      captureTime: '2026-11-20T10:16:12.000Z',
      locationCheck: { verified: true, area, lat: 12.9352, lng: 77.6245 },
    },
    {
      id: `${prefix}-entrance`,
      kind: 'entrance',
      url: '/airo-assets/images/pages/properties/detail-pool',
      capturedLive: true,
      captureTime: '2026-11-20T10:17:05.000Z',
      locationCheck: { verified: true, area, lat: 12.9352, lng: 77.6245 },
    },
    {
      id: `${prefix}-pan`,
      kind: 'pan_clip',
      url: mainUrl,
      capturedLive: true,
      captureTime: '2026-11-20T10:18:00.000Z',
      locationCheck: { verified: true, area, lat: 12.9352, lng: 77.6245 },
    },
  ];
}

function createSeedDatabase(): NestDatabase {
  const cfg = defaultConfig();
  const now = new Date();
  const isoDayOffset = (days: number) => {
    const d = new Date(now.getTime() + days * 86400_000);
    return d.toISOString().slice(0, 10);
  };

  const users: NestUser[] = [
    {
      id: 'u-guest-f',
      name: 'Ananya Rao',
      phone: '+919845011223',
      verified: true,
      kycProviderRef: 'DIGI-KYC-90481A',
      kycLast4: '4821',
      verifiedAttribute: 'female',
      professionalProfileUrl: 'https://linkedin.com/in/ananya-rao-blr',
      roles: ['guest'],
      trustScore: 93,
      completedStays: 4,
      onTimeStreak: 4,
      guestRating: 4.9,
      guestReviewCount: 4,
      suspended: false,
      deviceId: 'dev-ananya-01',
      createdAt: '2026-09-12T08:00:00.000Z',
    },
    {
      id: 'u-guest-m',
      name: 'Karthik Menon',
      phone: '+919845022334',
      verified: true,
      kycProviderRef: 'DIGI-KYC-77214B',
      kycLast4: '7319',
      verifiedAttribute: 'male',
      professionalProfileUrl: 'https://linkedin.com/in/karthik-menon',
      roles: ['guest'],
      trustScore: 78,
      completedStays: 2,
      onTimeStreak: 2,
      guestRating: 4.7,
      guestReviewCount: 2,
      suspended: false,
      deviceId: 'dev-karthik-02',
      createdAt: '2026-10-01T10:00:00.000Z',
    },
    {
      id: 'u-guest-unverified',
      name: 'Rohan Das',
      phone: '+919845033445',
      verified: false,
      kycProviderRef: null,
      kycLast4: null,
      verifiedAttribute: null,
      professionalProfileUrl: null,
      roles: ['guest'],
      trustScore: 0,
      completedStays: 0,
      onTimeStreak: 0,
      guestRating: 0,
      guestReviewCount: 0,
      suspended: false,
      deviceId: 'dev-rohan-03',
      createdAt: '2026-11-28T11:00:00.000Z',
    },
    {
      id: 'u-host',
      name: 'Priya Nair',
      phone: '+919845044556',
      verified: true,
      kycProviderRef: 'DIGI-KYC-55102C',
      kycLast4: '9104',
      verifiedAttribute: 'female',
      professionalProfileUrl: 'https://linkedin.com/in/priya-nair-stays',
      roles: ['host', 'guest'],
      trustScore: 96,
      completedStays: 12,
      onTimeStreak: 8,
      guestRating: 4.9,
      guestReviewCount: 14,
      suspended: false,
      deviceId: 'dev-priya-04',
      createdAt: '2026-08-05T09:30:00.000Z',
    },
    {
      id: 'u-approver',
      name: 'Suresh Kulkarni',
      phone: '+919845055667',
      verified: true,
      kycProviderRef: 'DIGI-KYC-33819D',
      kycLast4: '2055',
      verifiedAttribute: 'male',
      professionalProfileUrl: null,
      roles: ['approver', 'host'],
      trustScore: 84,
      completedStays: 6,
      onTimeStreak: 5,
      guestRating: 4.8,
      guestReviewCount: 6,
      suspended: false,
      deviceId: 'dev-suresh-05',
      createdAt: '2026-08-18T12:00:00.000Z',
    },
    {
      id: 'u-cooccupant',
      name: 'Meera Krishnan',
      phone: '+919845066778',
      verified: true,
      kycProviderRef: 'DIGI-KYC-61928E',
      kycLast4: '6640',
      verifiedAttribute: 'female',
      professionalProfileUrl: null,
      roles: ['cooccupant', 'guest'],
      trustScore: 76,
      completedStays: 3,
      onTimeStreak: 3,
      guestRating: 4.8,
      guestReviewCount: 3,
      suspended: false,
      deviceId: 'dev-meera-06',
      createdAt: '2026-09-20T14:00:00.000Z',
    },
    {
      id: 'u-verifier',
      name: 'Ramesh Gowda',
      phone: '+919845077889',
      verified: true,
      kycProviderRef: 'DIGI-KYC-19402F',
      kycLast4: '3318',
      verifiedAttribute: 'male',
      professionalProfileUrl: null,
      roles: ['verifier'],
      trustScore: 88,
      completedStays: 8,
      onTimeStreak: 8,
      guestRating: 4.9,
      guestReviewCount: 5,
      suspended: false,
      deviceId: 'dev-ramesh-07',
      createdAt: '2026-08-01T08:00:00.000Z',
    },
    {
      id: 'u-admin',
      name: 'Raghavendra Admin',
      phone: '+919845099999',
      verified: true,
      kycProviderRef: 'DIGI-KYC-ADMIN01',
      kycLast4: '9901',
      verifiedAttribute: 'male',
      professionalProfileUrl: 'https://linkedin.com/in/project-nest-ops',
      roles: ['admin', 'guest'],
      trustScore: 100,
      completedStays: 10,
      onTimeStreak: 10,
      guestRating: 5.0,
      guestReviewCount: 10,
      suspended: false,
      deviceId: 'dev-admin-08',
      admin2faEnabled: true,
      createdAt: '2026-07-01T08:00:00.000Z',
    },
  ];

  const listings: NestListing[] = [
    {
      id: 'koramangala-coliving',
      hostId: 'u-host',
      hostName: 'Priya Nair',
      type: 'Co-living',
      area: 'Koramangala',
      title: 'Koramangala Co-living Studio',
      description:
        'Private furnished room in a well-maintained co-living house 5 min walk from 5th Block. High-speed fiber Wi-Fi, AC, freshly laundered linen, and biometric gate access.',
      pricePerNight: 799,
      minNights: 1,
      audienceRule: 'unrestricted',
      hostIsOccupant: false,
      amenities: ['Wi-Fi', 'Air Conditioning', 'Linen Provided', 'Hot Water', 'Shared Kitchen', '24/7 Security', 'Work Desk'],
      linenProvided: true,
      media: makeMedia('krm', '/airo-assets/images/pages/home/property-large', 'Koramangala'),
      requiresApprover: true,
      approverId: 'u-approver',
      approverApproved: true,
      cooccupantId: 'u-cooccupant',
      status: 'active',
      rating: 4.9,
      reviewCount: 38,
      hostTrustScore: 96,
      hostCompletedStays: 12,
      linenReadyForNextStay: true,
      checkInInstructions: 'Enter Gate B via biometric code #4491, meet on-site verifier Ramesh at reception desk. Wi-Fi: BASA_5G / NestStay26.',
      houseRules: ['Quiet hours after 10:30 PM', 'No smoking indoors', 'Live selfie check-in mandatory at gate'],
      createdAt: '2026-09-01T09:00:00.000Z',
    },
    {
      id: 'indiranagar-pg-women',
      hostId: 'u-host',
      hostName: 'Priya Nair',
      type: 'PG Bed',
      area: 'Indiranagar',
      title: "Indiranagar Women's PG",
      description:
        'Clean single bed in a verified women-only PG. Homestyle breakfast and dinner included, 24/7 warden & CCTV security, 10 min walk from 100 Feet Road Metro.',
      pricePerNight: 499,
      minNights: 1,
      audienceRule: 'women_only',
      hostIsOccupant: true,
      amenities: ['Wi-Fi', 'Linen Provided', 'Meals Included', 'Hot Water', '24/7 Security', 'CCTV', 'Laundry'],
      linenProvided: true,
      media: makeMedia('ind', '/airo-assets/images/pages/home/property-hill', 'Indiranagar'),
      requiresApprover: true,
      approverId: 'u-approver',
      approverApproved: true,
      cooccupantId: 'u-cooccupant',
      status: 'active',
      rating: 4.8,
      reviewCount: 61,
      hostTrustScore: 96,
      hostCompletedStays: 12,
      linenReadyForNextStay: true,
      checkInInstructions: 'Ring bell at 12th Main Violet Gate. Warden checks verified ID badge and hands over Room 204 key + fresh linen pack.',
      houseRules: ['Verified women guests only', 'Gate biometric check-in required', 'No unregistered visitors'],
      createdAt: '2026-08-20T09:00:00.000Z',
    },
    {
      id: 'hsr-studio-flat',
      hostId: 'u-host',
      hostName: 'Priya Nair',
      type: 'Studio Flat',
      area: 'HSR Layout',
      title: 'HSR Layout Studio Flat',
      description:
        'Self-contained studio with kitchenette, dedicated work desk, private bathroom and 200 Mbps Wi-Fi. Ideal for startup founders, interviews and exam stays.',
      pricePerNight: 1200,
      minNights: 2,
      audienceRule: 'unrestricted',
      hostIsOccupant: false,
      amenities: ['Wi-Fi', 'Air Conditioning', 'Linen Provided', 'Hot Water', 'Power Backup', 'Work Desk', 'Covered Parking'],
      linenProvided: true,
      media: makeMedia('hsr', '/airo-assets/images/pages/properties/rajasthan-palace', 'HSR Layout'),
      requiresApprover: false,
      approverId: null,
      approverApproved: true,
      cooccupantId: null,
      status: 'active',
      rating: 4.8,
      reviewCount: 24,
      hostTrustScore: 96,
      hostCompletedStays: 12,
      linenReadyForNextStay: true,
      checkInInstructions: 'Smart lock keypad on Floor 3, Flat 302. Temporary PIN sent 1 hour before arrival.',
      houseRules: ['Check-out by 11:00 AM sharp', 'Leave keys in lobby dropbox', 'No parties'],
      createdAt: '2026-09-10T09:00:00.000Z',
    },
    {
      id: 'whitefield-pg-men',
      hostId: 'u-approver',
      hostName: 'Suresh Kulkarni',
      type: 'PG Bed',
      area: 'Whitefield',
      title: "Whitefield Men's PG",
      description:
        'Verified men-only PG bed 5 minutes from ITPL & Hope Farm Metro. Daily meals, laundry, power backup and dedicated study lounge included.',
      pricePerNight: 450,
      minNights: 1,
      audienceRule: 'men_only',
      hostIsOccupant: true,
      amenities: ['Wi-Fi', 'Linen Provided', 'Meals Included', 'Power Backup', 'Laundry', '24/7 Security'],
      linenProvided: true,
      media: makeMedia('wtf', '/airo-assets/images/pages/properties/kerala-houseboat', 'Whitefield'),
      requiresApprover: false,
      approverId: null,
      approverApproved: true,
      cooccupantId: null,
      status: 'active',
      rating: 4.6,
      reviewCount: 47,
      hostTrustScore: 84,
      hostCompletedStays: 6,
      linenReadyForNextStay: true,
      checkInInstructions: 'Show booking pass to gate security at ITPL Main Rd Block C. Linen kit ready at counter.',
      houseRules: ['Verified men guests only', 'Check-out before 11:00 AM'],
      createdAt: '2026-09-14T09:00:00.000Z',
    },
    {
      id: 'btm-coliving-unisex',
      hostId: 'u-host',
      hostName: 'Priya Nair',
      type: 'Co-living',
      area: 'BTM Layout',
      title: 'BTM Layout Co-living',
      description:
        'Bright private room in a friendly co-living community. Rooftop terrace, fast internet, 2 min walk from BTM Stage 2 bus stop.',
      pricePerNight: 699,
      minNights: 1,
      audienceRule: 'unrestricted',
      hostIsOccupant: false,
      amenities: ['Wi-Fi', 'Air Conditioning', 'Linen Provided', 'Shared Kitchen', 'CCTV', 'Work Desk'],
      linenProvided: true,
      media: makeMedia('btm', '/airo-assets/images/pages/properties/coorg-cottage', 'BTM Layout'),
      requiresApprover: true,
      approverId: 'u-approver',
      approverApproved: true,
      cooccupantId: null,
      status: 'active',
      rating: 4.8,
      reviewCount: 33,
      hostTrustScore: 96,
      hostCompletedStays: 12,
      linenReadyForNextStay: true,
      checkInInstructions: 'Front lobby manned 24x7. Present your BASA check-in selfie confirmation.',
      houseRules: ['Quiet hours 11 PM – 7 AM', 'Keep shared kitchen tidy'],
      createdAt: '2026-09-18T09:00:00.000Z',
    },
    {
      id: 'electronic-city-flat',
      hostId: 'u-approver',
      hostName: 'Suresh Kulkarni',
      type: 'Flat',
      area: 'Electronic City',
      title: 'Electronic City 1BHK Flat',
      description:
        'Brand-new furnished 1BHK near Infosys and Wipro campuses. Quiet residential building with covered parking and 24/7 security.',
      pricePerNight: 1800,
      minNights: 2,
      audienceRule: 'unrestricted',
      hostIsOccupant: false,
      amenities: ['Wi-Fi', 'Air Conditioning', 'Linen Provided', 'Power Backup', 'Covered Parking', '24/7 Security'],
      linenProvided: true,
      media: makeMedia('ecity', '/airo-assets/images/pages/properties/manali-chalet', 'Electronic City'),
      requiresApprover: false,
      approverId: null,
      approverApproved: true,
      cooccupantId: null,
      status: 'active',
      rating: 0,
      reviewCount: 0,
      hostTrustScore: 84,
      hostCompletedStays: 1,
      linenReadyForNextStay: true,
      checkInInstructions: 'Collect access card from Tower A reception desk with your booking ID.',
      houseRules: ['No smoking', 'Check-out by 11:00 AM'],
      createdAt: '2026-11-29T09:00:00.000Z',
    },
    {
      id: 'jayanagar-women-suite',
      hostId: 'u-host',
      hostName: 'Priya Nair',
      type: 'Co-living',
      area: 'Jayanagar',
      title: 'Jayanagar 4th Block Women Suite',
      description:
        'Tree-lined street private suite in a heritage bungalow. Pending property approver sign-off before going live.',
      pricePerNight: 899,
      minNights: 1,
      audienceRule: 'women_only',
      hostIsOccupant: true,
      amenities: ['Wi-Fi', 'Air Conditioning', 'Linen Provided', 'Hot Water', '24/7 Security'],
      linenProvided: true,
      media: makeMedia('jay', '/airo-assets/images/pages/properties/goa-villa', 'Jayanagar'),
      requiresApprover: true,
      approverId: 'u-approver',
      approverApproved: false,
      cooccupantId: 'u-cooccupant',
      status: 'pending_approver',
      rating: 0,
      reviewCount: 0,
      hostTrustScore: 96,
      hostCompletedStays: 12,
      linenReadyForNextStay: true,
      checkInInstructions: 'Verify at main gate with host Priya.',
      houseRules: ['Verified women guests only'],
      createdAt: '2026-11-30T11:00:00.000Z',
    },
    {
      id: 'marathahalli-work-pod',
      hostId: 'u-approver',
      hostName: 'Suresh Kulkarni',
      type: 'Studio Flat',
      area: 'Marathahalli',
      title: 'Marathahalli ORR Work Studio',
      description:
        'Compact executive studio right off Outer Ring Road. Live media captured and awaiting admin safety approval.',
      pricePerNight: 950,
      minNights: 1,
      audienceRule: 'unrestricted',
      hostIsOccupant: false,
      amenities: ['Wi-Fi', 'Air Conditioning', 'Linen Provided', 'Work Desk', 'Power Backup'],
      linenProvided: true,
      media: makeMedia('mar', '/airo-assets/images/pages/properties/pondicherry-villa', 'Marathahalli'),
      requiresApprover: false,
      approverId: null,
      approverApproved: true,
      cooccupantId: null,
      status: 'pending_admin',
      rating: 0,
      reviewCount: 0,
      hostTrustScore: 84,
      hostCompletedStays: 6,
      linenReadyForNextStay: true,
      checkInInstructions: 'Keypad entry on 2nd floor.',
      houseRules: ['Quiet hours after 10 PM'],
      createdAt: '2026-12-01T08:30:00.000Z',
    },
  ];

  // Helper to construct realistic bookings
  const b1Price = computePriceLines(750, 2, true, cfg);
  const b1Payout = computePayoutLines(b1Price.staySubtotal, 'u-host', 'Priya Nair', 'u-approver', 'u-cooccupant', cfg, 'held');

  const b2Price = computePriceLines(499, 3, false, cfg);
  const b2Payout = computePayoutLines(b2Price.staySubtotal, 'u-host', 'Priya Nair', 'u-approver', 'u-cooccupant', cfg, 'held');

  const b3Price = computePriceLines(1150, 2, true, cfg);
  const b3Payout = computePayoutLines(b3Price.staySubtotal, 'u-host', 'Priya Nair', null, null, cfg, 'held');

  const b4Price = computePriceLines(699, 2, false, cfg);
  const b4Payout = computePayoutLines(b4Price.staySubtotal, 'u-host', 'Priya Nair', 'u-approver', null, cfg, 'frozen');

  const b5Price = computePriceLines(799, 2, false, cfg);
  const b5Payout = computePayoutLines(b5Price.staySubtotal, 'u-host', 'Priya Nair', 'u-approver', 'u-cooccupant', cfg, 'released');

  const checkedInRecently = new Date(now.getTime() - 2 * 3600_000).toISOString();
  const holdEndsFuture = new Date(now.getTime() + 10 * 3600_000).toISOString();

  const bookings: NestBooking[] = [
    {
      id: 'bk-1001',
      listingId: 'koramangala-coliving',
      listingTitle: 'Koramangala Co-living Studio',
      listingArea: 'Koramangala',
      listingType: 'Co-living',
      guestId: 'u-guest-f',
      guestName: 'Ananya Rao',
      guestRating: 4.9,
      guestCompletedStays: 4,
      guestOnTimeStreak: 4,
      hostId: 'u-host',
      hostName: 'Priya Nair',
      approverId: 'u-approver',
      cooccupantId: 'u-cooccupant',
      checkInDate: isoDayOffset(4),
      nights: 2,
      listPricePerNight: 799,
      offerPricePerNight: 750,
      counterRoundsUsed: 0,
      offerHistory: [
        {
          by: 'guest',
          userId: 'u-guest-f',
          amount: 750,
          note: 'Arriving for a 2-day sprint near 5th Block. Happy to check in before 6 PM.',
          at: new Date(now.getTime() - 3 * 3600_000).toISOString(),
        },
      ],
      includeProtection: true,
      priceLines: b1Price,
      payoutLines: b1Payout,
      state: 'requested',
      paidAt: null,
      checkedInAt: null,
      holdEndAt: null,
      checkInSelfieUrl: null,
      checkInUnitPhotoUrl: null,
      verifierCheckedOutAt: null,
      hostCheckedOutAt: null,
      linenCollectedForWash: false,
      isOverstay: false,
      mismatchReport: null,
      cancellationRefundAmount: null,
      invoiceNumber: 'INV-NEST-1001',
      checkInInstructions: listings[0].checkInInstructions,
      createdAt: new Date(now.getTime() - 3 * 3600_000).toISOString(),
    },
    {
      id: 'bk-1002',
      listingId: 'indiranagar-pg-women',
      listingTitle: "Indiranagar Women's PG",
      listingArea: 'Indiranagar',
      listingType: 'PG Bed',
      guestId: 'u-guest-f',
      guestName: 'Ananya Rao',
      guestRating: 4.9,
      guestCompletedStays: 4,
      guestOnTimeStreak: 4,
      hostId: 'u-host',
      hostName: 'Priya Nair',
      approverId: 'u-approver',
      cooccupantId: 'u-cooccupant',
      checkInDate: isoDayOffset(0),
      nights: 3,
      listPricePerNight: 499,
      offerPricePerNight: 499,
      counterRoundsUsed: 0,
      offerHistory: [
        {
          by: 'guest',
          userId: 'u-guest-f',
          amount: 499,
          note: 'Standard rate booking for 3 nights.',
          at: new Date(now.getTime() - 26 * 3600_000).toISOString(),
        },
      ],
      includeProtection: false,
      priceLines: b2Price,
      payoutLines: b2Payout,
      state: 'paid',
      paidAt: new Date(now.getTime() - 24 * 3600_000).toISOString(),
      checkedInAt: null,
      holdEndAt: null,
      checkInSelfieUrl: null,
      checkInUnitPhotoUrl: null,
      verifierCheckedOutAt: null,
      hostCheckedOutAt: null,
      linenCollectedForWash: false,
      isOverstay: false,
      mismatchReport: null,
      cancellationRefundAmount: null,
      invoiceNumber: 'INV-NEST-1002',
      checkInInstructions: listings[1].checkInInstructions,
      createdAt: new Date(now.getTime() - 26 * 3600_000).toISOString(),
    },
    {
      id: 'bk-1003',
      listingId: 'hsr-studio-flat',
      listingTitle: 'HSR Layout Studio Flat',
      listingArea: 'HSR Layout',
      listingType: 'Studio Flat',
      guestId: 'u-guest-m',
      guestName: 'Karthik Menon',
      guestRating: 4.7,
      guestCompletedStays: 2,
      guestOnTimeStreak: 2,
      hostId: 'u-host',
      hostName: 'Priya Nair',
      approverId: null,
      cooccupantId: null,
      checkInDate: isoDayOffset(-1),
      nights: 2,
      listPricePerNight: 1200,
      offerPricePerNight: 1150,
      counterRoundsUsed: 1,
      offerHistory: [
        {
          by: 'guest',
          userId: 'u-guest-m',
          amount: 1080,
          note: 'Work trip to HSR Sector 2.',
          at: new Date(now.getTime() - 48 * 3600_000).toISOString(),
        },
        {
          by: 'host',
          userId: 'u-host',
          amount: 1150,
          note: 'Can do ₹1,150/night with early check-in.',
          at: new Date(now.getTime() - 46 * 3600_000).toISOString(),
        },
      ],
      includeProtection: true,
      priceLines: b3Price,
      payoutLines: b3Payout,
      state: 'checked_in',
      paidAt: new Date(now.getTime() - 40 * 3600_000).toISOString(),
      checkedInAt: checkedInRecently,
      holdEndAt: holdEndsFuture,
      checkInSelfieUrl: '/airo-assets/images/pages/properties/detail-interior',
      checkInUnitPhotoUrl: '/airo-assets/images/pages/properties/rajasthan-palace',
      verifierCheckedOutAt: null,
      hostCheckedOutAt: null,
      linenCollectedForWash: false,
      isOverstay: false,
      mismatchReport: null,
      cancellationRefundAmount: null,
      invoiceNumber: 'INV-NEST-1003',
      checkInInstructions: listings[2].checkInInstructions,
      createdAt: new Date(now.getTime() - 48 * 3600_000).toISOString(),
    },
    {
      id: 'bk-1004',
      listingId: 'btm-coliving-unisex',
      listingTitle: 'BTM Layout Co-living',
      listingArea: 'BTM Layout',
      listingType: 'Co-living',
      guestId: 'u-guest-m',
      guestName: 'Karthik Menon',
      guestRating: 4.7,
      guestCompletedStays: 2,
      guestOnTimeStreak: 2,
      hostId: 'u-host',
      hostName: 'Priya Nair',
      approverId: 'u-approver',
      cooccupantId: null,
      checkInDate: isoDayOffset(-2),
      nights: 2,
      listPricePerNight: 699,
      offerPricePerNight: 699,
      counterRoundsUsed: 0,
      offerHistory: [
        {
          by: 'guest',
          userId: 'u-guest-m',
          amount: 699,
          at: new Date(now.getTime() - 72 * 3600_000).toISOString(),
        },
      ],
      includeProtection: false,
      priceLines: b4Price,
      payoutLines: b4Payout,
      state: 'checked_in',
      paidAt: new Date(now.getTime() - 60 * 3600_000).toISOString(),
      checkedInAt: checkedInRecently,
      holdEndAt: holdEndsFuture,
      checkInSelfieUrl: '/airo-assets/images/pages/properties/detail-interior',
      checkInUnitPhotoUrl: '/airo-assets/images/pages/properties/coorg-cottage',
      verifierCheckedOutAt: null,
      hostCheckedOutAt: null,
      linenCollectedForWash: false,
      isOverstay: false,
      mismatchReport: {
        id: 'disp-101',
        reason: 'AC not cooling as shown in listing',
        details: 'Room AC unit was tripping the MCB on arrival. Reported within the 12-hour hold window with live photo.',
        photoUrl: '/airo-assets/images/pages/properties/coorg-cottage',
        createdAt: new Date(now.getTime() - 1 * 3600_000).toISOString(),
        status: 'open',
      },
      cancellationRefundAmount: null,
      invoiceNumber: 'INV-NEST-1004',
      checkInInstructions: listings[4].checkInInstructions,
      createdAt: new Date(now.getTime() - 72 * 3600_000).toISOString(),
    },
    {
      id: 'bk-1005',
      listingId: 'koramangala-coliving',
      listingTitle: 'Koramangala Co-living Studio',
      listingArea: 'Koramangala',
      listingType: 'Co-living',
      guestId: 'u-guest-f',
      guestName: 'Ananya Rao',
      guestRating: 4.9,
      guestCompletedStays: 4,
      guestOnTimeStreak: 4,
      hostId: 'u-host',
      hostName: 'Priya Nair',
      approverId: 'u-approver',
      cooccupantId: 'u-cooccupant',
      checkInDate: isoDayOffset(-10),
      nights: 2,
      listPricePerNight: 799,
      offerPricePerNight: 799,
      counterRoundsUsed: 0,
      offerHistory: [
        {
          by: 'guest',
          userId: 'u-guest-f',
          amount: 799,
          at: new Date(now.getTime() - 260 * 3600_000).toISOString(),
        },
      ],
      includeProtection: false,
      priceLines: b5Price,
      payoutLines: b5Payout,
      state: 'completed',
      paidAt: new Date(now.getTime() - 255 * 3600_000).toISOString(),
      checkedInAt: new Date(now.getTime() - 240 * 3600_000).toISOString(),
      holdEndAt: new Date(now.getTime() - 228 * 3600_000).toISOString(),
      checkInSelfieUrl: '/airo-assets/images/pages/home/property-large',
      checkInUnitPhotoUrl: '/airo-assets/images/pages/properties/detail-interior',
      verifierCheckedOutAt: new Date(now.getTime() - 192 * 3600_000).toISOString(),
      hostCheckedOutAt: new Date(now.getTime() - 191 * 3600_000).toISOString(),
      linenCollectedForWash: true,
      isOverstay: false,
      mismatchReport: null,
      cancellationRefundAmount: null,
      invoiceNumber: 'INV-NEST-1005',
      checkInInstructions: listings[0].checkInInstructions,
      createdAt: new Date(now.getTime() - 260 * 3600_000).toISOString(),
    },
  ];

  const reviews: NestReview[] = [
    {
      id: 'rev-1',
      bookingId: 'bk-1005',
      listingId: 'koramangala-coliving',
      authorId: 'u-guest-f',
      authorName: 'Ananya Rao',
      targetUserId: 'u-host',
      direction: 'guest_to_host',
      stars: 5,
      subRatings: {
        cleanliness: 5,
        mealsAndLinen: 5,
        hostVibe: 5,
        gateAndVerificationSpeed: 5,
      },
      tags: ['Spotless room', 'Fast gate check-in', 'Fresh linen', 'Accurate photos'],
      text: 'Matched the live-captured walkthrough 100%. Biometric check-in took under two minutes and fresh linen was already sealed on the bed.',
      reply: {
        text: 'Thank you Ananya! Wonderful hosting you — welcome back anytime.',
        repliedAt: new Date(now.getTime() - 180 * 3600_000).toISOString(),
        repliedBy: 'u-host',
      },
      createdAt: new Date(now.getTime() - 185 * 3600_000).toISOString(),
    },
    {
      id: 'rev-2',
      bookingId: 'bk-0990',
      listingId: 'indiranagar-pg-women',
      authorId: 'u-cooccupant',
      authorName: 'Meera Krishnan',
      targetUserId: 'u-host',
      direction: 'guest_to_host',
      stars: 5,
      subRatings: {
        cleanliness: 5,
        mealsAndLinen: 5,
        hostVibe: 5,
        gateAndVerificationSpeed: 4,
      },
      tags: ['Safe neighbourhood', 'Great meals', 'Warm host'],
      text: 'Felt completely safe as a solo traveller. Homestyle breakfast and clean washrooms.',
      createdAt: new Date(now.getTime() - 300 * 3600_000).toISOString(),
    },
  ];

  const savedItems: SavedItem[] = [
    {
      userId: 'u-guest-f',
      listingId: 'koramangala-coliving',
      createdAt: new Date(now.getTime() - 12 * 3600_000).toISOString(),
    },
    {
      userId: 'u-guest-f',
      listingId: 'indiranagar-pg-women',
      createdAt: new Date(now.getTime() - 10 * 3600_000).toISOString(),
    },
  ];

  const rewards: NestReward[] = [
    {
      id: 'rew-1',
      userId: 'u-guest-f',
      tier: 'Bronze',
      rewardLabel: '₹200 Stay Voucher',
      voucherCode: 'NEST-BRZ-4821',
      state: 'unlocked',
      createdAt: '2026-10-15T10:00:00.000Z',
    },
    {
      id: 'rew-2',
      userId: 'u-guest-m',
      tier: 'Bronze',
      rewardLabel: '₹200 Stay Voucher',
      voucherCode: 'NEST-BRZ-7319',
      state: 'unlocked',
      createdAt: '2026-11-10T10:00:00.000Z',
    },
  ];

  const notifications: NestNotification[] = [
    {
      id: 'ntf-1',
      userId: 'u-guest-f',
      type: 'payment',
      title: 'Payment held safely in escrow',
      body: "₹1,734 for Indiranagar Women's PG is held until 12h after check-in.",
      deepLink: '/bookings/bk-1002',
      channel: 'in_app',
      read: false,
      createdAt: new Date(now.getTime() - 24 * 3600_000).toISOString(),
    },
    {
      id: 'ntf-2',
      userId: 'u-guest-f',
      type: 'checkin',
      title: 'WhatsApp Reminder: Check-in opens today',
      body: "[WA Template: CHECKIN_READY] Complete your live selfie check-in at Indiranagar Women's PG.",
      deepLink: '/bookings/bk-1002',
      channel: 'whatsapp_sms',
      read: false,
      createdAt: new Date(now.getTime() - 2 * 3600_000).toISOString(),
    },
    {
      id: 'ntf-3',
      userId: 'u-host',
      type: 'offer',
      title: 'New offer ₹750/night from Ananya Rao',
      body: 'Ananya (4.9★ · 4 stays · 4-stay streak) sent an offer for Koramangala Co-living Studio.',
      deepLink: '/host',
      channel: 'push',
      read: false,
      createdAt: new Date(now.getTime() - 3 * 3600_000).toISOString(),
    },
    {
      id: 'ntf-4',
      userId: 'u-approver',
      type: 'approval',
      title: 'Listing awaiting your approval',
      body: 'Priya Nair submitted Jayanagar 4th Block Women Suite for property approver sign-off.',
      deepLink: '/approver',
      channel: 'in_app',
      read: false,
      createdAt: new Date(now.getTime() - 20 * 3600_000).toISOString(),
    },
    {
      id: 'ntf-5',
      userId: 'u-admin',
      type: 'dispute',
      title: 'Mismatch report froze payout on bk-1004',
      body: 'Karthik Menon reported AC not cooling inside the 12h hold window at BTM Layout Co-living.',
      deepLink: '/admin',
      channel: 'push',
      read: false,
      createdAt: new Date(now.getTime() - 1 * 3600_000).toISOString(),
    },
  ];

  const auditLog: AuditLogEntry[] = [
    {
      id: 'aud-1',
      actorId: 'u-admin',
      actorName: 'Raghavendra Admin',
      action: 'APPROVE_LISTING',
      target: 'koramangala-coliving',
      details: 'Verified live-captured room, washroom, entrance, and pan clip GPS metadata.',
      timestamp: '2026-09-01T11:30:00.000Z',
    },
    {
      id: 'aud-2',
      actorId: 'u-admin',
      actorName: 'Raghavendra Admin',
      action: 'UPDATE_CONFIG',
      target: 'payout_hold_hours',
      details: 'Set payout hold window to 12 hours after check-in.',
      timestamp: '2026-11-23T09:05:00.000Z',
    },
  ];

  return {
    users,
    listings,
    bookings,
    reviews,
    savedItems,
    rewards,
    notifications,
    config: cfg,
    auditLog,
    funnelCounters: {
      landingVisits: 1420,
      searches: 845,
      listingViews: 612,
    },
  };
}

let dbCache: NestDatabase | null = null;

function loadDb(): NestDatabase {
  if (dbCache) return dbCache;
  try {
    if (existsSync(DB_PATH)) {
      const raw = readFileSync(DB_PATH, 'utf-8');
      dbCache = JSON.parse(raw) as NestDatabase;
      return dbCache;
    }
  } catch {
    // Fall through to seed
  }
  dbCache = createSeedDatabase();
  saveDb();
  return dbCache;
}

function saveDb(): void {
  if (!dbCache) return;
  try {
    const dir = dirname(DB_PATH);
    if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
    writeFileSync(DB_PATH, JSON.stringify(dbCache, null, 2), 'utf-8');
  } catch {
    // Keep operating in-memory if filesystem write isn't available
  }
}

function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function pushNotification(
  db: NestDatabase,
  userId: string,
  type: NestNotification['type'],
  title: string,
  body: string,
  deepLink: string,
  channel: NestNotification['channel'] = 'in_app'
) {
  db.notifications.unshift({
    id: uid('ntf'),
    userId,
    type,
    title,
    body,
    deepLink,
    channel,
    read: false,
    createdAt: new Date().toISOString(),
  });
}

function pushAudit(
  db: NestDatabase,
  actor: NestUser,
  action: string,
  target: string,
  details: string
) {
  db.auditLog.unshift({
    id: uid('aud'),
    actorId: actor.id,
    actorName: actor.name,
    action,
    target,
    details,
    timestamp: new Date().toISOString(),
  });
}

function recalculateUserTrustAndRewards(db: NestDatabase, user: NestUser) {
  user.trustScore = computeTrustScore(user);
  for (const tier of db.config.reward_tiers) {
    if (
      user.completedStays >= tier.staysRequired &&
      user.onTimeStreak >= tier.streakRequired
    ) {
      const exists = db.rewards.some((r) => r.userId === user.id && r.tier === tier.tier);
      if (!exists) {
        const voucherCode = `NEST-${tier.tier.slice(0, 3).toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`;
        db.rewards.unshift({
          id: uid('rew'),
          userId: user.id,
          tier: tier.tier,
          rewardLabel: tier.rewardLabel,
          voucherCode,
          state: 'unlocked',
          createdAt: new Date().toISOString(),
        });
        pushNotification(
          db,
          user.id,
          'reward',
          `${tier.tier} Tier Unlocked!`,
          `You unlocked ${tier.rewardLabel} (Voucher: ${voucherCode}).`,
          '/profile',
          'push'
        );
      }
    }
  }
}

function datesOverlap(startA: string, nightsA: number, startB: string, nightsB: number): boolean {
  const a0 = new Date(startA).getTime();
  const a1 = a0 + nightsA * 86400_000;
  const b0 = new Date(startB).getTime();
  const b1 = b0 + nightsB * 86400_000;
  return a0 < b1 && b0 < a1;
}

export function computeMetrics(db: NestDatabase): FunnelMetrics {
  const offersSent = db.bookings.length;
  const acceptedStates: BookingState[] = ['confirmed', 'paid', 'checked_in', 'completed'];
  const offersAccepted = db.bookings.filter((b) => acceptedStates.includes(b.state)).length;
  const paymentsCompleted = db.bookings.filter((b) => b.paidAt !== null).length;
  const completedStays = db.bookings.filter((b) => b.state === 'completed').length;
  const activeListingsCount = db.listings.filter((l) => l.status === 'active').length;
  const offerAcceptanceRate = offersSent > 0 ? Math.round((offersAccepted / offersSent) * 100) : 0;

  const guestStayCounts = new Map<string, number>();
  for (const u of db.users) {
    if (u.completedStays > 0) guestStayCounts.set(u.id, u.completedStays);
  }
  const totalGuestsWithStays = guestStayCounts.size;
  const repeatGuests = Array.from(guestStayCounts.values()).filter((c) => c >= 2).length;
  const repeatGuestRate =
    totalGuestsWithStays > 0 ? Math.round((repeatGuests / totalGuestsWithStays) * 100) : 0;

  const guestReviews = db.reviews.filter((r) => r.direction === 'guest_to_host');
  const averageRating =
    guestReviews.length > 0
      ? Number(
          (guestReviews.reduce((acc, r) => acc + r.stars, 0) / guestReviews.length).toFixed(2)
        )
      : 4.8;

  const disputesCount = db.bookings.filter((b) => b.mismatchReport !== null).length;
  const disputeRate =
    paymentsCompleted > 0 ? Math.round((disputesCount / paymentsCompleted) * 100) : 0;

  return {
    landingVisits: db.funnelCounters.landingVisits,
    searches: db.funnelCounters.searches,
    listingViews: db.funnelCounters.listingViews,
    offersSent,
    offersAccepted,
    paymentsCompleted,
    completedStays,
    activeListingsCount,
    offerAcceptanceRate,
    repeatGuestRate,
    averageRating,
    disputeRate,
    avgPayoutHoldHours: db.config.payout_hold_hours,
  };
}

export const nestStore = {
  getSnapshot(viewerUserId?: string | null): NestSnapshot {
    const db = loadDb();
    const viewer = viewerUserId ? db.users.find((u) => u.id === viewerUserId) ?? null : null;
    // Enforce audience visibility rule at API snapshot level too
    const visibleListings = db.listings.filter((l) => canUserSeeListing(l, viewer));
    const visibleListingIds = new Set(visibleListings.map((l) => l.id));
    const visibleSaved = db.savedItems.filter((s) => visibleListingIds.has(s.listingId));

    return {
      users: db.users,
      listings: visibleListings,
      bookings: db.bookings,
      reviews: db.reviews,
      savedItems: visibleSaved,
      rewards: db.rewards,
      notifications: db.notifications,
      config: db.config,
      auditLog: db.auditLog,
      metrics: computeMetrics(db),
    };
  },

  trackFunnel(event: 'landing' | 'search' | 'view') {
    const db = loadDb();
    if (event === 'landing') db.funnelCounters.landingVisits += 1;
    if (event === 'search') db.funnelCounters.searches += 1;
    if (event === 'view') db.funnelCounters.listingViews += 1;
    saveDb();
  },

  sendOtp(phone: string) {
    if (!checkRateLimit(`otp:${phone}`, 5, 60_000)) {
      throw new Error('Too many OTP requests. Please wait a minute.');
    }
    const clean = phone.trim();
    if (clean.length < 10) throw new Error('Enter a valid 10-digit phone number.');
    // Deterministic demo OTP 123456 for smooth testing, also returned as demoHint
    const code = '123456';
    pendingOtps.set(clean, { code, expiresAt: Date.now() + 5 * 60_000 });
    return { sent: true, demoCode: code };
  },

  verifyOtp(
    phone: string,
    code: string,
    name?: string,
    deviceId?: string,
    role: 'guest' | 'host' | 'admin' = 'guest'
  ) {
    const db = loadDb();
    const clean = phone.trim();
    const record = pendingOtps.get(clean);
    if (!record || record.code !== code.trim() || Date.now() > record.expiresAt) {
      throw new Error('Invalid or expired 6-digit OTP code (demo code: 123456).');
    }
    pendingOtps.delete(clean);

    let user = db.users.find((u) => u.phone === clean);
    if (user) {
      if (user.suspended) {
        throw new Error('This account has been suspended by platform administration.');
      }
      if (!user.roles.includes(role)) {
        user.roles.unshift(role);
        if (role === 'admin') user.admin2faEnabled = true;
        saveDb();
      }
      return user;
    }

    // Abuse control: prevent the same device from creating repeated unverified spam accounts
    if (deviceId) {
      const recentUnverifiedOnDevice = db.users.find(
        (u) =>
          u.deviceId === deviceId &&
          u.phone !== clean &&
          !u.verified &&
          u.roles.includes(role)
      );
      if (recentUnverifiedOnDevice) {
        throw new Error(
          'This device already has an unverified account for this role. Please complete KYC or sign in with your registered number.'
        );
      }
    }

    const defaultLabel = role === 'admin' ? 'Admin' : role === 'host' ? 'Host' : 'Guest';
    user = {
      id: uid('u'),
      name: (name && name.trim()) || `${defaultLabel} ${clean.slice(-4)}`,
      phone: clean,
      verified: false,
      kycProviderRef: null,
      kycLast4: null,
      verifiedAttribute: null,
      professionalProfileUrl: null,
      roles: role === 'guest' ? ['guest'] : [role, 'guest'],
      trustScore: 0,
      completedStays: 0,
      onTimeStreak: 0,
      guestRating: 0,
      guestReviewCount: 0,
      suspended: false,
      deviceId,
      admin2faEnabled: role === 'admin',
      createdAt: new Date().toISOString(),
    };
    db.users.push(user);
    saveDb();
    return user;
  },

  completeKyc(
    userId: string,
    payload: {
      fullName: string;
      idLast4: string;
      verifiedAttribute: VerifiedGender;
      professionalProfileUrl?: string;
    }
  ) {
    const db = loadDb();
    const user = db.users.find((u) => u.id === userId);
    if (!user) throw new Error('User not found');

    // FR-03: Verified attribute from ID is protected and cannot be edited once verified
    if (user.verified && user.verifiedAttribute && user.verifiedAttribute !== payload.verifiedAttribute) {
      throw new Error('Verified identity attribute is locked and cannot be edited after KYC.');
    }

    const cleanLast4 = payload.idLast4.replace(/\D/g, '').slice(-4);
    if (cleanLast4.length !== 4) {
      throw new Error('Provide the last 4 digits returned by the licensed KYC provider.');
    }

    // FR-02: Store ONLY provider reference and last 4 digits; NEVER full ID number or image
    user.name = payload.fullName.trim() || user.name;
    user.verified = true;
    user.kycProviderRef = `DIGI-KYC-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
    user.kycLast4 = cleanLast4;
    user.verifiedAttribute = payload.verifiedAttribute;
    if (payload.professionalProfileUrl?.trim()) {
      user.professionalProfileUrl = payload.professionalProfileUrl.trim();
    }
    recalculateUserTrustAndRewards(db, user);
    saveDb();
    return user;
  },

  updateProfile(
    userId: string,
    payload: {
      name?: string;
      professionalProfileUrl?: string | null;
      enableHostRole?: boolean;
      verifiedAttribute?: VerifiedGender;
    }
  ) {
    const db = loadDb();
    const user = db.users.find((u) => u.id === userId);
    if (!user) throw new Error('User not found');

    // FR-03 enforcement
    if (payload.verifiedAttribute !== undefined && user.verified) {
      throw new Error('Verified gender/attribute is a protected KYC field and cannot be edited.');
    }

    if (payload.name && payload.name.trim()) user.name = payload.name.trim();
    if (payload.professionalProfileUrl !== undefined) {
      user.professionalProfileUrl = payload.professionalProfileUrl?.trim() || null;
    }
    if (payload.enableHostRole && !user.roles.includes('host')) {
      user.roles.push('host');
    }
    recalculateUserTrustAndRewards(db, user);
    saveDb();
    return user;
  },

  requestDataDeletion(userId: string) {
    const db = loadDb();
    const user = db.users.find((u) => u.id === userId);
    if (!user) throw new Error('User not found');
    pushAudit(
      db,
      user,
      'DPDP_DELETION_REQUEST',
      user.id,
      'User submitted India DPDP Act account data deletion request.'
    );
    pushNotification(
      db,
      user.id,
      'approval',
      'Data deletion request logged',
      'Your DPDP deletion request has been queued and will be processed after any active escrow holds settle.',
      '/profile'
    );
    saveDb();
    return { queued: true };
  },

  getListingById(listingId: string, viewerUserId?: string | null) {
    const db = loadDb();
    const listing = db.listings.find((l) => l.id === listingId);
    if (!listing) return { status: 'not_found' as const };
    const viewer = viewerUserId ? db.users.find((u) => u.id === viewerUserId) ?? null : null;
    if (!canUserSeeListing(listing, viewer)) {
      return { status: 'restricted' as const };
    }
    return { status: 'ok' as const, listing };
  },

  createListing(
    hostId: string,
    payload: {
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
    }
  ) {
    const db = loadDb();
    const host = db.users.find((u) => u.id === hostId);
    if (!host) throw new Error('Host account not found');
    if (!host.verified) throw new Error('Complete identity verification (KYC) before creating a listing.');

    // FR-10: min nights must come from configured min_nights_options
    if (!db.config.min_nights_options.includes(payload.minNights)) {
      throw new Error(`Minimum nights must be one of: ${db.config.min_nights_options.join(', ')}`);
    }

    // FR-11: Live capture only (room, washroom, entrance, pan_clip); gallery uploads blocked
    const requiredKinds = ['room', 'washroom', 'entrance', 'pan_clip'] as const;
    for (const k of requiredKinds) {
      const item = payload.media.find((m) => m.kind === k);
      if (!item || item.capturedLive !== true || !item.captureTime || !item.locationCheck?.verified) {
        throw new Error(`Live-captured media with timestamp & location check is required for: ${k}. Gallery uploads are blocked.`);
      }
    }

    // FR-12: Host occupant audience rule check
    if (payload.hostIsOccupant && payload.audienceRule !== 'unrestricted') {
      const allowed =
        (host.verifiedAttribute === 'female' && payload.audienceRule === 'women_only') ||
        (host.verifiedAttribute === 'male' && payload.audienceRule === 'men_only');
      if (!allowed) {
        throw new Error(
          'When you are also an occupant, you may only select an audience rule that matches your own verified identity attribute (or Unrestricted).'
        );
      }
    }

    if (!host.roles.includes('host')) host.roles.push('host');

    const amenitiesSet = new Set(payload.amenities);
    if (payload.linenProvided) amenitiesSet.add('Linen Provided');
    else amenitiesSet.delete('Linen Provided');

    const status: ListingStatus = payload.requiresApprover ? 'pending_approver' : 'pending_admin';
    const approverId = payload.requiresApprover ? payload.approverId || 'u-approver' : null;

    const listing: NestListing = {
      id: uid('lst'),
      hostId: host.id,
      hostName: host.name,
      type: payload.type,
      area: payload.area,
      title: payload.title.trim(),
      description: payload.description.trim(),
      pricePerNight: Math.round(payload.pricePerNight),
      minNights: payload.minNights,
      audienceRule: payload.audienceRule,
      hostIsOccupant: payload.hostIsOccupant,
      amenities: Array.from(amenitiesSet),
      linenProvided: payload.linenProvided,
      media: payload.media,
      requiresApprover: payload.requiresApprover,
      approverId,
      approverApproved: !payload.requiresApprover,
      cooccupantId: payload.cooccupantId || null,
      status,
      rating: 0,
      reviewCount: 0,
      hostTrustScore: host.trustScore,
      hostCompletedStays: host.completedStays,
      linenReadyForNextStay: true,
      checkInInstructions: payload.checkInInstructions.trim() || 'Present booking pass at main gate.',
      houseRules: payload.houseRules?.length ? payload.houseRules : ['Live selfie check-in required'],
      createdAt: new Date().toISOString(),
    };

    db.listings.unshift(listing);

    if (approverId) {
      pushNotification(
        db,
        approverId,
        'approval',
        'New listing needs property approval',
        `${host.name} listed "${listing.title}" in ${listing.area}.`,
        '/approver'
      );
    } else {
      pushNotification(
        db,
        'u-admin',
        'approval',
        'New listing ready for admin review',
        `${host.name} submitted "${listing.title}" with live-captured media.`,
        '/admin'
      );
    }

    saveDb();
    return listing;
  },

  updateListing(
    hostId: string,
    listingId: string,
    payload: {
      title?: string;
      pricePerNight?: number;
      minNights?: number;
      status?: 'active' | 'paused' | 'removed';
      linenProvided?: boolean;
      checkInInstructions?: string;
    }
  ) {
    const db = loadDb();
    const listing = db.listings.find((l) => l.id === listingId);
    if (!listing) throw new Error('Listing not found');
    if (listing.hostId !== hostId) throw new Error('Only the host can modify this listing.');

    const activeBookings = db.bookings.filter(
      (b) => b.listingId === listingId && ['confirmed', 'paid', 'checked_in'].includes(b.state)
    );

    // FR-15: Active bookings are never affected silently
    let warning: string | null = null;
    if (payload.status === 'removed' && activeBookings.length > 0) {
      throw new Error(
        `Cannot remove listing while ${activeBookings.length} active booking(s) exist. Pause it instead; active stays remain honoured.`
      );
    }
    if (activeBookings.length > 0 && (payload.status === 'paused' || payload.pricePerNight !== undefined)) {
      warning = `${activeBookings.length} active booking(s) remain locked at their original agreed price and dates.`;
      for (const b of activeBookings) {
        pushNotification(
          db,
          b.guestId,
          'approval',
          'Listing updated — your booking is unaffected',
          `Your confirmed stay at ${listing.title} remains locked at ₹${b.offerPricePerNight}/night.`,
          `/bookings/${b.id}`
        );
      }
    }

    if (payload.title) listing.title = payload.title.trim();
    if (payload.pricePerNight && payload.pricePerNight > 0) {
      listing.pricePerNight = Math.round(payload.pricePerNight);
    }
    if (payload.minNights && db.config.min_nights_options.includes(payload.minNights)) {
      listing.minNights = payload.minNights;
    }
    if (payload.status) {
      if (payload.status === 'active' && !listing.approverApproved) {
        throw new Error('Listing cannot go active until property approver approves it.');
      }
      listing.status = payload.status;
    }
    if (payload.linenProvided !== undefined) {
      listing.linenProvided = payload.linenProvided;
      if (payload.linenProvided && !listing.amenities.includes('Linen Provided')) {
        listing.amenities.push('Linen Provided');
      } else if (!payload.linenProvided) {
        listing.amenities = listing.amenities.filter((a) => a !== 'Linen Provided');
      }
    }
    if (payload.checkInInstructions) listing.checkInInstructions = payload.checkInInstructions.trim();

    saveDb();
    return { listing, warning };
  },

  approverDecision(approverId: string, listingId: string, approve: boolean) {
    const db = loadDb();
    const listing = db.listings.find((l) => l.id === listingId);
    if (!listing) throw new Error('Listing not found');
    if (listing.approverId !== approverId) throw new Error('Not assigned as property approver for this listing.');

    if (approve) {
      listing.approverApproved = true;
      listing.status = 'pending_admin';
      pushNotification(
        db,
        listing.hostId,
        'approval',
        'Property approver signed off',
        `"${listing.title}" was approved by the property approver and sent for final admin review.`,
        '/host'
      );
      pushNotification(
        db,
        'u-admin',
        'approval',
        'Listing ready for admin review',
        `"${listing.title}" passed property approval and is ready for review.`,
        '/admin'
      );
    } else {
      listing.approverApproved = false;
      listing.status = 'rejected';
      pushNotification(
        db,
        listing.hostId,
        'approval',
        'Listing declined by property approver',
        `"${listing.title}" was not approved by the property approver.`,
        '/host'
      );
    }
    saveDb();
    return listing;
  },

  toggleSaved(userId: string, listingId: string, forceSave?: boolean) {
    const db = loadDb();
    const user = db.users.find((u) => u.id === userId) ?? null;
    const listing = db.listings.find((l) => l.id === listingId);
    if (!listing || !canUserSeeListing(listing, user)) {
      throw new Error('Listing is unavailable for your account.');
    }

    const idx = db.savedItems.findIndex((s) => s.userId === userId && s.listingId === listingId);
    if (idx >= 0) {
      if (forceSave) return { saved: true };
      db.savedItems.splice(idx, 1);
      saveDb();
      return { saved: false };
    }
    db.savedItems.unshift({ userId, listingId, createdAt: new Date().toISOString() });
    saveDb();
    return { saved: true };
  },

  createOffer(
    guestId: string,
    payload: {
      listingId: string;
      checkInDate: string;
      nights: number;
      offerPricePerNight: number;
      includeProtection: boolean;
      note?: string;
    }
  ) {
    if (!checkRateLimit(`offer:${guestId}`, 10, 60_000)) {
      throw new Error('Rate limit exceeded on offers. Please wait a moment.');
    }
    const db = loadDb();
    const guest = db.users.find((u) => u.id === guestId);
    if (!guest) throw new Error('Please sign in to send an offer.');
    if (!guest.verified) throw new Error('Complete KYC verification before booking a stay.');
    if (guest.suspended) throw new Error('Account is suspended.');

    const listing = db.listings.find((l) => l.id === payload.listingId);
    if (!listing || listing.status !== 'active') throw new Error('Listing is not currently bookable.');
    if (!canUserSeeListing(listing, guest)) {
      throw new Error('This listing’s audience rule does not include your verified profile.');
    }

    if (payload.nights < listing.minNights) {
      throw new Error(`Minimum stay for this listing is ${listing.minNights} night(s).`);
    }

    // FR-30: Offer within configured band around listed price
    const minOffer = Math.round((listing.pricePerNight * db.config.offer_band_min_pct) / 100);
    const maxOffer = Math.round((listing.pricePerNight * db.config.offer_band_max_pct) / 100);
    const offer = Math.round(payload.offerPricePerNight);
    if (offer < minOffer || offer > maxOffer) {
      throw new Error(`Offer must be between ₹${minOffer} and ₹${maxOffer} (${db.config.offer_band_min_pct}%–${db.config.offer_band_max_pct}% of ₹${listing.pricePerNight}).`);
    }

    // FR-32: Availability check prevents double booking
    const conflict = db.bookings.find(
      (b) =>
        b.listingId === listing.id &&
        ['confirmed', 'paid', 'checked_in'].includes(b.state) &&
        datesOverlap(b.checkInDate, b.nights, payload.checkInDate, payload.nights)
    );
    if (conflict) {
      throw new Error('Selected dates are already booked for this unit. Please choose different dates.');
    }

    // FR-52: Linen readiness check for same-day bookings
    const todayStr = new Date().toISOString().slice(0, 10);
    if (payload.checkInDate === todayStr && listing.linenProvided && !listing.linenReadyForNextStay) {
      throw new Error('Linen turnaround for today is still pending confirmation by the on-site verifier.');
    }

    const priceLines = computePriceLines(offer, payload.nights, payload.includeProtection, db.config);
    const payoutLines = computePayoutLines(
      priceLines.staySubtotal,
      listing.hostId,
      listing.hostName,
      listing.approverId,
      listing.cooccupantId,
      db.config,
      'held'
    );

    const booking: NestBooking = {
      id: uid('bk'),
      listingId: listing.id,
      listingTitle: listing.title,
      listingArea: listing.area,
      listingType: listing.type,
      guestId: guest.id,
      guestName: guest.name,
      guestRating: guest.guestRating,
      guestCompletedStays: guest.completedStays,
      guestOnTimeStreak: guest.onTimeStreak,
      hostId: listing.hostId,
      hostName: listing.hostName,
      approverId: listing.approverId,
      cooccupantId: listing.cooccupantId,
      checkInDate: payload.checkInDate,
      nights: payload.nights,
      listPricePerNight: listing.pricePerNight,
      offerPricePerNight: offer,
      counterRoundsUsed: 0,
      offerHistory: [
        {
          by: 'guest',
          userId: guest.id,
          amount: offer,
          note: payload.note?.trim() || undefined,
          at: new Date().toISOString(),
        },
      ],
      includeProtection: payload.includeProtection,
      priceLines,
      payoutLines,
      state: 'requested',
      paidAt: null,
      checkedInAt: null,
      holdEndAt: null,
      checkInSelfieUrl: null,
      checkInUnitPhotoUrl: null,
      verifierCheckedOutAt: null,
      hostCheckedOutAt: null,
      linenCollectedForWash: false,
      isOverstay: false,
      mismatchReport: null,
      cancellationRefundAmount: null,
      invoiceNumber: `INV-NEST-${Math.floor(1000 + Math.random() * 9000)}`,
      checkInInstructions: listing.checkInInstructions,
      createdAt: new Date().toISOString(),
    };

    db.bookings.unshift(booking);
    pushNotification(
      db,
      listing.hostId,
      'offer',
      `New offer ₹${offer}/night from ${guest.name}`,
      `${guest.name} (${guest.guestRating || 'New'}★ · ${guest.completedStays} stays · ${guest.onTimeStreak} streak) requested ${payload.nights} night(s) at ${listing.title}.`,
      '/host',
      'push'
    );
    saveDb();
    return booking;
  },

  respondToOffer(
    actorId: string,
    bookingId: string,
    action: 'accept' | 'counter' | 'decline',
    counterAmount?: number,
    note?: string
  ) {
    const db = loadDb();
    const booking = db.bookings.find((b) => b.id === bookingId);
    if (!booking) throw new Error('Booking not found');

    const isHost = booking.hostId === actorId;
    const isGuest = booking.guestId === actorId;
    if (!isHost && !isGuest) throw new Error('Unauthorized to respond to this offer.');

    if (action === 'decline') {
      booking.state = 'declined';
      const other = isHost ? booking.guestId : booking.hostId;
      pushNotification(
        db,
        other,
        'offer',
        'Offer declined',
        `Offer for ${booking.listingTitle} was declined.`,
        `/bookings/${booking.id}`
      );
      saveDb();
      return booking;
    }

    if (action === 'accept') {
      // Double-check availability before confirming
      const conflict = db.bookings.find(
        (b) =>
          b.id !== booking.id &&
          b.listingId === booking.listingId &&
          ['confirmed', 'paid', 'checked_in'].includes(b.state) &&
          datesOverlap(b.checkInDate, b.nights, booking.checkInDate, booking.nights)
      );
      if (conflict) {
        throw new Error('Dates are no longer available because another stay was confirmed.');
      }

      booking.state = 'confirmed';
      pushNotification(
        db,
        booking.guestId,
        'offer',
        'Offer accepted — ready to pay',
        `${booking.listingTitle} is confirmed at ₹${booking.offerPricePerNight}/night. Complete online payment to hold your stay.`,
        `/bookings/${booking.id}`,
        'whatsapp_sms'
      );
      saveDb();
      return booking;
    }

    // Counter-offer (FR-31)
    if (booking.counterRoundsUsed >= db.config.max_counter_rounds) {
      throw new Error(`Maximum counter rounds (${db.config.max_counter_rounds}) reached. Accept or decline.`);
    }
    const minOffer = Math.round((booking.listPricePerNight * db.config.offer_band_min_pct) / 100);
    const maxOffer = Math.round((booking.listPricePerNight * db.config.offer_band_max_pct) / 100);
    const nextAmt = Math.round(counterAmount ?? booking.listPricePerNight);
    if (nextAmt < minOffer || nextAmt > maxOffer) {
      throw new Error(`Counter-offer must stay within ₹${minOffer}–₹${maxOffer}.`);
    }

    booking.counterRoundsUsed += 1;
    booking.offerPricePerNight = nextAmt;
    booking.state = 'countered';
    booking.priceLines = computePriceLines(nextAmt, booking.nights, booking.includeProtection, db.config);
    booking.payoutLines = computePayoutLines(
      booking.priceLines.staySubtotal,
      booking.hostId,
      booking.hostName,
      booking.approverId,
      booking.cooccupantId,
      db.config,
      'held'
    );
    booking.offerHistory.push({
      by: isHost ? 'host' : 'guest',
      userId: actorId,
      amount: nextAmt,
      note: note?.trim() || undefined,
      at: new Date().toISOString(),
    });

    const recipient = isHost ? booking.guestId : booking.hostId;
    pushNotification(
      db,
      recipient,
      'counter',
      `Counter-offer: ₹${nextAmt}/night`,
      `${isHost ? booking.hostName : booking.guestName} countered at ₹${nextAmt}/night for ${booking.listingTitle}.`,
      `/bookings/${booking.id}`,
      'push'
    );
    saveDb();
    return booking;
  },

  payBooking(guestId: string, bookingId: string) {
    const db = loadDb();
    const booking = db.bookings.find((b) => b.id === bookingId);
    if (!booking) throw new Error('Booking not found');
    if (booking.guestId !== guestId) throw new Error('Only the guest can pay for this booking.');
    if (booking.state !== 'confirmed') throw new Error('Booking must be confirmed before payment.');

    // FR-40: Funds are held and NEVER released at payment
    booking.state = 'paid';
    booking.paidAt = new Date().toISOString();
    booking.payoutLines = booking.payoutLines.map((p) => ({ ...p, state: 'held' }));

    pushNotification(
      db,
      booking.hostId,
      'payment',
      `Payment held in escrow (₹${booking.priceLines.grandTotal})`,
      `${booking.guestName} paid for ${booking.listingTitle}. Payout releases ${db.config.payout_hold_hours}h after live check-in.`,
      `/bookings/${booking.id}`,
      'whatsapp_sms'
    );
    pushNotification(
      db,
      booking.guestId,
      'payment',
      'Booking paid & confirmed!',
      `Invoice ${booking.invoiceNumber} generated. Funds are protected in escrow until ${db.config.payout_hold_hours}h after check-in.`,
      `/bookings/${booking.id}`
    );
    saveDb();
    return booking;
  },

  checkIn(guestId: string, bookingId: string, selfieUrl: string, unitPhotoUrl: string) {
    const db = loadDb();
    const booking = db.bookings.find((b) => b.id === bookingId);
    if (!booking) throw new Error('Booking not found');
    if (booking.guestId !== guestId) throw new Error('Only the guest can check in.');
    if (booking.state !== 'paid') throw new Error('Booking must be paid before check-in.');
    if (!selfieUrl || !unitPhotoUrl) {
      throw new Error('Both a live selfie and a live photo of the unit are required for check-in (FR-50).');
    }

    const now = new Date();
    const holdEnd = new Date(now.getTime() + db.config.payout_hold_hours * 3600_000);
    booking.state = 'checked_in';
    booking.checkedInAt = now.toISOString();
    booking.holdEndAt = holdEnd.toISOString();
    booking.checkInSelfieUrl = selfieUrl;
    booking.checkInUnitPhotoUrl = unitPhotoUrl;

    // Mark linen as in-use until verifier collects for wash at check-out (FR-52)
    const listing = db.listings.find((l) => l.id === booking.listingId);
    if (listing && listing.linenProvided) {
      listing.linenReadyForNextStay = false;
    }

    pushNotification(
      db,
      booking.hostId,
      'checkin',
      `${booking.guestName} checked in with live selfie`,
      `Hold window (${db.config.payout_hold_hours}h) started for ${booking.listingTitle}.`,
      `/bookings/${booking.id}`,
      'push'
    );
    saveDb();
    return booking;
  },

  reportMismatch(guestId: string, bookingId: string, reason: string, details: string, photoUrl?: string | null) {
    const db = loadDb();
    const booking = db.bookings.find((b) => b.id === bookingId);
    if (!booking) throw new Error('Booking not found');
    if (booking.guestId !== guestId) throw new Error('Only the guest can report a mismatch.');
    if (booking.state !== 'checked_in' || !booking.holdEndAt) {
      throw new Error('Mismatch reports can only be filed after check-in inside the hold window.');
    }
    if (Date.now() > new Date(booking.holdEndAt).getTime()) {
      throw new Error('The post-check-in hold window has already closed.');
    }

    // FR-42: Stop payout immediately and start refund review
    booking.mismatchReport = {
      id: uid('disp'),
      reason: reason.trim(),
      details: details.trim(),
      photoUrl: photoUrl || null,
      createdAt: new Date().toISOString(),
      status: 'open',
    };
    booking.payoutLines = booking.payoutLines.map((p) => ({ ...p, state: 'frozen' }));

    pushNotification(
      db,
      'u-admin',
      'dispute',
      `Urgent mismatch report on ${booking.id}`,
      `${booking.guestName} reported "${reason}" inside the hold window. Payout frozen.`,
      '/admin',
      'push'
    );
    pushNotification(
      db,
      booking.hostId,
      'dispute',
      `Payout paused — mismatch reported`,
      `${booking.guestName} reported a mismatch on ${booking.listingTitle}. Admin review started.`,
      `/bookings/${booking.id}`
    );
    saveDb();
    return booking;
  },

  cancelBooking(guestId: string, bookingId: string) {
    const db = loadDb();
    const booking = db.bookings.find((b) => b.id === bookingId);
    if (!booking) throw new Error('Booking not found');
    if (booking.guestId !== guestId) throw new Error('Only the guest can cancel this booking.');
    if (!['requested', 'countered', 'confirmed', 'paid'].includes(booking.state)) {
      throw new Error('Cannot cancel after check-in.');
    }

    // FR-44: Configurable refund policy
    let refundAmount = 0;
    if (booking.state === 'paid') {
      const hoursUntilCheckIn =
        (new Date(`${booking.checkInDate}T12:00:00Z`).getTime() - Date.now()) / 3600_000;
      const sortedRules = [...db.config.refund_policy].sort(
        (a, b) => b.hoursBeforeCheckIn - a.hoursBeforeCheckIn
      );
      const matched =
        sortedRules.find((r) => hoursUntilCheckIn >= r.hoursBeforeCheckIn) ??
        sortedRules[sortedRules.length - 1];
      refundAmount = Math.round((booking.priceLines.grandTotal * (matched?.refundPct ?? 0)) / 100);
      booking.payoutLines = booking.payoutLines.map((p) => ({ ...p, state: 'refunded' }));
    }

    booking.state = refundAmount > 0 ? 'refunded' : 'cancelled';
    booking.cancellationRefundAmount = refundAmount;

    pushNotification(
      db,
      booking.hostId,
      'payment',
      'Booking cancelled by guest',
      `${booking.guestName} cancelled ${booking.listingTitle}. Policy refund: ₹${refundAmount}.`,
      `/bookings/${booking.id}`
    );
    saveDb();
    return booking;
  },

  confirmCheckout(
    actorId: string,
    bookingId: string,
    role: 'verifier' | 'host',
    options?: { linenCollectedForWash?: boolean; isOverstay?: boolean }
  ) {
    const db = loadDb();
    const booking = db.bookings.find((b) => b.id === bookingId);
    if (!booking) throw new Error('Booking not found');
    if (booking.state !== 'checked_in') throw new Error('Guest must be checked in first.');

    const actor = db.users.find((u) => u.id === actorId);
    if (!actor) throw new Error('User not found');

    if (role === 'verifier') {
      if (!actor.roles.includes('verifier') && !actor.roles.includes('admin')) {
        throw new Error('On-site verifier role required.');
      }
      booking.verifierCheckedOutAt = new Date().toISOString();
      if (options?.linenCollectedForWash) {
        booking.linenCollectedForWash = true;
        const listing = db.listings.find((l) => l.id === booking.listingId);
        if (listing) listing.linenReadyForNextStay = true;
      }
      if (options?.isOverstay) {
        booking.isOverstay = true;
      }
    } else {
      if (booking.hostId !== actorId) throw new Error('Only the host can confirm host check-out.');
      booking.hostCheckedOutAt = new Date().toISOString();
      if (options?.isOverstay) booking.isOverstay = true;
    }

    // Complete stay once BOTH verifier and host confirm separately (FR-51)
    if (booking.verifierCheckedOutAt && booking.hostCheckedOutAt) {
      booking.state = 'completed';
      const guest = db.users.find((u) => u.id === booking.guestId);
      if (guest) {
        guest.completedStays += 1;
        // FR-53: Late checkout marks stay as overstay and resets on-time streak
        if (booking.isOverstay && db.config.streak_reset_rule !== 'manual_review') {
          guest.onTimeStreak = 0;
        } else {
          guest.onTimeStreak += 1;
        }
        recalculateUserTrustAndRewards(db, guest);
      }

      // Release payout if hold window has elapsed AND no open mismatch report
      const holdElapsed =
        booking.holdEndAt && Date.now() >= new Date(booking.holdEndAt).getTime();
      const hasOpenMismatch = booking.mismatchReport?.status === 'open';
      if (holdElapsed && !hasOpenMismatch) {
        booking.payoutLines = booking.payoutLines.map((p) => ({ ...p, state: 'released' }));
      }

      pushNotification(
        db,
        booking.guestId,
        'checkout',
        booking.isOverstay ? 'Check-out completed (Overstay recorded)' : 'Stay completed — leave a review!',
        booking.isOverstay
          ? 'Late check-out reset your on-time streak. You can still rate your stay.'
          : `Both verifier & host confirmed your check-out from ${booking.listingTitle}. Rate your stay now!`,
        `/bookings/${booking.id}`,
        'whatsapp_sms'
      );
    }

    saveDb();
    return booking;
  },

  releasePayout(actorId: string, bookingId: string) {
    const db = loadDb();
    const actor = db.users.find((u) => u.id === actorId);
    if (!actor || !actor.roles.includes('admin')) {
      throw new Error('Admin access required to trigger payout release.');
    }
    const booking = db.bookings.find((b) => b.id === bookingId);
    if (!booking) throw new Error('Booking not found');

    // Acceptance Criterion: A payout NEVER releases before hold window ends or while a mismatch report is open!
    if (!booking.holdEndAt || Date.now() < new Date(booking.holdEndAt).getTime()) {
      throw new Error(
        `Payout cannot release before the ${db.config.payout_hold_hours}-hour hold window ends (${booking.holdEndAt ?? 'not checked in'}).`
      );
    }
    if (booking.mismatchReport?.status === 'open') {
      throw new Error('Payout cannot release while a mismatch report is open.');
    }

    booking.payoutLines = booking.payoutLines.map((p) => ({ ...p, state: 'released' }));
    pushAudit(db, actor, 'RELEASE_PAYOUT', booking.id, `Released split payout for ${booking.listingTitle}.`);
    pushNotification(
      db,
      booking.hostId,
      'payment',
      'Payout released!',
      `Your payout share for ${booking.listingTitle} (${booking.id}) has been released.`,
      '/host'
    );
    saveDb();
    return booking;
  },

  createReview(
    authorId: string,
    payload: {
      bookingId: string;
      stars: number;
      subRatings?: ReviewSubRatings;
      tags: string[];
      text: string;
    }
  ) {
    if (!checkRateLimit(`review:${authorId}`, 8, 60_000)) {
      throw new Error('Rate limit reached for reviews.');
    }
    const db = loadDb();
    const booking = db.bookings.find((b) => b.id === payload.bookingId);
    if (!booking) throw new Error('Booking not found');

    // FR-60 & Acceptance Criterion: Only a completed stay can be reviewed
    if (booking.state !== 'completed') {
      throw new Error('Only a completed stay can be reviewed.');
    }

    const isGuest = booking.guestId === authorId;
    const isHost = booking.hostId === authorId;
    if (!isGuest && !isHost) throw new Error('Only the guest or host of this stay can review it.');

    const direction = isGuest ? 'guest_to_host' : 'host_to_guest';
    const existing = db.reviews.find((r) => r.bookingId === booking.id && r.direction === direction);
    if (existing) throw new Error('You have already reviewed this stay.');

    const author = db.users.find((u) => u.id === authorId)!;
    const review: NestReview = {
      id: uid('rev'),
      bookingId: booking.id,
      listingId: booking.listingId,
      authorId: author.id,
      authorName: author.name,
      targetUserId: isGuest ? booking.hostId : booking.guestId,
      direction,
      stars: Math.min(5, Math.max(1, Math.round(payload.stars))),
      subRatings: isGuest ? payload.subRatings : undefined,
      tags: payload.tags,
      text: payload.text.trim(),
      createdAt: new Date().toISOString(),
    };
    db.reviews.unshift(review);

    if (direction === 'guest_to_host') {
      const listing = db.listings.find((l) => l.id === booking.listingId);
      if (listing) {
        const listingRevs = db.reviews.filter(
          (r) => r.listingId === listing.id && r.direction === 'guest_to_host'
        );
        const avg = listingRevs.reduce((s, r) => s + r.stars, 0) / listingRevs.length;
        listing.rating = Number(avg.toFixed(1));
        listing.reviewCount += 1;
      }
    } else {
      const guest = db.users.find((u) => u.id === booking.guestId);
      if (guest) {
        const totalScore = guest.guestRating * guest.guestReviewCount + review.stars;
        guest.guestReviewCount += 1;
        guest.guestRating = Number((totalScore / guest.guestReviewCount).toFixed(1));
        recalculateUserTrustAndRewards(db, guest);
      }
    }

    saveDb();
    return review;
  },

  replyToReview(hostId: string, reviewId: string, text: string) {
    const db = loadDb();
    const review = db.reviews.find((r) => r.id === reviewId);
    if (!review) throw new Error('Review not found');
    const listing = db.listings.find((l) => l.id === review.listingId);
    if (!listing || listing.hostId !== hostId) throw new Error('Only the listing host can reply.');
    // FR-62: Host can reply ONCE to each review
    if (review.reply) throw new Error('Host has already replied to this review (one reply allowed).');

    review.reply = {
      text: text.trim(),
      repliedAt: new Date().toISOString(),
      repliedBy: hostId,
    };
    saveDb();
    return review;
  },

  markNotificationsRead(userId: string) {
    const db = loadDb();
    db.notifications.forEach((n) => {
      if (n.userId === userId) n.read = true;
    });
    saveDb();
    return { ok: true };
  },

  // ── ADMIN ACTIONS (ALL LOGGED IN AUDIT LOG PER FR-94) ──

  adminReviewListing(adminId: string, listingId: string, approve: boolean, note?: string) {
    const db = loadDb();
    const admin = db.users.find((u) => u.id === adminId && u.roles.includes('admin'));
    if (!admin) throw new Error('Admin access required.');

    const listing = db.listings.find((l) => l.id === listingId);
    if (!listing) throw new Error('Listing not found');

    listing.status = approve ? 'active' : 'rejected';
    pushAudit(
      db,
      admin,
      approve ? 'APPROVE_LISTING' : 'REJECT_LISTING',
      listing.id,
      note || (approve ? `Approved "${listing.title}" to go live.` : `Rejected "${listing.title}".`)
    );
    pushNotification(
      db,
      listing.hostId,
      'approval',
      approve ? 'Your listing is now LIVE!' : 'Listing review update',
      approve
        ? `"${listing.title}" passed admin review and is visible to eligible guests.`
        : `"${listing.title}" was rejected: ${note || 'Please re-capture live media.'}`,
      '/host'
    );
    saveDb();
    return listing;
  },

  adminResolveDispute(
    adminId: string,
    bookingId: string,
    resolution: 'full_refund' | 'partial_refund' | 'dismiss',
    partialAmount?: number,
    note?: string
  ) {
    const db = loadDb();
    const admin = db.users.find((u) => u.id === adminId && u.roles.includes('admin'));
    if (!admin) throw new Error('Admin access required.');

    const booking = db.bookings.find((b) => b.id === bookingId);
    if (!booking || !booking.mismatchReport) throw new Error('Open dispute not found.');

    let refundAmount = 0;
    if (resolution === 'full_refund') {
      refundAmount = booking.priceLines.grandTotal;
      booking.mismatchReport.status = 'resolved_refund';
      booking.state = 'refunded';
      booking.payoutLines = booking.payoutLines.map((p) => ({ ...p, state: 'refunded' }));
    } else if (resolution === 'partial_refund') {
      refundAmount = Math.min(
        booking.priceLines.grandTotal,
        Math.max(1, Math.round(partialAmount ?? booking.priceLines.grandTotal * 0.5))
      );
      booking.mismatchReport.status = 'resolved_partial_refund';
      booking.state = 'refunded';
      booking.payoutLines = booking.payoutLines.map((p) => ({ ...p, state: 'held' }));
    } else {
      booking.mismatchReport.status = 'dismissed';
      booking.payoutLines = booking.payoutLines.map((p) => ({ ...p, state: 'held' }));
    }

    booking.mismatchReport.refundAmount = refundAmount;
    booking.mismatchReport.resolutionNote = note || resolution;
    booking.mismatchReport.resolvedAt = new Date().toISOString();
    booking.mismatchReport.resolvedBy = admin.name;

    pushAudit(
      db,
      admin,
      'RESOLVE_DISPUTE',
      booking.id,
      `${resolution} (refund ₹${refundAmount}) — ${note || 'Reviewed live check-in evidence.'}`
    );

    pushNotification(
      db,
      booking.guestId,
      'dispute',
      'Dispute resolved by admin',
      refundAmount > 0
        ? `Refund of ₹${refundAmount} issued for ${booking.listingTitle}.`
        : `Dispute on ${booking.listingTitle} was reviewed and closed.`,
      `/bookings/${booking.id}`,
      'whatsapp_sms'
    );
    saveDb();
    return booking;
  },

  adminToggleSuspendUser(adminId: string, targetUserId: string) {
    const db = loadDb();
    const admin = db.users.find((u) => u.id === adminId && u.roles.includes('admin'));
    if (!admin) throw new Error('Admin access required.');
    const target = db.users.find((u) => u.id === targetUserId);
    if (!target) throw new Error('User not found');
    if (target.id === admin.id) throw new Error('Cannot suspend your own admin account.');

    target.suspended = !target.suspended;
    pushAudit(
      db,
      admin,
      target.suspended ? 'SUSPEND_ACCOUNT' : 'UNSUSPEND_ACCOUNT',
      target.id,
      `${target.suspended ? 'Suspended' : 'Reinstated'} ${target.name} (${target.phone}).`
    );
    saveDb();
    return target;
  },

  adminUpdateConfig(adminId: string, patch: Partial<NestConfig>) {
    const db = loadDb();
    const admin = db.users.find((u) => u.id === adminId && u.roles.includes('admin'));
    if (!admin) throw new Error('Admin access required.');

    const changedKeys: string[] = [];
    const mutable = db.config as unknown as Record<string, unknown>;
    for (const [k, v] of Object.entries(patch)) {
      if (k === 'changedBy' || k === 'changedAt' || v === undefined) continue;
      if (JSON.stringify(mutable[k]) !== JSON.stringify(v)) {
        mutable[k] = v;
        changedKeys.push(k);
      }
    }

    db.config.changedBy = admin.name;
    db.config.changedAt = new Date().toISOString();

    pushAudit(
      db,
      admin,
      'UPDATE_CONFIG',
      changedKeys.join(', ') || 'config',
      `Updated business rules without code release: ${changedKeys.join(', ')}`
    );
    saveDb();
    return db.config;
  },

  exportLedgerCsv(adminId: string): string {
    const db = loadDb();
    const admin = db.users.find((u) => u.id === adminId && u.roles.includes('admin'));
    if (!admin) throw new Error('Admin access required.');

    pushAudit(db, admin, 'EXPORT_LEDGER', 'bookings_payouts.csv', `Exported ${db.bookings.length} booking records.`);
    saveDb();

    const header = [
      'Booking ID',
      'Invoice',
      'Listing',
      'Area',
      'Guest',
      'Host',
      'Check-In',
      'Nights',
      'State',
      'Grand Total (INR)',
      'Host Payout (INR)',
      'Approver Payout (INR)',
      'Co-occupant Payout (INR)',
      'Platform Fee (INR)',
      'Payout Status',
    ].join(',');

    const rows = db.bookings.map((b) => {
      const hostLine = b.payoutLines.find((p) => p.party === 'host');
      const appLine = b.payoutLines.find((p) => p.party === 'approver');
      const coLine = b.payoutLines.find((p) => p.party === 'cooccupant');
      const platLine = b.payoutLines.find((p) => p.party === 'platform');
      return [
        b.id,
        b.invoiceNumber,
        `"${b.listingTitle.replace(/"/g, '""')}"`,
        b.listingArea,
        `"${b.guestName}"`,
        `"${b.hostName}"`,
        b.checkInDate,
        b.nights,
        b.state,
        b.priceLines.grandTotal,
        hostLine?.amount ?? 0,
        appLine?.amount ?? 0,
        coLine?.amount ?? 0,
        platLine?.amount ?? 0,
        hostLine?.state ?? 'held',
      ].join(',');
    });

    return [header, ...rows].join('\n');
  },
};
