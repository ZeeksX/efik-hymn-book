import React, { useMemo, useState } from 'react';
import { Clock, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Button, ConfirmDialog, EmptyState, HymnListSkeleton } from '../components/ui';
import { parseHymnNumber, useEfikHymns } from '../features/hymns/efikHymnStore';
import { VirtualHymnList } from '../features/hymns/VirtualHymnList';

export const HistoryPage: React.FC = () => {
  const { recentlyViewed, clearRecentlyViewed } = useApp();
  const { byNumber, loading } = useEfikHymns();
  const [confirmOpen, setConfirmOpen] = useState(false);

  const recentItems = useMemo(() => {
    if (!byNumber) return [];
    const seen = new Set<number>();
    const items = [];
    for (const id of recentlyViewed) {
      const n = parseHymnNumber(id);
      if (n !== null && !seen.has(n)) {
        seen.add(n);
        const hymn = byNumber.get(n);
        if (hymn) items.push({ hymn });
      }
    }
    return items;
  }, [recentlyViewed, byNumber]);

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-h1 text-foreground">Recently Viewed</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            The last 20 hymns you have opened on this device.
          </p>
        </div>

        {recentlyViewed.length > 0 && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setConfirmOpen(true)}
            className="text-muted-foreground hover:text-danger shrink-0 min-h-11"
          >
            <Trash2 size={14} aria-hidden />
            Clear History
          </Button>
        )}
      </div>

      {loading ? (
        <HymnListSkeleton count={5} />
      ) : recentItems.length > 0 ? (
        <VirtualHymnList items={recentItems} />
      ) : (
        <EmptyState
          icon={Clock}
          title="No recently viewed hymns"
          description="Hymns you open will appear here so you can find them again quickly."
          actionLabel="Browse Hymns"
          actionTo="/hymns"
          compact
        />
      )}

      <ConfirmDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={clearRecentlyViewed}
        title="Clear Recently Viewed?"
        message="This removes your reading history from this device. Your favourites and settings are not affected."
        confirmLabel="Clear History"
        destructive
      />
    </div>
  );
};
