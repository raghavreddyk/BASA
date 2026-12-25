import { Helmet } from '@dr.pogodin/react-helmet';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Camera,
  CheckCircle2,
  Heart,
  Lock,
  MapPin,
  ShieldCheck,
  Sparkles,
  Star,
  Share2,
  Award,
  BedDouble,
} from 'lucide-react';
import { toast } from 'sonner';
import { useCurrentUser, useNestStore } from '@/lib/nest-store';
import {
  canUserSeeListing,
  computePayoutLines,
  computePriceLines,
  getAudienceLabel,
  isListingNewHost,
  isListingTopRated,
  type NestListing,
} from '@/lib/nest-types';
import { audienceBadgeClasses } from '@/components/ListingCard';

export default function PropertyDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const user = useCurrentUser();
  const snapshot = useNestStore((s) => s.snapshot);
  const toggleSaved = useNestStore((s) => s.toggleSaved);
  const createOffer = useNestStore((s) => s.createOffer);
  const trackFunnel = useNestStore((s) => s.trackFunnel);

  const [directStatus, setDirectStatus] = useState<'loading' | 'ok' | 'restricted' | 'not_found'>('loading');
  const [directListing, setDirectListing] = useState<NestListing | null>(null);

  const [checkInDate, setCheckInDate] = useState(
    searchParams.get('checkIn') || new Date(Date.now() + 86400_000).toISOString().slice(0, 10)
  );
  const [nights, setNights] = useState(Math.max(1, Number(searchParams.get('nights') || '2')));
  const [offerPrice, setOfferPrice] = useState<number>(0);
  const [includeProtection, setIncludeProtection] = useState(true);
  const [offerNote, setOfferNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!id) return;
    trackFunnel('view');
    let cancelled = false;
    const headers: Record<string, string> = {};
    if (user?.id) headers['x-nest-user-id'] = user.id;

    fetch(`/api/nest/listings/${id}`, { headers })
      .then(async (res) => {
        if (cancelled) return;
        if (res.status === 403) {
          setDirectStatus('restricted');
          setDirectListing(null);
          return;
        }
        if (res.status === 404) {
          setDirectStatus('not_found');
          setDirectListing(null);
          return;
        }
        const data = (await res.json()) as NestListing;
        setDirectListing(data);
        setDirectStatus('ok');
        setOfferPrice(data.pricePerNight);
        setNights((prev) => Math.max(prev, data.minNights));
      })
      .catch(() => {
        if (cancelled) return;
        const fallback = snapshot?.listings.find((l) => l.id === id) ?? null;
        if (fallback && canUserSeeListing(fallback, user)) {
          setDirectListing(fallback);
          setDirectStatus('ok');
          setOfferPrice(fallback.pricePerNight);
        } else {
          setDirectStatus('not_found');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [id, user?.id, trackFunnel]);

  if (directStatus === 'loading' || !snapshot) {
    return (
      <main className="max-w-5xl mx-auto px-4 py-16 text-center text-sm text-muted-foreground">
        Loading verified stay details...
      </main>
    );
  }

  // Acceptance Criterion: A guest never sees a listing whose audience rule excludes them, even via direct link!
  if (directStatus === 'restricted') {
    return (
      <main className="max-w-lg mx-auto px-4 py-16 text-center space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mx-auto">
          <Lock size={26} />
        </div>
        <h1 className="text-2xl font-bold text-foreground">Listing restricted by audience rule</h1>
        <p className="text-sm text-muted-foreground leading-relaxed">
          This listing is restricted to guests whose verified KYC identity attribute matches the host’s audience rule. Unverified guests can only view unrestricted stays.
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Link
            to="/properties"
            className="px-5 py-2.5 rounded-xl border border-border text-sm font-semibold min-h-[44px] inline-flex items-center"
          >
            Browse eligible stays
          </Link>
          <Link
            to="/auth"
            className="px-5 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-semibold min-h-[44px] inline-flex items-center"
          >
            Verify Identity / Switch Account
          </Link>
        </div>
      </main>
    );
  }

  if (directStatus === 'not_found' || !directListing) {
    return (
      <main className="max-w-lg mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="text-2xl font-bold text-foreground">Stay not found</h1>
        <p className="text-sm text-muted-foreground">This listing may have been paused or removed.</p>
        <Link
          to="/properties"
          className="inline-flex items-center justify-center min-h-[44px] px-5 rounded-xl bg-primary text-primary-foreground text-sm font-semibold"
        >
          Back to stays
        </Link>
      </main>
    );
  }

  const listing = directListing;
  const cfg = snapshot.config;
  const minOffer = Math.round((listing.pricePerNight * cfg.offer_band_min_pct) / 100);
  const maxOffer = Math.round((listing.pricePerNight * cfg.offer_band_max_pct) / 100);
  const effectiveOffer = offerPrice || listing.pricePerNight;

  const priceLines = computePriceLines(effectiveOffer, nights, includeProtection, cfg);
  const payoutLines = computePayoutLines(
    priceLines.staySubtotal,
    listing.hostId,
    listing.hostName,
    listing.approverId,
    listing.cooccupantId,
    cfg,
    'held'
  );

  const isSaved =
    !!user && snapshot.savedItems.some((s) => s.userId === user.id && s.listingId === listing.id);
  const listingReviews = snapshot.reviews.filter(
    (r) => r.listingId === listing.id && r.direction === 'guest_to_host'
  );

  async function handleSendOffer(e: React.FormEvent) {
    e.preventDefault();
    if (!user) {
      toast.info('Please sign in and complete KYC verification to book this stay.');
      navigate('/auth');
      return;
    }
    if (!user.verified) {
      toast.info('Complete DigiLocker KYC verification first to send an offer.');
      navigate('/auth');
      return;
    }
    setSubmitting(true);
    try {
      const booking = await createOffer({
        listingId: listing.id,
        checkInDate,
        nights,
        offerPricePerNight: effectiveOffer,
        includeProtection,
        note: offerNote,
      });
      toast.success('Offer sent to host! Track counter-offers and payment in your booking.');
      navigate(`/bookings/${booking.id}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to send offer');
    } finally {
      setSubmitting(false);
    }
  }

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'LodgingBusiness',
    name: listing.title,
    description: listing.description,
    address: { '@type': 'PostalAddress', addressLocality: listing.area, addressRegion: 'Karnataka', addressCountry: 'IN' },
    priceRange: `₹${listing.pricePerNight}/night`,
    ...(listing.reviewCount > 0 && {
      aggregateRating: {
        '@type': 'AggregateRating',
        ratingValue: listing.rating,
        reviewCount: listing.reviewCount,
      },
    }),
  };

  return (
    <>
      <Helmet>
        <title>{listing.title} — BASA</title>
        <meta name="description" content={listing.description.slice(0, 155)} />
        <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>
      </Helmet>

      <main className="max-w-7xl mx-auto px-4 md:px-6 py-6 md:py-10">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <Link
            to="/properties"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground min-h-[44px]"
          >
            <ArrowLeft size={15} /> Back to search
          </Link>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(window.location.href).catch(() => {});
                toast.success('Shareable listing link copied!');
              }}
              className="px-3.5 min-h-[44px] rounded-xl border border-border bg-card hover:bg-muted text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Share2 size={14} /> Share link
            </button>
            <button
              type="button"
              onClick={async () => {
                if (!user) return toast.error('Sign in to save stays.');
                const saved = await toggleSaved(listing.id);
                toast.success(saved ? 'Saved!' : 'Removed from saved');
              }}
              className="px-3.5 min-h-[44px] rounded-xl border border-border bg-card hover:bg-muted text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Heart size={14} className={isSaved ? 'text-accent fill-accent' : ''} />
              {isSaved ? 'Saved' : 'Save'}
            </button>
          </div>
        </div>

        {/* Live-Captured Media Grid (FR-11) */}
        <section className="grid grid-cols-1 md:grid-cols-4 gap-3 mb-8">
          {listing.media.slice(0, 4).map((m, idx) => (
            <div
              key={m.id}
              className={`relative rounded-2xl overflow-hidden bg-muted border border-border ${
                idx === 0 ? 'md:col-span-2 md:row-span-2 aspect-[16/10] md:aspect-auto md:min-h-[340px]' : 'aspect-[16/10]'
              }`}
            >
              <img src={m.url} alt={`${listing.title} — ${m.kind}`} className="w-full h-full object-cover" />
              <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between gap-2 bg-black/70 text-white text-[10px] px-2.5 py-1 rounded-lg">
                <span className="inline-flex items-center gap-1 uppercase font-semibold">
                  <Camera size={11} /> {m.kind.replace('_', ' ')}
                </span>
                <span className="truncate font-mono">
                  {new Date(m.captureTime).toLocaleDateString()} · GPS ✓
                </span>
              </div>
            </div>
          ))}
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Details, Trust, Amenities, Reviews */}
          <div className="lg:col-span-7 space-y-8">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-2.5">
                <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${audienceBadgeClasses(listing.audienceRule)}`}>
                  {getAudienceLabel(listing.audienceRule)}
                </span>
                {isListingTopRated(listing, cfg) && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-foreground text-card">
                    <Award size={12} className="text-warning" /> Top-Rated
                  </span>
                )}
                {isListingNewHost(listing) && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-accent text-accent-foreground">
                    <Sparkles size={12} /> New Host
                  </span>
                )}
                <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-muted text-muted-foreground">
                  {listing.type}
                </span>
              </div>

              <h1 className="text-3xl font-bold text-foreground mb-2">{listing.title}</h1>

              <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  <MapPin size={15} className="text-primary" /> {listing.area}, Bengaluru
                </span>
                <span className="inline-flex items-center gap-1 font-semibold text-foreground">
                  <Star size={15} className="text-warning fill-warning" />
                  {listing.reviewCount > 0 ? `${listing.rating.toFixed(1)} (${listing.reviewCount} reviews)` : 'New listing'}
                </span>
                <span className="inline-flex items-center gap-1 text-primary font-semibold">
                  <ShieldCheck size={15} /> Host Trust {listing.hostTrustScore}/100
                </span>
              </div>
            </div>

            <p className="text-sm text-muted-foreground leading-relaxed">{listing.description}</p>

            {/* Linen & Host Status Banner (FR-14, FR-52) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-xl border border-border bg-card p-4 flex items-start gap-3">
                <BedDouble size={18} className="text-primary shrink-0 mt-0.5" />
                <div className="text-xs">
                  <p className="font-semibold text-foreground">
                    Linen {listing.linenProvided ? 'Provided' : 'Not Provided'}
                  </p>
                  <p className="text-muted-foreground mt-0.5">
                    {listing.linenReadyForNextStay
                      ? 'On-site verifier confirmed fresh linen ready for next stay.'
                      : 'Linen wash turnaround pending verifier check-out confirmation.'}
                  </p>
                </div>
              </div>
              <div className="rounded-xl border border-border bg-card p-4 flex items-start gap-3">
                <ShieldCheck size={18} className="text-primary shrink-0 mt-0.5" />
                <div className="text-xs">
                  <p className="font-semibold text-foreground">Hosted by {listing.hostName}</p>
                  <p className="text-muted-foreground mt-0.5">
                    KYC Verified · {listing.hostCompletedStays} completed stays · Min {listing.minNights}{' '}
                    {listing.minNights === 1 ? 'night' : 'nights'}
                  </p>
                </div>
              </div>
            </div>

            {/* Amenities */}
            <section>
              <h2 className="text-lg font-bold text-foreground mb-3">Amenities</h2>
              <div className="flex flex-wrap gap-2">
                {listing.amenities.map((am) => (
                  <span
                    key={am}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-border bg-card text-xs font-medium"
                  >
                    <CheckCircle2 size={13} className="text-primary" /> {am}
                  </span>
                ))}
              </div>
            </section>

            {/* Verified Stay Reviews (FR-60, FR-61, FR-62) */}
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-foreground">
                  Verified Stay Reviews ({listingReviews.length})
                </h2>
                <span className="text-[11px] text-muted-foreground">
                  Only completed stays · Hosts cannot delete reviews
                </span>
              </div>

              {listingReviews.length === 0 ? (
                <div className="rounded-2xl border border-border bg-card p-6 text-xs text-muted-foreground">
                  No written reviews yet. Reviews appear automatically after guests complete a stay.
                </div>
              ) : (
                <div className="space-y-4">
                  {listingReviews.map((rev) => (
                    <div key={rev.id} className="rounded-2xl border border-border bg-card p-5 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <p className="text-sm font-bold text-foreground">{rev.authorName}</p>
                          <p className="text-[11px] text-muted-foreground">
                            {new Date(rev.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-warning/15 text-foreground text-xs font-bold">
                          <Star size={12} className="text-warning fill-warning" /> {rev.stars}.0
                        </span>
                      </div>

                      {/* 4 Sub-ratings (FR-61) */}
                      {rev.subRatings && (
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] bg-muted/60 rounded-xl p-2.5">
                          <div>Cleanliness: <strong>{rev.subRatings.cleanliness}/5</strong></div>
                          <div>Meals & Linen: <strong>{rev.subRatings.mealsAndLinen}/5</strong></div>
                          <div>Host Vibe: <strong>{rev.subRatings.hostVibe}/5</strong></div>
                          <div>Gate & Verify: <strong>{rev.subRatings.gateAndVerificationSpeed}/5</strong></div>
                        </div>
                      )}

                      <p className="text-sm text-foreground leading-relaxed">{rev.text}</p>

                      {rev.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {rev.tags.map((t) => (
                            <span key={t} className="px-2 py-0.5 rounded-full bg-primary/10 text-primary text-[11px] font-medium">
                              {t}
                            </span>
                          ))}
                        </div>
                      )}

                      {rev.reply && (
                        <div className="rounded-xl bg-muted/70 border-l-2 border-primary p-3 text-xs">
                          <p className="font-semibold text-foreground mb-0.5">Host reply (single response):</p>
                          <p className="text-muted-foreground">{rev.reply.text}</p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Right: Offer & Booking Sidebar (FR-30, FR-32, FR-35, FR-36) */}
          <aside className="lg:col-span-5 lg:sticky lg:top-24">
            <form
              onSubmit={handleSendOffer}
              className="bg-card border border-border rounded-2xl p-6 shadow-md space-y-5"
            >
              <div className="flex items-baseline justify-between border-b border-border pb-4">
                <div>
                  <span className="text-2xl font-bold text-foreground tabular-nums">
                    ₹{listing.pricePerNight.toLocaleString('en-IN')}
                  </span>
                  <span className="text-xs text-muted-foreground"> / night listed</span>
                </div>
                <span className="text-xs font-semibold text-primary">
                  Offer band: ₹{minOffer}–₹{maxOffer}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="bk-checkin" className="block text-xs font-semibold text-foreground mb-1">
                    Check-in date
                  </label>
                  <input
                    id="bk-checkin"
                    type="date"
                    required
                    value={checkInDate}
                    onChange={(e) => setCheckInDate(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-border bg-background text-xs font-medium"
                  />
                </div>
                <div>
                  <label htmlFor="bk-nights" className="block text-xs font-semibold text-foreground mb-1">
                    Nights (min {listing.minNights})
                  </label>
                  <input
                    id="bk-nights"
                    type="number"
                    min={listing.minNights}
                    max={30}
                    required
                    value={nights}
                    onChange={(e) => setNights(Math.max(listing.minNights, Number(e.target.value)))}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-border bg-background text-xs font-medium tabular-nums"
                  />
                </div>
              </div>

              {/* Offer within configured band (FR-30) */}
              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <label htmlFor="bk-offer" className="font-semibold text-foreground">
                    Your Offer Price / Night
                  </label>
                  <span className="font-bold text-primary tabular-nums">
                    ₹{effectiveOffer.toLocaleString('en-IN')}
                  </span>
                </div>
                <input
                  id="bk-offer"
                  type="range"
                  min={minOffer}
                  max={maxOffer}
                  step={10}
                  value={effectiveOffer}
                  onChange={(e) => setOfferPrice(Number(e.target.value))}
                  className="w-full accent-primary"
                />
                <div className="flex justify-between text-[10px] text-muted-foreground tabular-nums">
                  <span>₹{minOffer} ({cfg.offer_band_min_pct}%)</span>
                  <span>Listed ₹{listing.pricePerNight}</span>
                  <span>₹{maxOffer} ({cfg.offer_band_max_pct}%)</span>
                </div>
              </div>

              {/* Optional Add-on Protection (FR-35) */}
              <label className="flex items-start gap-3 rounded-xl border border-border bg-background p-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeProtection}
                  onChange={(e) => setIncludeProtection(e.target.checked)}
                  className="mt-1 accent-primary w-4 h-4"
                />
                <div className="text-xs flex-1">
                  <div className="flex justify-between font-semibold text-foreground">
                    <span>Optional Stay Protection</span>
                    <span className="tabular-nums">+₹{cfg.protection_amount}</span>
                  </div>
                  <p className="text-muted-foreground mt-0.5">
                    Covers instant re-housing assistance if a mismatch is confirmed inside the {cfg.payout_hold_hours}h hold window.
                  </p>
                </div>
              </label>

              {/* Short Offer Note */}
              <div>
                <label htmlFor="bk-note" className="block text-xs font-semibold text-foreground mb-1">
                  Offer note to host (optional)
                </label>
                <textarea
                  id="bk-note"
                  rows={2}
                  value={offerNote}
                  onChange={(e) => setOfferNote(e.target.value)}
                  placeholder="Share arrival time or brief trip purpose..."
                  className="w-full p-2.5 rounded-xl border border-border bg-background text-xs resize-none"
                />
              </div>

              {/* Transparent Price Lines */}
              <div className="rounded-xl bg-muted/60 p-3.5 space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">
                    ₹{priceLines.nightlyRate} × {priceLines.nights} night(s)
                  </span>
                  <span className="font-medium tabular-nums">₹{priceLines.staySubtotal.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Guest booking fee</span>
                  <span className="font-medium tabular-nums">₹{priceLines.guestFee}</span>
                </div>
                {includeProtection && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Optional Stay Protection (add-on)</span>
                    <span className="font-medium tabular-nums">₹{priceLines.protectionFee}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-muted-foreground">
                    GST ({cfg.gst_pct}%{cfg.tax_inclusive ? ', included' : ''})
                  </span>
                  <span className="font-medium tabular-nums">₹{priceLines.gstAmount}</span>
                </div>
                <div className="flex justify-between pt-2 border-t border-border text-sm font-bold text-foreground">
                  <span>Total (Held in Escrow)</span>
                  <span className="tabular-nums">₹{priceLines.grandTotal.toLocaleString('en-IN')}</span>
                </div>
              </div>

              {/* Payout Split Transparency (FR-36) */}
              <div className="rounded-xl border border-border p-3 text-[11px] space-y-1">
                <p className="font-semibold text-foreground">Transparent Payout Split (released {cfg.payout_hold_hours}h after check-in)</p>
                {payoutLines.map((p) => (
                  <div key={p.party} className="flex justify-between text-muted-foreground">
                    <span>{p.label} ({p.pct}%)</span>
                    <span className="font-medium text-foreground tabular-nums">₹{p.amount}</span>
                  </div>
                ))}
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[48px] rounded-xl bg-accent text-accent-foreground text-sm font-semibold hover:bg-accent/90 disabled:opacity-50 transition-colors"
              >
                {!user
                  ? 'Sign in to Send Offer & Book'
                  : !user.verified
                  ? 'Complete KYC to Book'
                  : submitting
                  ? 'Sending Offer...'
                  : `Send Offer · ₹${priceLines.grandTotal.toLocaleString('en-IN')}`}
              </button>

              <p className="text-[11px] text-center text-muted-foreground">
                Up to {cfg.max_counter_rounds} counter rounds allowed · Funds held until {cfg.payout_hold_hours}h after selfie check-in.
              </p>
            </form>
          </aside>
        </div>
      </main>
    </>
  );
}
