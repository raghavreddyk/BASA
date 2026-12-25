import { Link } from 'react-router';
import { Heart, MapPin, ShieldCheck, Star, Sparkles, Award, Moon, Camera } from 'lucide-react';
import { toast } from 'sonner';
import {
  type NestConfig,
  type NestListing,
  getAudienceLabel,
  isListingNewHost,
  isListingTopRated,
} from '@/lib/nest-types';
import { useCurrentUser, useNestStore } from '@/lib/nest-store';

interface ListingCardProps {
  listing: NestListing;
  config: NestConfig;
  searchQuery?: string;
}

export function audienceBadgeClasses(rule: NestListing['audienceRule']): string {
  if (rule === 'women_only') {
    return 'bg-[hsl(var(--chip-women-bg))] text-[hsl(var(--chip-women-fg))]';
  }
  if (rule === 'men_only') {
    return 'bg-[hsl(var(--chip-men-bg))] text-[hsl(var(--chip-men-fg))]';
  }
  return 'bg-[hsl(var(--chip-unisex-bg))] text-[hsl(var(--chip-unisex-fg))]';
}

export default function ListingCard({ listing, config, searchQuery = '' }: ListingCardProps) {
  const user = useCurrentUser();
  const snapshot = useNestStore((s) => s.snapshot);
  const toggleSaved = useNestStore((s) => s.toggleSaved);

  const isSaved =
    !!user &&
    !!snapshot?.savedItems.some((s) => s.userId === user.id && s.listingId === listing.id);
  const topRated = isListingTopRated(listing, config);
  const newHost = isListingNewHost(listing);
  const coverUrl = listing.media[0]?.url || '/airo-assets/images/pages/home/property-large';

  async function handleSaveClick(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      toast.error('Please sign in to save stays to your account.');
      return;
    }
    try {
      const saved = await toggleSaved(listing.id);
      toast.success(saved ? 'Saved to your list' : 'Removed from saved list');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to save');
    }
  }

  return (
    <article className="group bg-card border border-border rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-shadow flex flex-col">
      <div className="relative aspect-[16/10] bg-muted overflow-hidden">
        <Link to={`/properties/${listing.id}${searchQuery}`} className="block w-full h-full">
          <img
            src={coverUrl}
            alt={listing.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            loading="lazy"
          />
        </Link>

        {/* Top-left badges */}
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5 pointer-events-none">
          <span className={`px-2.5 py-1 rounded-full text-[11px] font-semibold shadow-sm ${audienceBadgeClasses(listing.audienceRule)}`}>
            {getAudienceLabel(listing.audienceRule)}
          </span>
          {topRated && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-foreground text-card shadow-sm">
              <Award size={11} className="text-warning" /> Top-Rated
            </span>
          )}
          {newHost && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-accent text-accent-foreground shadow-sm">
              <Sparkles size={11} /> New Host
            </span>
          )}
        </div>

        {/* Save button */}
        <button
          type="button"
          onClick={handleSaveClick}
          aria-label={isSaved ? 'Remove from saved' : 'Save listing'}
          className="absolute top-3 right-3 w-11 h-11 rounded-full bg-card/90 backdrop-blur border border-border flex items-center justify-center shadow-sm hover:scale-105 transition-transform"
        >
          <Heart
            size={18}
            className={isSaved ? 'text-accent fill-accent' : 'text-foreground'}
          />
        </button>

        {/* Live media indicator */}
        <span className="absolute bottom-2.5 left-3 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-black/65 text-white text-[10px] font-medium">
          <Camera size={11} /> Live-captured
        </span>
      </div>

      <div className="p-4 flex-1 flex flex-col">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-xs text-muted-foreground flex items-center gap-1">
              <MapPin size={12} className="text-primary shrink-0" />
              {listing.area} · {listing.type}
            </p>
            <Link to={`/properties/${listing.id}${searchQuery}`}>
              <h3 className="text-base font-bold text-foreground group-hover:text-primary transition-colors mt-0.5 line-clamp-1">
                {listing.title}
              </h3>
            </Link>
          </div>

          <div className="text-right shrink-0">
            <p className="text-lg font-bold text-foreground tabular-nums">
              ₹{listing.pricePerNight.toLocaleString('en-IN')}
            </p>
            <p className="text-[11px] text-muted-foreground">/ night</p>
          </div>
        </div>

        {/* Rating, Review count, Trust Score, Min stay (FR-26) */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-muted-foreground mt-3">
          <span className="inline-flex items-center gap-1 font-semibold text-foreground">
            <Star size={13} className="text-warning fill-warning" />
            {listing.reviewCount > 0 ? listing.rating.toFixed(1) : 'New'}
            <span className="font-normal text-muted-foreground">({listing.reviewCount})</span>
          </span>
          <span className="inline-flex items-center gap-1 text-primary font-semibold">
            <ShieldCheck size={13} /> Trust {listing.hostTrustScore}
          </span>
          <span className="inline-flex items-center gap-1">
            <Moon size={12} /> Min {listing.minNights} {listing.minNights === 1 ? 'night' : 'nights'}
          </span>
        </div>

        {/* Amenity chips (FR-26) */}
        <div className="flex flex-wrap gap-1.5 mt-3 pt-3 border-t border-border">
          {listing.amenities.slice(0, 4).map((am) => (
            <span
              key={am}
              className="px-2 py-0.5 rounded-full bg-muted text-muted-foreground text-[11px] font-medium"
            >
              {am}
            </span>
          ))}
          {listing.amenities.length > 4 && (
            <span className="px-2 py-0.5 rounded-full bg-muted text-muted-foreground text-[11px]">
              +{listing.amenities.length - 4}
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
