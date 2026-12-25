import { Helmet } from '@dr.pogodin/react-helmet';
import { Link } from 'react-router';
import { useState } from 'react';
import {
  ShieldCheck,
  Camera,
  Lock,
  CheckCircle2,
  Award,
  HelpCircle,
  Mail,
  Phone,
  MapPin,
  FileText,
  ArrowRight,
} from 'lucide-react';
import { toast } from 'sonner';
import { useNestStore } from '@/lib/nest-store';

/**
 * WEB-02: How It Works (Guest & Host)
 */
export function HowItWorksPage() {
  const snapshot = useNestStore((s) => s.snapshot);
  const holdHours = snapshot?.config.payout_hold_hours ?? 12;

  return (
    <>
      <Helmet>
        <title>How It Works — BASA (Project Nest)</title>
        <meta name="description" content="How guests book verified short stays in under 2 minutes and hosts list spare capacity in under 5 minutes." />
      </Helmet>
      <main className="max-w-5xl mx-auto px-4 md:px-6 py-12 space-y-12">
        <header className="max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-widest text-primary mb-2">How It Works</p>
          <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-3">
            Built for verified trust on both sides of the stay.
          </h1>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Every account completes phone OTP and DigiLocker KYC, every listing uses live-captured media, and every payment sits safely in escrow until after check-in.
          </p>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <section className="bg-card border border-border rounded-2xl p-6 space-y-4">
            <h2 className="text-xl font-bold text-foreground">Guest Journey (Under 2 Minutes)</h2>
            <ol className="space-y-3 text-sm text-muted-foreground list-decimal pl-5">
              <li><strong className="text-foreground">Sign up & verify ID:</strong> Phone OTP + licensed KYC (only provider ref & last 4 digits stored).</li>
              <li><strong className="text-foreground">Search or Swipe:</strong> Browse Bengaluru stays filtered by area, budget, and your verified audience eligibility.</li>
              <li><strong className="text-foreground">Send an Offer:</strong> Propose a rate within the configured offer band and choose optional Stay Protection.</li>
              <li><strong className="text-foreground">Pay into Escrow:</strong> Funds are held safely and never released at payment.</li>
              <li><strong className="text-foreground">Live Selfie Check-in:</strong> Capture a live selfie & unit photo at arrival — starts your {holdHours}-hour mismatch protection window.</li>
              <li><strong className="text-foreground">Check out & Earn Rewards:</strong> On-time check-outs build your streak and unlock Bronze, Silver, and Gold stay vouchers.</li>
            </ol>
            <Link to="/properties" className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline">
              Browse Verified Stays <ArrowRight size={15} />
            </Link>
          </section>

          <section className="bg-card border border-border rounded-2xl p-6 space-y-4">
            <h2 className="text-xl font-bold text-foreground">Host Journey (Under 5 Minutes)</h2>
            <ol className="space-y-3 text-sm text-muted-foreground list-decimal pl-5">
              <li><strong className="text-foreground">Verify identity:</strong> Complete licensed KYC once.</li>
              <li><strong className="text-foreground">Capture live media in-app:</strong> Snap Room, Washroom, Entrance, and a 3s Pan Clip (gallery uploads blocked).</li>
              <li><strong className="text-foreground">Set rules & approvers:</strong> Pick nightly rate, minimum stay, linen flag, and optional property approver / co-occupant split.</li>
              <li><strong className="text-foreground">Review verified offers:</strong> Inspect guest rating, completed stays, and on-time streak before accepting or countering.</li>
              <li><strong className="text-foreground">Get paid reliably:</strong> Split payouts release automatically after the {holdHours}-hour post-check-in hold window.</li>
            </ol>
            <Link to="/list-your-property" className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent hover:underline">
              Calculate Earnings & List Space <ArrowRight size={15} />
            </Link>
          </section>
        </div>
      </main>
    </>
  );
}

/**
 * WEB-02: Safety & Trust Page
 */
export function SafetyPage() {
  const snapshot = useNestStore((s) => s.snapshot);
  const holdHours = snapshot?.config.payout_hold_hours ?? 12;

  return (
    <>
      <Helmet>
        <title>Safety & Trust — BASA</title>
      </Helmet>
      <main className="max-w-5xl mx-auto px-4 md:px-6 py-12 space-y-8">
        <header className="max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-widest text-primary mb-2">Safety & Trust</p>
          <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-3">
            Zero blind bookings. Zero unverified guests or fake photos.
          </h1>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {[
            {
              icon: ShieldCheck,
              title: 'Privacy-First Licensed KYC',
              body: 'Identity verification runs through a licensed DigiLocker/KYC provider. We store only a provider reference and the last 4 digits — never full Aadhaar/ID numbers or ID images.',
            },
            {
              icon: Lock,
              title: 'Enforced Audience Rules',
              body: 'Verified gender attributes from KYC are locked and non-editable. Women-only and men-only listings are strictly invisible in search, swipe, saved lists, and direct links to ineligible accounts.',
            },
            {
              icon: Camera,
              title: 'Live-Captured Media Only',
              body: 'Hosts must capture room, washroom, entrance, and a pan clip live inside the app with timestamp and GPS verification. Gallery uploads are blocked at both UI and API layers.',
            },
            {
              icon: CheckCircle2,
              title: `${holdHours}-Hour Hold Window & Dispute Freeze`,
              body: `Funds are held at payment and only release ${holdHours} hours after live selfie check-in. Filing a mismatch report freezes payout immediately until an admin reviews evidence and resolves refunds.`,
            },
            {
              icon: Award,
              title: 'Trust Score & Streak Rewards',
              body: 'Verified identity, completed stays, high ratings, and on-time check-outs grow your public trust score and unlock Bronze, Silver, and Gold stay vouchers.',
            },
          ].map(({ icon: Icon, title, body }) => (
            <div key={title} className="bg-card border border-border rounded-2xl p-6 space-y-2">
              <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                <Icon size={20} />
              </div>
              <h2 className="text-base font-bold text-foreground">{title}</h2>
              <p className="text-xs text-muted-foreground leading-relaxed">{body}</p>
            </div>
          ))}
        </div>
      </main>
    </>
  );
}

