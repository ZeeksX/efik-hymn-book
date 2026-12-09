import React, { useMemo } from 'react';
import { Heart } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { EmptyState, HymnListSkeleton } from '../components/ui';
import { parseHymnNumber, useEfikHymns } from '../features/hymns/efikHymnStore';
import { VirtualHymnList } from '../features/hymns/VirtualHymnList';

export const FavoritesPage: React.FC = () => {
  const { favorites } = useApp();
  const { byNumber, loading } = useEfikHymns();

  const favoriteItems = useMemo(() => {
    if (!byNumber) return [];
    const seen = new Set<number>();
    const items = [];
    for (const id of favorites) {
      const n = parseHymnNumber(id);
      if (n !== null && !seen.has(n)) {
        seen.add(n);
        const hymn = byNumber.get(n);
        if (hymn) items.push({ hymn });
      }
    }
    return items;
  }, [favorites, byNumber]);

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-h1 text-foreground">My Favourites</h1>
        <p className="mt-1 text-sm text-muted-foreground">Your saved hymns, always with you.</p>
      </div>

      {loading ? (
        <HymnListSkeleton count={5} />
      ) : favoriteItems.length > 0 ? (
        <VirtualHymnList items={favoriteItems} />
      ) : (
        <EmptyState
          icon={Heart}
          title="No favourite hymns yet"
          description="Tap the heart on any hymn to save it here."
          actionLabel="Browse Hymns"
          actionTo="/hymns"
          compact
        />
      )}
    </div>
  );
};
