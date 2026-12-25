import { Helmet } from '@dr.pogodin/react-helmet';
import { Link, useSearchParams } from 'react-router';
import { useEffect, useMemo, useState } from 'react';
import {
  MapPin,
  Calendar,
  Moon,
  SlidersHorizontal,
  Compass,
  ShieldAlert,
  RotateCcw,
} from 'lucide-react';
import { useCurrentUser, useNestStore } from '@/lib/nest-store';
import {
  BENGALURU_AREAS,
  canUserSeeListing,
  isListingTopRated,
  type AudienceRule,
  type ListingType,
} from '@/lib/nest-types';
import ListingCard from '@/components/ListingCard';

export default function PropertiesPage() {
  const [searchParams] = useSearchParams();
  const user = useCurrentUser();
  const snapshot = useNestStore((s) => s.snapshot);
  const trackFunnel = useNestStore((s) => s.trackFunnel);

  const [area, setArea] = useState(searchParams.get('area') || 'All Areas');
  const [checkIn, setCheckIn] = useState(
    searchParams.get('checkIn') || new Date(Date.now() + 86400_000).toISOString().slice(0, 10)
  );
  const [nights, setNights] = useState(Number(searchParams.get('nights') || '1'));
  const [listingType, setListingType] = useState<string>(searchParams.get('type') || 'All');
  const [audienceFilter, setAudienceFilter] = useState<'all' | AudienceRule>('all');
  const [maxPrice, setMaxPrice] = useState<number>(3000);
  const [minNightsFilter, setMinNightsFilter] = useState<number>(0);
  const [topRatedOnly, setTopRatedOnly] = useState(false);
  const [sortBy, setSortBy] = useState<'recommended' | 'rating' | 'price_asc' | 'price_desc'>(
    'recommended'
  );

  useEffect(() => {
    trackFunnel('search');
  }, [trackFunnel]);

  const filtered = useMemo(() => {
    if (!snapshot) return [];
    const cfg = snapshot.config;
    return snapshot.listings
      .filter((l) => l.status === 'active' && canUserSeeListing(l, user))
      .filter((l) => area === 'All Areas' || l.area === area)
      .filter((l) => listingType === 'All' || l.type === listingType)
      .filter((l) => audienceFilter === 'all' || l.audienceRule === audienceFilter)
      .filter((l) => l.pricePerNight <= maxPrice)
      .filter((l) => (minNightsFilter > 0 ? l.minNights <= minNightsFilter : l.minNights <= Math.max(nights, 14)))
      .filter((l) => !topRatedOnly || isListingTopRated(l, cfg))
      .sort((a, b) => {
        if (sortBy === 'rating') return b.rating - a.rating || b.reviewCount - a.reviewCount;
        if (sortBy === 'price_asc') return a.pricePerNight - b.pricePerNight;
        if (sortBy === 'price_desc') return b.pricePerNight - a.pricePerNight;
        // Recommended: Trust score + rating + top-rated boost
        const scoreA = a.hostTrustScore + a.rating * 10 + (isListingTopRated(a, cfg) ? 15 : 0);
        const scoreB = b.hostTrustScore + b.rating * 10 + (isListingTopRated(b, cfg) ? 15 : 0);
        return scoreB - scoreA;
      });
  }, [snapshot, user, area, listingType, audienceFilter, maxPrice, minNightsFilter, nights, topRatedOnly, sortBy]);

  function resetAll() {
    setArea('All Areas');
    setListingType('All');
    setAudienceFilter('all');
    setMaxPrice(3000);
    setMinNightsFilter(0);
    setTopRatedOnly(false);
    setSortBy('recommended');
  }

  const queryCarry = `?checkIn=${encodeURIComponent(checkIn)}&nights=${nights}`;

  return (
    <>
      <Helmet>
        <title>Search Verified Stays in Bengaluru — BASA</title>
        <meta
          name="description"
          content="Search and filter verified PG beds, co-living rooms, and studio flats in Bengaluru by area, check-in date, price, audience rule, minimum stay, and top-rated."
        />
      </Helmet>

      <main className="max-w-7xl mx-auto px-4 md:px-6 py-8">
        {/* Top Search Bar (FR-20) */}
        <section className="bg-card border border-border rounded-2xl p-4 sm:p-5 shadow-sm mb-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h1 className="text-2xl font-bold text-foreground">Search Verified Stays</h1>
              <p className="text-xs text-muted-foreground">
                Showing {filtered.length} eligible stay{filtered.length === 1 ? '' : 's'} in Bengaluru
              </p>
            </div>
            <Link
              to="/discover"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary/10 text-primary text-xs font-semibold hover:bg-primary/20 min-h-[40px]"
            >
              <Compass size={15} /> Switch to Swipe Deck
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
            {/* Area */}
            <label className="flex items-center gap-2 border border-border rounded-xl px-3 bg-background min-h-[44px]">
              <MapPin size={15} className="text-primary shrink-0" />
              <select
                aria-label="Filter by area"
                value={area}
                onChange={(e) => setArea(e.target.value)}
                className="w-full bg-transparent text-xs font-medium focus:outline-none"
              >
                <option value="All Areas">All Areas</option>
                {BENGALURU_AREAS.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </label>

            {/* Check-in date */}
            <label className="flex items-center gap-2 border border-border rounded-xl px-3 bg-background min-h-[44px]">
              <Calendar size={15} className="text-primary shrink-0" />
              <input
                aria-label="Check-in date"
                type="date"
                value={checkIn}
                onChange={(e) => setCheckIn(e.target.value)}
                className="w-full bg-transparent text-xs font-medium focus:outline-none"
              />
            </label>

            {/* Nights */}
            <label className="flex items-center gap-2 border border-border rounded-xl px-3 bg-background min-h-[44px]">
              <Moon size={15} className="text-primary shrink-0" />
              <select
                aria-label="Nights"
                value={nights}
                onChange={(e) => setNights(Number(e.target.value))}
                className="w-full bg-transparent text-xs font-medium focus:outline-none"
              >
                {[1, 2, 3, 5, 7, 14].map((n) => (
                  <option key={n} value={n}>
                    {n} {n === 1 ? 'night' : 'nights'}
                  </option>
                ))}
              </select>
            </label>

            {/* Listing type (FR-21) */}
            <select
              aria-label="Listing type"
              value={listingType}
              onChange={(e) => setListingType(e.target.value)}
              className="border border-border rounded-xl px-3 bg-background text-xs font-medium min-h-[44px]"
            >
              <option value="All">All Stay Types</option>
              {(['PG Bed', 'Co-living', 'Studio Flat', 'Flat'] as ListingType[]).map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>

            {/* Audience filter (FR-21 & FR-23) */}
            <select
              aria-label="Audience rule"
              value={audienceFilter}
              onChange={(e) => setAudienceFilter(e.target.value as 'all' | AudienceRule)}
              className="border border-border rounded-xl px-3 bg-background text-xs font-medium min-h-[44px]"
            >
              <option value="all">All Eligible Rules</option>
              <option value="unrestricted">Unrestricted</option>
              {user?.verified && user.verifiedAttribute === 'female' && (
                <option value="women_only">Women Only</option>
              )}
              {user?.verified && user.verifiedAttribute === 'male' && (
                <option value="men_only">Men Only</option>
              )}
            </select>

            {/* Sort (FR-22) */}
            <select
              aria-label="Sort results"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="border border-border rounded-xl px-3 bg-background text-xs font-medium min-h-[44px]"
            >
              <option value="recommended">Sort: Recommended</option>
              <option value="rating">Sort: Highest Rating</option>
              <option value="price_asc">Sort: Price Low → High</option>
              <option value="price_desc">Sort: Price High → Low</option>
            </select>
          </div>

          {/* Secondary Filter Row: Price slider, Min Nights, Top-Rated (FR-21) */}
          <div className="flex flex-wrap items-center gap-4 mt-4 pt-3 border-t border-border text-xs">
            <div className="flex items-center gap-2">
              <SlidersHorizontal size={14} className="text-primary" />
              <label htmlFor="price-range" className="font-medium text-muted-foreground">
                Max Price: <strong className="text-foreground tabular-nums">₹{maxPrice}/night</strong>
              </label>
              <input
                id="price-range"
                type="range"
                min={400}
                max={3000}
                step={50}
                value={maxPrice}
                onChange={(e) => setMaxPrice(Number(e.target.value))}
                className="accent-primary"
              />
            </div>

            <label className="flex items-center gap-1.5">
              <span className="text-muted-foreground font-medium">Min Stay:</span>
              <select
                value={minNightsFilter}
                onChange={(e) => setMinNightsFilter(Number(e.target.value))}
                className="border border-border rounded-lg px-2 py-1 bg-background text-xs font-medium"
              >
                <option value={0}>Any</option>
                {(snapshot?.config.min_nights_options ?? [1, 2, 3, 5, 7]).map((m) => (
                  <option key={m} value={m}>
                    Up to {m} {m === 1 ? 'night' : 'nights'}
                  </option>
                ))}
              </select>
            </label>

            <label className="inline-flex items-center gap-2 cursor-pointer min-h-[36px]">
              <input
                type="checkbox"
                checked={topRatedOnly}
                onChange={(e) => setTopRatedOnly(e.target.checked)}
                className="rounded accent-primary w-4 h-4"
              />
              <span className="font-medium text-foreground">
                Top-Rated only ({snapshot?.config.top_rated_min_avg ?? 4.7}★+, {snapshot?.config.top_rated_min_reviews ?? 10}+ reviews)
              </span>
            </label>

            <button
              type="button"
              onClick={resetAll}
              className="ml-auto inline-flex items-center gap-1 text-primary font-semibold hover:underline min-h-[36px]"
            >
              <RotateCcw size={13} /> Reset filters
            </button>
          </div>
        </section>

        {/* Audience visibility explainer (FR-23) */}
        {!user?.verified && (
          <div className="mb-6 rounded-xl border border-primary/25 bg-primary/5 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
            <p className="flex items-center gap-2 text-foreground">
              <ShieldAlert size={16} className="text-primary shrink-0" />
              <span>
                <strong>Unverified guest view:</strong> You are seeing <strong>Unrestricted</strong> stays only. Complete KYC to unlock verified gender-specific listings.
              </span>
            </p>
            <Link to="/auth" className="text-primary font-semibold hover:underline">
              Verify Identity →
            </Link>
          </div>
        )}

        {/* Listing Grid */}
        {snapshot && filtered.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((listing) => (
              <ListingCard
                key={listing.id}
                listing={listing}
                config={snapshot.config}
                searchQuery={queryCarry}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-border bg-card p-12 text-center space-y-3">
            <p className="text-base font-bold text-foreground">No matching stays found</p>
            <p className="text-xs text-muted-foreground">
              Try widening your budget, switching areas, or clearing filters.
            </p>
            <button
              type="button"
              onClick={resetAll}
              className="px-5 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold min-h-[44px]"
            >
              Clear all filters
            </button>
          </div>
        )}
      </main>
    </>
  );
}
