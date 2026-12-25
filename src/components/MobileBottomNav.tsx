import { Link, useLocation } from 'react-router';
import { Home, Compass, Bookmark, Briefcase, User } from 'lucide-react';
import { useCurrentUser, useNestStore } from '@/lib/nest-store';

/**
 * APP-01: Bottom navigation: Home, Discover, Saved, Trips, Profile
 * Accessibility: >= 44px tap targets, aria-current, screen-reader labels.
 */
const NAV_ITEMS = [
  { href: '/', label: 'Home', icon: Home },
  { href: '/discover', label: 'Discover', icon: Compass },
  { href: '/saved', label: 'Saved', icon: Bookmark },
  { href: '/trips', label: 'Trips', icon: Briefcase },
  { href: '/profile', label: 'Profile', icon: User },
];

export default function MobileBottomNav() {
  const location = useLocation();
  const user = useCurrentUser();
  const snapshot = useNestStore((s) => s.snapshot);

  const savedCount =
    user && snapshot
      ? snapshot.savedItems.filter((s) => s.userId === user.id).length
      : 0;
  const unreadCount =
    user && snapshot
      ? snapshot.notifications.filter((n) => n.userId === user.id && !n.read).length
      : 0;

  return (
    <nav
      className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-card border-t border-border shadow-lg"
      aria-label="Mobile bottom navigation"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      <div className="flex items-stretch">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const isActive =
            location.pathname === href ||
            (href !== '/' && location.pathname.startsWith(href));
          const badge =
            href === '/saved' && savedCount > 0
              ? savedCount
              : href === '/profile' && unreadCount > 0
              ? unreadCount
              : 0;

          return (
            <Link
              key={href}
              to={href}
              aria-label={label}
              className={
                'relative flex-1 flex flex-col items-center justify-center gap-0.5 py-2 min-h-[56px] transition-colors ' +
                (isActive ? 'text-primary' : 'text-muted-foreground hover:text-foreground')
              }
              aria-current={isActive ? 'page' : undefined}
            >
              <span className="relative">
                <Icon size={21} strokeWidth={isActive ? 2.2 : 1.8} />
                {badge > 0 && (
                  <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-accent text-accent-foreground text-[10px] font-bold flex items-center justify-center">
                    {badge}
                  </span>
                )}
              </span>
              <span className="text-[10px] font-medium leading-none">{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
