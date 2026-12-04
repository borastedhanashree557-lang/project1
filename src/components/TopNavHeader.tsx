import React, { useEffect, useRef, useState } from 'react';
import { AdminTab, AuthUser } from '../types/clinic';

interface TopNavHeaderProps {
  activeTab: AdminTab;
  onTabChange: (tab: AdminTab) => void;
  isDark: boolean;
  onToggleDark: () => void;
  onResetDemo: () => void;
  onLogout: () => void;
  user: AuthUser;
  pendingCount: number;
}

const NAV_ITEMS: { id: AdminTab; label: string }[] = [
  { id: 'overview', label: 'Overview & verification' },
  { id: 'departments', label: 'Departments' },
  { id: 'audit', label: 'Audit logs & plan' },
];

export const TopNavHeader: React.FC<TopNavHeaderProps> = ({
  activeTab,
  onTabChange,
  isDark,
  onToggleDark,
  onResetDemo,
  onLogout,
  user,
  pendingCount,
}) => {
  const initials = user.name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  return (
    <header className="sticky top-0 z-30 bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border-b border-light-outline-variant dark:border-dark-outline-variant">
      <div className="max-w-[1280px] mx-auto px-4 md:px-page-margin h-16 flex items-center justify-between gap-gutter-md">
        {/* Brand + Tenant Context */}
        <div className="flex items-center gap-gutter-md min-w-0">
          <button
            type="button"
            onClick={() => onTabChange('overview')}
            className="flex items-center gap-gutter-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary rounded shrink-0 cursor-pointer"
          >
            <span className="w-9 h-9 rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                medical_services
              </span>
            </span>
            <span className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface whitespace-nowrap">
              MediCare
            </span>
          </button>

          <span className="hidden lg:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant whitespace-nowrap shrink-0">
            <span
              className="material-symbols-outlined text-[15px] text-light-primary dark:text-dark-primary"
              aria-hidden="true"
            >
              domain
            </span>
            <span>{user.tenantName} · Tenant Admin</span>
          </span>
        </div>

        {/* Desktop Tab Navigation */}
        <nav aria-label="Admin navigation" className="hidden md:flex items-center gap-1">
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`px-4 py-2 rounded-md font-label text-label-lg whitespace-nowrap shrink-0 transition-colors duration-state-change cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary flex items-center gap-2 ${
                  active
                    ? 'bg-light-surface-variant dark:bg-dark-surface-variant text-light-primary dark:text-dark-primary'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low hover:text-light-on-surface dark:hover:text-dark-on-surface'
                }`}
              >
                <span>{item.label}</span>
                {item.id === 'overview' && pendingCount > 0 && (
                  <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-warning-container text-on-warning-container text-[11px] font-semibold tabular-nums">
                    {pendingCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Admin Identity & Popover */}
        <div className="relative flex items-center gap-gutter-sm shrink-0" ref={menuRef}>
          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            aria-expanded={menuOpen}
            aria-haspopup="menu"
            className="flex items-center gap-gutter-sm pl-2 pr-3 py-1.5 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary"
          >
            <span className="w-7 h-7 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary flex items-center justify-center font-label text-label-md shrink-0">
              {initials}
            </span>
            <div className="hidden sm:flex flex-col items-start leading-none text-left">
              <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface whitespace-nowrap">
                {user.name}
              </span>
              <span className="font-mono text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums whitespace-nowrap">
                {user.id}
              </span>
            </div>
            <span
              className="material-symbols-outlined text-[16px] text-light-on-surface-variant dark:text-dark-on-surface-variant hidden sm:inline-block"
              aria-hidden="true"
            >
              expand_more
            </span>
          </button>

          {menuOpen && (
            <div
              role="menu"
              className="absolute right-0 top-full mt-2 w-64 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-[0_12px_32px_rgba(26,28,26,0.12)] p-2 z-50"
            >
              <div className="px-3 py-2 border-b border-light-surface-container dark:border-dark-surface-container-high">
                <p className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                  {user.name}
                </p>
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Tenant Administrator · {user.tenantId}
                </p>
              </div>

              <div className="py-1 flex flex-col gap-0.5">
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onToggleDark();
                  }}
                  className="w-full px-3 py-2 rounded-md text-left font-body text-body-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container flex items-center justify-between cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      {isDark ? 'light_mode' : 'dark_mode'}
                    </span>
                    <span>{isDark ? 'Switch to light theme' : 'Switch to dark theme'}</span>
                  </span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onResetDemo();
                    setMenuOpen(false);
                  }}
                  className="w-full px-3 py-2 rounded-md text-left font-body text-body-md text-light-secondary dark:text-dark-secondary hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container flex items-center gap-2 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    restart_alt
                  </span>
                  <span>Reset clinic demo state</span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onLogout();
                  }}
                  className="w-full px-3 py-2 rounded-md text-left font-body text-body-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container flex items-center gap-2 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    logout
                  </span>
                  <span>Sign out</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Tab Navigation */}
      <nav
        aria-label="Mobile admin navigation"
        className="md:hidden border-t border-light-outline-variant dark:border-dark-outline-variant px-4 py-2 flex items-center gap-1 overflow-x-auto"
      >
        {NAV_ITEMS.map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onTabChange(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`px-3 py-1.5 rounded-md font-label text-label-md whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                active
                  ? 'bg-light-surface-variant dark:bg-dark-surface-variant text-light-primary dark:text-dark-primary'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
};
