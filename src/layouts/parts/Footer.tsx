import { Link } from 'react-router';

export default function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-foreground text-card">
      <div className="max-w-7xl mx-auto px-4 md:px-6 py-14 md:py-16">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-10 md:gap-8">
          {/* Brand */}
          <div className="md:col-span-2">
            <Link to="/" className="inline-block mb-4">
              <span
                className="text-2xl font-bold tracking-tight text-card"
                style={{ fontFamily: 'var(--font-heading)' }}
              >
                BASA
              </span>
              <span className="ml-2 text-[11px] uppercase tracking-widest text-card/50">
                Project Nest
              </span>
            </Link>
            <p className="text-card/65 text-sm leading-relaxed max-w-xs">
              Mobile-first two-sided marketplace where verified hosts list spare residential capacity in Bengaluru and verified guests book from 1 night — with live-captured media and escrow protection.
            </p>
          </div>

          {/* Explore */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-widest text-card/45 mb-4">Explore</h3>
            <nav className="flex flex-col gap-2.5" aria-label="Footer explore links">
              <Link to="/properties" className="text-sm text-card/70 hover:text-primary transition-colors">Browse all stays</Link>
              <Link to="/discover" className="text-sm text-card/70 hover:text-primary transition-colors">Swipe discovery</Link>
              <Link to="/saved" className="text-sm text-card/70 hover:text-primary transition-colors">Saved list</Link>
              <Link to="/trips" className="text-sm text-card/70 hover:text-primary transition-colors">My trips</Link>
              <Link to="/list-your-property" className="text-sm text-card/70 hover:text-primary transition-colors">List your space</Link>
            </nav>
          </div>

          {/* Trust & Info (WEB-02) */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-widest text-card/45 mb-4">Trust & Help</h3>
            <nav className="flex flex-col gap-2.5" aria-label="Footer info links">
              <Link to="/how-it-works" className="text-sm text-card/70 hover:text-primary transition-colors">How it works</Link>
              <Link to="/safety" className="text-sm text-card/70 hover:text-primary transition-colors">Safety & Trust</Link>
              <Link to="/faq" className="text-sm text-card/70 hover:text-primary transition-colors">FAQ</Link>
              <Link to="/contact" className="text-sm text-card/70 hover:text-primary transition-colors">Contact Us</Link>
              <Link to="/about" className="text-sm text-card/70 hover:text-primary transition-colors">About Us</Link>
            </nav>
          </div>

          {/* Legal (WEB-05) */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-widest text-card/45 mb-4">Legal & Policies</h3>
            <nav className="flex flex-col gap-2.5" aria-label="Footer legal links">
              <Link to="/terms" className="text-sm text-card/70 hover:text-primary transition-colors">Terms of Service</Link>
              <Link to="/privacy" className="text-sm text-card/70 hover:text-primary transition-colors">Privacy & DPDP Policy</Link>
              <Link to="/refund-policy" className="text-sm text-card/70 hover:text-primary transition-colors">Refund & Hold Policy</Link>
              <Link to="/host-rules" className="text-sm text-card/70 hover:text-primary transition-colors">Host Rules</Link>
            </nav>
          </div>
        </div>

        <div className="mt-12 pt-8 border-t border-card/10 flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-xs text-card/45">© {currentYear} BASA (Project Nest). All rights reserved.</p>
          <div className="flex flex-wrap gap-5">
            <Link to="/host" className="text-xs text-card/50 hover:text-card/80 transition-colors">Host Portal</Link>
            <Link to="/approver" className="text-xs text-card/50 hover:text-card/80 transition-colors">Approver</Link>
            <Link to="/verifier" className="text-xs text-card/50 hover:text-card/80 transition-colors">Verifier</Link>
            <Link to="/admin" className="text-xs text-card/50 hover:text-card/80 transition-colors">Admin Console</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
