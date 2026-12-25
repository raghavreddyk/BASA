/**
 * Centralized English strings (Section 6: "English first; text kept in language files for later translation").
 */
export const en = {
  brand: {
    name: 'BASA',
    codename: 'Project Nest',
    tagline: 'Verified short stays in Bengaluru, starting at one night.',
  },
  nav: {
    home: 'Home',
    discover: 'Discover',
    saved: 'Saved',
    trips: 'Trips',
    profile: 'Profile',
    search: 'Browse Stays',
    host: 'Host Portal',
    approver: 'Approver',
    verifier: 'Verifier',
    admin: 'Admin',
  },
  offline: {
    bannerTitle: 'You are currently offline',
    bannerBody: 'Showing your cached confirmed bookings and host check-in instructions. Live actions resume when back online.',
  },
  pwa: {
    installTitle: 'Install BASA on your home screen',
    installBody: 'Get faster check-in, offline access to confirmed bookings, and instant offer alerts.',
    installCta: 'Install App',
    updateAvailable: 'A newer version of BASA is ready.',
  },
  trust: {
    kycPrivacyNote: 'Verified via licensed DigiLocker/KYC provider. We store only a provider reference and the last 4 digits — never full ID numbers or ID images.',
    escrowHoldNote: 'Your payment is held safely and never released at payment. Funds release only after check-in and the hold window.',
    liveMediaNote: 'Live-captured in-app with timestamp and location verification. Gallery uploads are blocked.',
  },
} as const;
