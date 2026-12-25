import { Helmet } from '@dr.pogodin/react-helmet';
import { Link } from 'react-router';
import { Briefcase, Calendar, MapPin, ShieldCheck, ArrowRight, WifiOff, KeyRound } from 'lucide-react';
import { useCurrentUser, useNestStore } from '@/lib/nest-store';
import { type BookingState } from '@/lib/nest-types';

export function bookingStateBadge(state: BookingState): string {
  switch (state) {
    case 'requested':
      return 'bg-info/15 text-info';
    case 'countered':
      return 'bg-warning/20 text-foreground';
    case 'confirmed':
      return 'bg-primary/15 text-primary';
    case 'paid':
      return 'bg-success/15 text-success';
    case 'checked_in':
      return 'bg-primary text-primary-foreground';
    case 'completed':
      return 'bg-foreground text-card';
    case 'declined':
    case 'cancelled':
      return 'bg-muted text-muted-foreground';
    case 'refunded':
      return 'bg-destructive/15 text-destructive';
  }
}

export default function TripsPage() {
  const user = useCurrentUser();
  const snapshot = useNestStore((s) => s.snapshot);
  const offline = useNestStore((s) => s.offline);

  if (!user) {
    return (
      <main className="max-w-xl mx-auto px-4 py-16 text-center">
        <Briefcase size={36} className="mx-auto text-primary mb-3" />
        <h1 className="text-2xl font-bold mb-2">Sign in to manage your trips</h1>
        <p className="text-sm text-muted-foreground mb-6">
          Track offers, pay securely into escrow, check in with a live selfie, and access offline check-in instructions.
        </p>
        <Link
          to="/auth"
          className="inline-flex items-center justify-center min-h-[48px] px-6 rounded-xl bg-primary text-primary-foreground text-sm font-semibold"
        >
          Sign In
        </Link>
      </main>
    );
  }

  const myBookings = (snapshot?.bookings ?? []).filter((b) => b.guestId === user.id);
  const confirmedOfflineReady = myBookings.filter((b) => ['paid', 'checked_in'].includes(b.state));

  return (
    <>
      <Helmet>
        <title>My Trips — BASA</title>
      </Helmet>

      <main className="max-w-5xl mx-auto px-4 md:px-6 py-8 md:py-10 space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-foreground">My Trips</h1>
            <p className="text-xs text-muted-foreground">
              {myBookings.length} booking{myBookings.length === 1 ? '' : 's'} for {user.name}
            </p>
          </div>
          <Link
            to="/properties"
            className="px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold min-h-[40px] inline-flex items-center"
          >
            Find a Stay
          </Link>
        </div>

        {/* APP-07: Offline View of Confirmed Bookings & Host Check-in Instructions */}
        {confirmedOfflineReady.length > 0 && (
          <section className="rounded-2xl border border-primary/30 bg-primary/5 p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-foreground flex items-center gap-2">
                <KeyRound size={16} className="text-primary" />
                Offline-Cached Check-in Passes ({confirmedOfflineReady.length})
              </h2>
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary">
                <WifiOff size={12} /> {offline ? 'Offline Mode Active' : 'Saved for Offline'}
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {confirmedOfflineReady.map((b) => (
                <div key={b.id} className="rounded-xl bg-card border border-border p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-bold text-foreground">{b.listingTitle}</p>
                    <span className="text-[11px] font-mono text-muted-foreground">{b.invoiceNumber}</span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Check-in: <strong>{b.checkInDate}</strong> · {b.nights} night(s) · Host: {b.hostName}
                  </p>
                  <div className="rounded-lg bg-muted/70 p-2.5 text-xs text-foreground">
                    <p className="font-semibold text-[11px] text-primary mb-0.5">Host Check-in Instructions:</p>
                    <p>{b.checkInInstructions}</p>
                  </div>
                  <Link
                    to={`/bookings/${b.id}`}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                  >
                    Open Live Check-in & Booking Details <ArrowRight size={13} />
                  </Link>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* All Trips List */}
        {myBookings.length === 0 ? (
          <div className="rounded-2xl border border-border bg-card p-12 text-center space-y-3">
            <Briefcase size={32} className="mx-auto text-muted-foreground" />
            <p className="text-base font-bold text-foreground">No trips yet</p>
            <p className="text-xs text-muted-foreground">
              Send an offer on any verified stay in Bengaluru to get started.
            </p>
            <Link
              to="/properties"
              className="inline-flex items-center justify-center min-h-[44px] px-5 rounded-xl bg-accent text-accent-foreground text-xs font-semibold"
            >
              Browse Verified Stays
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {myBookings.map((b) => (
              <Link
                key={b.id}
                to={`/bookings/${b.id}`}
                className="block bg-card border border-border rounded-2xl p-5 hover:border-primary/40 hover:shadow-sm transition-all"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold uppercase tracking-wider ${bookingStateBadge(b.state)}`}>
                        {b.state.replace('_', ' ')}
                      </span>
                      <span className="text-xs font-mono text-muted-foreground">{b.id}</span>
                      {b.mismatchReport?.status === 'open' && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-destructive text-destructive-foreground">
                          DISPUTE OPEN · PAYOUT FROZEN
                        </span>
                      )}
                    </div>
                    <h2 className="text-lg font-bold text-foreground">{b.listingTitle}</h2>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <MapPin size={13} className="text-primary" /> {b.listingArea}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Calendar size={13} /> {b.checkInDate} · {b.nights} night(s)
                      </span>
                      <span className="inline-flex items-center gap-1 text-primary font-medium">
                        <ShieldCheck size={13} /> Escrow Protected
                      </span>
                    </div>
                  </div>

                  <div className="flex sm:flex-col items-center sm:items-end justify-between gap-1 shrink-0">
                    <p className="text-lg font-bold text-foreground tabular-nums">
                      ₹{b.priceLines.grandTotal.toLocaleString('en-IN')}
                    </p>
                    <span className="text-xs font-semibold text-primary inline-flex items-center gap-1">
                      Manage Booking <ArrowRight size={13} />
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>
    </>
  );
}
