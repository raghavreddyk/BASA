import { Helmet } from '@dr.pogodin/react-helmet';
import { Link, useNavigate } from 'react-router';
import { useState } from 'react';
import { ShieldCheck, Lock, Camera, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { useCurrentUser, useNestStore } from '@/lib/nest-store';
import {
  BENGALURU_AREAS,
  FIXED_AMENITIES,
  type AudienceRule,
  type ListingType,
  type LiveMediaItem,
} from '@/lib/nest-types';
import LiveCameraCapture, { type LiveCaptureResult } from '@/components/LiveCameraCapture';

/**
 * FR-10 to FR-14: Create Listing with Live Media Capture ONLY
 */
export default function ListingCreatePage() {
  const navigate = useNavigate();
  const user = useCurrentUser();
  const snapshot = useNestStore((s) => s.snapshot);
  const createListing = useNestStore((s) => s.createListing);

  const minNightsOptions = snapshot?.config.min_nights_options ?? [1, 2, 3, 5, 7, 14];

  const [type, setType] = useState<ListingType>('Co-living');
  const [area, setArea] = useState<string>(BENGALURU_AREAS[0]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [pricePerNight, setPricePerNight] = useState(799);
  const [minNights, setMinNights] = useState(minNightsOptions[0] ?? 1);
  const [hostIsOccupant, setHostIsOccupant] = useState(false);
  const [audienceRule, setAudienceRule] = useState<AudienceRule>('unrestricted');
  const [linenProvided, setLinenProvided] = useState(true);
  const [amenities, setAmenities] = useState<string[]>(['Wi-Fi', 'Air Conditioning', 'Linen Provided', '24/7 Security']);
  const [requiresApprover, setRequiresApprover] = useState(true);
  const [includeCooccupant, setIncludeCooccupant] = useState(false);
  const [checkInInstructions, setCheckInInstructions] = useState('Present verified BASA pass at main gate reception.');

  // 4 Required Live Media Captures (FR-11: room, washroom, entrance, short pan clip)
  const [roomCap, setRoomCap] = useState<LiveCaptureResult | null>(null);
  const [washroomCap, setWashroomCap] = useState<LiveCaptureResult | null>(null);
  const [entranceCap, setEntranceCap] = useState<LiveCaptureResult | null>(null);
  const [panCap, setPanCap] = useState<LiveCaptureResult | null>(null);
  const [busy, setBusy] = useState(false);

  if (!user || !user.verified) {
    return (
      <main className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <ShieldCheck size={36} className="mx-auto text-primary" />
        <h1 className="text-2xl font-bold">KYC verification required to host</h1>
        <p className="text-sm text-muted-foreground">
          All hosts must complete phone OTP and DigiLocker KYC before listing spare capacity.
        </p>
        <Link
          to="/auth"
          className="inline-flex items-center justify-center min-h-[48px] px-6 rounded-xl bg-primary text-primary-foreground text-sm font-semibold"
        >
          Complete Verification
        </Link>
      </main>
    );
  }

  // FR-12: When host is also an occupant, only unrestricted or matching verified gender is allowed
  const canPickWomenOnly = !hostIsOccupant || user.verifiedAttribute === 'female';
  const canPickMenOnly = !hostIsOccupant || user.verifiedAttribute === 'male';

  function handleOccupantToggle(checked: boolean) {
    setHostIsOccupant(checked);
    if (checked) {
      if (audienceRule === 'women_only' && user?.verifiedAttribute !== 'female') {
        setAudienceRule('unrestricted');
      }
      if (audienceRule === 'men_only' && user?.verifiedAttribute !== 'male') {
        setAudienceRule('unrestricted');
      }
    }
  }

  function toggleAmenity(item: string) {
    if (item === 'Linen Provided') {
      setLinenProvided((v) => !v);
    }
    setAmenities((prev) =>
      prev.includes(item) ? prev.filter((a) => a !== item) : [...prev, item]
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!roomCap || !washroomCap || !entranceCap || !panCap) {
      toast.error('Please capture all 4 live media items (Room, Washroom, Entrance, Short Pan Clip). Gallery uploads are blocked.');
      return;
    }

    const media: LiveMediaItem[] = [
      { id: 'm-room', kind: 'room', url: roomCap.dataUrl, capturedLive: true, captureTime: roomCap.captureTime, locationCheck: roomCap.locationCheck },
      { id: 'm-wash', kind: 'washroom', url: washroomCap.dataUrl, capturedLive: true, captureTime: washroomCap.captureTime, locationCheck: washroomCap.locationCheck },
      { id: 'm-ent', kind: 'entrance', url: entranceCap.dataUrl, capturedLive: true, captureTime: entranceCap.captureTime, locationCheck: entranceCap.locationCheck },
      { id: 'm-pan', kind: 'pan_clip', url: panCap.dataUrl, capturedLive: true, captureTime: panCap.captureTime, locationCheck: panCap.locationCheck },
    ];

    setBusy(true);
    try {
      const created = await createListing({
        type,
        area,
        title,
        description,
        pricePerNight,
        minNights,
        audienceRule,
        hostIsOccupant,
        amenities,
        linenProvided,
        media,
        requiresApprover,
        approverId: requiresApprover ? 'u-approver' : null,
        cooccupantId: includeCooccupant ? 'u-cooccupant' : null,
        checkInInstructions,
      });
      toast.success(
        created.status === 'pending_approver'
          ? 'Listing submitted! Hidden until Property Approver and Admin approve.'
          : 'Listing submitted for Admin review!'
      );
      navigate('/host');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to create listing');
    } finally {
      setBusy(false);
    }
  }

  const allMediaCaptured = Boolean(roomCap && washroomCap && entranceCap && panCap);

  return (
    <>
      <Helmet>
        <title>Create Listing (Live Media Capture) — BASA</title>
      </Helmet>

      <main className="max-w-4xl mx-auto px-4 md:px-6 py-8 md:py-10">
        <div className="mb-6">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary bg-primary/10 px-3 py-1 rounded-full mb-2">
            <Camera size={13} /> 5-Minute Host Onboarding · Live Capture Only
          </span>
          <h1 className="text-3xl font-bold text-foreground">Create a Verified Listing</h1>
          <p className="text-sm text-muted-foreground mt-1">
            List spare residential capacity in Bengaluru. All media is captured live in-app with timestamp & GPS checks (FR-11).
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Core details (FR-10) */}
          <section className="bg-card border border-border rounded-2xl p-6 space-y-4">
            <h2 className="text-base font-bold text-foreground">1. Space Details & Pricing</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1">Stay Type</label>
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value as ListingType)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-border bg-background text-sm"
                >
                  {(['PG Bed', 'Co-living', 'Studio Flat', 'Flat'] as ListingType[]).map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Bengaluru Area</label>
                <select
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-border bg-background text-sm"
                >
                  {BENGALURU_AREAS.map((a) => (
                    <option key={a} value={a}>{a}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Listing Title</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Sunny Private Room near Indiranagar Metro"
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-border bg-background text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Description</label>
              <textarea
                rows={3}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe the bed/room, quiet hours, nearby metro or tech park..."
                className="w-full p-3 rounded-xl border border-border bg-background text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1">Price per Night (₹)</label>
                <input
                  type="number"
                  min={200}
                  max={25000}
                  required
                  value={pricePerNight}
                  onChange={(e) => setPricePerNight(Number(e.target.value))}
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-border bg-background text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Minimum Nights (configured options)</label>
                <select
                  value={minNights}
                  onChange={(e) => setMinNights(Number(e.target.value))}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-border bg-background text-sm"
                >
                  {minNightsOptions.map((n) => (
                    <option key={n} value={n}>
                      {n} {n === 1 ? 'night' : 'nights'}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </section>

          {/* Audience Rule & Approvals (FR-12, FR-13) */}
          <section className="bg-card border border-border rounded-2xl p-6 space-y-4">
            <h2 className="text-base font-bold text-foreground flex items-center gap-2">
              <Lock size={16} className="text-primary" /> 2. Audience Rule & Property Approval
            </h2>

            <label className="flex items-start gap-3 p-3 rounded-xl bg-muted/60 cursor-pointer text-xs">
              <input
                type="checkbox"
                checked={hostIsOccupant}
                onChange={(e) => handleOccupantToggle(e.target.checked)}
                className="mt-0.5 accent-primary w-4 h-4"
              />
              <span>
                <strong>I am also an occupant of this unit (FR-12):</strong> When checked, you can only select Unrestricted or the audience rule matching your verified KYC attribute (<strong>{user.verifiedAttribute}</strong>).
              </span>
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {([
                { id: 'unrestricted', label: 'Unrestricted (All)', enabled: true },
                { id: 'women_only', label: 'Women Only (KYC)', enabled: canPickWomenOnly },
                { id: 'men_only', label: 'Men Only (KYC)', enabled: canPickMenOnly },
              ] as const).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  disabled={!opt.enabled}
                  onClick={() => setAudienceRule(opt.id)}
                  className={`min-h-[44px] rounded-xl border text-xs font-semibold transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
                    audienceRule === opt.id
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-border bg-background text-foreground hover:bg-muted'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <label className="flex items-start gap-2.5 p-3 rounded-xl border border-border bg-background cursor-pointer text-xs">
                <input
                  type="checkbox"
                  checked={requiresApprover}
                  onChange={(e) => setRequiresApprover(e.target.checked)}
                  className="mt-0.5 accent-primary w-4 h-4"
                />
                <span>
                  <strong>Requires Property Approver (FR-13):</strong> Stays hidden until landlord/warden approves ({snapshot?.config.approver_share_pct ?? 10}% payout share).
                </span>
              </label>

              <label className="flex items-start gap-2.5 p-3 rounded-xl border border-border bg-background cursor-pointer text-xs">
                <input
                  type="checkbox"
                  checked={includeCooccupant}
                  onChange={(e) => setIncludeCooccupant(e.target.checked)}
                  className="mt-0.5 accent-primary w-4 h-4"
                />
                <span>
                  <strong>Share with Co-occupant:</strong> Assigns co-occupant payout split ({snapshot?.config.cooccupant_share_pct ?? 5}%).
                </span>
              </label>
            </div>
          </section>

          {/* Fixed Amenities & Linen Flag (FR-14) */}
          <section className="bg-card border border-border rounded-2xl p-6 space-y-4">
            <h2 className="text-base font-bold text-foreground">3. Amenities & Linen Provided (FR-14)</h2>
            <div className="flex flex-wrap gap-2">
              {FIXED_AMENITIES.map((am) => {
                const active = amenities.includes(am);
                return (
                  <button
                    key={am}
                    type="button"
                    onClick={() => toggleAmenity(am)}
                    className={`px-3.5 py-2 rounded-full text-xs font-semibold border transition-colors min-h-[38px] inline-flex items-center gap-1.5 ${
                      active
                        ? 'border-primary bg-primary text-primary-foreground'
                        : 'border-border bg-background text-foreground hover:bg-muted'
                    }`}
                  >
                    {active && <CheckCircle2 size={13} />} {am}
                  </button>
                );
              })}
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Check-in Instructions (cached offline for confirmed guests)</label>
              <input
                type="text"
                value={checkInInstructions}
                onChange={(e) => setCheckInInstructions(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-border bg-background text-sm"
              />
            </div>
          </section>

          {/* Live Media Capture ONLY (FR-11) */}
          <section className="space-y-4">
            <div>
              <h2 className="text-base font-bold text-foreground">4. Live-Captured Media (All 4 Required — FR-11)</h2>
              <p className="text-xs text-muted-foreground">
                Gallery file uploads are strictly blocked. Capture live photos & a short pan clip inside the app.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <LiveCameraCapture
                label="Room Photo"
                description="Live view of the bed/room space."
                areaHint={area}
                captured={roomCap}
                onCapture={setRoomCap}
              />
              <LiveCameraCapture
                label="Washroom Photo"
                description="Live view of the bathroom/washroom."
                areaHint={area}
                captured={washroomCap}
                onCapture={setWashroomCap}
              />
              <LiveCameraCapture
                label="Entrance & Gate"
                description="Live view of building entrance & security gate."
                areaHint={area}
                captured={entranceCap}
                onCapture={setEntranceCap}
              />
              <LiveCameraCapture
                label="Short Pan Clip"
                description="3-second live pan clip verifying layout continuity."
                areaHint={area}
                isClip
                captured={panCap}
                onCapture={setPanCap}
              />
            </div>
          </section>

          <button
            type="submit"
            disabled={busy || !allMediaCaptured || !title.trim()}
            className="w-full min-h-[52px] rounded-xl bg-accent text-accent-foreground text-sm font-bold hover:bg-accent/90 disabled:opacity-50 transition-colors"
          >
            {busy
              ? 'Submitting Listing...'
              : allMediaCaptured
              ? 'Submit Verified Listing for Approval'
              : 'Capture All 4 Live Media Items to Submit'}
          </button>
        </form>
      </main>
    </>
  );
}
