import { Helmet } from '@dr.pogodin/react-helmet';
import { useEffect, useState } from 'react';
import {
  ShieldAlert,
  Lock,
  CheckCircle2,
  XCircle,
  Download,
  Sliders,
  AlertTriangle,
  Users,
  BarChart3,
  ScrollText,
  Camera,
} from 'lucide-react';
import { toast } from 'sonner';
import { useCurrentUser, useNestStore } from '@/lib/nest-store';
import { type NestConfig } from '@/lib/nest-types';

/**
 * FR-90 to FR-94 & Section 5 & Section 8.4: Platform Admin Console
 * - Protected by Two-Factor Login (Section 6 Access Control)
 * - Funnel analytics & weekly KPIs (Section 8.4)
 * - Listing review queue (FR-90)
 * - Dispute queue with full/partial refunds & payout release guard (FR-91)
 * - Accounts & suspend toggle (FR-91)
 * - All Section 5 Configurable Business Rules editable live without code release (FR-92)
 * - Booking & payout ledger with CSV export (FR-93)
 * - Immutable Audit Log of every admin action (FR-94)
 */
export default function AdminConsolePage() {
  const user = useCurrentUser();
  const snapshot = useNestStore((s) => s.snapshot);
  const admin2faVerified = useNestStore((s) => s.admin2faVerified);
  const verifyAdmin2fa = useNestStore((s) => s.verifyAdmin2fa);
  const setCurrentUser = useNestStore((s) => s.setCurrentUser);
  const adminReviewListing = useNestStore((s) => s.adminReviewListing);
  const adminResolveDispute = useNestStore((s) => s.adminResolveDispute);
  const adminToggleSuspendUser = useNestStore((s) => s.adminToggleSuspendUser);
  const adminUpdateConfig = useNestStore((s) => s.adminUpdateConfig);
  const releasePayout = useNestStore((s) => s.releasePayout);

  const [twoFaCode, setTwoFaCode] = useState('');
  const [tab, setTab] = useState<'overview' | 'listings' | 'disputes' | 'accounts' | 'config' | 'ledger' | 'audit'>('overview');
  const [partialRefunds, setPartialRefunds] = useState<Record<string, string>>({});
  const [configDraft, setConfigDraft] = useState<NestConfig | null>(null);
  const [minNightsText, setMinNightsText] = useState('1, 2, 3, 5, 7, 14');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (snapshot?.config) {
      setConfigDraft(snapshot.config);
      setMinNightsText(snapshot.config.min_nights_options.join(', '));
    }
  }, [snapshot?.config]);

  if (!snapshot) return null;

  const isAdmin = Boolean(user?.roles.includes('admin'));

  if (!user || !isAdmin) {
    return (
      <main className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <ShieldAlert size={36} className="mx-auto text-primary" />
        <h1 className="text-2xl font-bold">Platform Admin Console</h1>
        <p className="text-sm text-muted-foreground">
          Role-based access control restricts this console to internal platform admins with 2FA.
        </p>
        <button
          type="button"
          onClick={async () => {
            await setCurrentUser('u-admin');
            toast.success('Switched to Platform Admin — complete 2FA check.');
          }}
          className="px-5 min-h-[44px] rounded-xl bg-primary text-primary-foreground text-xs font-semibold"
        >
          Switch to Demo Admin (Raghavendra Admin)
        </button>
      </main>
    );
  }

  // Section 6 Access Control: Admin actions need two-factor login
  if (!admin2faVerified) {
    return (
      <main className="max-w-md mx-auto px-4 py-16">
        <div className="bg-card border border-border rounded-2xl p-6 sm:p-8 shadow-sm space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
            <Lock size={22} />
          </div>
          <div>
            <h1 className="text-xl font-bold text-foreground">Admin Two-Factor Verification</h1>
            <p className="text-xs text-muted-foreground mt-1">
              Enter your 6-digit authenticator code to unlock admin operations. All actions are recorded in the audit log. (Demo 2FA code: <strong className="text-primary">246810</strong>)
            </p>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (verifyAdmin2fa(twoFaCode)) {
                toast.success('Admin 2FA verified!');
              } else {
                toast.error('Invalid 2FA code (use 246810)');
              }
            }}
            className="space-y-3"
          >
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              required
              value={twoFaCode}
              onChange={(e) => setTwoFaCode(e.target.value.replace(/\D/g, ''))}
              placeholder="246810"
              className="w-full min-h-[48px] px-4 rounded-xl border border-border bg-background text-center text-lg font-mono tracking-[0.35em]"
            />
            <button
              type="submit"
              className="w-full min-h-[48px] rounded-xl bg-primary text-primary-foreground text-sm font-semibold"
            >
              Verify 2FA & Enter Console
            </button>
          </form>
        </div>
      </main>
    );
  }

  const pendingListings = snapshot.listings.filter(
    (l) => l.status === 'pending_admin' || l.status === 'pending_approver'
  );
  const disputeBookings = snapshot.bookings.filter((b) => b.mismatchReport !== null);
  const openDisputesCount = disputeBookings.filter((b) => b.mismatchReport?.status === 'open').length;
  const metrics = snapshot.metrics;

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

  async function handleSaveConfig(e: React.FormEvent) {
    e.preventDefault();
    if (!configDraft) return;
    const parsedMinNights = minNightsText
      .split(',')
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isInteger(n) && n >= 1);

    await run(
      () =>
        adminUpdateConfig({
          ...configDraft,
          min_nights_options: parsedMinNights.length ? parsedMinNights : [1, 2, 3, 7],
        }),
      'Business rules updated live — logged in Audit Log!'
    );
  }

  async function handleExportCsv() {
    try {
      const res = await fetch('/api/nest/admin/ledger.csv', {
        headers: { 'x-nest-user-id': user!.id },
      });
      const text = await res.text();
      const blob = new Blob([text], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'project-nest-ledger.csv';
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Ledger CSV exported & logged in Audit Log.');
    } catch {
      toast.error('Export failed');
    }
  }

  return (
    <>
      <Helmet>
        <title>Admin Console — BASA (Project Nest)</title>
      </Helmet>

      <main className="max-w-7xl mx-auto px-4 md:px-6 py-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-primary bg-primary/10 px-2.5 py-1 rounded-full mb-1">
              <Lock size={12} /> 2FA Verified · Every Action Audited
            </span>
            <h1 className="text-2xl font-bold text-foreground">Platform Admin Console</h1>
          </div>
          <button
            type="button"
            onClick={() => void handleExportCsv()}
            className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-xl bg-primary text-primary-foreground text-xs font-semibold"
          >
            <Download size={15} /> Export Ledger CSV (FR-93)
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex gap-2 overflow-x-auto pb-1">
          {([
            { id: 'overview', label: 'Analytics & Funnel', icon: BarChart3 },
            { id: 'listings', label: `Listing Review (${pendingListings.length})`, icon: Camera },
            { id: 'disputes', label: `Disputes (${openDisputesCount} open)`, icon: AlertTriangle },
            { id: 'accounts', label: `Accounts (${snapshot.users.length})`, icon: Users },
            { id: 'config', label: 'Business Rules (Sec 5)', icon: Sliders },
            { id: 'ledger', label: `Ledger (${snapshot.bookings.length})`, icon: Download },
            { id: 'audit', label: `Audit Log (${snapshot.auditLog.length})`, icon: ScrollText },
          ] as const).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 min-h-[44px] rounded-xl text-xs font-semibold transition-colors ${
                tab === id
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-card border border-border text-foreground hover:bg-muted'
              }`}
            >
              <Icon size={14} /> {label}
            </button>
          ))}
        </div>

        {/* 1. ANALYTICS & FUNNEL (Section 8.4) */}
        {tab === 'overview' && (
          <section className="space-y-6">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {[
                { label: 'Active Listings', val: metrics.activeListingsCount },
                { label: 'Offer Accept Rate', val: `${metrics.offerAcceptanceRate}%` },
                { label: 'Completed Stays', val: metrics.completedStays },
                { label: 'Repeat Guest Rate', val: `${metrics.repeatGuestRate}%` },
                { label: 'Average Rating', val: `${metrics.averageRating} ★` },
                { label: 'Dispute Rate', val: `${metrics.disputeRate}%` },
              ].map((kpi) => (
                <div key={kpi.label} className="bg-card border border-border rounded-2xl p-4">
                  <p className="text-[11px] text-muted-foreground">{kpi.label}</p>
                  <p className="text-xl font-bold text-foreground tabular-nums mt-1">{kpi.val}</p>
                </div>
              ))}
            </div>

            {/* Funnel Dashboard */}
            <div className="bg-card border border-border rounded-2xl p-6 space-y-4">
              <div className="flex justify-between items-center">
                <h2 className="text-base font-bold text-foreground">Marketplace Conversion Funnel (Section 8.4)</h2>
                <span className="text-xs text-muted-foreground">
                  Payout hold window: {metrics.avgPayoutHoldHours}h
                </span>
              </div>
              <div className="space-y-3">
                {[
                  { stage: '1. Landing Visits', count: metrics.landingVisits, max: metrics.landingVisits },
                  { stage: '2. Searches', count: metrics.searches, max: metrics.landingVisits },
                  { stage: '3. Listing Views', count: metrics.listingViews, max: metrics.landingVisits },
                  { stage: '4. Offers Sent', count: metrics.offersSent, max: Math.max(metrics.offersSent, 10) },
                  { stage: '5. Escrow Payments', count: metrics.paymentsCompleted, max: Math.max(metrics.offersSent, 10) },
                  { stage: '6. Completed Stays', count: metrics.completedStays, max: Math.max(metrics.offersSent, 10) },
                ].map((row) => {
                  const pct = Math.max(4, Math.min(100, Math.round((row.count / Math.max(row.max, 1)) * 100)));
                  return (
                    <div key={row.stage} className="text-xs">
                      <div className="flex justify-between mb-1">
                        <span className="font-semibold text-foreground">{row.stage}</span>
                        <span className="font-mono font-bold text-primary">{row.count}</span>
                      </div>
                      <div className="h-2.5 rounded-full bg-muted overflow-hidden">
                        <div className="h-full bg-primary rounded-full" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* 2. LISTING REVIEW QUEUE (FR-90) */}
        {tab === 'listings' && (
          <section className="space-y-4">
            {pendingListings.length === 0 ? (
              <div className="bg-card border border-border rounded-2xl p-10 text-center text-sm text-muted-foreground">
                All submitted listings have been reviewed!
              </div>
            ) : (
              pendingListings.map((l) => (
                <div key={l.id} className="bg-card border border-border rounded-2xl p-5 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-warning/20 text-foreground">
                        {l.status.replace('_', ' ')}
                      </span>
                      <h2 className="text-lg font-bold text-foreground mt-1">{l.title}</h2>
                      <p className="text-xs text-muted-foreground">
                        Host: {l.hostName} · {l.area} · {l.type} · ₹{l.pricePerNight}/night · Rule: {l.audienceRule}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          void run(
                            () => adminReviewListing(l.id, true, 'Verified live media & GPS metadata.'),
                            `Approved "${l.title}" — now LIVE!`
                          )
                        }
                        className="px-4 min-h-[44px] rounded-xl bg-primary text-primary-foreground text-xs font-semibold inline-flex items-center gap-1.5"
                      >
                        <CheckCircle2 size={15} /> Approve Live
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          void run(
                            () => adminReviewListing(l.id, false, 'Live media clarity check failed.'),
                            `Rejected "${l.title}".`
                          )
                        }
                        className="px-4 min-h-[44px] rounded-xl border border-destructive/40 text-destructive text-xs font-semibold inline-flex items-center gap-1.5"
                      >
                        <XCircle size={15} /> Reject
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {l.media.map((m) => (
                      <div key={m.id} className="relative rounded-xl overflow-hidden aspect-video border border-border">
                        <img src={m.url} alt={m.kind} className="w-full h-full object-cover" />
                        <span className="absolute bottom-1 left-1 bg-black/75 text-white text-[10px] px-1.5 py-0.5 rounded">
                          {m.kind} · GPS ✓
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ))
            )}
          </section>
        )}

        {/* 3. DISPUTE QUEUE & REFUNDS (FR-91) */}
        {tab === 'disputes' && (
          <section className="space-y-4">
            {disputeBookings.length === 0 ? (
              <div className="bg-card border border-border rounded-2xl p-10 text-center text-sm text-muted-foreground">
                No mismatch reports in the queue.
              </div>
            ) : (
              disputeBookings.map((b) => {
                const rep = b.mismatchReport!;
                const partial = partialRefunds[b.id] ?? String(Math.round(b.priceLines.grandTotal * 0.5));
                return (
                  <div key={b.id} className="bg-card border border-border rounded-2xl p-5 space-y-4">
                    <div className="flex flex-wrap justify-between gap-3">
                      <div>
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${rep.status === 'open' ? 'bg-destructive text-destructive-foreground' : 'bg-muted text-foreground'}`}>
                          {rep.status.replace(/_/g, ' ')}
                        </span>
                        <h2 className="text-base font-bold text-foreground mt-1">
                          {b.listingTitle} ({b.id}) — {rep.reason}
                        </h2>
                        <p className="text-xs text-muted-foreground">
                          Guest: {b.guestName} · Host: {b.hostName} · Held Total: ₹{b.priceLines.grandTotal}
                        </p>
                      </div>
                    </div>

                    <p className="text-xs bg-muted/60 rounded-xl p-3 text-foreground">{rep.details}</p>

                    {rep.status === 'open' ? (
                      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-border">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            void run(
                              () => adminResolveDispute(b.id, 'full_refund', undefined, 'Mismatch confirmed via live check-in photo.'),
                              'Full refund issued & logged.'
                            )
                          }
                          className="px-4 min-h-[44px] rounded-xl bg-destructive text-destructive-foreground text-xs font-semibold"
                        >
                          Issue Full Refund (₹{b.priceLines.grandTotal})
                        </button>
                        <div className="flex items-center gap-1.5">
                          <input
                            type="number"
                            value={partial}
                            onChange={(e) => setPartialRefunds((p) => ({ ...p, [b.id]: e.target.value }))}
                            className="w-24 min-h-[44px] px-2.5 rounded-xl border border-border bg-background text-xs tabular-nums"
                          />
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              void run(
                                () => adminResolveDispute(b.id, 'partial_refund', Number(partial), 'Partial goodwill refund issued.'),
                                `Partial refund ₹${partial} issued & logged.`
                              )
                            }
                            className="px-4 min-h-[44px] rounded-xl bg-accent text-accent-foreground text-xs font-semibold"
                          >
                            Partial Refund
                          </button>
                        </div>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            void run(
                              () => adminResolveDispute(b.id, 'dismiss', 0, 'Unit matched live listing media.'),
                              'Dispute dismissed; hold resumes.'
                            )
                          }
                          className="px-4 min-h-[44px] rounded-xl border border-border text-xs font-semibold hover:bg-muted"
                        >
                          Dismiss Dispute
                        </button>
                      </div>
                    ) : (
                      <p className="text-xs text-muted-foreground">
                        Resolved by {rep.resolvedBy}: {rep.resolutionNote} (Refund: ₹{rep.refundAmount ?? 0})
                      </p>
                    )}
                  </div>
                );
              })
            )}
          </section>
        )}

        {/* 4. ACCOUNTS & SUSPENSION (FR-91) */}
        {tab === 'accounts' && (
          <section className="bg-card border border-border rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-muted/60 text-muted-foreground">
                  <tr>
                    <th className="p-3">User</th>
                    <th className="p-3">Roles</th>
                    <th className="p-3">KYC Ref & Last 4</th>
                    <th className="p-3">Protected Attr</th>
                    <th className="p-3">Trust / Stays / Streak</th>
                    <th className="p-3">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {snapshot.users.map((u) => (
                    <tr key={u.id}>
                      <td className="p-3">
                        <p className="font-bold text-foreground">{u.name}</p>
                        <p className="text-muted-foreground tabular-nums">{u.phone}</p>
                      </td>
                      <td className="p-3">{u.roles.join(', ')}</td>
                      <td className="p-3 font-mono">
                        {u.verified ? `${u.kycProviderRef} (••••${u.kycLast4})` : 'Unverified'}
                      </td>
                      <td className="p-3 capitalize">{u.verifiedAttribute || '—'}</td>
                      <td className="p-3 tabular-nums">
                        {u.trustScore}/100 · {u.completedStays} stays · {u.onTimeStreak} streak
                      </td>
                      <td className="p-3">
                        {u.id !== user.id && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              void run(
                                () => adminToggleSuspendUser(u.id),
                                u.suspended ? `Reinstated ${u.name}` : `Suspended ${u.name}`
                              )
                            }
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold min-h-[36px] ${
                              u.suspended
                                ? 'bg-primary text-primary-foreground'
                                : 'border border-destructive/40 text-destructive hover:bg-destructive/10'
                            }`}
                          >
                            {u.suspended ? 'Unsuspend' : 'Suspend'}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* 5. CONFIGURABLE BUSINESS RULES (Section 5 & FR-92 — NEVER HARD-CODED!) */}
        {tab === 'config' && configDraft && (
          <form onSubmit={handleSaveConfig} className="bg-card border border-border rounded-2xl p-6 space-y-6">
            <div className="flex flex-wrap justify-between items-center gap-2 border-b border-border pb-3">
              <div>
                <h2 className="text-base font-bold text-foreground">Configurable Business Rules (PRD Section 5)</h2>
                <p className="text-xs text-muted-foreground">
                  Every parameter updates pricing, offers, badges, holds, and rewards live without a code release. Last changed by {configDraft.changedBy}.
                </p>
              </div>
              <button
                type="submit"
                disabled={busy}
                className="px-5 min-h-[44px] rounded-xl bg-primary text-primary-foreground text-xs font-semibold"
              >
                Save All Parameters Live
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
              {([
                { key: 'host_share_pct', label: 'host_share_pct (%)' },
                { key: 'approver_share_pct', label: 'approver_share_pct (%)' },
                { key: 'cooccupant_share_pct', label: 'cooccupant_share_pct (%)' },
                { key: 'platform_fee_pct', label: 'platform_fee_pct (%)' },
                { key: 'guest_fee_amount', label: 'guest_fee_amount (₹)' },
                { key: 'protection_amount', label: 'protection_amount (₹)' },
                { key: 'offer_band_min_pct', label: 'offer_band_min_pct (%)' },
                { key: 'offer_band_max_pct', label: 'offer_band_max_pct (%)' },
                { key: 'max_counter_rounds', label: 'max_counter_rounds' },
                { key: 'payout_hold_hours', label: 'payout_hold_hours (hrs)' },
                { key: 'top_rated_min_reviews', label: 'top_rated_min_reviews' },
                { key: 'top_rated_min_avg', label: 'top_rated_min_avg', step: '0.1' },
                { key: 'seasonal_price_cap_multiple', label: 'seasonal_price_cap_multiple', step: '0.1' },
                { key: 'points_caps', label: 'points_caps (Phase 2)' },
                { key: 'points_expiry_months', label: 'points_expiry_months (Phase 2)' },
                { key: 'gst_pct', label: 'gst_pct (%)' },
              ] as const).map((field) => (
                <label key={field.key} className="space-y-1">
                  <span className="font-mono font-semibold text-foreground block">{field.label}</span>
                  <input
                    type="number"
                    step={'step' in field ? field.step : '1'}
                    value={configDraft[field.key]}
                    onChange={(e) =>
                      setConfigDraft((prev) =>
                        prev ? { ...prev, [field.key]: Number(e.target.value) } : prev
                      )
                    }
                    className="w-full min-h-[42px] px-3 rounded-xl border border-border bg-background tabular-nums"
                  />
                </label>
              ))}

              <label className="space-y-1">
                <span className="font-mono font-semibold text-foreground block">min_nights_options (list)</span>
                <input
                  type="text"
                  value={minNightsText}
                  onChange={(e) => setMinNightsText(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-border bg-background font-mono"
                />
              </label>

              <label className="space-y-1">
                <span className="font-mono font-semibold text-foreground block">streak_reset_rule</span>
                <select
                  value={configDraft.streak_reset_rule}
                  onChange={(e) =>
                    setConfigDraft((prev) =>
                      prev
                        ? { ...prev, streak_reset_rule: e.target.value as NestConfig['streak_reset_rule'] }
                        : prev
                    )
                  }
                  className="w-full min-h-[42px] px-3 rounded-xl border border-border bg-background"
                >
                  <option value="late_checkout_or_overstay">late_checkout_or_overstay</option>
                  <option value="overstay_only">overstay_only</option>
                  <option value="manual_review">manual_review</option>
                </select>
              </label>

              <label className="flex items-center gap-2 pt-5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={configDraft.tax_inclusive}
                  onChange={(e) =>
                    setConfigDraft((prev) => (prev ? { ...prev, tax_inclusive: e.target.checked } : prev))
                  }
                  className="accent-primary w-4 h-4"
                />
                <span className="font-mono font-semibold text-foreground">tax_inclusive (boolean)</span>
              </label>
            </div>
          </form>
        )}

        {/* 6. BOOKING & PAYOUT LEDGER (FR-93) */}
        {tab === 'ledger' && (
          <section className="bg-card border border-border rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-muted/60 text-muted-foreground">
                  <tr>
                    <th className="p-3">Booking / Invoice</th>
                    <th className="p-3">Listing</th>
                    <th className="p-3">State</th>
                    <th className="p-3">Grand Total</th>
                    <th className="p-3">Splits</th>
                    <th className="p-3">Release Guard</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {snapshot.bookings.map((b) => (
                    <tr key={b.id}>
                      <td className="p-3 font-mono">
                        {b.id}
                        <div className="text-[10px] text-muted-foreground">{b.invoiceNumber}</div>
                      </td>
                      <td className="p-3 font-medium">{b.listingTitle}</td>
                      <td className="p-3 uppercase font-semibold">{b.state}</td>
                      <td className="p-3 font-bold tabular-nums">₹{b.priceLines.grandTotal}</td>
                      <td className="p-3 space-y-0.5">
                        {b.payoutLines.map((p) => (
                          <div key={p.party} className="text-[11px]">
                            {p.party}: <strong>₹{p.amount}</strong> ({p.state})
                          </div>
                        ))}
                      </td>
                      <td className="p-3">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            void run(() => releasePayout(b.id), `Payout released for ${b.id}`)
                          }
                          className="px-3 py-1.5 rounded-lg border border-border hover:bg-muted text-xs font-semibold min-h-[36px]"
                        >
                          Trigger Release
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* 7. IMMUTABLE AUDIT LOG (FR-94) */}
        {tab === 'audit' && (
          <section className="bg-card border border-border rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-muted/60 text-muted-foreground">
                  <tr>
                    <th className="p-3">Time</th>
                    <th className="p-3">Actor</th>
                    <th className="p-3">Action</th>
                    <th className="p-3">Target</th>
                    <th className="p-3">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {snapshot.auditLog.map((entry) => (
                    <tr key={entry.id}>
                      <td className="p-3 font-mono text-muted-foreground whitespace-nowrap">
                        {new Date(entry.timestamp).toLocaleString()}
                      </td>
                      <td className="p-3 font-semibold">{entry.actorName}</td>
                      <td className="p-3 font-mono font-bold text-primary">{entry.action}</td>
                      <td className="p-3 font-mono">{entry.target}</td>
                      <td className="p-3 text-muted-foreground">{entry.details}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </main>
    </>
  );
}
