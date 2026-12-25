import { Helmet } from '@dr.pogodin/react-helmet';
import { Link } from 'react-router';
import { Trash2, ArrowRight, Bookmark, MapPin, Star, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { useCurrentUser, useNestStore } from '@/lib/nest-store';
import { canUserSeeListing, getAudienceLabel } from '@/lib/nest-types';
import { audienceBadgeClasses } from '@/components/ListingCard';

/**
 * FR-25: Saved list with book and remove actions, stored per account.
 */
export default function SavedPage() {
  const user = useCurrentUser();
  const snapshot = useNestStore((s) => s.snapshot);
  const toggleSaved = useNestStore((s) => s.toggleSaved);

  if (!user) {
    return (
      <main className="max-w-xl mx-auto px-4 py-16 text-center">
        <Bookmark size={36} className="mx-auto text-primary mb-3" />
        <h1 className="text-2xl font-bold mb-2">Sign in to view your saved stays</h1>
        <p className="text-sm text-muted-foreground mb-6">
          Your saved stays sync across devices per account.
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

  const savedListings = (snapshot?.savedItems ?? [])
    .filter((s) => s.userId === user.id)
    .map((s) => snapshot?.listings.find((l) => l.id === s.listingId))
    .filter((l): l is NonNullable<typeof l> => Boolean(l && canUserSeeListing(l, user)));

  return (
    <>
      <Helmet>
        <title>Saved Stays — BASA</title>
      </Helmet>

      <main className="max-w-5xl mx-auto px-4 md:px-6 py-8 md:py-10">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Saved List</h1>
            <p className="text-xs text-muted-foreground">
              {savedListings.length} saved stay{savedListings.length === 1 ? '' : 's'} for {user.name}
            </p>
          </div>
          <Link
            to="/discover"
            className="text-xs font-semibold text-primary hover:underline"
          >
            Swipe more stays →
          </Link>
        </div>

        {savedListings.length === 0 ? (
          <div className="rounded-2xl border border-border bg-card p-12 text-center space-y-3">
            <Bookmark size={32} className="mx-auto text-muted-foreground" />
            <p className="text-base font-bold text-foreground">No saved listings yet</p>
            <p className="text-xs text-muted-foreground">
              Swipe right in Discover or tap the heart icon on any stay to shortlist it here.
            </p>
            <Link
              to="/discover"
              className="inline-flex items-center justify-center min-h-[44px] px-5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold"
            >
              Open Swipe Discovery
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {savedListings.map((listing) => (
              <div
                key={listing.id}
                className="bg-card border border-border rounded-2xl p-4 flex flex-col sm:flex-row gap-4 items-start sm:items-center"
              >
                <img
                  src={listing.media[0]?.url || '/airo-assets/images/pages/home/property-large'}
                  alt={listing.title}
                  className="w-full sm:w-44 h-32 rounded-xl object-cover shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${audienceBadgeClasses(listing.audienceRule)}`}>
                      {getAudienceLabel(listing.audienceRule)}
                    </span>
                    <span className="text-xs text-muted-foreground flex items-center gap-1">
                      <MapPin size={12} className="text-primary" /> {listing.area} · {listing.type}
                    </span>
                  </div>
                  <h2 className="text-lg font-bold text-foreground truncate">{listing.title}</h2>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground mt-1">
                    <span className="font-bold text-foreground text-sm tabular-nums">
                      ₹{listing.pricePerNight.toLocaleString('en-IN')}/night
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Star size={12} className="text-warning fill-warning" />
                      {listing.reviewCount > 0 ? `${listing.rating} (${listing.reviewCount})` : 'New'}
                    </span>
                    <span className="inline-flex items-center gap-1 text-primary font-semibold">
                      <ShieldCheck size={12} /> Trust {listing.hostTrustScore}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <Link
                    to={`/properties/${listing.id}`}
                    className="flex-1 sm:flex-initial min-h-[44px] px-5 rounded-xl bg-accent text-accent-foreground text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-accent/90"
                  >
                    Book / Offer <ArrowRight size={14} />
                  </Link>
                  <button
                    type="button"
                    aria-label={`Remove ${listing.title} from saved`}
                    onClick={async () => {
                      await toggleSaved(listing.id);
                      toast.success('Removed from saved list');
                    }}
                    className="min-h-[44px] min-w-[44px] rounded-xl border border-border hover:bg-destructive/10 hover:text-destructive flex items-center justify-center transition-colors"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </>
  );
}
