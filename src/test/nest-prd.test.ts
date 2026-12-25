import { describe, expect, it } from 'vitest';
import { nestStore } from '../server/nest-store';
import { canUserSeeListing } from '../lib/nest-types';

describe('Project Nest PRD Acceptance Criteria', () => {
  it('enforces audience visibility strictly across snapshot and direct links (FR-23)', () => {
    const unverifiedSnap = nestStore.getSnapshot('u-guest-unverified');
    expect(unverifiedSnap.listings.every((l) => l.audienceRule === 'unrestricted')).toBe(true);

    // Direct link to women-only listing must be restricted for unverified & male guests
    expect(nestStore.getListingById('indiranagar-pg-women', 'u-guest-unverified').status).toBe('restricted');
    expect(nestStore.getListingById('indiranagar-pg-women', 'u-guest-m').status).toBe('restricted');
    expect(nestStore.getListingById('indiranagar-pg-women', 'u-guest-f').status).toBe('ok');

    // Direct link to men-only listing must be restricted for female & unverified guests
    expect(nestStore.getListingById('whitefield-pg-men', 'u-guest-f').status).toBe('restricted');
    expect(nestStore.getListingById('whitefield-pg-men', 'u-guest-m').status).toBe('ok');

    // Pure predicate check
    const adminSnap = nestStore.getSnapshot('u-admin');
    const womenListing = adminSnap.listings.find((l) => l.id === 'indiranagar-pg-women')!;
    const maleUser = adminSnap.users.find((u) => u.id === 'u-guest-m')!;
    expect(canUserSeeListing(womenListing, maleUser)).toBe(false);
  });

  it('blocks payout release before hold window ends or while mismatch report is open (FR-41, FR-42)', () => {
    // bk-1003 is checked_in with holdEndAt in the future
    expect(() => nestStore.releasePayout('u-admin', 'bk-1003')).toThrow(/hold window/i);
    // bk-1004 has an open mismatch report
    expect(() => nestStore.releasePayout('u-admin', 'bk-1004')).toThrow();
  });

  it('only allows reviews on completed stays and limits host replies to once (FR-60, FR-62)', () => {
    // bk-1002 is paid (not completed)
    expect(() =>
      nestStore.createReview('u-guest-f', {
        bookingId: 'bk-1002',
        stars: 5,
        tags: [],
        text: 'Trying to review before completion',
      })
    ).toThrow(/completed stay/i);

    // rev-1 already has a single host reply
    expect(() => nestStore.replyToReview('u-host', 'rev-1', 'Second reply attempt')).toThrow(
      /already replied/i
    );
  });

  it('records every admin config update in the audit log (FR-92, FR-94)', () => {
    const beforeCount = nestStore.getSnapshot('u-admin').auditLog.length;
    nestStore.adminUpdateConfig('u-admin', { guest_fee_amount: 55 });
    const afterSnap = nestStore.getSnapshot('u-admin');
    expect(afterSnap.config.guest_fee_amount).toBe(55);
    expect(afterSnap.auditLog.length).toBeGreaterThan(beforeCount);
    expect(afterSnap.auditLog[0].action).toBe('UPDATE_CONFIG');
    // Restore default 49
    nestStore.adminUpdateConfig('u-admin', { guest_fee_amount: 49 });
  });
});
