import { Helmet } from '@dr.pogodin/react-helmet';
import { Link } from 'react-router';
import { useState } from 'react';
import {
  Building2,
  Plus,
  Star,
  Flame,
  CheckCircle2,
  PauseCircle,
  PlayCircle,
  Trash2,
  MessageSquareReply,
  Wallet,
  ShieldCheck,
} from 'lucide-react';
import { toast } from 'sonner';
import { useCurrentUser, useNestStore } from '@/lib/nest-store';
import { bookingStateBadge } from './trips';

export default function HostDashboardPage() {
  const user = useCurrentUser();
  const snapshot = useNestStore((s) => s.snapshot);
  const respondToOffer = useNestStore((s) => s.respondToOffer);
  const updateListing = useNestStore((s) => s.updateListing);
  const confirmCheckout = useNestStore((s) => s.confirmCheckout);
  const replyToReview = useNestStore((s) => s.replyToReview);
  const createReview = useNestStore((s) => s.createReview);
  const setCurrentUser = useNestStore((s) => s.setCurrentUser);

  const [tab, setTab] = useState<'offers' | 'listings' | 'checkouts' | 'payouts' | 'reviews'>('offers');
  const [counterDrafts, setCounterDrafts] = useState<Record<string, { amount: string; note: string }>>({});
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [guestRatingDrafts, setGuestRatingDrafts] = useState<Record<string, { stars: number; text: string }>>({});
  const [busy, setBusy] = useState(false);

  if (!snapshot) return null;

  const isHostCapable = user && (user.roles.includes('host') || user.roles.includes('admin'));

  if (!user || !isHostCapable) {
    return (
      <main className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <Building2 size={36} className="mx-auto text-primary" />
        <h1 className="text-2xl font-bold">Host Portal</h1>
        <p className="text-sm text-muted-foreground">
          Sign in as a verified host (or switch to Demo Host Priya Nair) to manage listings, offers, check-outs, and payouts.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={async () => {
              await setCurrentUser('u-host');
              toast.success('Switched to Demo Host: Priya Nair');
            }}
            className="px-5 min-h-[44px] rounded-xl bg-primary text-primary-foreground text-xs font-semibold"
          >
            Switch to Demo Host (Priya Nair)
          </button>
          <Link
            to="/list-your-property"
            className="px-5 min-h-[44px] rounded-xl border border-border text-xs font-semibold inline-flex items-center"
          >
            Become a Host
          </Link>
        </div>
      </main>
    );
  }

  const cfg = snapshot.config;
  const myListings = snapshot.listings.filter((l) => l.hostId === user.id && l.status !== 'removed');
  const myBookings = snapshot.bookings.filter((b) => b.hostId === user.id);
  const openOffers = myBookings.filter((b) => b.state === 'requested' || b.state === 'countered');
  const activeCheckouts = myBookings.filter((b) => b.state === 'checked_in' || b.state === 'completed');
  const myListingIds = new Set(myListings.map((l) => l.id));
  const myReviews = snapshot.reviews.filter(
    (r) => myListingIds.has(r.listingId) && r.direction === 'guest_to_host'
  );

  const totalHeld = myBookings.reduce(
    (sum, b) =>
      sum +
      b.payoutLines
        .filter((p) => p.party === 'host' && (p.state === 'held' || p.state === 'frozen'))
        .reduce((s, p) => s + p.amount, 0),
    0
  );
  const totalReleased = myBookings.reduce(
    (sum, b) =>
      sum +
      b.payoutLines
        .filter((p) => p.party === 'host' && p.state === 'released')
        .reduce((s, p) => s + p.amount, 0),
    0
  );

  async function run(fn: () => Promise<unknown>, okMsg: string) {
    setBusy(true);
    try {
      await fn();
      toast.success(okMsg);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Action failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Helmet>
        <title>Host Portal — BASA</title>
      </Helmet>

      <main className="max-w-6xl mx-auto px-4 md:px-6 py-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-primary">Host Workspace</p>
            <h1 className="text-2xl font-bold text-foreground">{user.name}’s Host Portal</h1>
            <p className="text-xs text-muted-foreground">
              Manage offers with full guest trust visibility, live-captured listings, dual check-outs, and payouts.
            </p>
          </div>
          <Link
            to="/host/create"
            className="inline-flex items-center gap-1.5 min-h-[44px] px-5 rounded-xl bg-accent text-accent-foreground text-sm font-semibold hover:bg-accent/90"
          >
            <Plus size={16} /> Create Listing (Live Media)
          </Link>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="bg-card border border-border rounded-2xl p-4">
            <p className="text-xs text-muted-foreground">Pending Offers</p>
            <p className="text-2xl font-bold text-foreground tabular-nums">{openOffers.length}</p>
          </div>
          <div className="bg-card border border-border rounded-2xl p-4">
            <p className="text-xs text-muted-foreground">Active Listings</p>
            <p className="text-2xl font-bold text-foreground tabular-nums">
              {myListings.filter((l) => l.status === 'active').length} / {myListings.length}
            </p>
          </div>
          <div className="bg-card border border-border rounded-2xl p-4">
            <p className="text-xs text-muted-foreground">Held in Escrow</p>
            <p className="text-2xl font-bold text-primary tabular-nums">₹{totalHeld.toLocaleString('en-IN')}</p>
          </div>
          <div className="bg-card border border-border rounded-2xl p-4">
            <p className="text-xs text-muted-foreground">Released Payouts</p>
            <p className="text-2xl font-bold text-success tabular-nums">₹{totalReleased.toLocaleString('en-IN')}</p>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 overflow-x-auto pb-1">
          {([
            { id: 'offers', label: `Offers Inbox (${openOffers.length})` },
            { id: 'listings', label: `Listing Manager (${myListings.length})` },
            { id: 'checkouts', label: `Check-outs & Rate Guests` },
            { id: 'payouts', label: `Payouts` },
            { id: 'reviews', label: `Reviews (${myReviews.length})` },
          ] as const).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`shrink-0 px-4 min-h-[44px] rounded-xl text-xs font-semibold transition-colors ${
                tab === t.id
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-card border border-border text-foreground hover:bg-muted'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* 1. OFFERS INBOX (FR-31, FR-33) */}
        {tab === 'offers' && (
          <section className="space-y-4">
            {openOffers.length === 0 ? (
              <div className="rounded-2xl border border-border bg-card p-10 text-center text-sm text-muted-foreground">
                No pending offers right now.
              </div>
            ) : (
              openOffers.map((b) => {
                const draft = counterDrafts[b.id] ?? { amount: String(b.listPricePerNight), note: '' };
                const lastBy = b.offerHistory[b.offerHistory.length - 1]?.by;
                return (
                  <div key={b.id} className="bg-card border border-border rounded-2xl p-5 space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${bookingStateBadge(b.state)}`}>
                            {b.state}
                          </span>
                          <span className="text-xs font-mono text-muted-foreground">{b.id}</span>
                        </div>
                        <h2 className="text-lg font-bold text-foreground">{b.listingTitle}</h2>
                        <p className="text-xs text-muted-foreground">
                          {b.checkInDate} · {b.nights} night(s) · Listed ₹{b.listPricePerNight}/night · Offered{' '}
                          <strong className="text-primary">₹{b.offerPricePerNight}/night</strong>
                        </p>
                      </div>

                      {/* FR-33: Guest Rating, Completed Stays & On-Time Streak visible before approving! */}
                      <div className="rounded-xl bg-primary/5 border border-primary/20 px-4 py-2.5 text-xs space-y-1">
                        <p className="font-bold text-foreground flex items-center gap-1.5">
                          <ShieldCheck size={14} className="text-primary" /> Guest: {b.guestName}
                        </p>
                        <div className="flex items-center gap-3 text-muted-foreground">
                          <span className="inline-flex items-center gap-1 font-semibold text-foreground">
                            <Star size={12} className="text-warning fill-warning" /> {b.guestRating || 'New'}
                          </span>
                          <span>{b.guestCompletedStays} completed stays</span>
                          <span className="inline-flex items-center gap-1 text-accent font-semibold">
                            <Flame size={12} /> {b.guestOnTimeStreak} on-time streak
                          </span>
                        </div>
                      </div>
                    </div>

                    {b.offerHistory[b.offerHistory.length - 1]?.note && (
                      <p className="text-xs bg-muted/60 rounded-xl p-3 text-foreground">
                        Guest note: “{b.offerHistory[b.offerHistory.length - 1].note}”
                      </p>
                    )}

                    {lastBy === 'host' ? (
                      <p className="text-xs text-muted-foreground italic">
                        Waiting for guest response to your counter-offer of ₹{b.offerPricePerNight}/night.
                      </p>
                    ) : (
                      <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-border">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            void run(() => respondToOffer(b.id, 'accept'), 'Offer accepted! Guest notified to pay.')
                          }
                          className="px-5 min-h-[44px] rounded-xl bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90"
                        >
                          Accept ₹{b.offerPricePerNight}/night
                        </button>
                        {b.counterRoundsUsed < cfg.max_counter_rounds && (
                          <div className="flex flex-1 gap-2">
                            <input
                              type="number"
                              value={draft.amount}
                              onChange={(e) =>
                                setCounterDrafts((prev) => ({
                                  ...prev,
                                  [b.id]: { ...draft, amount: e.target.value },
                                }))
                              }
                              placeholder="Counter ₹"
                              className="w-28 min-h-[44px] px-3 rounded-xl border border-border bg-background text-xs tabular-nums"
                            />
                            <input
                              type="text"
                              value={draft.note}
                              onChange={(e) =>
                                setCounterDrafts((prev) => ({
                                  ...prev,
                                  [b.id]: { ...draft, note: e.target.value },
                                }))
                              }
                              placeholder="Optional note"
                              className="flex-1 min-h-[44px] px-3 rounded-xl border border-border bg-background text-xs"
                            />
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                void run(
                                  () => respondToOffer(b.id, 'counter', Number(draft.amount), draft.note),
                                  'Counter-offer sent!'
                                )
                              }
                              className="px-4 min-h-[44px] rounded-xl bg-accent text-accent-foreground text-xs font-semibold"
                            >
                              Counter ({b.counterRoundsUsed}/{cfg.max_counter_rounds})
                            </button>
                          </div>
                        )}
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void run(() => respondToOffer(b.id, 'decline'), 'Offer declined.')}
                          className="px-4 min-h-[44px] rounded-xl border border-destructive/40 text-destructive text-xs font-semibold hover:bg-destructive/10"
                        >
                          Decline
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </section>
        )}

        {/* 2. LISTING MANAGER (FR-15) */}
        {tab === 'listings' && (
          <section className="space-y-4">
            {myListings.map((l) => (
              <div
                key={l.id}
                className="bg-card border border-border rounded-2xl p-4 flex flex-col sm:flex-row gap-4 items-start sm:items-center"
              >
                <img
                  src={l.media[0]?.url || '/airo-assets/images/pages/home/property-large'}
                  alt={l.title}
                  className="w-full sm:w-36 h-24 rounded-xl object-cover shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-muted text-foreground">
                      {l.status.replace('_', ' ')}
                    </span>
                    <span className="text-xs text-muted-foreground">{l.area} · {l.type}</span>
                    {!l.linenReadyForNextStay && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-warning/20 text-foreground">
                        Awaiting Verifier Linen Sign-off
                      </span>
                    )}
                  </div>
                  <h2 className="text-base font-bold text-foreground truncate">{l.title}</h2>
                  <p className="text-xs text-muted-foreground tabular-nums">
                    ₹{l.pricePerNight}/night · Min {l.minNights}n · {l.reviewCount} reviews
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {l.status === 'active' && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={async () => {
                        try {
                          const res = await updateListing(l.id, { status: 'paused' });
                          toast.success(res.warning || 'Listing paused.');
                        } catch (e) {
                          toast.error(e instanceof Error ? e.message : 'Failed');
                        }
                      }}
                      className="px-3.5 min-h-[40px] rounded-xl border border-border text-xs font-semibold inline-flex items-center gap-1 hover:bg-muted"
                    >
                      <PauseCircle size={14} /> Pause
                    </button>
                  )}
                  {l.status === 'paused' && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void run(() => updateListing(l.id, { status: 'active' }), 'Listing resumed!')}
                      className="px-3.5 min-h-[40px] rounded-xl bg-primary text-primary-foreground text-xs font-semibold inline-flex items-center gap-1"
                    >
                      <PlayCircle size={14} /> Resume
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      void run(() => updateListing(l.id, { status: 'removed' }), 'Listing removed.')
                    }
                    className="px-3.5 min-h-[40px] rounded-xl border border-destructive/30 text-destructive text-xs font-semibold inline-flex items-center gap-1 hover:bg-destructive/10"
                  >
                    <Trash2 size={14} /> Remove
                  </button>
                </div>
              </div>
            ))}
          </section>
        )}

        {/* 3. CHECK-OUTS & RATE A GUEST (FR-51, FR-63) */}
        {tab === 'checkouts' && (
          <section className="space-y-4">
            {activeCheckouts.length === 0 ? (
              <div className="rounded-2xl border border-border bg-card p-10 text-center text-sm text-muted-foreground">
                No active or completed stays to confirm or rate yet.
              </div>
            ) : (
              activeCheckouts.map((b) => {
                const ratedGuest = snapshot.reviews.some(
                  (r) => r.bookingId === b.id && r.direction === 'host_to_guest'
                );
                const draft = guestRatingDrafts[b.id] ?? { stars: 5, text: '' };

                return (
                  <div key={b.id} className="bg-card border border-border rounded-2xl p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-foreground">
                          {b.listingTitle} · Guest: {b.guestName}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {b.id} · State: <strong>{b.state}</strong> · Verifier checkout:{' '}
                          {b.verifierCheckedOutAt ? 'Confirmed ✓' : 'Pending'} · Host checkout:{' '}
                          {b.hostCheckedOutAt ? 'Confirmed ✓' : 'Pending'}
                        </p>
                      </div>
                      <Link to={`/bookings/${b.id}`} className="text-xs font-semibold text-primary hover:underline">
                        Open Booking →
                      </Link>
                    </div>

                    {b.state === 'checked_in' && !b.hostCheckedOutAt && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          void run(
                            () => confirmCheckout(b.id, 'host'),
                            'Host check-out confirmed! (Completes once on-site verifier also confirms.)'
                          )
                        }
                        className="px-4 min-h-[44px] rounded-xl bg-primary text-primary-foreground text-xs font-semibold inline-flex items-center gap-1.5"
                      >
                        <CheckCircle2 size={15} /> Confirm Host Check-out (FR-51)
                      </button>
                    )}

                    {b.state === 'completed' && !ratedGuest && (
                      <div className="pt-3 border-t border-border flex flex-col sm:flex-row gap-2">
                        <select
                          value={draft.stars}
                          onChange={(e) =>
                            setGuestRatingDrafts((prev) => ({
                              ...prev,
                              [b.id]: { ...draft, stars: Number(e.target.value) },
                            }))
                          }
                          className="min-h-[44px] px-3 rounded-xl border border-border bg-background text-xs font-semibold"
                        >
                          {[5, 4, 3, 2, 1].map((n) => (
                            <option key={n} value={n}>
                              {n} ★ Guest Rating
                            </option>
                          ))}
                        </select>
                        <input
                          type="text"
                          value={draft.text}
                          onChange={(e) =>
                            setGuestRatingDrafts((prev) => ({
                              ...prev,
                              [b.id]: { ...draft, text: e.target.value },
                            }))
                          }
                          placeholder={`Rate ${b.guestName} (punctuality, care of room)...`}
                          className="flex-1 min-h-[44px] px-3 rounded-xl border border-border bg-background text-xs"
                        />
                        <button
                          type="button"
                          disabled={busy || !draft.text.trim()}
                          onClick={() =>
                            void run(
                              () =>
                                createReview({
                                  bookingId: b.id,
                                  stars: draft.stars,
                                  tags: [],
                                  text: draft.text,
                                }),
                              `Rated ${b.guestName}!`
                            )
                          }
                          className="px-4 min-h-[44px] rounded-xl bg-accent text-accent-foreground text-xs font-semibold disabled:opacity-50"
                        >
                          Submit Guest Rating
                        </button>
                      </div>
                    )}
                    {ratedGuest && (
                      <p className="text-xs text-success font-medium">✓ You rated this guest.</p>
                    )}
                  </div>
                );
              })
            )}
          </section>
        )}

        {/* 4. PAYOUTS */}
        {tab === 'payouts' && (
          <section className="bg-card border border-border rounded-2xl overflow-hidden">
            <div className="p-4 border-b border-border flex items-center gap-2">
              <Wallet size={16} className="text-primary" />
              <h2 className="text-sm font-bold text-foreground">Host Payout Ledger (Split-Aware)</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-muted/60 text-muted-foreground">
                  <tr>
                    <th className="p-3">Booking</th>
                    <th className="p-3">Listing</th>
                    <th className="p-3">Stay Total</th>
                    <th className="p-3">Your Share</th>
                    <th className="p-3">Escrow State</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {myBookings.map((b) => {
                    const hostLine = b.payoutLines.find((p) => p.party === 'host');
                    return (
                      <tr key={b.id}>
                        <td className="p-3 font-mono">{b.id}</td>
                        <td className="p-3 font-medium">{b.listingTitle}</td>
                        <td className="p-3 tabular-nums">₹{b.priceLines.staySubtotal}</td>
                        <td className="p-3 font-bold tabular-nums">
                          ₹{hostLine?.amount ?? 0} ({hostLine?.pct ?? 0}%)
                        </td>
                        <td className="p-3 uppercase font-semibold text-primary">
                          {hostLine?.state ?? 'held'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* 5. REVIEWS & SINGLE REPLY (FR-60, FR-62) */}
        {tab === 'reviews' && (
          <section className="space-y-4">
            <p className="text-xs text-muted-foreground">
              Per platform trust policy (FR-60 & FR-62), hosts cannot delete reviews and may reply once to each verified guest review.
            </p>
            {myReviews.map((rev) => (
              <div key={rev.id} className="bg-card border border-border rounded-2xl p-5 space-y-3">
                <div className="flex justify-between items-center">
                  <p className="text-sm font-bold text-foreground">
                    {rev.authorName} · {rev.stars}★
                  </p>
                  <span className="text-xs text-muted-foreground">
                    {new Date(rev.createdAt).toLocaleDateString()}
                  </span>
                </div>
                <p className="text-sm text-foreground">{rev.text}</p>
                {rev.reply ? (
                  <div className="rounded-xl bg-muted/60 p-3 text-xs">
                    <p className="font-semibold">Your reply (locked after single response):</p>
                    <p className="text-muted-foreground mt-0.5">{rev.reply.text}</p>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={replyDrafts[rev.id] ?? ''}
                      onChange={(e) =>
                        setReplyDrafts((prev) => ({ ...prev, [rev.id]: e.target.value }))
                      }
                      placeholder="Write your single public reply..."
                      className="flex-1 min-h-[44px] px-3 rounded-xl border border-border bg-background text-xs"
                    />
                    <button
                      type="button"
                      disabled={busy || !(replyDrafts[rev.id] ?? '').trim()}
                      onClick={() =>
                        void run(
                          () => replyToReview(rev.id, replyDrafts[rev.id] ?? ''),
                          'Reply published!'
                        )
                      }
                      className="px-4 min-h-[44px] rounded-xl bg-primary text-primary-foreground text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
                    >
                      <MessageSquareReply size={14} /> Reply Once
                    </button>
                  </div>
                )}
              </div>
            ))}
          </section>
        )}
      </main>
    </>
  );
}