/**
 * WEB-02: FAQ Page
 */
export function FaqPage() {
  const snapshot = useNestStore((s) => s.snapshot);
  const cfg = snapshot?.config;
  const faqs = [
    {
      q: 'Why can’t I see women-only or men-only listings before verifying my ID?',
      a: 'To protect resident privacy and safety (FR-23), unverified guests see unrestricted listings only. Once you complete DigiLocker KYC, your protected attribute unlocks eligible stays automatically.',
    },
    {
      q: 'How does the offer & counter-offer negotiation work?',
      a: `You can submit an offer between ${cfg?.offer_band_min_pct ?? 85}% and ${cfg?.offer_band_max_pct ?? 115}% of the listed price. Hosts can accept, decline, or counter up to ${cfg?.max_counter_rounds ?? 2} rounds.`,
    },
    {
      q: 'When does the host get paid?',
      a: `Never at payment time. Funds are held in escrow and release ${cfg?.payout_hold_hours ?? 12} hours after your live selfie check-in, provided no mismatch report is open.`,
    },
    {
      q: 'Can a host delete my negative review?',
      a: 'No. Only completed stays can be reviewed, hosts cannot delete reviews, and hosts can publish a single public reply per review.',
    },
    {
      q: 'What happens if I check out late?',
      a: 'Both the on-site verifier and host confirm check-out. Late check-out marks the stay as an overstay and resets your on-time streak used for reward tiers.',
    },
  ];

  return (
    <>
      <Helmet>
        <title>Frequently Asked Questions — BASA</title>
      </Helmet>
      <main className="max-w-3xl mx-auto px-4 md:px-6 py-12 space-y-6">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-primary mb-2 flex items-center gap-1.5">
            <HelpCircle size={14} /> Help & FAQ
          </p>
          <h1 className="text-3xl font-bold text-foreground">Frequently Asked Questions</h1>
        </div>
        <div className="space-y-3">
          {faqs.map((item) => (
            <details key={item.q} className="group bg-card border border-border rounded-2xl p-5">
              <summary className="font-semibold text-sm text-foreground cursor-pointer list-none flex items-center justify-between gap-2">
                {item.q}
                <span className="text-primary font-bold group-open:rotate-45 transition-transform">+</span>
              </summary>
              <p className="text-xs text-muted-foreground leading-relaxed mt-3 pt-3 border-t border-border">
                {item.a}
              </p>
            </details>
          ))}
        </div>
      </main>
    </>
  );
}

/**
 * WEB-02: Contact Page
 */
export function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);

  return (
    <>
      <Helmet>
        <title>Contact Us — BASA</title>
      </Helmet>
      <main className="max-w-4xl mx-auto px-4 md:px-6 py-12 grid grid-cols-1 md:grid-cols-12 gap-8">
        <div className="md:col-span-5 space-y-4">
          <p className="text-xs font-bold uppercase tracking-widest text-primary">Contact</p>
          <h1 className="text-3xl font-bold text-foreground">We’re here in Bengaluru.</h1>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Questions about KYC verification, escrow holds, property approver onboarding, or safety disputes? Reach our operations desk.
          </p>
          <div className="space-y-2.5 text-xs text-foreground pt-2">
            <p className="flex items-center gap-2"><MapPin size={15} className="text-primary" /> Koramangala 5th Block, Bengaluru 560095</p>
            <p className="flex items-center gap-2"><Mail size={15} className="text-primary" /> support@projectnest.in</p>
            <p className="flex items-center gap-2"><Phone size={15} className="text-primary" /> +91 80 4568 2200 (24×7 Check-in Desk)</p>
          </div>
        </div>

        <div className="md:col-span-7 bg-card border border-border rounded-2xl p-6">
          {sent ? (
            <div className="py-8 text-center space-y-2">
              <CheckCircle2 size={32} className="mx-auto text-success" />
              <h2 className="text-lg font-bold">Message received</h2>
              <p className="text-xs text-muted-foreground">Our Bengaluru ops desk will respond within 2 hours.</p>
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setSent(true);
                toast.success('Inquiry sent to BASA support desk!');
              }}
              className="space-y-4"
            >
              <div>
                <label className="block text-xs font-semibold mb-1">Full Name</label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-border bg-background text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Email or Phone</label>
                <input
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-border bg-background text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">How can we help?</label>
                <textarea
                  required
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full p-3 rounded-xl border border-border bg-background text-sm"
                />
              </div>
              <button
                type="submit"
                className="w-full min-h-[48px] rounded-xl bg-primary text-primary-foreground text-sm font-semibold"
              >
                Send Message
              </button>
            </form>
          )}
        </div>
      </main>
    </>
  );
}

