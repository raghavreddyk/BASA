import { Helmet } from '@dr.pogodin/react-helmet';
import { Link } from 'react-router';
import { useMemo, useState } from 'react';
import { motion, useReducedMotion, type PanInfo } from 'motion/react';
import { Heart, X, RotateCcw, MapPin, Star, ShieldCheck, Moon, ExternalLink } from 'lucide-react';
import { toast } from 'sonner';
import { useCurrentUser, useNestStore } from '@/lib/nest-store';
import {
  canUserSeeListing,
  getAudienceLabel,
  isListingNewHost,
  isListingTopRated,
} from '@/lib/nest-types';
import { audienceBadgeClasses } from '@/components/ListingCard';

/**
 * FR-24 & APP-04: Swipe Discovery Deck
 * - Swipe right saves, swipe left skips, with accessible button fallbacks
 * - Respects prefers-reduced-motion
 * - Strictly enforces audience visibility rule (FR-23)
 */
export default function DiscoverPage() {
  const prefersReducedMotion = useReducedMotion();
  const user = useCurrentUser();
  const snapshot = useNestStore((s) => s.snapshot);
  const toggleSaved = useNestStore((s) => s.toggleSaved);

  const [skippedIds, setSkippedIds] = useState<string[]>([]);
  const [exitDir, setExitDir] = useState<'left' | 'right' | null>(null);

  const deck = useMemo(() => {
    if (!snapshot) return [];
    const savedSet = new Set(
      user ? snapshot.savedItems.filter((s) => s.userId === user.id).map((s) => s.listingId) : []
    );
    return snapshot.listings.filter(
      (l) =>
        l.status === 'active' &&
        canUserSeeListing(l, user) &&
        !skippedIds.includes(l.id) &&
        !savedSet.has(l.id)
    );
  }, [snapshot, user, skippedIds]);

  const current = deck[0] ?? null;

  async function handleSave() {
    if (!current) return;
    if (!user) {
      toast.error('Sign in to save stays as you swipe.');
      return;
    }
    setExitDir('right');
    setTimeout(async () => {
      try {
        await toggleSaved(current.id, true);
        toast.success(`Saved "${current.title}"!`);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Unable to save');
      } finally {
        setExitDir(null);
      }
    }, prefersReducedMotion ? 0 : 180);
  }

  function handleSkip() {
    if (!current) return;
    setExitDir('left');
    setTimeout(() => {
      setSkippedIds((prev) => [...prev, current.id]);
      setExitDir(null);
    }, prefersReducedMotion ? 0 : 180);
  }

  function handleDragEnd(_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) {
    if (info.offset.x > 100) {
      void handleSave();
    } else if (info.offset.x < -100) {
      handleSkip();
    }
  }

  return (
    <>
      <Helmet>
        <title>Swipe Discovery — BASA</title>
      </Helmet>

      <main className="max-w-lg mx-auto px-4 py-8 md:py-10">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Swipe Discovery</h1>
            <p className="text-xs text-muted-foreground">
              Swipe right to save, left to skip — or use the buttons below.
            </p>
          </div>
          <Link to="/saved" className="text-xs font-semibold text-primary hover:underline">
            View Saved →
          </Link>
        </div>

        {current && snapshot ? (
          <div className="space-y-5">
            <motion.div
              key={current.id}
              drag={prefersReducedMotion ? false : 'x'}
              dragConstraints={{ left: 0, right: 0 }}
              onDragEnd={handleDragEnd}
              animate={
                exitDir === 'right'
                  ? { x: 260, opacity: 0, rotate: 8 }
                  : exitDir === 'left'
                  ? { x: -260, opacity: 0, rotate: -8 }
                  : { x: 0, opacity: 1, rotate: 0 }
              }
              transition={{ duration: prefersReducedMotion ? 0 : 0.2 }}
              className="bg-card border border-border rounded-3xl overflow-hidden shadow-lg select-none cursor-grab active:cursor-grabbing"
            >
              <div className="relative aspect-[4/3] bg-muted">
                <img
                  src={current.media[0]?.url || '/airo-assets/images/pages/home/property-large'}
                  alt={current.title}
                  className="w-full h-full object-cover pointer-events-none"
                />
                <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                  <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${audienceBadgeClasses(current.audienceRule)}`}>
                    {getAudienceLabel(current.audienceRule)}
                  </span>
                  {isListingTopRated(current, snapshot.config) && (
                    <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-foreground text-card">
                      Top-Rated
                    </span>
                  )}
                  {isListingNewHost(current) && (
                    <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-accent text-accent-foreground">
                      New Host
                    </span>
                  )}
                </div>
                <div className="absolute bottom-3 right-3 rounded-xl bg-foreground/90 text-card px-3 py-1.5 text-sm font-bold tabular-nums">
                  ₹{current.pricePerNight.toLocaleString('en-IN')} / night
                </div>
              </div>

              <div className="p-5 space-y-3">
                <div>
                  <p className="text-xs text-muted-foreground flex items-center gap-1">
                    <MapPin size={13} className="text-primary" />
                    {current.area} · {current.type}
                  </p>
                  <h2 className="text-xl font-bold text-foreground mt-0.5">{current.title}</h2>
                </div>

                <p className="text-xs text-muted-foreground leading-relaxed line-clamp-3">
                  {current.description}
                </p>

                <div className="flex flex-wrap items-center gap-3 text-xs">
                  <span className="inline-flex items-center gap-1 font-semibold">
                    <Star size={14} className="text-warning fill-warning" />
                    {current.reviewCount > 0 ? `${current.rating.toFixed(1)} (${current.reviewCount})` : 'New'}
                  </span>
                  <span className="inline-flex items-center gap-1 text-primary font-semibold">
                    <ShieldCheck size={14} /> Trust {current.hostTrustScore}
                  </span>
                  <span className="inline-flex items-center gap-1 text-muted-foreground">
                    <Moon size={13} /> Min {current.minNights}n
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5 pt-2">
                  {current.amenities.slice(0, 5).map((a) => (
                    <span key={a} className="px-2.5 py-0.5 rounded-full bg-muted text-muted-foreground text-[11px]">
                      {a}
                    </span>
                  ))}
                </div>
              </div>
            </motion.div>

            {/* Accessible Button Controls (APP-04 fallback) */}
            <div className="flex items-center justify-center gap-4">
              <button
                type="button"
                onClick={handleSkip}
                aria-label="Skip listing"
                className="w-16 h-16 rounded-full border-2 border-border bg-card hover:bg-muted text-muted-foreground hover:text-destructive flex items-center justify-center shadow-sm transition-colors"
              >
                <X size={26} />
              </button>

              <Link
                to={`/properties/${current.id}`}
                aria-label="Inspect full listing details"
                className="px-5 min-h-[48px] rounded-full border border-border bg-card hover:bg-muted text-xs font-semibold flex items-center gap-1.5"
              >
                Details <ExternalLink size={14} />
              </Link>

              <button
                type="button"
                onClick={() => void handleSave()}
                aria-label="Save listing"
                className="w-16 h-16 rounded-full bg-accent text-accent-foreground hover:bg-accent/90 flex items-center justify-center shadow-md transition-transform active:scale-95"
              >
                <Heart size={26} className="fill-current" />
              </button>
            </div>

            <p className="text-center text-xs text-muted-foreground">
              {deck.length} eligible stay{deck.length === 1 ? '' : 's'} left in deck
            </p>
          </div>
        ) : (
          <div className="rounded-3xl border border-border bg-card p-10 text-center space-y-4">
            <h2 className="text-lg font-bold text-foreground">You’ve seen every eligible stay!</h2>
            <p className="text-xs text-muted-foreground">
              Check your saved list to send an offer, or reset skipped cards to browse again.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => setSkippedIds([])}
                className="px-4 py-2.5 rounded-xl border border-border text-xs font-semibold inline-flex items-center gap-1.5 min-h-[44px]"
              >
                <RotateCcw size={14} /> Reset Deck
              </button>
              <Link
                to="/saved"
                className="px-5 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold inline-flex items-center min-h-[44px]"
              >
                Go to Saved List
              </Link>
            </div>
          </div>
        )}
      </main>
    </>
  );
}
