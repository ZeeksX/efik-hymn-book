import React, { useMemo, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ArrowRight, Clock, BookOpen } from 'lucide-react';
import { SearchBar } from '../components/SearchBar';
import { HymnListSkeleton } from '../components/ui';
import { useApp } from '../context/AppContext';
import { parseHymnNumber, useEfikHymns } from '../features/hymns/efikHymnStore';
import { VirtualHymnList } from '../features/hymns/VirtualHymnList';

const FEATURED_NUMBERS = [1, 8, 16, 42, 96, 125];

export const HomePage: React.FC = () => {
  const [query, setQuery] = useState('');
  const navigate = useNavigate();
  const { openGoToHymn, recentlyViewed } = useApp();
  const { hymns, byNumber, loading } = useEfikHymns();

  const recentItems = useMemo(() => {
    if (!byNumber) return [];
    const seen = new Set<number>();
    const list = [];
    for (const id of recentlyViewed) {
      const n = parseHymnNumber(id);
      if (n !== null && !seen.has(n)) {
        seen.add(n);
        const h = byNumber.get(n);
        if (h) list.push({ hymn: h });
      }
      if (list.length >= 4) break;
    }
    return list;
  }, [recentlyViewed, byNumber]);

  const featuredItems = useMemo(() => {
    if (!byNumber) return [];
    return FEATURED_NUMBERS.map((n) => byNumber.get(n))
      .filter((h): h is NonNullable<typeof h> => Boolean(h))
      .map((hymn) => ({ hymn }));
  }, [byNumber]);

  const handleSearch = (value: string) => {
    const trimmed = value.trim();
    if (!trimmed) return;
    if (/^\d+$/.test(trimmed)) {
      const num = parseInt(trimmed, 10);
      if (byNumber?.has(num)) {
        navigate(`/hymns/${num}`);
        return;
      }
    }
    navigate(`/hymns?q=${encodeURIComponent(trimmed)}`);
  };

  return (
    <div className="max-w-6xl mx-auto space-y-10 sm:space-y-12">
      {/* Brand hero — deep blue gradient, white text, gold accents */}
      <section
        className="relative overflow-hidden -mx-4 sm:-mx-6 px-4 sm:px-6 pt-12 pb-14 sm:pt-16 sm:pb-16 text-center bg-[image:var(--gradient-brand)]"
        aria-labelledby="hero-heading"
      >
        <span
          aria-hidden
          className="pointer-events-none absolute left-1/2 -translate-x-1/2 top-6 w-24 h-[3px] rounded-full bg-gold/70"
        />
        <span
          aria-hidden
          className="pointer-events-none absolute -right-16 -top-16 w-64 h-64 rounded-full bg-white/[0.04]"
        />
        <span
          aria-hidden
          className="pointer-events-none absolute -left-20 bottom-0 w-72 h-72 rounded-full bg-gold/[0.06]"
        />

        <div className="relative max-w-3xl mx-auto">
          <p className="text-xs font-semibold tracking-widest uppercase text-white/70 mb-4">
            The Apostolic Church Nigeria · Great-Ilasa District
          </p>

          <h1 id="hero-heading" className="text-display text-white">
            Rehoboth <span className="text-gold">Assembly</span>
          </h1>

          <p className="mt-3 text-base sm:text-lg text-white/85">
            Hymns for worship, wherever you are.
          </p>
          <p className="mt-1 text-sm text-white/60">
            Ñwed Ikwọ Efik — {hymns.length || 366} Efik hymns
          </p>

          <div className="mt-7 max-w-2xl mx-auto [&_input]:bg-white [&_input]:border-transparent [&_input]:text-[#0a1f3d] [&_input]:placeholder:text-[#7b8ba1]">
            <SearchBar
              size="large"
              value={query}
              onSearchChange={setQuery}
              onSubmit={handleSearch}
              showGoToShortcut={false}
            />
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => navigate('/hymns')}
              className="inline-flex items-center justify-center min-h-11 px-6 rounded-xl bg-gold text-on-gold hover:bg-gold-strong text-sm font-semibold transition-colors focus-ring shadow-xs"
            >
              Browse All Hymns
            </button>
            <button
              type="button"
              onClick={openGoToHymn}
              className="inline-flex items-center justify-center min-h-11 px-6 rounded-xl border border-white/45 text-white hover:bg-white/10 text-sm font-semibold transition-colors focus-ring"
            >
              Go to Number
            </button>
          </div>
        </div>
      </section>

      {/* Recently Viewed */}
      {recentItems.length > 0 && (
        <section aria-labelledby="recent-heading">
          <div className="flex items-center justify-between mb-3">
            <h2
              id="recent-heading"
              className="flex items-center gap-2 text-sm font-semibold text-foreground"
            >
              <Clock size={15} className="text-subtle-foreground" aria-hidden />
              Recently Viewed
            </h2>
            <Link
              to="/hymns?tab=recent"
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline focus-ring rounded-sm"
            >
              View all <ArrowRight size={13} aria-hidden />
            </Link>
          </div>
          <VirtualHymnList items={recentItems} />
        </section>
      )}

      {/* Selected Efik Hymns */}
      <section aria-labelledby="featured-heading" className="pb-4">
        <div className="flex items-center justify-between mb-3">
          <h2
            id="featured-heading"
            className="flex items-center gap-2 text-sm font-semibold text-foreground"
          >
            <BookOpen size={15} className="text-subtle-foreground" aria-hidden />
            Efik Hymns
          </h2>
          <Link
            to="/hymns"
            className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline focus-ring rounded-sm"
          >
            Browse all {hymns.length || 366} <ArrowRight size={13} aria-hidden />
          </Link>
        </div>
        {loading ? (
          <HymnListSkeleton count={6} />
        ) : (
          <VirtualHymnList items={featuredItems} />
        )}
      </section>
    </div>
  );
};
