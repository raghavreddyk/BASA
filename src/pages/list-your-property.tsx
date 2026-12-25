import { Helmet } from '@dr.pogodin/react-helmet';
import { Link, useNavigate } from 'react-router';
import { useState } from 'react';
import { Building2, Calculator, Camera, ShieldCheck, Wallet, ArrowRight } from 'lucide-react';
import { toast } from 'sonner';
import { useCurrentUser, useNestStore } from '@/lib/nest-store';
import { BENGALURU_AREAS } from '@/lib/nest-types';

/**
 * WEB-06: Host sign-up funnel with a clear earnings explanation and a short form
 */
export default function ListYourPropertyPage() {
  const navigate = useNavigate();
  const user = useCurrentUser();
  const snapshot = useNestStore((s) => s.snapshot);
  const updateProfile = useNestStore((s) => s.updateProfile);

  const cfg = snapshot?.config;
  const [nightlyPrice, setNightlyPrice] = useState(800);
  const [bookedNightsPerMonth, setBookedNightsPerMonth] = useState(18);
  const [hasApprover, setHasApprover] = useState(false);
  const [hasCooccupant, setHasCooccupant] = useState(false);

  // Short host sign-up form
  const [hostName, setHostName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '+91');
  const [area, setArea] = useState<string>(BENGALURU_AREAS[0]);
  const [unitType, setUnitType] = useState('Co-living Room');

  const platformPct = cfg?.platform_fee_pct ?? 10;
  const approverPct = hasApprover ? cfg?.approver_share_pct ?? 10 : 0;
  const cooccupantPct = hasCooccupant ? cfg?.cooccupant_share_pct ?? 5 : 0;
  const hostPct = Math.max(0, 100 - platformPct - approverPct - cooccupantPct);

  const grossMonthly = nightlyPrice * bookedNightsPerMonth;
  const hostMonthlyEarnings = Math.round((grossMonthly * hostPct) / 100);

  async function handleStartHosting(e: React.FormEvent) {
    e.preventDefault();
    if (user) {
      await updateProfile({ enableHostRole: true });
      toast.success('Host role enabled! Capture live media to publish your first listing.');
      navigate('/host/create');
    } else {
      toast.info('Complete quick phone OTP & KYC to publish your listing.');
      navigate('/auth');
    }
  }

  return (
    <>
      <Helmet>
        <title>List Your Space — Host Earnings & Sign-Up | BASA</title>
        <meta name="description" content="List spare beds, PG rooms, or studio flats in Bengaluru in under 5 minutes. Transparent split payouts and verified guests." />
      </Helmet>

      <main className="max-w-6xl mx-auto px-4 md:px-6 py-10 md:py-14 space-y-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Interactive Earnings Explanation (WEB-06) */}
          <div className="lg:col-span-7 space-y-6">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary bg-primary/10 px-3 py-1 rounded-full mb-2">
                <Building2 size={13} /> Host in Under 5 Minutes
              </span>
              <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-3">
                Turn spare capacity into reliable monthly income.
              </h1>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Every guest is KYC-verified with visible ratings and on-time streaks before you approve. Payouts split automatically across host, property approver, and co-occupant after the {cfg?.payout_hold_hours ?? 12}-hour hold window.
              </p>
            </div>

            {/* Live Configurable Earnings Calculator */}
            <section className="bg-card border border-border rounded-2xl p-6 shadow-sm space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                  <Calculator size={17} className="text-primary" /> Transparent Earnings Calculator
                </h2>
                <span className="text-xs font-semibold text-primary">Your share: {hostPct}%</span>
              </div>

              <div className="space-y-4 text-xs">
                <div>
                  <div className="flex justify-between mb-1">
                    <span className="font-medium text-muted-foreground">Nightly price</span>
                    <strong className="text-foreground tabular-nums">₹{nightlyPrice}/night</strong>
                  </div>
                  <input
                    type="range"
                    min={350}
                    max={3000}
                    step={50}
                    value={nightlyPrice}
                    onChange={(e) => setNightlyPrice(Number(e.target.value))}
                    className="w-full accent-primary"
                  />
                </div>

                <div>
                  <div className="flex justify-between mb-1">
                    <span className="font-medium text-muted-foreground">Estimated nights booked / month</span>
                    <strong className="text-foreground tabular-nums">{bookedNightsPerMonth} nights</strong>
                  </div>
                  <input
                    type="range"
                    min={4}
                    max={28}
                    step={1}
                    value={bookedNightsPerMonth}
                    onChange={(e) => setBookedNightsPerMonth(Number(e.target.value))}
                    className="w-full accent-primary"
                  />
                </div>

                <div className="flex flex-wrap gap-4">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={hasApprover}
                      onChange={(e) => setHasApprover(e.target.checked)}
                      className="accent-primary w-4 h-4"
                    />
                    <span>Property Approver split ({cfg?.approver_share_pct ?? 10}%)</span>
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={hasCooccupant}
                      onChange={(e) => setHasCooccupant(e.target.checked)}
                      className="accent-primary w-4 h-4"
                    />
                    <span>Co-occupant split ({cfg?.cooccupant_share_pct ?? 5}%)</span>
                  </label>
                </div>
              </div>

              <div className="rounded-xl bg-primary/10 border border-primary/20 p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-primary">Estimated Monthly Host Payout</p>
                  <p className="text-3xl font-bold text-foreground tabular-nums">
                    ₹{hostMonthlyEarnings.toLocaleString('en-IN')}
                  </p>
                </div>
                <div className="text-xs text-muted-foreground space-y-0.5 text-right">
                  <p>Gross stays: ₹{grossMonthly.toLocaleString('en-IN')}</p>
                  <p>Platform fee: {platformPct}% · Hold: {cfg?.payout_hold_hours ?? 12}h post check-in</p>
                </div>
              </div>
            </section>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              {[
                { icon: Camera, title: 'Live Capture', desc: 'Room, washroom, entrance & pan clip in 2 mins.' },
                { icon: ShieldCheck, title: 'Guest Trust', desc: 'See guest rating, stays & streak before approving.' },
                { icon: Wallet, title: 'Auto Splits', desc: 'Transparent split payout for landlord & co-occupant.' },
              ].map(({ icon: Icon, title, desc }) => (
                <div key={title} className="rounded-xl border border-border bg-card p-4 space-y-1">
                  <Icon size={16} className="text-primary" />
                  <p className="font-bold text-foreground">{title}</p>
                  <p className="text-muted-foreground">{desc}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Right: Short Host Sign-Up Form (WEB-06) */}
          <form
            onSubmit={handleStartHosting}
            className="lg:col-span-5 bg-card border border-border rounded-2xl p-6 sm:p-7 shadow-md space-y-4"
          >
            <div>
              <h2 className="text-xl font-bold text-foreground">Start Hosting Today</h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Quick 30-second setup — then capture live media to submit your space.
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Your Name</label>
              <input
                required
                value={hostName}
                onChange={(e) => setHostName(e.target.value)}
                placeholder="Priya Nair"
                className="w-full min-h-[44px] px-3 rounded-xl border border-border bg-background text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Phone Number</label>
              <input
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+919845044556"
                className="w-full min-h-[44px] px-3 rounded-xl border border-border bg-background text-sm tabular-nums"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Area in Bengaluru</label>
                <select
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-border bg-background text-xs font-medium"
                >
                  {BENGALURU_AREAS.map((a) => (
                    <option key={a} value={a}>{a}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Space Type</label>
                <select
                  value={unitType}
                  onChange={(e) => setUnitType(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-border bg-background text-xs font-medium"
                >
                  <option>PG Bed</option>
                  <option>Co-living Room</option>
                  <option>Studio Flat</option>
                  <option>1BHK Flat</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              className="w-full min-h-[48px] rounded-xl bg-accent text-accent-foreground text-sm font-semibold hover:bg-accent/90 flex items-center justify-center gap-2"
            >
              Continue to Live Listing Creator <ArrowRight size={16} />
            </button>

            <p className="text-[11px] text-center text-muted-foreground">
              Already a host?{' '}
              <Link to="/host" className="text-primary font-semibold hover:underline">
                Open Host Dashboard
              </Link>
            </p>
          </form>
        </div>
      </main>
    </>
  );
}
