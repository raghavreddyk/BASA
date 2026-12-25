import { Helmet } from '@dr.pogodin/react-helmet';
import { Link, useNavigate } from 'react-router';
import { motion } from 'motion/react';
import {
  MapPin,
  Calendar,
  Moon,
  ArrowRight,
  ShieldCheck,
  Compass,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNestStore } from '@/lib/nest-store';
import { BENGALURU_AREAS, type ListingType } from '@/lib/nest-types';

const CATEGORY_SHORTCUTS: { label: ListingType; desc: string }[] = [
  { label: 'PG Bed', desc: 'From ₹450/night' },
  { label: 'Co-living', desc: 'Private furnished rooms' },
  { label: 'Studio Flat', desc: 'Work-ready kitchens' },
  { label: 'Flat', desc: 'Full 1BHK stays' },
];

export default function HomePage() {
  const navigate = useNavigate();
  const trackFunnel = useNestStore((s) => s.trackFunnel);

  const [area, setArea] = useState('All Areas');
  const [checkIn, setCheckIn] = useState(() => new Date(Date.now() + 86400_000).toISOString().slice(0, 10));
  const [nights, setNights] = useState(2);

  useEffect(() => {
    trackFunnel('landing');
  }, [trackFunnel]);

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    trackFunnel('search');
    const params = new URLSearchParams();
    if (area !== 'All Areas') params.set('area', area);
    if (checkIn) params.set('checkIn', checkIn);
    params.set('nights', String(nights));
    navigate(`/properties?${params.toString()}`);
  }

  return (
    <>
      <Helmet>
        <title>BASA — Verified Short Stays in Bengaluru | Project Nest</title>
        <meta
          name="description"
          content="Book verified PG beds, co-living rooms and studio flats in Bengaluru starting from 1 night. Live-captured media, verified identities, escrow hold protection."
        />
      </Helmet>

      <main>
        <section className="relative min-h-[calc(100vh-64px)] flex flex-col justify-center overflow-hidden">
          <img
            src="/airo-assets/images/pages/home/hero"
            alt="Verified residential short stay in Bengaluru"
            className="absolute inset-0 w-full h-full object-cover"
            loading="eager"
            fetchPriority="high"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-black/25 pointer-events-none" />

          <div className="relative z-10 max-w-7xl mx-auto px-4 md:px-6 py-12 md:py-16 w-full">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="max-w-3xl mb-7"
            >
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 backdrop-blur text-white px-3 py-1 text-xs font-semibold mb-3">
                <ShieldCheck size={14} className="text-emerald-300" />
                Bengaluru MVP · Verified Hosts & Guests · From 1 Night
              </span>
              <h1 className="text-3xl sm:text-5xl md:text-6xl font-bold text-white leading-tight mb-3">
                Find, trust & book a verified stay in under two minutes.
              </h1>
              <p className="text-white/85 text-sm sm:text-lg max-w-xl leading-relaxed">
                Live-captured photos only, KYC-verified hosts & guests, offer-based pricing, and escrow hold protection until you check in.
              </p>
            </motion.div>

            {/* Search bar: Area, Check-in, Nights */}
            <motion.form
              onSubmit={handleSearch}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.12 }}
              className="bg-card rounded-2xl p-3 sm:p-4 max-w-3xl w-full shadow-2xl border border-border/60"
            >
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                <label className="sm:col-span-4 flex items-center gap-2 border border-border rounded-xl px-3.5 bg-background min-h-[48px]">
                  <MapPin size={16} className="text-primary shrink-0" />
                  <select
                    aria-label="Area in Bengaluru"
                    value={area}
                    onChange={(e) => setArea(e.target.value)}
                    className="w-full bg-transparent text-sm font-medium text-foreground focus:outline-none"
                  >
                    <option value="All Areas">All Bengaluru Areas</option>
                    {BENGALURU_AREAS.map((a) => (
                      <option key={a} value={a}>
                        {a}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="sm:col-span-3 flex items-center gap-2 border border-border rounded-xl px-3 bg-background min-h-[48px]">
                  <Calendar size={16} className="text-primary shrink-0" />
                  <input
                    aria-label="Check-in date"
                    type="date"
                    value={checkIn}
                    onChange={(e) => setCheckIn(e.target.value)}
                    className="w-full bg-transparent text-sm font-medium text-foreground focus:outline-none"
                  />
                </label>

                <label className="sm:col-span-3 flex items-center gap-2 border border-border rounded-xl px-3 bg-background min-h-[48px]">
                  <Moon size={15} className="text-primary shrink-0" />
                  <select
                    aria-label="Number of nights"
                    value={nights}
                    onChange={(e) => setNights(Number(e.target.value))}
                    className="w-full bg-transparent text-sm font-medium text-foreground focus:outline-none"
                  >
                    {[1, 2, 3, 5, 7, 14].map((n) => (
                      <option key={n} value={n}>
                        {n} {n === 1 ? 'night' : 'nights'}
                      </option>
                    ))}
                  </select>
                </label>

                <button
                  type="submit"
                  className="sm:col-span-2 min-h-[48px] rounded-xl bg-accent text-accent-foreground text-sm font-semibold hover:bg-accent/90 transition-colors flex items-center justify-center gap-1.5"
                >
                  Search <ArrowRight size={15} />
                </button>
              </div>

              {/* Category shortcuts */}
              <div className="flex flex-wrap items-center gap-2 mt-3 pt-3 border-t border-border">
                <span className="text-xs font-medium text-muted-foreground mr-1">Shortcuts:</span>
                {CATEGORY_SHORTCUTS.map((cat) => (
                  <Link
                    key={cat.label}
                    to={`/properties?type=${encodeURIComponent(cat.label)}`}
                    className="px-3 py-1.5 rounded-full bg-muted hover:bg-primary/10 hover:text-primary text-xs font-semibold text-foreground transition-colors"
                  >
                    {cat.label}
                  </Link>
                ))}
                <Link
                  to="/discover"
                  className="ml-auto inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-primary/10 text-primary text-xs font-semibold hover:bg-primary/20 transition-colors"
                >
                  <Compass size={13} /> Try Swipe Deck
                </Link>
              </div>
            </motion.form>
          </div>
        </section>
      </main>
    </>
  );
}
