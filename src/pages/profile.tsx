import { Helmet } from '@dr.pogodin/react-helmet';
import { Link } from 'react-router';
import { useState } from 'react';
import {
  ShieldCheck,
  Lock,
  Star,
  Flame,
  Award,
  Briefcase,
  Bell,
  Trash2,
  Building2,
  ClipboardCheck,
  ShieldAlert,
  UserCheck,
  Copy,
} from 'lucide-react';
import { toast } from 'sonner';
import { useCurrentUser, useNestStore } from '@/lib/nest-store';

export default function ProfilePage() {
  const user = useCurrentUser();
  const snapshot = useNestStore((s) => s.snapshot);
  const updateProfile = useNestStore((s) => s.updateProfile);
  const requestDataDeletion = useNestStore((s) => s.requestDataDeletion);
  const markNotificationsRead = useNestStore((s) => s.markNotificationsRead);

  const [profUrl, setProfUrl] = useState(user?.professionalProfileUrl ?? '');
  const [saving, setSaving] = useState(false);

  if (!user || !snapshot) {
    return (
      <main className="max-w-xl mx-auto px-4 py-16 text-center">
        <h1 className="text-2xl font-bold mb-2">Sign in to view your profile</h1>
        <p className="text-sm text-muted-foreground mb-6">
          Track your verification badge, trust score, on-time streak, and reward vouchers.
        </p>
        <Link
          to="/auth"
          className="inline-flex items-center justify-center min-h-[48px] px-6 rounded-[var(--radius-button)] bg-primary text-primary-foreground text-sm font-semibold"
        >
          Sign in with Phone & OTP
        </Link>
      </main>
    );
  }

  const userRewards = snapshot.rewards.filter((r) => r.userId === user.id);
  const userNotifs = snapshot.notifications.filter((n) => n.userId === user.id);
  const rewardTiers = snapshot.config.reward_tiers;

  async function handleSaveProfLink(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await updateProfile({ professionalProfileUrl: profUrl.trim() || null });
      toast.success('Professional profile updated — trust score recalculated!');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Update failed');
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <Helmet>
        <title>{user.name} — Profile & Rewards | BASA</title>
      </Helmet>

      <main className="max-w-6xl mx-auto px-4 md:px-6 py-8 md:py-12 space-y-8">
        {/* Header Summary Card (FR-05) */}
        <section className="bg-card border border-border rounded-2xl p-6 sm:p-8 shadow-sm">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex items-start gap-4">
              <div className="w-16 h-16 rounded-2xl bg-primary text-primary-foreground text-2xl font-bold flex items-center justify-center shrink-0">
                {user.name.charAt(0)}
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-bold text-foreground">{user.name}</h1>
                  {user.verified ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-success/15 text-success px-2.5 py-1 text-xs font-semibold">
                      <ShieldCheck size={13} /> KYC Verified
                    </span>
                  ) : (
                    <Link
                      to="/auth"
                      className="inline-flex items-center gap-1 rounded-full bg-accent/15 text-accent px-2.5 py-1 text-xs font-semibold hover:underline"
                    >
                      Unverified — Complete KYC →
                    </Link>
                  )}
                </div>
                <p className="text-sm text-muted-foreground mt-1 tabular-nums">{user.phone}</p>
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {user.roles.map((r) => (
                    <span
                      key={r}
                      className="text-[11px] uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-muted text-foreground font-semibold"
                    >
                      {r}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* 4 Key Trust Stats (FR-05 & FR-64) */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-xl bg-primary/10 px-4 py-3 text-center">
                <p className="text-xs text-primary font-semibold">Trust Score</p>
                <p className="text-2xl font-bold text-primary tabular-nums">{user.trustScore}/100</p>
              </div>
              <div className="rounded-xl bg-muted px-4 py-3 text-center">
                <p className="text-xs text-muted-foreground font-medium">Completed Stays</p>
                <p className="text-2xl font-bold text-foreground tabular-nums">{user.completedStays}</p>
              </div>
              <div className="rounded-xl bg-muted px-4 py-3 text-center">
                <p className="text-xs text-muted-foreground font-medium flex items-center justify-center gap-1">
                  <Star size={12} className="text-warning fill-warning" /> Rating
                </p>
                <p className="text-2xl font-bold text-foreground tabular-nums">
                  {user.guestRating > 0 ? user.guestRating.toFixed(1) : 'New'}
                </p>
              </div>
              <div className="rounded-xl bg-accent/10 px-4 py-3 text-center">
                <p className="text-xs text-accent font-semibold flex items-center justify-center gap-1">
                  <Flame size={12} /> On-Time Streak
                </p>
                <p className="text-2xl font-bold text-accent tabular-nums">{user.onTimeStreak}</p>
              </div>
            </div>
          </div>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left column: Identity KYC Details + Trust Score Breakdown + Professional Link */}
          <div className="lg:col-span-5 space-y-6">
            {/* Protected KYC Details (FR-02, FR-03) */}
            <section className="bg-card border border-border rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                  <Lock size={16} className="text-primary" /> Identity & Protected Attributes
                </h2>
              </div>

              {user.verified ? (
                <dl className="space-y-2.5 text-sm">
                  <div className="flex justify-between py-2 border-b border-border">
                    <dt className="text-muted-foreground">KYC Provider Reference</dt>
                    <dd className="font-mono font-semibold text-foreground">{user.kycProviderRef}</dd>
                  </div>
                  <div className="flex justify-between py-2 border-b border-border">
                    <dt className="text-muted-foreground">Stored ID Digits</dt>
                    <dd className="font-mono font-semibold text-foreground">•••• {user.kycLast4}</dd>
                  </div>
                  <div className="flex justify-between items-center py-2">
                    <dt className="text-muted-foreground">Verified Gender / Attribute</dt>
                    <dd className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-muted text-foreground text-xs font-semibold capitalize">
                      <Lock size={11} className="text-primary" />
                      {user.verifiedAttribute?.replace('_', ' ')} (Non-editable)
                    </dd>
                  </div>
                </dl>
              ) : (
                <div className="rounded-xl bg-warning/15 border border-warning/30 p-4 text-xs text-foreground space-y-2">
                  <p className="font-semibold">KYC not completed yet</p>
                  <p className="text-muted-foreground">
                    Unverified accounts can only browse unrestricted listings and cannot book or host stays.
                  </p>
                  <Link
                    to="/auth"
                    className="inline-flex items-center text-primary font-semibold hover:underline"
                  >
                    Verify now via DigiLocker KYC →
                  </Link>
                </div>
              )}

              {/* Professional profile link (FR-04) */}
              <form onSubmit={handleSaveProfLink} className="pt-2 border-t border-border space-y-2.5">
                <label htmlFor="prof-url" className="block text-xs font-semibold text-foreground flex items-center gap-1.5">
                  <Briefcase size={14} className="text-primary" />
                  Professional Profile Link (adds +10 Trust Score)
                </label>
                <div className="flex gap-2">
                  <input
                    id="prof-url"
                    type="url"
                    value={profUrl}
                    onChange={(e) => setProfUrl(e.target.value)}
                    placeholder="https://linkedin.com/in/your-name"
                    className="flex-1 min-h-[44px] px-3 rounded-xl border border-border bg-background text-xs"
                  />
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-4 min-h-[44px] rounded-xl bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90"
                  >
                    Save
                  </button>
                </div>
              </form>
            </section>

            {/* Quick Role Portals */}
            <section className="bg-card border border-border rounded-2xl p-6 space-y-3">
              <h2 className="text-base font-bold text-foreground">Role Portals</h2>
              <div className="grid grid-cols-2 gap-2.5">
                <Link
                  to="/host"
                  className="p-3 rounded-xl border border-border hover:bg-muted/70 flex items-center gap-2 text-xs font-semibold min-h-[44px]"
                >
                  <Building2 size={15} className="text-primary" /> Host Portal
                </Link>
                <Link
                  to="/approver"
                  className="p-3 rounded-xl border border-border hover:bg-muted/70 flex items-center gap-2 text-xs font-semibold min-h-[44px]"
                >
                  <UserCheck size={15} className="text-primary" /> Approver / Split
                </Link>
                <Link
                  to="/verifier"
                  className="p-3 rounded-xl border border-border hover:bg-muted/70 flex items-center gap-2 text-xs font-semibold min-h-[44px]"
                >
                  <ClipboardCheck size={15} className="text-primary" /> On-site Verifier
                </Link>
                <Link
                  to="/admin"
                  className="p-3 rounded-xl border border-border hover:bg-muted/70 flex items-center gap-2 text-xs font-semibold min-h-[44px]"
                >
                  <ShieldAlert size={15} className="text-primary" /> Admin Console
                </Link>
              </div>
            </section>

            {/* DPDP Privacy & Deletion Request (Section 6) */}
            <section className="bg-card border border-border rounded-2xl p-6 space-y-2.5">
              <h2 className="text-sm font-bold text-foreground">Privacy & India DPDP Controls</h2>
              <p className="text-xs text-muted-foreground">
                You can request deletion of your personal data at any time. Full ID numbers and payment cards are never stored on our servers.
              </p>
              <button
                type="button"
                onClick={async () => {
                  await requestDataDeletion();
                  toast.success('DPDP data deletion request logged in audit trail.');
                }}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-destructive hover:underline min-h-[36px]"
              >
                <Trash2 size={13} /> Request Account Data Deletion
              </button>
            </section>
          </div>

          {/* Right column: Reward Ladder & Vouchers (FR-70, FR-71, FR-72) + Notifications (FR-80, FR-81) */}
          <div className="lg:col-span-7 space-y-6">
            {/* Reward Ladder */}
            <section className="bg-card border border-border rounded-2xl p-6 space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
                    <Award size={18} className="text-accent" /> Reward Ladder & Vouchers
                  </h2>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Unlock tiers by completing stays and keeping an on-time check-out streak (FR-70 to FR-72).
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                {rewardTiers.map((tier) => {
                  const staysPct = Math.min(100, Math.round((user.completedStays / tier.staysRequired) * 100));
                  const streakPct = Math.min(100, Math.round((user.onTimeStreak / tier.streakRequired) * 100));
                  const unlocked = userRewards.find((r) => r.tier === tier.tier);

                  return (
                    <div
                      key={tier.tier}
                      className={`rounded-xl border p-4 ${
                        unlocked ? 'border-primary/40 bg-primary/5' : 'border-border bg-background'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                        <div>
                          <span className="text-sm font-bold text-foreground">{tier.tier} Tier</span>
                          <p className="text-xs text-muted-foreground">{tier.rewardLabel}</p>
                        </div>
                        {unlocked ? (
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard?.writeText(unlocked.voucherCode).catch(() => {});
                              toast.success(`Voucher copied: ${unlocked.voucherCode}`);
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-mono font-semibold min-h-[36px]"
                          >
                            {unlocked.voucherCode} <Copy size={12} />
                          </button>
                        ) : (
                          <span className="text-xs font-medium text-muted-foreground">Locked</span>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        <div>
                          <div className="flex justify-between mb-1">
                            <span className="text-muted-foreground">Completed stays</span>
                            <span className="font-semibold tabular-nums">
                              {Math.min(user.completedStays, tier.staysRequired)} / {tier.staysRequired}
                            </span>
                          </div>
                          <div className="h-2 rounded-full bg-muted overflow-hidden">
                            <div
                              className="h-full bg-primary rounded-full transition-all"
                              style={{ width: `${staysPct}%` }}
                            />
                          </div>
                        </div>

                        <div>
                          <div className="flex justify-between mb-1">
                            <span className="text-muted-foreground">On-time streak</span>
                            <span className="font-semibold tabular-nums">
                              {Math.min(user.onTimeStreak, tier.streakRequired)} / {tier.streakRequired}
                            </span>
                          </div>
                          <div className="h-2 rounded-full bg-muted overflow-hidden">
                            <div
                              className="h-full bg-accent rounded-full transition-all"
                              style={{ width: `${streakPct}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Notifications Log (FR-80, FR-81) */}
            <section className="bg-card border border-border rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                  <Bell size={16} className="text-primary" /> Notifications & WhatsApp/SMS Alerts
                </h2>
                {userNotifs.some((n) => !n.read) && (
                  <button
                    type="button"
                    onClick={() => void markNotificationsRead()}
                    className="text-xs font-semibold text-primary hover:underline"
                  >
                    Mark all read
                  </button>
                )}
              </div>

              {userNotifs.length === 0 ? (
                <p className="text-sm text-muted-foreground">No notifications yet.</p>
              ) : (
                <div className="space-y-2">
                  {userNotifs.map((n) => (
                    <Link
                      key={n.id}
                      to={n.deepLink}
                      className={`block p-3.5 rounded-xl border transition-colors ${
                        n.read
                          ? 'border-border bg-background hover:bg-muted/50'
                          : 'border-primary/30 bg-primary/5 hover:bg-primary/10'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-foreground">{n.title}</p>
                        <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-muted text-muted-foreground">
                          {n.channel === 'whatsapp_sms' ? 'WhatsApp / SMS' : n.channel}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">{n.body}</p>
                    </Link>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      </main>
    </>
  );
}
