import React from 'react';
import { Outlet, Link } from 'react-router-dom';
import { AppHeader } from '../components/AppHeader';
import { MobileNavigation } from '../components/MobileNavigation';
import { GoToHymnDialog } from '../components/GoToHymnDialog';
import { OfflineIndicator } from '../components/OfflineIndicator';

export const AppLayout: React.FC = () => {
  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <OfflineIndicator />
      <AppHeader />

      {/* Content area — generous bottom clearance for mobile nav */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 pb-28 md:pb-16">
        <Outlet />
      </main>

      {/* Quiet footer */}
      <footer className="border-t border-border bg-surface py-8 mb-16 md:mb-0">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col lg:flex-row items-center justify-between gap-4 text-xs text-muted-foreground">
          <div className="space-y-1 text-center lg:text-left">
            <p className="font-serif font-bold text-foreground">Rehoboth Assembly Hymn Book</p>
            <p>
              The Apostolic Church Nigeria · Great-Ilasa District, Great-Ilasa Area, LAWMNA Territory
            </p>
          </div>

          <nav
            aria-label="Footer links"
            className="flex flex-wrap items-center justify-center lg:justify-end gap-x-5 gap-y-2 shrink-0"
          >
            <Link to="/about" className="whitespace-nowrap hover:text-foreground transition-colors focus-ring rounded-sm">
              About &amp; Sources
            </Link>
            <Link to="/privacy" className="whitespace-nowrap hover:text-foreground transition-colors focus-ring rounded-sm">
              Privacy Policy
            </Link>
            <Link to="/terms" className="whitespace-nowrap hover:text-foreground transition-colors focus-ring rounded-sm">
              Terms &amp; Conditions
            </Link>
            <Link to="/settings" className="whitespace-nowrap hover:text-foreground transition-colors focus-ring rounded-sm">
              Settings
            </Link>
            <Link to="/admin" className="whitespace-nowrap hover:text-foreground transition-colors focus-ring rounded-sm">
              Admin
            </Link>
          </nav>
        </div>
      </footer>

      <MobileNavigation />
      <GoToHymnDialog />
    </div>
  );
};
