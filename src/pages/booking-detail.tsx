import { Helmet } from '@dr.pogodin/react-helmet';
import { Link, useParams } from 'react-router';
import { useState } from 'react';
import {
  ArrowLeft,
  AlertTriangle,
  CheckCircle2,
  Clock,
  CreditCard,
  FileText,
  Lock,
  ShieldCheck,
  Star,
} from 'lucide-react';
import { toast } from 'sonner';
import { useCurrentUser, useNestStore } from '@/lib/nest-store';
import { REVIEW_TAGS } from '@/lib/nest-types';
import LiveCameraCapture, { type LiveCaptureResult } from '@/components/LiveCameraCapture';
import { bookingStateBadge } from './trips';

const FLOW_STEPS = ['requested', 'confirmed', 'paid', 'checked_in', 'completed'] as const;

export default function BookingDetailPage() {
  const { id } = useParams<{ id: string }>();
  const user = useCurrentUser();
  const snapshot = useNestStore((s) => s.snapshot);
  const respondToOffer = useNestStore((s) => s.respondToOffer);
  const payBooking = useNestStore((s) => s.payBooking);
  const checkIn = useNestStore((s) => s.checkIn);
  const reportMismatch = useNestStore((s) => s.reportMismatch);
  const cancelBooking = useNestStore((s) => s.cancelBooking);
  const createReview = useNestStore((s) => s.createReview);

  const [counterAmt, setCounterAmt] = useState<string>('');
  const [counterNote, setCounterNote] = useState('');
  const [selfieCap, setSelfieCap] = useState<LiveCaptureResult | null>(null);
  const [unitCap, setUnitCap] = useState<LiveCaptureResult | null>(null);

  // Mismatch report
  const [showMismatch, setShowMismatch] = useState(false);
  const [mismatchReason, setMismatchReason] = useState('Room condition differs from live photos');
  const [mismatchDetails, setMismatchDetails] = useState('');
  const [mismatchCap, setMismatchCap] = useState<LiveCaptureResult | null>(null);

  // Review state (FR-60, FR-61)
  const [stars, setStars] = useState(5);
  const [subClean, setSubClean] = useState(5);
  const [subMeals, setSubMeals] = useState(5);
  const [subVibe, setSubVibe] = useState(5);
  const [subGate, setSubGate] = useState(5);
  const [selectedTags, setSelectedTags] = useState<string[]>(['Spotless room', 'Fast gate check-in']);
  const [reviewText, setReviewText] = useState('');
  const [showInvoice, setShowInvoice] = useState(false);
  const [busy, setBusy] = useState(false);

  if (!snapshot) {
    return <main className="max-w-4xl mx-auto px-4 py-16 text-center text-sm text-muted-foreground">Loading booking...</main>;
  }

  const booking = snapshot.bookings.find((b) => b.id === id);
  if (!booking) {
    return (
      <main className="max-w-xl mx-auto px-4 py-16 text-center space-y-3">
        <h1 className="text-2xl font-bold">Booking not found</h1>
        <Link to="/trips" className="text-sm font-semibold text-primary hover:underline">
          Back to Trips
        </Link>
      </main>
    );
  }

  const cfg = snapshot.config;
  const isGuest = user?.id === booking.guestId;
  const isHost = user?.id === booking.hostId;
  const lastOfferBy = booking.offerHistory[booking.offerHistory.length - 1]?.by;
  const canGuestRespond = isGuest && booking.state === 'countered' && lastOfferBy === 'host';
  const canHostRespond =
    isHost && (booking.state === 'requested' || (booking.state === 'countered' && lastOfferBy === 'guest'));

  const holdActive =
    booking.state === 'checked_in' &&
    booking.holdEndAt !== null &&
    Date.now() < new Date(booking.holdEndAt).getTime();

  const myDirection = isGuest ? 'guest_to_host' : 'host_to_guest';
  const alreadyReviewed = snapshot.reviews.some(
    (r) => r.bookingId === booking.id && r.direction === myDirection
  );

  async function runAction(fn: () => Promise<unknown>, successMsg: string) {
    setBusy(true);
    try {
      await fn();
      toast.success(successMsg);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Action failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Helmet>
        <title>Booking {booking.id} — {booking.listingTitle} | BASA</title>
      </Helmet>

      <main className="max-w-5xl mx-auto px-4 md:px-6 py-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link to="/trips" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground">
            <ArrowLeft size={15} /> Back to Trips
          </Link>
          <button
            type="button"
            onClick={() => setShowInvoice((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-border bg-card hover:bg-muted text-xs font-semibold min-h-[40px]"
          >
            <FileText size={14} className="text-primary" /> {showInvoice ? 'Hide GST Invoice' : `View GST Invoice (${booking.invoiceNumber})`}
          </button>
        </div>

        {/* Header & State Machine */}
        <section className="bg-card border border-border rounded-2xl p-6 shadow-sm space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-1.5">
                <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${bookingStateBadge(booking.state)}`}>
                  {booking.state.replace('_', ' ')}
                </span>
                <span className="text-xs font-mono text-muted-foreground">{booking.id}</span>
              </div>
              <h1 className="text-2xl font-bold text-foreground">{booking.listingTitle}</h1>
              <p className="text-xs text-muted-foreground mt-1">
                {booking.listingArea} · Check-in <strong>{booking.checkInDate}</strong> · {booking.nights} night(s) · Host: {booking.hostName}
              </p>
            </div>
            <div className="text-right">
              <p className="text-2xl font-bold text-foreground tabular-nums">
                ₹{booking.priceLines.grandTotal.toLocaleString('en-IN')}
              </p>
              <p className="text-xs text-muted-foreground">
                Agreed ₹{booking.offerPricePerNight}/night
              </p>
            </div>
          </div>

          {/* State Timeline (FR-34) */}
          <div className="grid grid-cols-5 gap-1.5 pt-2">
            {FLOW_STEPS.map((st, idx) => {
              const currentIdx = FLOW_STEPS.indexOf(
                booking.state === 'countered' ? 'requested' : (booking.state as (typeof FLOW_STEPS)[number])
              );
              const done = currentIdx >= idx;
              return (
                <div key={st} className="space-y-1">
                  <div className={`h-1.5 rounded-full ${done ? 'bg-primary' : 'bg-muted'}`} />
                  <p className={`text-[10px] capitalize font-semibold ${done ? 'text-primary' : 'text-muted-foreground'}`}>
                    {st.replace('_', ' ')}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* GST Invoice Card (FR-45) */}
        {showInvoice && (
          <section className="bg-card border-2 border-primary/30 rounded-2xl p-6 space-y-4">
            <div className="flex justify-between items-start border-b border-border pb-3">
              <div>
                <p className="text-xs uppercase tracking-widest text-primary font-bold">Tax Invoice (GST)</p>
                <p className="text-lg font-bold text-foreground">{booking.invoiceNumber}</p>
                <p className="text-xs text-muted-foreground">BASA (Project Nest) Marketplace · Bengaluru, Karnataka</p>
              </div>
              <div className="text-right text-xs text-muted-foreground">
                <p>Guest: <strong className="text-foreground">{booking.guestName}</strong></p>
                <p>Host: <strong className="text-foreground">{booking.hostName}</strong></p>
                <p>SAC Code: 996311</p>
              </div>
            </div>
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span>Accommodation ({booking.nights} night × ₹{booking.priceLines.nightlyRate})</span>
                <span className="tabular-nums">₹{booking.priceLines.staySubtotal}</span>
              </div>
              <div className="flex justify-between">
                <span>Guest Service Fee</span>
                <span className="tabular-nums">₹{booking.priceLines.guestFee}</span>
              </div>
              {booking.includeProtection && (
                <div className="flex justify-between">
                  <span>Optional Stay Protection</span>
                  <span className="tabular-nums">₹{booking.priceLines.protectionFee}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>GST ({cfg.gst_pct}% — {booking.priceLines.taxInclusive ? 'Tax Inclusive' : 'Added'})</span>
                <span className="tabular-nums">₹{booking.priceLines.gstAmount}</span>
              </div>
              <div className="flex justify-between font-bold text-sm pt-2 border-t border-border">
                <span>Invoice Total</span>
                <span className="tabular-nums">₹{booking.priceLines.grandTotal}</span>
              </div>
            </div>
          </section>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left 7 cols: Active Action Cards */}
          <div className="lg:col-span-7 space-y-6">
            {/* 1. Offer & Counter-Offer Negotiation (FR-30, FR-31) */}
            {(booking.state === 'requested' || booking.state === 'countered') && (
              <section className="bg-card border border-border rounded-2xl p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-foreground">Offer Negotiation</h2>
                  <span className="text-xs text-muted-foreground">
                    Counter rounds used: {booking.counterRoundsUsed} / {cfg.max_counter_rounds}
                  </span>
                </div>

                <div className="space-y-2">
                  {booking.offerHistory.map((ev, i) => (
                    <div key={i} className="rounded-xl bg-muted/60 p-3 text-xs">
                      <div className="flex justify-between font-semibold text-foreground">
                        <span className="capitalize">{ev.by} offered ₹{ev.amount}/night</span>
                        <span className="text-muted-foreground font-normal">
                          {new Date(ev.at).toLocaleString()}
                        </span>
                      </div>
                      {ev.note && <p className="text-muted-foreground mt-1">“{ev.note}”</p>}
                    </div>
                  ))}
                </div>

                {(canGuestRespond || canHostRespond) && (
                  <div className="pt-3 border-t border-border space-y-3">
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          void runAction(
                            () => respondToOffer(booking.id, 'accept'),
                            'Offer accepted! Booking confirmed.'
                          )
                        }
                        className="flex-1 min-h-[44px] rounded-xl bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90"
                      >
                        Accept ₹{booking.offerPricePerNight}/night
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          void runAction(() => respondToOffer(booking.id, 'decline'), 'Offer declined.')
                        }
                        className="px-4 min-h-[44px] rounded-xl border border-destructive/40 text-destructive text-xs font-semibold hover:bg-destructive/10"
                      >
                        Decline
                      </button>
                    </div>

                    {booking.counterRoundsUsed < cfg.max_counter_rounds && (
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <input
                          type="number"
                          value={counterAmt}
                          onChange={(e) => setCounterAmt(e.target.value)}
                          placeholder={`Counter ₹ (${booking.listPricePerNight})`}
                          className="min-h-[44px] px-3 rounded-xl border border-border bg-background text-xs tabular-nums"
                        />
                        <input
                          type="text"
                          value={counterNote}
                          onChange={(e) => setCounterNote(e.target.value)}
                          placeholder="Short counter note"
                          className="min-h-[44px] px-3 rounded-xl border border-border bg-background text-xs"
                        />
                        <button
                          type="button"
                          disabled={busy || !counterAmt}
                          onClick={() =>
                            void runAction(
                              () => respondToOffer(booking.id, 'counter', Number(counterAmt), counterNote),
                              'Counter-offer sent!'
                            )
                          }
                          className="min-h-[44px] rounded-xl bg-accent text-accent-foreground text-xs font-semibold disabled:opacity-50"
                        >
                          Send Counter
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </section>
            )}

            {/* 2. Online Escrow Payment (FR-40) */}
            {booking.state === 'confirmed' && isGuest && (
              <section className="bg-card border-2 border-primary/40 rounded-2xl p-6 space-y-4">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                    <CreditCard size={20} />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-foreground">Complete Online Payment (Escrow Held)</h2>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Powered by licensed marketplace payment gateway. Card/UPI details stay with the gateway. Funds are HELD and never released at payment — payout starts only after check-in + {cfg.payout_hold_hours}h hold window.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    void runAction(
                      () => payBooking(booking.id),
                      `Paid ₹${booking.priceLines.grandTotal}! Funds are safely held in escrow.`
                    )
                  }
                  className="w-full min-h-[48px] rounded-xl bg-accent text-accent-foreground text-sm font-semibold hover:bg-accent/90"
                >
                  Pay ₹{booking.priceLines.grandTotal.toLocaleString('en-IN')} via UPI / Card (Escrow)
                </button>
              </section>
            )}

            {/* 3. Live Selfie & Unit Photo Check-in (FR-50, APP-02) */}
            {booking.state === 'paid' && isGuest && (
              <section className="bg-card border border-border rounded-2xl p-6 space-y-4">
                <div>
                  <h2 className="text-base font-bold text-foreground">Live Check-in Required (FR-50)</h2>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Take a live selfie and a live photo of the room upon arrival. This starts the {cfg.payout_hold_hours}-hour protection hold window.
                  </p>
                </div>

                <div className="rounded-xl bg-primary/5 border border-primary/20 p-3.5 text-xs">
                  <p className="font-semibold text-primary mb-0.5">Host Check-in Instructions</p>
                  <p className="text-foreground">{booking.checkInInstructions}</p>
                </div>

                <LiveCameraCapture
                  label="1. Live Check-in Selfie"
                  description="Front camera selfie confirming your verified arrival at the property."
                  facingMode="user"
                  areaHint={booking.listingArea}
                  captured={selfieCap}
                  onCapture={setSelfieCap}
                />

                <LiveCameraCapture
                  label="2. Live Unit Photo"
                  description="Rear camera photo showing the unit state on arrival."
                  facingMode="environment"
                  areaHint={booking.listingArea}
                  captured={unitCap}
                  onCapture={setUnitCap}
                />

                <button
                  type="button"
                  disabled={busy || !selfieCap || !unitCap}
                  onClick={() =>
                    void runAction(
                      () => checkIn(booking.id, selfieCap!.dataUrl, unitCap!.dataUrl),
                      `Checked in! ${cfg.payout_hold_hours}-hour escrow hold window started.`
                    )
                  }
                  className="w-full min-h-[48px] rounded-xl bg-primary text-primary-foreground text-sm font-semibold disabled:opacity-50"
                >
                  Complete Live Check-in
                </button>
              </section>
            )}

            {/* 4. Active Stay, Hold Window & Mismatch Report (FR-41, FR-42, FR-51) */}
            {booking.state === 'checked_in' && (
              <section className="bg-card border border-border rounded-2xl p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                    <Clock size={17} className="text-primary" /> Checked In · Escrow Hold Window
                  </h2>
                  <span className="text-xs font-semibold text-primary">
                    Hold ends: {booking.holdEndAt ? new Date(booking.holdEndAt).toLocaleString() : 'N/A'}
                  </span>
                </div>

                {/* Check-in proof thumbnails */}
                <div className="grid grid-cols-2 gap-3">
                  {booking.checkInSelfieUrl && (
                    <div className="rounded-xl overflow-hidden border border-border">
                      <img src={booking.checkInSelfieUrl} alt="Live check-in selfie" className="w-full h-32 object-cover" />
                      <p className="text-[11px] px-2.5 py-1 bg-muted font-medium">Live Check-in Selfie</p>
                    </div>
                  )}
                  {booking.checkInUnitPhotoUrl && (
                    <div className="rounded-xl overflow-hidden border border-border">
                      <img src={booking.checkInUnitPhotoUrl} alt="Live check-in unit photo" className="w-full h-32 object-cover" />
                      <p className="text-[11px] px-2.5 py-1 bg-muted font-medium">Live Unit Photo</p>
                    </div>
                  )}
                </div>

                {/* Check-out verification status */}
                <div className="rounded-xl bg-muted/60 p-3.5 text-xs space-y-1.5">
                  <p className="font-semibold text-foreground">Dual Check-out Status (FR-51 & FR-52)</p>
                  <p className="flex items-center gap-1.5">
                    <CheckCircle2 size={14} className={booking.verifierCheckedOutAt ? 'text-success' : 'text-muted-foreground'} />
                    On-site Verifier check-out: {booking.verifierCheckedOutAt ? 'Confirmed' : 'Pending'}
                  </p>
                  <p className="flex items-center gap-1.5">
                    <CheckCircle2 size={14} className={booking.linenCollectedForWash ? 'text-success' : 'text-muted-foreground'} />
                    Linen collected for wash: {booking.linenCollectedForWash ? 'Confirmed' : 'Pending'}
                  </p>
                  <p className="flex items-center gap-1.5">
                    <CheckCircle2 size={14} className={booking.hostCheckedOutAt ? 'text-success' : 'text-muted-foreground'} />
                    Host separate confirmation: {booking.hostCheckedOutAt ? 'Confirmed' : 'Pending'}
                  </p>
                </div>

                {/* Mismatch Report (FR-42) */}
                {booking.mismatchReport ? (
                  <div className="rounded-xl border border-destructive/40 bg-destructive/10 p-4 space-y-1.5 text-xs">
                    <p className="font-bold text-destructive flex items-center gap-1.5">
                      <AlertTriangle size={15} /> Mismatch Report ({booking.mismatchReport.status.replace(/_/g, ' ')})
                    </p>
                    <p className="font-semibold text-foreground">{booking.mismatchReport.reason}</p>
                    <p className="text-muted-foreground">{booking.mismatchReport.details}</p>
                    {booking.mismatchReport.resolutionNote && (
                      <p className="text-foreground pt-1 border-t border-destructive/20">
                        Admin resolution: {booking.mismatchReport.resolutionNote} (Refund: ₹{booking.mismatchReport.refundAmount ?? 0})
                      </p>
                    )}
                  </div>
                ) : isGuest && holdActive ? (
                  <div className="pt-2 border-t border-border">
                    {!showMismatch ? (
                      <button
                        type="button"
                        onClick={() => setShowMismatch(true)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-destructive hover:underline min-h-[36px]"
                      >
                        <AlertTriangle size={14} /> Something doesn’t match? Report mismatch inside hold window to pause payout
                      </button>
                    ) : (
                      <div className="space-y-3 rounded-xl border border-destructive/30 bg-destructive/5 p-4">
                        <h3 className="text-sm font-bold text-destructive">Report Mismatch & Pause Payout</h3>
                        <select
                          value={mismatchReason}
                          onChange={(e) => setMismatchReason(e.target.value)}
                          className="w-full min-h-[44px] px-3 rounded-xl border border-border bg-card text-xs"
                        >
                          <option>Room condition differs from live photos</option>
                          <option>Cleanliness or linen issue</option>
                          <option>AC / Wi-Fi / essential amenity not working</option>
                          <option>Safety or audience rule mismatch</option>
                        </select>
                        <textarea
                          rows={2}
                          value={mismatchDetails}
                          onChange={(e) => setMismatchDetails(e.target.value)}
                          placeholder="Describe the mismatch clearly for admin review..."
                          className="w-full p-2.5 rounded-xl border border-border bg-card text-xs"
                        />
                        <LiveCameraCapture
                          label="Live Evidence Photo (Optional)"
                          description="Capture live evidence of the mismatch for faster refund resolution."
                          areaHint={booking.listingArea}
                          captured={mismatchCap}
                          onCapture={setMismatchCap}
                        />
                        <div className="flex gap-2">
                          <button
                            type="button"
                            disabled={busy || !mismatchDetails.trim()}
                            onClick={() =>
                              void runAction(
                                () =>
                                  reportMismatch(
                                    booking.id,
                                    mismatchReason,
                                    mismatchDetails,
                                    mismatchCap?.dataUrl ?? null
                                  ),
                                'Mismatch reported! Payout is frozen and admin review has started.'
                              )
                            }
                            className="flex-1 min-h-[44px] rounded-xl bg-destructive text-destructive-foreground text-xs font-semibold disabled:opacity-50"
                          >
                            Freeze Payout & Submit Dispute
                          </button>
                          <button
                            type="button"
                            onClick={() => setShowMismatch(false)}
                            className="px-4 min-h-[44px] rounded-xl border border-border bg-card text-xs font-medium"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ) : null}
              </section>
            )}

            {/* 5. Post-Completion Review Form (FR-60, FR-61, FR-63) */}
            {booking.state === 'completed' && (isGuest || isHost) && !alreadyReviewed && (
              <section className="bg-card border-2 border-primary/30 rounded-2xl p-6 space-y-4">
                <div>
                  <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                    <Star size={17} className="text-warning fill-warning" />
                    {isGuest ? 'Rate Your Completed Stay' : `Rate Guest (${booking.guestName})`}
                  </h2>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Only completed stays can be reviewed. Hosts cannot delete guest reviews (FR-60).
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold mr-2">Overall Star Rating:</span>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setStars(n)}
                      aria-label={`${n} stars`}
                      className="min-w-[40px] min-h-[40px] rounded-xl border border-border flex items-center justify-center hover:bg-muted"
                    >
                      <Star
                        size={18}
                        className={n <= stars ? 'text-warning fill-warning' : 'text-muted-foreground'}
                      />
                    </button>
                  ))}
                </div>

                {/* 4 Required Sub-ratings for Guest (FR-61) */}
                {isGuest && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    {[
                      { label: 'Cleanliness', val: subClean, set: setSubClean },
                      { label: 'Meals & Linen', val: subMeals, set: setSubMeals },
                      { label: 'Host Vibe', val: subVibe, set: setSubVibe },
                      { label: 'Gate & Verification Speed', val: subGate, set: setSubGate },
                    ].map((sr) => (
                      <label key={sr.label} className="flex items-center justify-between rounded-xl border border-border px-3 py-2 bg-background">
                        <span className="font-medium">{sr.label}</span>
                        <select
                          value={sr.val}
                          onChange={(e) => sr.set(Number(e.target.value))}
                          className="font-bold text-primary bg-transparent"
                        >
                          {[5, 4, 3, 2, 1].map((v) => (
                            <option key={v} value={v}>
                              {v} / 5
                            </option>
                          ))}
                        </select>
                      </label>
                    ))}
                  </div>
                )}

                {isGuest && (
                  <div className="flex flex-wrap gap-1.5">
                    {REVIEW_TAGS.map((tag) => {
                      const active = selectedTags.includes(tag);
                      return (
                        <button
                          key={tag}
                          type="button"
                          onClick={() =>
                            setSelectedTags((prev) =>
                              prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
                            )
                          }
                          className={`px-3 py-1.5 rounded-full text-xs font-medium border ${
                            active
                              ? 'border-primary bg-primary text-primary-foreground'
                              : 'border-border bg-background text-muted-foreground'
                          }`}
                        >
                          {tag}
                        </button>
                      );
                    })}
                  </div>
                )}

                <textarea
                  rows={3}
                  value={reviewText}
                  onChange={(e) => setReviewText(e.target.value)}
                  placeholder={isGuest ? 'Share your honest stay experience...' : 'Share feedback on guest check-in and house rules...'}
                  className="w-full p-3 rounded-xl border border-border bg-background text-xs"
                />

                <button
                  type="button"
                  disabled={busy || !reviewText.trim()}
                  onClick={() =>
                    void runAction(
                      () =>
                        createReview({
                          bookingId: booking.id,
                          stars,
                          subRatings: isGuest
                            ? {
                                cleanliness: subClean,
                                mealsAndLinen: subMeals,
                                hostVibe: subVibe,
                                gateAndVerificationSpeed: subGate,
                              }
                            : undefined,
                          tags: isGuest ? selectedTags : [],
                          text: reviewText,
                        }),
                      'Review published!'
                    )
                  }
                  className="w-full min-h-[48px] rounded-xl bg-primary text-primary-foreground text-sm font-semibold disabled:opacity-50"
                >
                  Submit Verified Review
                </button>
              </section>
            )}

            {/* Cancellation Card (FR-44) */}
            {isGuest && ['requested', 'countered', 'confirmed', 'paid'].includes(booking.state) && (
              <section className="bg-card border border-border rounded-2xl p-5 space-y-3">
                <h2 className="text-sm font-bold text-foreground">Cancellation & Configurable Refund Policy (FR-44)</h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]">
                  {cfg.refund_policy.map((r) => (
                    <div key={r.label} className="rounded-lg bg-muted/60 p-2.5">
                      <p className="font-semibold text-foreground">{r.refundPct}% Refund</p>
                      <p className="text-muted-foreground">{r.label}</p>
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    void runAction(
                      () => cancelBooking(booking.id),
                      'Booking cancelled according to refund policy.'
                    )
                  }
                  className="text-xs font-semibold text-destructive hover:underline min-h-[36px]"
                >
                  Cancel this booking
                </button>
              </section>
            )}
          </div>

          {/* Right 5 cols: Payout Splits (FR-36) & Price Breakdown */}
          <aside className="lg:col-span-5 space-y-6">
            <section className="bg-card border border-border rounded-2xl p-5 space-y-3">
              <h2 className="text-sm font-bold text-foreground flex items-center gap-2">
                <Lock size={15} className="text-primary" /> Escrow Payout Split (FR-36 & FR-43)
              </h2>
              <p className="text-xs text-muted-foreground">
                Every party tied to this stay sees their configured share and current escrow state.
              </p>
              <div className="space-y-2">
                {booking.payoutLines.map((line) => (
                  <div
                    key={line.party}
                    className="flex items-center justify-between rounded-xl border border-border bg-background px-3.5 py-2.5 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-foreground">{line.label}</p>
                      <p className="text-[11px] text-muted-foreground">{line.pct}% of stay subtotal</p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-foreground tabular-nums">₹{line.amount}</p>
                      <span
                        className={`text-[10px] uppercase font-bold ${
                          line.state === 'released'
                            ? 'text-success'
                            : line.state === 'frozen'
                            ? 'text-destructive'
                            : 'text-primary'
                        }`}
                      >
                        {line.state}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="bg-card border border-border rounded-2xl p-5 space-y-2 text-xs">
              <h2 className="text-sm font-bold text-foreground flex items-center gap-2 mb-2">
                <ShieldCheck size={15} className="text-primary" /> Guest Trust Summary
              </h2>
              <p>Guest: <strong>{booking.guestName}</strong></p>
              <p>Rating: <strong>{booking.guestRating || 'New'}★</strong> · Stays: <strong>{booking.guestCompletedStays}</strong> · Streak: <strong>{booking.guestOnTimeStreak}</strong></p>
              {booking.isOverstay && (
                <p className="text-destructive font-semibold pt-1">
                  Overstay recorded — on-time streak reset per business rule ({cfg.streak_reset_rule}).
                </p>
              )}
            </section>
          </aside>
        </div>
      </main>
    </>
  );
}
