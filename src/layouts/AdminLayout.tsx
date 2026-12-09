import React, { useEffect, useState } from 'react';
import { NavLink, Outlet, Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  BookOpen,
  FileEdit,
  Settings,
  ShieldCheck,
  ArrowLeft,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { correctionService } from '../services/correctionService';

const NAV_ITEMS = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/hymns', label: 'Hymns', icon: BookOpen },
  { to: '/admin/corrections', label: 'Corrections', icon: FileEdit, badge: true },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
];

function SidebarContent({
  pending,
  onNavigate,
  onSignOut,
}: {
  pending: number;
  onNavigate?: () => void;
  onSignOut: () => void;
}) {
  return (
    <>
      <div className="px-5 h-16 flex items-center justify-between border-b border-border shrink-0">
        <Link
          to="/"
          className="flex items-center gap-2.5 focus-ring rounded-lg"
          aria-label="Rehoboth Assembly Hymn Book Home"
        >
          <img
            src="/rehoboth-logo.jpg"
            alt="Rehoboth Assembly logo"
            className="w-8 h-8 rounded-lg object-cover"
            width={32}
            height={32}
            loading="eager"
          />
          <span className="font-serif font-bold text-sm text-foreground leading-tight">
            Rehoboth Assembly
            <span className="block text-[10px] font-sans font-medium text-muted-foreground">
              Administration
            </span>
          </span>
        </Link>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto" aria-label="Admin navigation">
        {NAV_ITEMS.map(({ to, label, icon: Icon, end, badge }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={onNavigate}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-colors focus-ring ${
                isActive
                  ? 'bg-primary text-primary-foreground font-semibold'
                  : 'text-muted-foreground hover:text-foreground hover:bg-surface-secondary'
              }`
            }
          >
            <Icon size={17} strokeWidth={1.75} aria-hidden />
            <span className="flex-1">{label}</span>
            {badge && pending > 0 && (
              <span className="px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-warning-soft text-warning tabular-nums">
                {pending}
              </span>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="px-3 py-4 border-t border-border space-y-1">
        <Link
          to="/hymns"
          className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-muted-foreground hover:text-foreground hover:bg-surface-secondary transition-colors focus-ring"
        >
          <ArrowLeft size={16} aria-hidden />
          <span>Back to Hymn Book</span>
        </Link>
        <button
          type="button"
          onClick={onSignOut}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-danger hover:bg-danger-soft transition-colors focus-ring"
        >
          <LogOut size={16} aria-hidden />
          <span>Sign Out</span>
        </button>
      </div>
    </>
  );
}

export const AdminLayout: React.FC = () => {
  const { isAdmin, user, logout } = useAuth();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isAdmin) return;
    let cancelled = false;
    correctionService
      .listAll()
      .then((list) => {
        if (!cancelled) {
          setPendingCount(list.filter((c) => c.status === 'pending').length);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [isAdmin, location.pathname]);

  if (!isAdmin) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  const handleSignOut = () => {
    logout();
    navigate('/hymns', { replace: true });
  };

  return (
    <div className="min-h-screen bg-background flex">
      <aside className="hidden lg:flex flex-col w-60 shrink-0 border-r border-border bg-surface sticky top-0 h-screen">
        <SidebarContent pending={pendingCount} onSignOut={handleSignOut} />
      </aside>

      {mobileNavOpen && (
        <div className="lg:hidden fixed inset-0 z-[70] flex">
          <div
            className="fixed inset-0 bg-black/50 animate-overlay-in"
            onClick={() => setMobileNavOpen(false)}
            role="presentation"
          />
          <aside className="relative w-64 bg-surface border-r border-border flex flex-col animate-sheet-up">
            <SidebarContent
              pending={pendingCount}
              onNavigate={() => setMobileNavOpen(false)}
              onSignOut={handleSignOut}
            />
            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              aria-label="Close navigation"
              className="absolute top-4 right-3 p-1.5 rounded-lg text-subtle-foreground hover:text-foreground focus-ring"
            >
              <X size={18} />
            </button>
          </aside>
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 bg-surface/95 backdrop-blur border-b border-border flex items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation"
              className="lg:hidden p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-surface-secondary transition-colors focus-ring"
            >
              <Menu size={19} />
            </button>
            <span className="hidden sm:flex items-center gap-2 text-xs font-semibold text-subtle-foreground uppercase tracking-wider">
              <ShieldCheck size={14} className="text-primary" aria-hidden />
              Admin Portal
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            {pendingCount > 0 && (
              <Link
                to="/admin/corrections"
                className="hidden sm:inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg text-xs font-semibold bg-warning-soft text-warning hover:opacity-80 transition-opacity focus-ring"
              >
                <FileEdit size={13} aria-hidden />
                {pendingCount} pending correction{pendingCount === 1 ? '' : 's'}
              </Link>
            )}
            <span className="flex items-center gap-2 p-1 pr-2.5 rounded-lg border border-border bg-surface">
              <span className="w-7 h-7 rounded-md bg-primary text-primary-foreground text-[11px] font-bold flex items-center justify-center">
                {user?.initials}
              </span>
              <span className="hidden sm:inline text-xs font-semibold text-foreground">
                {user?.name}
              </span>
            </span>
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 sm:py-8 max-w-6xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
