import React, { useDeferredValue, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Clock, CornerDownLeft, Search, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { EmptyState, HymnListSkeleton } from '../components/ui';
import { HymnNumber } from '../components/HymnNumber';
import { useEfikHymns } from '../features/hymns/efikHymnStore';
import { getExactNumberMatch, searchEfikHymns } from '../features/hymns/hymnLogic';
import { VirtualHymnList } from '../features/hymns/VirtualHymnList';

export const SearchPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const urlQuery = searchParams.get('q') ?? '';
  const [inputValue, setInputValue] = useState(urlQuery);
  const deferredQuery = useDeferredValue(inputValue);

  const { addRecentSearch, recentSearches, clearRecentSearches } = useApp();
  const { searchIndex, loading } = useEfikHymns();

  const exactNumber = useMemo(
    () => getExactNumberMatch(searchIndex, inputValue),
    [searchIndex, inputValue]
  );

  const matches = useMemo(() => {
    if (!deferredQuery.trim()) return [];
    return searchEfikHymns(searchIndex, deferredQuery);
  }, [searchIndex, deferredQuery]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = inputValue.trim();
    if (exactNumber) {
      addRecentSearch(trimmed);
      navigate(`/hymns/${exactNumber.number}`);
      return;
    }
    if (trimmed) {
      addRecentSearch(trimmed);
      setSearchParams({ q: trimmed }, { replace: true });
    } else {
      setSearchParams({}, { replace: true });
    }
  };

  const applyRecent = (term: string) => {
    setInputValue(term);
    setSearchParams({ q: term }, { replace: true });
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-h1 text-foreground">Search Hymns</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Find any of the 366 Efik hymns by number, title, or lyrics.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="relative flex items-center" role="search">
        <Search
          size={18}
          className="absolute left-3.5 text-subtle-foreground pointer-events-none"
          aria-hidden
        />
        <input
          type="search"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          placeholder="Search number (e.g. 125), title, or lyrics…"
          aria-label="Search Efik hymns"
          autoFocus
          className="w-full h-12 pl-10 pr-12 rounded-xl border border-border bg-surface text-base text-foreground placeholder:text-subtle-foreground focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 transition-colors"
        />
        {inputValue && (
          <button
            type="button"
            onClick={() => {
              setInputValue('');
              setSearchParams({}, { replace: true });
            }}
            aria-label="Clear search"
            className="absolute right-1 min-h-11 min-w-11 flex items-center justify-center rounded-lg text-subtle-foreground hover:text-foreground hover:bg-surface-secondary transition-colors focus-ring"
          >
            <X size={18} aria-hidden />
          </button>
        )}
      </form>

      {exactNumber && (
        <button
          type="button"
          onClick={() => navigate(`/hymns/${exactNumber.number}`)}
          className="w-full min-h-12 flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-primary-soft border border-primary-soft-border text-left hover:opacity-95 transition-opacity focus-ring"
        >
          <div className="flex items-center gap-3 min-w-0">
            <HymnNumber number={exactNumber.number} size="sm" className="shrink-0" />
            <span className="text-sm font-semibold text-primary truncate">
              Jump to Hymn {exactNumber.number}: {exactNumber.title}
            </span>
          </div>
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-primary shrink-0">
            Open <CornerDownLeft size={14} aria-hidden />
          </span>
        </button>
      )}

      {loading ? (
        <HymnListSkeleton count={6} />
      ) : deferredQuery.trim() ? (
        matches.length > 0 ? (
          <div className="space-y-3">
            <p className="text-xs text-muted-foreground" aria-live="polite">
              <strong className="text-foreground tabular-nums">{matches.length}</strong>{' '}
              {matches.length === 1 ? 'hymn' : 'hymns'} found
            </p>
            <VirtualHymnList
              items={matches.map((m) => ({
                hymn: m.hymn,
                matchedSnippet: m.matchedSnippet,
              }))}
            />
          </div>
        ) : (
          <EmptyState
            icon={Search}
            title="No hymns found"
            description={`Nothing matched “${deferredQuery.trim()}”. Try a hymn number (1–366) or another word.`}
            actionLabel="Clear search"
            onAction={() => {
              setInputValue('');
              setSearchParams({}, { replace: true });
            }}
            compact
          />
        )
      ) : recentSearches.length > 0 ? (
        <section aria-label="Recent searches" className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-subtle-foreground">
              <Clock size={13} aria-hidden />
              Recent Searches
            </h2>
            <button
              type="button"
              onClick={clearRecentSearches}
              className="text-xs font-medium text-muted-foreground hover:text-danger transition-colors focus-ring rounded-sm"
            >
              Clear
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {recentSearches.map((term) => (
              <button
                key={term}
                type="button"
                onClick={() => applyRecent(term)}
                className="min-h-11 px-3.5 rounded-full text-sm font-medium border border-border bg-surface text-foreground hover:bg-surface-secondary transition-colors focus-ring"
              >
                {term}
              </button>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
};
