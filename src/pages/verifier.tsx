import { Helmet } from '@dr.pogodin/react-helmet';
import { useState } from 'react';
import { ClipboardCheck, CheckCircle2, AlertTriangle, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { useCurrentUser, useNestStore } from '@/lib/nest-store';

/**
 * On-site Verifier Console (Section 8.3, FR-51, FR-52, FR-53)
 * - Today's arrivals
 * - Separate verifier check-out confirmation
 * - Linen collected for wash flag (required for next stay)
 * - Late checkout / overstay flag (resets guest's on-time streak)
 */
export default function VerifierPage() {
  const user = useCurrentUser();
  const snapshot = useNestStore((s) => s.snapshot);
  const confirmCheckout = useNestStore((s) => s.confirmCheckout);
  const setCurrentUser = useNestStore((s) => s.setCurrentUser);

  const [flags, setFlags] = useState<Record<string, { linen: boolean; overstay: boolean }>>({});
  const [busy, setBusy] = useState(false);

  if (!snapshot) return null;

  const isVerifier = user && (user.roles.includes('verifier') || user.roles.includes('admin'));

  if (!user || !isVerifier) {
    return (
      <main className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <ClipboardCheck size={36} className="mx-auto text-primary" />
        <h1 className="text-2xl font-bold">On-site Verifier Console</h1>
        <p className="text-sm text-muted-foreground">
          Switch to the On-site Verifier persona (Ramesh Gowda) to confirm arrivals, check-outs, linen handover, and overstays.
        </p>
        <button
          type="button"
          onClick={async () => {
            await setCurrentUser('u-verifier');
            toast.success('Switched to On-site Verifier: Ramesh Gowda');
          }}
          className="px-5 min-h-[44px] rounded-xl bg-primary text-primary-foreground text-xs font-semibold"
        >
          Switch to Verifier (Ramesh Gowda)
        </button>
      </main>
    );
  }

  const arrivals = snapshot.bookings.filter((b) => b.state === 'paid');
  const checkedInStays = snapshot.bookings.filter((b) => b.state === 'checked_in');

  return (
    <>
      <Helmet>
        <title>On-site Verifier Console — BASA</title>
      </Helmet>

      <main className="max-w-5xl mx-auto px-4 md:px-6 py-8 space-y-8">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-primary">Property Staff Operations</p>
          <h1 className="text-2xl font-bold text-foreground">On-site Verifier Console</h1>
          <p className="text-xs text-muted-foreground">
            Verify today’s arrivals, confirm check-out separately from the host (FR-51), log linen collection for wash (FR-52), and flag late overstays (FR-53).
          </p>
        </div>

        {/* Today's Arrivals */}
        <section className="space-y-3">
          <h2 className="text-base font-bold text-foreground">Today’s Paid Arrivals ({arrivals.length})</h2>
          {arrivals.length === 0 ? (
            <div className="rounded-2xl border border-border bg-card p-6 text-xs text-muted-foreground">
              No pending paid arrivals right now.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {arrivals.map((b) => (
                <div key={b.id} className="bg-card border border-border rounded-2xl p-4 space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="font-bold text-foreground text-sm">{b.listingTitle}</span>
                    <span className="font-mono text-muted-foreground">{b.id}</span>
                  </div>
                  <p className="text-muted-foreground">
                    Guest: <strong className="text-foreground">{b.guestName}</strong> · Check-in: {b.checkInDate} ({b.nights}n)
                  </p>
                  <p className="text-primary font-medium">Awaiting guest’s live selfie check-in at gate.</p>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Active Stays: Check-out & Linen Handover */}
        <section className="space-y-4">
          <h2 className="text-base font-bold text-foreground">
            Check-out & Linen Collection Confirmation ({checkedInStays.length})
          </h2>

          {checkedInStays.length === 0 ? (
            <div className="rounded-2xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
              No checked-in guests awaiting check-out confirmation.
            </div>
          ) : (
            checkedInStays.map((b) => {
              const f = flags[b.id] ?? { linen: true, overstay: false };
              return (
                <div key={b.id} className="bg-card border border-border rounded-2xl p-5 space-y-4">
                  <div className="flex flex-wrap justify-between gap-2">
                    <div>
                      <h3 className="text-base font-bold text-foreground">{b.listingTitle}</h3>
                      <p className="text-xs text-muted-foreground">
                        Guest: <strong>{b.guestName}</strong> (Current streak: {b.guestOnTimeStreak}) · Checked in{' '}
                        {b.checkedInAt ? new Date(b.checkedInAt).toLocaleString() : 'N/A'}
                      </p>
                    </div>
                    <span className="text-xs font-mono text-muted-foreground">{b.id}</span>
                  </div>

                  {b.verifierCheckedOutAt ? (
                    <div className="rounded-xl bg-success/10 text-success p-3 text-xs font-semibold flex items-center gap-2">
                      <CheckCircle2 size={15} />
                      Verifier check-out confirmed ({b.linenCollectedForWash ? 'Linen collected for wash ✓' : 'Linen pending'}). Waiting for host’s separate confirmation.
                    </div>
                  ) : (
                    <div className="space-y-3 pt-2 border-t border-border">
                      <div className="flex flex-wrap gap-4 text-xs">
                        <label className="inline-flex items-center gap-2 cursor-pointer min-h-[36px]">
                          <input
                            type="checkbox"
                            checked={f.linen}
                            onChange={(e) =>
                              setFlags((prev) => ({ ...prev, [b.id]: { ...f, linen: e.target.checked } }))
                            }
                            className="accent-primary w-4 h-4"
                          />
                          <span className="font-semibold text-foreground inline-flex items-center gap-1">
                            <Sparkles size={13} className="text-primary" /> Linen collected for wash (unlocks next stay — FR-52)
                          </span>
                        </label>

                        <label className="inline-flex items-center gap-2 cursor-pointer min-h-[36px]">
                          <input
                            type="checkbox"
                            checked={f.overstay}
                            onChange={(e) =>
                              setFlags((prev) => ({ ...prev, [b.id]: { ...f, overstay: e.target.checked } }))
                            }
                            className="accent-destructive w-4 h-4"
                          />
                          <span className="font-semibold text-destructive inline-flex items-center gap-1">
                            <AlertTriangle size={13} /> Late checkout / Overstay (resets guest streak — FR-53)
                          </span>
                        </label>
                      </div>

                      <button
                        type="button"
                        disabled={busy}
                        onClick={async () => {
                          setBusy(true);
                          try {
                            await confirmCheckout(b.id, 'verifier', {
                              linenCollectedForWash: f.linen,
                              isOverstay: f.overstay,
                            });
                            toast.success('Verifier check-out & linen handover recorded!');
                          } catch (err) {
                            toast.error(err instanceof Error ? err.message : 'Failed');
                          } finally {
                            setBusy(false);
                          }
                        }}
                        className="px-5 min-h-[44px] rounded-xl bg-primary text-primary-foreground text-xs font-semibold inline-flex items-center gap-1.5"
                      >
                        <CheckCircle2 size={15} /> Confirm Verifier Check-out & Linen Handover
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </section>
      </main>
    </>
  );
}
