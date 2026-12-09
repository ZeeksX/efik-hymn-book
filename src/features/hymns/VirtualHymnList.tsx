import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import type { EfikHymn } from '../../types/hymn';
import { HymnNumber } from '../../components/HymnNumber';
import { FavoriteButton } from '../../components/FavoriteButton';
import { Badge } from '../../components/ui';
import { toHymnStorageId } from './efikHymnStore';

const ROW_HEIGHT = 64; // Matches Tailwind `h-16` (4rem)
const OVERSCAN = 8;

export interface VirtualHymnItem {
  hymn: EfikHymn;
  matchedSnippet?: string;
}

interface VirtualHymnListProps {
  items: VirtualHymnItem[];
}

/**
 * Windowed hymn list backed by the document scroll position.
 * Renders only visible rows + overscan buffer so all 366 hymns scroll smoothly
 * without layout shift.
 */
export const VirtualHymnList: React.FC<VirtualHymnListProps> = ({ items }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [range, setRange] = useState<{ start: number; end: number }>({
    start: 0,
    end: 30,
  });

  useEffect(() => {
    let rafId = 0;

    const updateRange = () => {
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const viewportHeight = window.innerHeight || 800;

      const visibleTop = Math.max(0, -rect.top);
      const visibleBottom = Math.max(0, viewportHeight - rect.top);

      const start = Math.max(0, Math.floor(visibleTop / ROW_HEIGHT) - OVERSCAN);
      const end = Math.min(items.length, Math.ceil(visibleBottom / ROW_HEIGHT) + OVERSCAN);

      setRange((prev) =>
        prev.start === start && prev.end === end ? prev : { start, end }
      );
    };

    const onScrollOrResize = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        updateRange();
      });
    };

    updateRange();
    window.addEventListener('scroll', onScrollOrResize, { passive: true });
    window.addEventListener('resize', onScrollOrResize, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScrollOrResize);
      window.removeEventListener('resize', onScrollOrResize);
    };
  }, [items.length]);

  const totalHeight = items.length * ROW_HEIGHT;
  const start = Math.min(range.start, items.length);
  const end = Math.min(range.end, items.length);
  const visibleItems = items.slice(start, end);
  const offsetY = start * ROW_HEIGHT;

  return (
    <div
      ref={containerRef}
      className="rounded-xl border border-border bg-surface overflow-hidden"
      role="list"
      aria-label="Hymns list"
    >
      <div className="relative w-full" style={{ height: `${totalHeight}px` }}>
        <div
          className="absolute inset-x-0 top-0 divide-y divide-border"
          style={{ transform: `translateY(${offsetY}px)` }}
        >
          {visibleItems.map(({ hymn, matchedSnippet }) => {
            const storageId = toHymnStorageId(hymn.number);
            return (
              <div
                key={hymn.number}
                role="listitem"
                className="group h-16 flex items-center gap-2 sm:gap-3 px-3 sm:px-4 hover:bg-surface-secondary transition-colors"
              >
                <Link
                  to={`/hymns/${hymn.number}`}
                  className="flex items-center gap-3 flex-1 min-w-0 h-full focus-ring rounded-lg"
                >
                  <HymnNumber number={hymn.number} size="md" className="shrink-0" />

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-serif text-sm sm:text-base font-semibold text-foreground group-hover:text-primary transition-colors truncate">
                        {hymn.title}
                      </span>
                      {hymn.hasChorus && (
                        <Badge tone="primary" className="shrink-0">
                          Chorus
                        </Badge>
                      )}
                    </div>
                    {matchedSnippet && (
                      <p className="text-xs text-primary truncate mt-0.5">
                        {matchedSnippet}
                      </p>
                    )}
                  </div>
                </Link>

                <FavoriteButton hymnId={storageId} size="sm" className="shrink-0" />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
