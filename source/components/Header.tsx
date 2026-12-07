import * as React from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Building2,
  BookOpen,
  CalendarDays,
  ChevronDown,
  Home,
  Info,
  LogIn,
  MapPin,
  Menu,
  Plane,
  Shield,
  X,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

interface NavigationItem {
  name: string;
  href: string;
  icon: LucideIcon;
}

const primaryNavigation: NavigationItem[] = [
  { name: 'Accueil', href: '/', icon: Home },
  { name: 'Destinations', href: '/destinations', icon: MapPin },
];

const discoveryNavigation: NavigationItem[] = [
  { name: 'Billets d’avion', href: '/flights', icon: Plane },
  { name: 'À propos', href: '/about', icon: Info },
  { name: 'Blog', href: '/blog', icon: BookOpen },
];

const tripNavigation: NavigationItem = {
  name: 'Organiser mon voyage',
  href: '/organize-trip',
  icon: CalendarDays,
};

export default function Header(): React.JSX.Element {
  const location = useLocation();
  const { user, isAdmin, isOwner } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const [mobileDiscoveryOpen, setMobileDiscoveryOpen] = React.useState(false);
  const [mobileAccountOpen, setMobileAccountOpen] = React.useState(false);

  const accountNavigation: NavigationItem[] = [];
  if (user && !isAdmin) {
    accountNavigation.push(
      { name: 'Mes séjours', href: '/dashboard', icon: CalendarDays },
      {
        name: isOwner ? 'Espace partenaire' : 'Devenir partenaire',
        href: '/partner',
        icon: Building2,
      },
    );
  }
  if (isAdmin) {
    accountNavigation.push({ name: 'Administration', href: '/admin', icon: Shield });
  }

  const isActive = (path: string): boolean =>
    path === '/' ? location.pathname === '/' : location.pathname.startsWith(path);

  const discoveryIsActive = discoveryNavigation.some((item) => isActive(item.href));
  const accountIsActive = accountNavigation.some((item) => isActive(item.href));

  React.useEffect(() => {
    if (!mobileMenuOpen) {
      setMobileDiscoveryOpen(false);
      setMobileAccountOpen(false);
    }
  }, [mobileMenuOpen]);

  React.useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  React.useEffect(() => {
    if (!mobileMenuOpen) return;

    const previousOverflow = document.body.style.overflow;
    const handleEscape = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') setMobileMenuOpen(false);
    };

    document.addEventListener('keydown', handleEscape);
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.body.style.overflow = previousOverflow;
    };
  }, [mobileMenuOpen]);

  const closeMobileMenu = (): void => setMobileMenuOpen(false);

  return (
    <header className="sticky top-0 z-50 border-b border-gray-200 bg-white/95 shadow-sm backdrop-blur">
      <div className="container relative mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex h-[4.5rem] items-center justify-between gap-4">
          <Link
            to="/"
            className="flex min-w-0 items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-600 focus-visible:ring-offset-2"
            aria-label="Retour à l'accueil"
          >
            <img
              src="/assets/final_quest_240x240__.png"
              alt=""
              className="h-10 w-10 shrink-0 rounded-xl bg-green-50 object-contain p-1"
              loading="eager"
            />
            <span className="whitespace-nowrap text-lg font-bold tracking-tight text-green-800 sm:text-xl">
              Explore Afrique
            </span>
          </Link>

          <nav
            className="hidden items-center gap-1 xl:flex"
            aria-label="Navigation principale"
          >
            {primaryNavigation.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);

              return (
                <Link
                  key={item.href}
                  to={item.href}
                  className={`inline-flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-600 focus-visible:ring-offset-2 ${
                    active
                      ? 'bg-green-50 text-green-800'
                      : 'text-gray-700 hover:bg-gray-100 hover:text-green-800'
                  }`}
                  aria-current={active ? 'page' : undefined}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  {item.name}
                </Link>
              );
            })}

            <details className="group relative">
              <summary
                className={`flex cursor-pointer list-none items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors marker:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-600 focus-visible:ring-offset-2 [&::-webkit-details-marker]:hidden ${
                  discoveryIsActive
                    ? 'bg-green-50 text-green-800'
                    : 'text-gray-700 hover:bg-gray-100 hover:text-green-800'
                }`}
              >
                Découvrir
                <ChevronDown
                  className="h-4 w-4 transition-transform group-open:rotate-180"
                  aria-hidden="true"
                />
              </summary>
              <div className="absolute right-0 top-full z-50 mt-2 w-56 rounded-2xl border border-gray-100 bg-white p-2 shadow-xl">
                {discoveryNavigation.map((item) => {
                  const Icon = item.icon;
                  const active = isActive(item.href);

                  return (
                    <Link
                      key={item.href}
                      to={item.href}
                      className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                        active
                          ? 'bg-green-50 text-green-800'
                          : 'text-gray-700 hover:bg-gray-50 hover:text-green-800'
                      }`}
                      aria-current={active ? 'page' : undefined}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                      {item.name}
                    </Link>
                  );
                })}
              </div>
            </details>

            <Link
              to={tripNavigation.href}
              className="ml-2 inline-flex items-center gap-2 rounded-xl bg-green-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-green-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-600 focus-visible:ring-offset-2"
              aria-current={isActive(tripNavigation.href) ? 'page' : undefined}
            >
              <CalendarDays className="h-4 w-4" aria-hidden="true" />
              {tripNavigation.name}
            </Link>

            {user ? (
              <details className="group relative ml-1">
                <summary
                  className={`flex cursor-pointer list-none items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors marker:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-600 focus-visible:ring-offset-2 [&::-webkit-details-marker]:hidden ${
                    accountIsActive
                      ? 'bg-green-50 text-green-800'
                      : 'text-gray-700 hover:bg-gray-100 hover:text-green-800'
                  }`}
                >
                  Mon espace
                  <ChevronDown
                    className="h-4 w-4 transition-transform group-open:rotate-180"
                    aria-hidden="true"
                  />
                </summary>
                <div className="absolute right-0 top-full z-50 mt-2 w-56 rounded-2xl border border-gray-100 bg-white p-2 shadow-xl">
                  {accountNavigation.map((item) => {
                    const Icon = item.icon;
                    const active = isActive(item.href);

                    return (
                      <Link
                        key={item.href}
                        to={item.href}
                        className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                          active
                            ? 'bg-green-50 text-green-800'
                            : 'text-gray-700 hover:bg-gray-50 hover:text-green-800'
                        }`}
                        aria-current={active ? 'page' : undefined}
                      >
                        <Icon className="h-4 w-4" aria-hidden="true" />
                        {item.name}
                      </Link>
                    );
                  })}
                </div>
              </details>
            ) : (
              <Link
                to="/login"
                className="ml-1 inline-flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-100 hover:text-green-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-600 focus-visible:ring-offset-2"
              >
                <LogIn className="h-4 w-4" aria-hidden="true" />
                Connexion
              </Link>
            )}
          </nav>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((open) => !open)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-gray-700 transition-colors hover:bg-green-50 hover:text-green-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-600 focus-visible:ring-offset-2 xl:hidden"
            aria-label={mobileMenuOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-menu"
          >
            {mobileMenuOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>

        {mobileMenuOpen && (
          <nav
            id="mobile-menu"
            className="absolute left-0 right-0 top-full z-50 max-h-[calc(100dvh-4.5rem)] overflow-y-auto border-t border-gray-100 bg-white px-4 py-4 shadow-xl xl:hidden"
            aria-label="Navigation mobile"
          >
            <p className="mb-2 px-3 text-xs font-semibold uppercase tracking-wider text-gray-500">
              Menu
            </p>
            <div className="space-y-1">
              {primaryNavigation.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.href);

                return (
                  <Link
                    key={item.href}
                    to={item.href}
                    onClick={closeMobileMenu}
                    className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition-colors ${
                      active
                        ? 'bg-green-50 text-green-800'
                        : 'text-gray-700 hover:bg-gray-50 hover:text-green-800'
                    }`}
                    aria-current={active ? 'page' : undefined}
                  >
                    <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                    {item.name}
                  </Link>
                );
              })}

              <button
                type="button"
                onClick={() => setMobileDiscoveryOpen((open) => !open)}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-600 ${
                  discoveryIsActive || mobileDiscoveryOpen
                    ? 'bg-green-50 text-green-800'
                    : 'text-gray-700 hover:bg-gray-50 hover:text-green-800'
                }`}
                aria-expanded={mobileDiscoveryOpen}
                aria-controls="mobile-discovery"
              >
                <MapPin className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span className="flex-1">Découvrir</span>
                <ChevronDown
                  className={`h-4 w-4 transition-transform ${
                    mobileDiscoveryOpen ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>
              <div
                id="mobile-discovery"
                className="space-y-1 border-l border-green-100 pl-4"
                hidden={!mobileDiscoveryOpen}
              >
                {discoveryNavigation.map((item) => {
                  const Icon = item.icon;
                  const active = isActive(item.href);

                  return (
                    <Link
                      key={item.href}
                      to={item.href}
                      onClick={closeMobileMenu}
                      className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition-colors ${
                        active
                          ? 'bg-green-50 text-green-800'
                          : 'text-gray-700 hover:bg-gray-50 hover:text-green-800'
                      }`}
                      aria-current={active ? 'page' : undefined}
                    >
                      <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                      {item.name}
                    </Link>
                  );
                })}
              </div>

              <Link
                to={tripNavigation.href}
                onClick={closeMobileMenu}
                className="flex items-center gap-3 rounded-xl bg-green-700 px-3 py-3 text-sm font-semibold text-white transition-colors hover:bg-green-800"
                aria-current={isActive(tripNavigation.href) ? 'page' : undefined}
              >
                <CalendarDays className="h-5 w-5 shrink-0" aria-hidden="true" />
                {tripNavigation.name}
              </Link>

              {user && accountNavigation.length > 0 && (
                <>
                  <button
                    type="button"
                    onClick={() => setMobileAccountOpen((open) => !open)}
                    className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-600 ${
                      accountIsActive || mobileAccountOpen
                        ? 'bg-green-50 text-green-800'
                        : 'text-gray-700 hover:bg-gray-50 hover:text-green-800'
                    }`}
                    aria-expanded={mobileAccountOpen}
                    aria-controls="mobile-account"
                  >
                    <Building2 className="h-5 w-5 shrink-0" aria-hidden="true" />
                    <span className="flex-1">Mon espace</span>
                    <ChevronDown
                      className={`h-4 w-4 transition-transform ${
                        mobileAccountOpen ? 'rotate-180' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                  <div
                    id="mobile-account"
                    className="space-y-1 border-l border-green-100 pl-4"
                    hidden={!mobileAccountOpen}
                  >
                    {accountNavigation.map((item) => {
                      const Icon = item.icon;
                      const active = isActive(item.href);

                      return (
                        <Link
                          key={item.href}
                          to={item.href}
                          onClick={closeMobileMenu}
                          className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition-colors ${
                            active
                              ? 'bg-green-50 text-green-800'
                              : 'text-gray-700 hover:bg-gray-50 hover:text-green-800'
                          }`}
                          aria-current={active ? 'page' : undefined}
                        >
                          <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                          {item.name}
                        </Link>
                      );
                    })}
                  </div>
                </>
              )}

              {!user && (
                <Link
                  to="/login"
                  onClick={closeMobileMenu}
                  className="flex items-center gap-3 rounded-xl border-t border-gray-100 px-3 py-3 text-sm font-semibold text-green-800"
                >
                  <LogIn className="h-5 w-5" aria-hidden="true" />
                  Connexion
                </Link>
              )}
            </div>
          </nav>
        )}
      </div>
    </header>
  );
}