/**
 * WEB-05: Legal Pages (Terms, Privacy & DPDP, Refund Policy, Host Rules)
 */
export function LegalPage({ doc }: { doc: 'terms' | 'privacy' | 'refund' | 'host-rules' }) {
  const snapshot = useNestStore((s) => s.snapshot);
  const cfg = snapshot?.config;

  const content = {
    terms: {
      title: 'Terms of Service',
      sections: [
        ['1. Marketplace Role', 'BASA (Project Nest) operates a verified two-sided short-stay marketplace connecting KYC-verified hosts and guests in Bengaluru starting at one night.'],
        ['2. Verification & Accounts', 'Users authenticate via mobile OTP and licensed KYC. One device may not register repeat accounts. Verified identity attributes are protected and non-editable.'],
        ['3. Escrow Holds & Payout Splits', `Guest payments are held by our licensed marketplace payment partner and release ${cfg?.payout_hold_hours ?? 12} hours after live selfie check-in across configured host, property approver, co-occupant, and platform shares.`],
      ],
    },
    privacy: {
      title: 'Privacy Policy (India DPDP Act Compliant)',
      sections: [
        ['1. Identity Data Minimization', 'We verify identities via licensed KYC/DigiLocker providers and store ONLY a provider reference and the last 4 digits. Full government ID numbers and ID document images are never stored.'],
        ['2. Payment Security', 'Card, UPI, and bank account credentials stay strictly with the licensed payment gateway. The platform never stores card or bank details.'],
        ['3. Consent, Purpose Limits & Deletion', 'Our cookie banner defaults to privacy-first (essential only). Users may request full personal data deletion at any time from their Profile page, and we commit to prompt breach notification under India’s DPDP Act.'],
      ],
    },
    refund: {
      title: 'Refund, Cancellation & Hold-Window Policy',
      sections: [
        [
          '1. Configurable Cancellation Schedule',
          (cfg?.refund_policy ?? [])
            .map((r) => `• ${r.label}: ${r.refundPct}% refund`)
            .join('\n') || '• 48+ hours: 100% refund\n• 24–48 hours: 50% refund\n• Under 24 hours: 0% refund',
        ],
        ['2. Post-Check-in Mismatch Protection', `Guests have ${cfg?.payout_hold_hours ?? 12} hours after live selfie check-in to report a material mismatch. Filing a mismatch report immediately freezes escrow payout and opens an admin review for full or partial refund.`],
        ['3. GST & Invoices', `GST (${cfg?.gst_pct ?? 12}%, ${cfg?.tax_inclusive ? 'tax-inclusive' : 'added at checkout'}) is itemised on every booking invoice.`],
      ],
    },
    'host-rules': {
      title: 'Host Rules & Live Media Standards',
      sections: [
        ['1. Live Capture Only', 'All listing photos (room, washroom, entrance) and the short pan clip must be captured live inside the app with timestamp and GPS verification. Gallery uploads are strictly blocked.'],
        ['2. Audience Rule Integrity', 'When a host is also an occupant, they may only select Unrestricted or an audience rule matching their own verified KYC gender attribute.'],
        ['3. Active Booking Protection & Linen Hygiene', 'Pausing, editing, or removing a listing never cancels or silently alters active bookings. Where linen is provided, on-site verifier confirmation of linen collection for wash is required before the next stay.'],
        ['4. Reviews & Replies', 'Reviews are created exclusively after completed stays. Hosts cannot delete reviews and may publish one public reply per review.'],
      ],
    },
  }[doc];

  return (
    <>
      <Helmet>
        <title>{content.title} — BASA</title>
      </Helmet>
      <main className="max-w-3xl mx-auto px-4 md:px-6 py-12 space-y-6">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-primary flex items-center gap-1.5 mb-2">
            <FileText size={14} /> Legal & Governance
          </p>
          <h1 className="text-3xl font-bold text-foreground">{content.title}</h1>
          <p className="text-xs text-muted-foreground mt-1">Effective November 2026 · BASA (Project Nest)</p>
        </div>

        <div className="bg-card border border-border rounded-2xl p-6 sm:p-8 space-y-6">
          {content.sections.map(([heading, text]) => (
            <section key={heading} className="space-y-1.5">
              <h2 className="text-base font-bold text-foreground">{heading}</h2>
              <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-line">{text}</p>
            </section>
          ))}
        </div>
      </main>
    </>
  );
}
