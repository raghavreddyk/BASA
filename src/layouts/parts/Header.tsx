import { Link, useLocation, useNavigate } from 'react-router';
import {
  Bell,
  ChevronDown,
  Menu,
  ShieldCheck,
  UserCheck,
  X,
  Building2,
  ClipboardCheck,
  ShieldAlert,
  LogOut,
} from 'lucide-react';
import { useState } from 'react';
import { useCurrentUser, useNestStore } from '@/lib/nest-store';

export default function Header() {
  const location = useLocation();
  const navigate = useNavigate();
  const user = useCurrentUser();
  const snapshot = useNestStore((s) => s.snapshot);
  const setCurrentUser = useNestStore((s) => s.setCurrentUser);
  const signOut = useNestStore((s) => s.signOut);
  const markNotificationsRead = useNestStore((s) => s.markNotificationsRead);

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [showNotif, setShowNotif] = useState(false);
  const [showAccounts, setShowAccounts] = useState(false);

  const navItems = [
    { href: '/properties', label: 'Stays' },
    { href: '/discover', label: 'Swipe' },
    { href: '/saved', label: 'Saved' },
    { href: '/trips', label: 'Trips' },
    { href: '/host', label: 'Host' },
    { href: '/safety', label: 'Safety' },
    { href: '/how-it-works', label: 'How it works' },
  ];

  const userNotifs =
    user && snapshot
      ? snapshot.notifications.filter((n) => n.userId === user.id)
      : [];
  const unreadCount = userNotifs.filter((n) => !n.read).length;

  const rolePortals = [
    { href: '/host', label: 'Host Portal', icon: Building2 },
    { href: '/approver', label: 'Approver & Co-occupant', icon: UserCheck },
    { href: '/verifier', label: 'On-site Verifier', icon: ClipboardCheck },
    { href: '/admin', label: 'Admin Console', icon: ShieldAlert },
  ];

  return (
    <header className="sticky top-0 z-50 bg-card/95 backdrop-blur border-b border-border shadow-sm">
      <div className="max-w-7xl mx-auto px-4 md:px-6">
        <div className="flex h-16 items-center justify-between gap-2">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2 shrink-0 min-h-[44px]" aria-label="BASA Home">
            <img
              src="/airo-assets/images/logo/horizontal"
              alt="BASA"
              className="block h-auto max-h-8 md:max-h-9 w-auto max-w-[140px] object-contain self-center"
            />
          </Link>

          {/* Desktop nav */}
          <nav className="hidden lg:flex items-center gap-6" aria-label="Main navigation">
            {navItems.map((item) => {
              const active =
                location.pathname === item.href ||
                (item.href !== '/' && location.pathname.startsWith(item.href));
              return (
                <Link
                  key={item.href}
                  to={item.href}
                  className={
                    'relative text-sm font-medium transition-colors duration-150 py-2 ' +
                    (active ? 'text-primary font-semibold' : 'text-muted-foreground hover:text-foreground')
                  }
                >
                  {item.label}
                  {active && (
                    <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary rounded-full" />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Right actions */}
          <div className="flex items-center gap-2">
            {/* Notification Bell (FR-80, FR-81, APP-03) */}
            {user && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setShowNotif((v) => !v);
                    setShowAccounts(false);
                  }}
                  className="relative min-h-[44px] min-w-[44px] rounded-xl border border-border hover:bg-muted flex items-center justify-center transition-colors"
                  aria-label={`Notifications (${unreadCount} unread)`}
                >
                  <Bell size={18} />
                  {unreadCount > 0 && (
                    <span className="absolute top-1.5 right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-accent text-accent-foreground text-[10px] font-bold flex items-center justify-center">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {showNotif && (
                  <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl border border-border bg-card shadow-xl p-3 z-50">
                    <div className="flex items-center justify-between pb-2 mb-2 border-b border-border">
                      <span className="text-sm font-semibold">Notifications</span>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={() => void markNotificationsRead()}
                          className="text-xs font-medium text-primary hover:underline"
                        >
                          Mark all read
                        </button>
                      )}
                    </div>
                    {userNotifs.length === 0 ? (
                      <p className="text-xs text-muted-foreground py-6 text-center">No notifications yet.</p>
                    ) : (
                      <div className="max-h-80 overflow-y-auto space-y-1.5">
                        {userNotifs.slice(0, 8).map((n) => (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() => {
                              setShowNotif(false);
                              navigate(n.deepLink);
                            }}
                            className={`w-full text-left p-2.5 rounded-xl transition-colors ${
                              n.read ? 'hover:bg-muted/60' : 'bg-primary/5 hover:bg-primary/10'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-xs font-semibold text-foreground">{n.title}</p>
                              <span className="text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-muted text-muted-foreground shrink-0">
                                {n.channel === 'whatsapp_sms' ? 'WA/SMS' : n.channel}
                              </span>
                            </div>
                            <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{n.body}</p>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Auth / Account Pill */}
            {!user ? (
              <Link
                to="/auth"
                className="min-h-[44px] px-4 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 flex items-center gap-2 text-xs sm:text-sm font-semibold transition-colors"
              >
                Sign In / Sign Up
              </Link>
            ) : (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setShowAccounts((v) => !v);
                    setShowNotif(false);
                  }}
                  className="min-h-[44px] px-3 rounded-xl border border-border hover:bg-muted flex items-center gap-2 text-xs sm:text-sm font-medium transition-colors"
                  aria-label="Account and role menu"
                >
                  <span className="w-6 h-6 rounded-full bg-primary text-primary-foreground text-xs font-bold flex items-center justify-center shrink-0">
                    {user.name.charAt(0)}
                  </span>
                  <span className="hidden sm:inline max-w-[110px] truncate">{user.name}</span>
                  {user.verified && <ShieldCheck size={14} className="text-primary shrink-0" />}
                  <ChevronDown size={14} className="text-muted-foreground" />
                </button>

                {showAccounts && (
                  <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-border bg-card shadow-xl p-3 z-50">
                    <div className="pb-2.5 mb-2.5 border-b border-border">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-semibold text-foreground">{user.name}</p>
                          <p className="text-[11px] text-muted-foreground">
                            {user.verified
                              ? `KYC Verified (${user.verifiedAttribute}) · Trust ${user.trustScore}`
                              : 'Unverified Guest (Unrestricted stays only)'}
                          </p>
                        </div>
                        <Link
                          to="/profile"
                          onClick={() => setShowAccounts(false)}
                          className="text-xs font-semibold text-primary hover:underline"
                        >
                          Profile
                        </Link>
                      </div>
                      <div className="flex flex-wrap gap-1 mt-2">
                        {user.roles.map((r) => (
                          <span
                            key={r}
                            className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-primary/10 text-primary font-semibold"
                          >
                            {r}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Role Portals */}
                    <div className="pb-2.5 mb-2.5 border-b border-border">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-1.5 px-1">
                        Role Portals
                      </p>
                      <div className="grid grid-cols-2 gap-1.5">
                        {rolePortals.map(({ href, label, icon: Icon }) => (
                          <Link
                            key={href}
                            to={href}
                            onClick={() => setShowAccounts(false)}
                            className="flex items-center gap-1.5 px-2.5 py-2 rounded-xl bg-muted/60 hover:bg-muted text-xs font-medium text-foreground"
                          >
                            <Icon size={13} className="text-primary shrink-0" />
                            <span className="truncate">{label}</span>
                          </Link>
                        ))}
                      </div>
                    </div>

                    {/* Quick Demo Account Switcher */}
                    {snapshot && (
                      <div className="pb-2.5 mb-2.5 border-b border-border">
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-1.5 px-1">
                          Switch Demo Persona
                        </p>
                        <div className="max-h-48 overflow-y-auto space-y-1">
                          {snapshot.users.map((u) => (
                            <button
                              key={u.id}
                              type="button"
                              onClick={async () => {
                                await setCurrentUser(u.id);
                                setShowAccounts(false);
                              }}
                              className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs flex items-center justify-between transition-colors ${
                                user.id === u.id
                                  ? 'bg-primary text-primary-foreground font-semibold'
                                  : 'hover:bg-muted text-foreground'
                              }`}
                            >
                              <span className="truncate">
                                {u.name}{' '}
                                <span className="opacity-75">
                                  ({u.roles[0]}
                                  {u.verified ? `, ${u.verifiedAttribute}` : ', unverified'})
                                </span>
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="flex items-center gap-2">
                      <Link
                        to="/auth"
                        onClick={() => setShowAccounts(false)}
                        className="flex-1 text-center py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90"
                      >
                        Switch Account / Login
                      </Link>
                      <button
                        type="button"
                        onClick={async () => {
                          await signOut();
                          setShowAccounts(false);
                          navigate('/');
                        }}
                        className="px-3 py-2 rounded-xl border border-border hover:bg-destructive/10 hover:text-destructive text-xs font-semibold inline-flex items-center gap-1"
                        aria-label="Sign out"
                      >
                        <LogOut size={14} /> Sign Out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Mobile hamburger */}
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="lg:hidden p-2 min-h-[44px] min-w-[44px] flex items-center justify-center hover:bg-muted rounded-xl transition-colors"
              aria-label={isMobileMenuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={isMobileMenuOpen}
            >
              {isMobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>

        {/* Mobile dropdown menu */}
        {isMobileMenuOpen && (
          <div className="lg:hidden border-t border-border py-3 pb-4">
            <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
              {[
                ...navItems,
                { href: '/list-your-property', label: 'List Your Property' },
                { href: '/approver', label: 'Property Approver' },
                { href: '/verifier', label: 'On-site Verifier' },
                { href: '/admin', label: 'Admin Console' },
                { href: '/safety', label: 'Safety & Trust' },
                { href: '/faq', label: 'FAQ' },
                { href: '/contact', label: 'Contact' },
              ].map((item) => (
                <Link
                  key={item.href}
                  to={item.href}
                  className={
                    'text-sm font-medium py-2.5 px-3 rounded-xl transition-colors min-h-[44px] flex items-center ' +
                    (location.pathname === item.href
                      ? 'text-primary bg-primary/10 font-semibold'
                      : 'text-foreground hover:bg-muted')
                  }
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          </div>
        )}
      </div>
    </header>
  );
}
