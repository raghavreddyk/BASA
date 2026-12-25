import { Helmet } from '@dr.pogodin/react-helmet';
import { UserCheck, CheckCircle2, XCircle, Wallet, Camera } from 'lucide-react';
import { toast } from 'sonner';
import { useCurrentUser, useNestStore } from '@/lib/nest-store';

/**
 * Property Approver & Co-occupant Portal (Section 2, FR-13, FR-36, FR-43)
 */
export default function ApproverPage() {
  const user = useCurrentUser();
  const snapshot = useNestStore((s) => s.snapshot);
  const approverDecision = useNestStore((s) => s.approverDecision);
  const setCurrentUser = useNestStore((s) => s.setCurrentUser);

  if (!snapshot) return null;

  const isApproverOrCo =
    user &&
    (user.roles.includes('approver') ||
      user.roles.includes('cooccupant') ||
      user.roles.includes('admin'));

  if (!user || !isApproverOrCo) {
    return (
      <main className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <UserCheck size={36} className="mx-auto text-primary" />
        <h1 className="text-2xl font-bold">Property Approver & Co-occupant Portal</h1>
        <p className="text-sm text-muted-foreground">
          Switch to the Property Approver (Suresh Kulkarni) or Co-occupant (Meera Krishnan) persona to approve tied listings and view split payouts.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={async () => {
              await setCurrentUser('u-approver');
              toast.success('Switched to Property Approver: Suresh Kulkarni');
            }}
            className="px-5 min-h-[44px] rounded-xl bg-primary text-primary-foreground text-xs font-semibold"
          >
            Switch to Approver (Suresh)
          </button>
          <button
            type="button"
            onClick={async () => {
              await setCurrentUser('u-cooccupant');
              toast.success('Switched to Co-occupant: Meera Krishnan');
            }}
            className="px-5 min-h-[44px] rounded-xl border border-border text-xs font-semibold"
          >
            Switch to Co-occupant (Meera)
          </button>
        </div>
      </main>
    );
  }

  const pendingApprovals = snapshot.listings.filter(
    (l) => l.status === 'pending_approver' && (l.approverId === user.id || user.roles.includes('admin'))
  );

  const myPayoutBookings = snapshot.bookings.filter((b) =>
    b.payoutLines.some((p) => p.userId === user.id && (p.party === 'approver' || p.party === 'cooccupant'))
  );

  return (
    <>
      <Helmet>
        <title>Property Approver & Co-occupant — BASA</title>
      </Helmet>

      <main className="max-w-5xl mx-auto px-4 md:px-6 py-8 space-y-8">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-primary">
            Third-Party Property Approval & Split Shares
          </p>
          <h1 className="text-2xl font-bold text-foreground">{user.name}</h1>
          <p className="text-xs text-muted-foreground">
            Approve listings linked to your property (FR-13) and track your configured payout share per stay (FR-36 & FR-43).
          </p>
        </div>

        {/* Pending Listing Approvals (FR-13) */}
        <section className="space-y-4">
          <h2 className="text-base font-bold text-foreground">
            Listings Awaiting Property Approval ({pendingApprovals.length})
          </h2>
          {pendingApprovals.length === 0 ? (
            <div className="rounded-2xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
              No pending property approvals right now.
            </div>
          ) : (
            pendingApprovals.map((l) => (
              <div key={l.id} className="bg-card border border-border rounded-2xl p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-warning/20 text-foreground">
                      Hidden Until Approved
                    </span>
                    <h3 className="text-lg font-bold text-foreground mt-1">{l.title}</h3>
                    <p className="text-xs text-muted-foreground">
                      Host: <strong>{l.hostName}</strong> · {l.area} · {l.type} · ₹{l.pricePerNight}/night
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        await approverDecision(l.id, true);
                        toast.success('Approved! Sent to Platform Admin for final check.');
                      }}
                      className="px-4 min-h-[44px] rounded-xl bg-primary text-primary-foreground text-xs font-semibold inline-flex items-center gap-1.5"
                    >
                      <CheckCircle2 size={15} /> Approve Listing
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await approverDecision(l.id, false);
                        toast.info('Listing declined.');
                      }}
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
                      <span className="absolute bottom-1 left-1 bg-black/70 text-white text-[10px] px-1.5 py-0.5 rounded inline-flex items-center gap-1">
                        <Camera size={10} /> {m.kind}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </section>

        {/* Configured Payout Share Ledger (FR-36, FR-43) */}
        <section className="bg-card border border-border rounded-2xl overflow-hidden">
          <div className="p-4 border-b border-border flex items-center gap-2">
            <Wallet size={16} className="text-primary" />
            <h2 className="text-sm font-bold text-foreground">Your Configured Booking Share</h2>
          </div>
          {myPayoutBookings.length === 0 ? (
            <p className="p-6 text-xs text-muted-foreground">No split payouts assigned yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-muted/60 text-muted-foreground">
                  <tr>
                    <th className="p-3">Booking</th>
                    <th className="p-3">Listing</th>
                    <th className="p-3">Role</th>
                    <th className="p-3">Configured %</th>
                    <th className="p-3">Your Amount</th>
                    <th className="p-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {myPayoutBookings.map((b) => {
                    const line = b.payoutLines.find((p) => p.userId === user.id)!;
                    return (
                      <tr key={b.id}>
                        <td className="p-3 font-mono">{b.id}</td>
                        <td className="p-3 font-medium">{b.listingTitle}</td>
                        <td className="p-3 capitalize">{line.party}</td>
                        <td className="p-3 tabular-nums">{line.pct}%</td>
                        <td className="p-3 font-bold tabular-nums">₹{line.amount}</td>
                        <td className="p-3 uppercase font-semibold text-primary">{line.state}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </>
  );
}
