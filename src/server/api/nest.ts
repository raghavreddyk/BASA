import { Router, type Request, type Response } from 'express';
import { nestStore } from '../nest-store';

export const nestRouter = Router();

function actorIdFrom(req: Request): string {
  const fromHeader = req.get('x-nest-user-id');
  const fromBody = typeof req.body?.actorId === 'string' ? req.body.actorId : '';
  const fromQuery = typeof req.query.viewerId === 'string' ? req.query.viewerId : '';
  return (fromHeader || fromBody || fromQuery || '').trim();
}

function handle(fn: (req: Request, res: Response) => unknown) {
  return (req: Request, res: Response) => {
    try {
      const result = fn(req, res);
      if (!res.headersSent) {
        res.json(result);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Request failed';
      res.status(400).json({ error: message });
    }
  };
}

// Snapshot (audience-filtered per viewer)
nestRouter.get(
  '/snapshot',
  handle((req) => {
    const viewerId = actorIdFrom(req) || null;
    return nestStore.getSnapshot(viewerId);
  })
);

// Funnel analytics events
nestRouter.post(
  '/funnel',
  handle((req) => {
    const event = req.body?.event;
    if (event === 'landing' || event === 'search' || event === 'view') {
      nestStore.trackFunnel(event);
    }
    return { ok: true };
  })
);

// Auth & KYC (FR-01 to FR-05)
nestRouter.post(
  '/auth/send-otp',
  handle((req) => nestStore.sendOtp(String(req.body?.phone ?? '')))
);

nestRouter.post(
  '/auth/verify-otp',
  handle((req) =>
    nestStore.verifyOtp(
      String(req.body?.phone ?? ''),
      String(req.body?.code ?? ''),
      req.body?.name,
      req.body?.deviceId,
      req.body?.role === 'admin' || req.body?.role === 'host' ? req.body.role : 'guest'
    )
  )
);

nestRouter.post(
  '/auth/kyc',
  handle((req) => nestStore.completeKyc(actorIdFrom(req), req.body))
);

nestRouter.patch(
  '/profile',
  handle((req) => nestStore.updateProfile(actorIdFrom(req), req.body))
);

nestRouter.post(
  '/profile/delete-request',
  handle((req) => nestStore.requestDataDeletion(actorIdFrom(req)))
);

// Listings (FR-10 to FR-15, FR-23)
nestRouter.get(
  '/listings/:id',
  handle((req, res) => {
    const result = nestStore.getListingById(String(req.params.id), actorIdFrom(req) || null);
    if (result.status === 'not_found') {
      res.status(404).json({ error: 'Listing not found', code: 'NOT_FOUND' });
      return;
    }
    if (result.status === 'restricted') {
      res.status(403).json({
        error: 'This listing’s audience rule does not include your current account or verification state.',
        code: 'AUDIENCE_RESTRICTED',
      });
      return;
    }
    return result.listing;
  })
);

nestRouter.post(
  '/listings',
  handle((req) => nestStore.createListing(actorIdFrom(req), req.body))
);

nestRouter.patch(
  '/listings/:id',
  handle((req) => nestStore.updateListing(actorIdFrom(req), String(req.params.id), req.body))
);

nestRouter.post(
  '/listings/:id/approver-decision',
  handle((req) =>
    nestStore.approverDecision(actorIdFrom(req), String(req.params.id), Boolean(req.body?.approve))
  )
);

// Saved items (FR-25)
nestRouter.post(
  '/saved/toggle',
  handle((req) =>
    nestStore.toggleSaved(
      actorIdFrom(req),
      String(req.body?.listingId ?? ''),
      req.body?.forceSave
    )
  )
);

// Bookings, Offers, Payments, Check-in/Check-out, Disputes (FR-30 to FR-53)
nestRouter.post(
  '/bookings/offer',
  handle((req) => nestStore.createOffer(actorIdFrom(req), req.body))
);

nestRouter.post(
  '/bookings/:id/respond',
  handle((req) =>
    nestStore.respondToOffer(
      actorIdFrom(req),
      String(req.params.id),
      req.body?.action,
      req.body?.counterAmount,
      req.body?.note
    )
  )
);

nestRouter.post(
  '/bookings/:id/pay',
  handle((req) => nestStore.payBooking(actorIdFrom(req), String(req.params.id)))
);

nestRouter.post(
  '/bookings/:id/checkin',
  handle((req) =>
    nestStore.checkIn(
      actorIdFrom(req),
      String(req.params.id),
      String(req.body?.selfieUrl ?? ''),
      String(req.body?.unitPhotoUrl ?? '')
    )
  )
);

nestRouter.post(
  '/bookings/:id/mismatch',
  handle((req) =>
    nestStore.reportMismatch(
      actorIdFrom(req),
      String(req.params.id),
      String(req.body?.reason ?? ''),
      String(req.body?.details ?? ''),
      req.body?.photoUrl ?? null
    )
  )
);

nestRouter.post(
  '/bookings/:id/cancel',
  handle((req) => nestStore.cancelBooking(actorIdFrom(req), String(req.params.id)))
);

nestRouter.post(
  '/bookings/:id/checkout',
  handle((req) =>
    nestStore.confirmCheckout(
      actorIdFrom(req),
      String(req.params.id),
      req.body?.role,
      {
        linenCollectedForWash: Boolean(req.body?.linenCollectedForWash),
        isOverstay: Boolean(req.body?.isOverstay),
      }
    )
  )
);

nestRouter.post(
  '/bookings/:id/release-payout',
  handle((req) => nestStore.releasePayout(actorIdFrom(req), String(req.params.id)))
);

// Reviews (FR-60 to FR-63 — deliberately NO delete endpoint!)
nestRouter.post(
  '/reviews',
  handle((req) => nestStore.createReview(actorIdFrom(req), req.body))
);

nestRouter.post(
  '/reviews/:id/reply',
  handle((req) =>
    nestStore.replyToReview(actorIdFrom(req), String(req.params.id), String(req.body?.text ?? ''))
  )
);

// Notifications (FR-80, FR-81)
nestRouter.post(
  '/notifications/read-all',
  handle((req) => nestStore.markNotificationsRead(actorIdFrom(req)))
);

// Admin console (FR-90 to FR-94)
nestRouter.post(
  '/admin/listings/:id/review',
  handle((req) =>
    nestStore.adminReviewListing(
      actorIdFrom(req),
      String(req.params.id),
      Boolean(req.body?.approve),
      req.body?.note
    )
  )
);

nestRouter.post(
  '/admin/disputes/:bookingId/resolve',
  handle((req) =>
    nestStore.adminResolveDispute(
      actorIdFrom(req),
      String(req.params.bookingId),
      req.body?.resolution,
      req.body?.partialAmount,
      req.body?.note
    )
  )
);

nestRouter.post(
  '/admin/users/:userId/toggle-suspend',
  handle((req) => nestStore.adminToggleSuspendUser(actorIdFrom(req), String(req.params.userId)))
);

nestRouter.patch(
  '/admin/config',
  handle((req) => nestStore.adminUpdateConfig(actorIdFrom(req), req.body))
);

nestRouter.get('/admin/ledger.csv', (req, res) => {
  try {
    const csv = nestStore.exportLedgerCsv(actorIdFrom(req));
    res.type('text/csv').set('Content-Disposition', 'attachment; filename="project-nest-ledger.csv"').send(csv);
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Export failed' });
  }
});
