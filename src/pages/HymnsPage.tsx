import React, { useDeferredValue, useId, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  BookOpen,
  Clock,
  CornerDownLeft,
  Hash,
  Heart,
  Search,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Button, EmptyState, HymnListSkeleton } from '../components/ui';
import { HymnNumber } from '../components/HymnNumber';
import {
  parseHymnNumber,
  useEfikHymns,
} from '../features/hymns/efikHymnStore';
import {
  getExactNumberMatch,
  searchEfikHymns,
} from '../features/hymns/hymnLogic';
import {
  VirtualHymnList,
  type VirtualHymnItem,
} from '../features/hymns/VirtualHymnList';

type IndexTab = 'all' | 'favourites' | 'recent';

export const HymnsPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { favorites, recentlyViewed, openGoToHymn } = useApp();
  const { hymns, byNumber, searchIndex, loading, error } = useEfikHymns();

  const initialQuery = searchParams.get('q') ?? '';
  const initialTab = (searchParams.get('tab') as IndexTab) || 'all';

  const [query, setQuery] = useState(initialQuery);
  const [activeTab, setActiveTab] = useState<IndexTab>(
    initialTab === 'favourites' || initialTab === 'recent' ? initialTab : 'all'
  );
  const deferredQuery = useDeferredValue(query);
  const searchInputId = useId();

  const updateTab = (tab: IndexTab) => {
    setActiveTab(tab);
    const next = new URLSearchParams(searchParams);
    if (tab === 'all') {
      next.delete('tab');
    } else {
      next.set('tab', tab);
    }
    setSearchParams(next, { replace: true });
  };

  // Resolve favourite and recent hymn objects in order
  const favouriteNumbers = useMemo(() => {
    const nums: number[] = [];
    const seen = new Set<number>();
    for (const id of favorites) {
      const n = parseHymnNumber(id);
      if (n !== null && !seen.has(n)) {
        seen.add(n);
        nums.push(n);
      }
    }
    return nums;
  }, [favorites]);

  const recentNumbers = useMemo(() => {
    const nums: number[] = [];
    const seen = new Set<number>();
    for (const id of recentlyViewed) {
      const n = parseHymnNumber(id);
      if (n !== null && !seen.has(n)) {
        seen.add(n);
        nums.push(n);
      }
    }
    return nums;
  }, [recentlyViewed]);

  const favouriteSet = useMemo(() => new Set(favouriteNumbers), [favouriteNumbers]);
  const recentSet = useMemo(() => new Set(recentNumbers), [recentNumbers]);

  // Instant number jump match (e.g. "125")
  const exactNumberMatch = useMemo(
    () => getExactNumberMatch(searchIndex, query),
    [searchIndex, query]
  );

  // Build visible items for the active tab + deferred search query
  const visibleItems: VirtualHymnItem[] = useMemo(() => {
    if (loading || !byNumber) return [];

    const trimmed = deferredQuery.trim();
    if (trimmed) {
      const matches = searchEfikHymns(searchIndex, trimmed);
      const filtered =
        activeTab === 'favourites'
          ? matches.filter((m) => favouriteSet.has(m.hymn.number))
          : activeTab === 'recent'
            ? matches.filter((m) => recentSet.has(m.hymn.number))
            : matches;

      return filtered.map((m) => ({
        hymn: m.hymn,
        matchedSnippet: m.matchedSnippet,
      }));
    }

    if (activeTab === 'favourites') {
      return favouriteNumbers
        .map((n) => byNumber.get(n))
        .filter((h): h is NonNullable<typeof h> => Boolean(h))
        .map((hymn) => ({ hymn }));
    }

    if (activeTab === 'recent') {
      return recentNumbers
        .map((n) => byNumber.get(n))
        .filter((h): h is NonNullable<typeof h> => Boolean(h))
        .map((hymn) => ({ hymn }));
    }

    return hymns.map((hymn) => ({ hymn }));
  }, [
    loading,
    byNumber,
    deferredQuery,
    searchIndex,
    activeTab,
    favouriteSet,
    recentSet,
    favouriteNumbers,
    recentNumbers,
    hymns,
  ]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (exactNumberMatch) {
      navigate(`/hymns/${exactNumberMatch.number}`);
      return;
    }
    const trimmed = query.trim();
    const next = new URLSearchParams(searchParams);
    if (trimmed) {
      next.set('q', trimmed);
    } else {
      next.delete('q');
    }
    setSearchParams(next, { replace: true });
  };

  const tabs: { id: IndexTab; label: string; count: number; icon?: React.ElementType }[] = [
    { id: 'all', label: 'All', count: hymns.length },
    { id: 'favourites', label: 'Favourites', count: favouriteNumbers.length, icon: Heart },
    { id: 'recent', label: 'Recent', count: recentNumbers.length, icon: Clock },
  ];

  const isSearching = Boolean(deferredQuery.trim());

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      {/* Page heading + primary Go to number button */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-h1 text-foreground">Efik Hymn Book</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Ñwed Ikwọ Efik · {hymns.length || 366} hymns
          </p>
        </div>

        <button
          type="button"
          onClick={openGoToHymn}
          className="inline-flex items-center justify-center gap-2 min-h-12 px-5 rounded-xl bg-gold text-on-gold hover:bg-gold-strong text-sm sm:text-base font-semibold transition-colors shadow-xs focus-ring w-full sm:w-auto shrink-0"
        >
          <Hash size={18} strokeWidth={2.25} aria-hidden />
          <span>Go to number</span>
        </button>
      </div>

      {/* Sticky search + tab bar */}
      <div className="sticky top-16 z-30 -mx-4 sm:-mx-6 px-4 sm:px-6 py-3 bg-background/95 backdrop-blur-xs border-b border-border space-y-3">
        <form onSubmit={handleSearchSubmit} role="search" className="relative flex items-center">
          <label htmlFor={searchInputId} className="sr-only">
            Search hymns by number, title, or lyrics
          </label>
          <Search
            size={18}
            className="absolute left-3.5 text-subtle-foreground pointer-events-none"
            aria-hidden
          />
          <input
            id={searchInputId}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Number (e.g. 125), title, or lyrics…"
            autoComplete="off"
            className="w-full h-12 pl-10 pr-12 rounded-xl border border-border bg-surface text-base text-foreground placeholder:text-subtle-foreground focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 transition-colors"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="absolute right-1 min-h-11 min-w-11 flex items-center justify-center rounded-lg text-subtle-foreground hover:text-foreground hover:bg-surface-secondary transition-colors focus-ring"
            >
              <X size={18} aria-hidden />
            </button>
          )}
        </form>

        {/* Direct number jump banner when user types a valid hymn number */}
        {exactNumberMatch && (
          <button
            type="button"
            onClick={() => navigate(`/hymns/${exactNumberMatch.number}`)}
            className="w-full min-h-12 flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-primary-soft border border-primary-soft-border text-left hover:opacity-95 transition-opacity focus-ring"
          >
            <div className="flex items-center gap-3 min-w-0">
              <HymnNumber number={exactNumberMatch.number} size="sm" className="shrink-0" />
              <span className="text-sm font-semibold text-primary truncate">
                Jump to Hymn {exactNumberMatch.number}: {exactNumberMatch.title}
              </span>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-primary shrink-0">
              Open
              <CornerDownLeft size={14} aria-hidden />
            </span>
          </button>
        )}

        {/* Filter tabs: All · Favourites · Recent */}
        <div
          className="flex items-center gap-2 overflow-x-auto no-scrollbar"
          role="tablist"
          aria-label="Hymn views"
        >
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isSelected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => updateTab(tab.id)}
                className={`inline-flex items-center gap-1.5 min-h-11 px-4 rounded-full text-sm font-semibold border transition-colors shrink-0 focus-ring ${
                  isSelected
                    ? 'bg-primary text-primary-foreground border-primary'
                    : 'bg-surface text-muted-foreground border-border hover:text-foreground hover:border-border-strong'
                }`}
              >
                {Icon && <Icon size={15} aria-hidden />}
                <span>{tab.label}</span>
                <span
                  className={`text-xs tabular-nums ${
                    isSelected ? 'text-primary-foreground/80' : 'text-subtle-foreground'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Result summary */}
      <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground" aria-live="polite">
        <span>
          <strong className="text-foreground tabular-nums">{visibleItems.length}</strong>{' '}
          {visibleItems.length === 1 ? 'hymn' : 'hymns'}
          {isSearching ? ` matching “${deferredQuery.trim()}”` : ''}
        </span>
        {isSearching && (
          <Button variant="ghost" size="sm" onClick={() => setQuery('')}>
            Clear search
          </Button>
        )}
      </div>

      {/* Main list / loading / error / empty states */}
      {error ? (
        <EmptyState
          icon={BookOpen}
          title="Could not load hymns"
          description="Please check your connection and try reloading the page."
          actionLabel="Reload"
          onAction={() => window.location.reload()}
          compact
        />
      ) : loading ? (
        <HymnListSkeleton count={10} />
      ) : visibleItems.length > 0 ? (
        <VirtualHymnList items={visibleItems} />
      ) : isSearching ? (
        <EmptyState
          icon={Search}
          title="No hymns found"
          description={`Nothing matched “${deferredQuery.trim()}”. Try a hymn number (1–366) or a different Efik word.`}
          actionLabel="Clear search"
          onAction={() => setQuery('')}
          compact
        />
      ) : activeTab === 'favourites' ? (
        <EmptyState
          icon={Heart}
          title="No favourite hymns yet"
          description="Tap the heart icon on any hymn to save it for quick access during worship."
          actionLabel="Browse all hymns"
          onAction={() => updateTab('all')}
          compact
        />
      ) : (
        <EmptyState
          icon={Clock}
          title="No recent hymns yet"
          description="The last 20 hymns you open will appear here automatically."
          actionLabel="Browse all hymns"
          onAction={() => updateTab('all')}
          compact
        />
      )}
    </div>
  );
};
