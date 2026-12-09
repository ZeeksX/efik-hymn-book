import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Flag,
  Heart,
  Pencil,
  Share2,
  SlidersHorizontal,
} from 'lucide-react';
import { Verse } from '../features/hymns/Verse';
import { Chorus } from '../features/hymns/Chorus';
import { ReaderControlsSheet } from '../features/hymns/ReaderControlsSheet';
import {
  parseHymnNumber,
  toHymnStorageId,
  useEfikHymns,
} from '../features/hymns/efikHymnStore';
import {
  buildHymnDisplayBlocks,
  isChantHymn,
} from '../features/hymns/hymnLogic';
import { Button, EmptyState, HymnReaderSkeleton, Input, Modal, Textarea, useToast } from '../components/ui';
import { HymnNumber } from '../components/HymnNumber';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { useWakeLock } from '../hooks/useWakeLock';
import { correctionService } from '../services/correctionService';
import { formatHymnNumber } from '../utils/formatters';
import type { LineSpacing } from '../types/hymn';

const LINE_SPACING_CLASS: Record<LineSpacing, string> = {
  compact: 'leading-normal',
  normal: 'leading-relaxed',
  relaxed: 'leading-loose',
};

const SWIPE_THRESHOLD_PX = 64;

export const HymnDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { isFavorite, toggleFavorite, addRecentlyViewed, readerSettings } = useApp();
  const { isAdmin } = useAuth();
  const { toast } = useToast();
  const { hymns, byNumber, loading, error } = useEfikHymns();

  const [controlsOpen, setControlsOpen] = useState(false);
  const [correctionOpen, setCorrectionOpen] = useState(false);
  const [correctionMessage, setCorrectionMessage] = useState('');
  const [correctionSuggested, setCorrectionSuggested] = useState('');
  const [correctionName, setCorrectionName] = useState('');
  const [submittingCorrection, setSubmittingCorrection] = useState(false);
  const [selectedPart, setSelectedPart] = useState<{ hymnNumber: number; part: string } | null>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const { isSupported: wakeLockSupported, isActive: wakeLockActive } = useWakeLock(
    readerSettings.keepScreenAwake
  );

  const hymnNumber = useMemo(() => parseHymnNumber(id), [id]);

  const hymn = useMemo(() => {
    if (hymnNumber === null || !byNumber) return undefined;
    return byNumber.get(hymnNumber);
  }, [hymnNumber, byNumber]);

  const { prev, next } = useMemo(() => {
    if (!hymn || hymns.length === 0) return { prev: null, next: null };
    const idx = hymns.findIndex((h) => h.number === hymn.number);
    if (idx === -1) return { prev: null, next: null };
    return {
      prev: idx > 0 ? hymns[idx - 1] : null,
      next: idx < hymns.length - 1 ? hymns[idx + 1] : null,
    };
  }, [hymn, hymns]);

  const storageId = hymn ? toHymnStorageId(hymn.number) : '';

  useEffect(() => {
    if (hymn) {
      addRecentlyViewed(toHymnStorageId(hymn.number));
      document.title = `Hymn ${hymn.number}: ${hymn.title} | Efik Hymn Book`;
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
    return () => {
      document.title = 'Rehoboth Assembly Hymn Book';
    };
  }, [hymn, addRecentlyViewed]);

  // Keyboard arrow navigation between previous and next hymns
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (controlsOpen) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === 'ArrowLeft' && prev) {
        e.preventDefault();
        navigate(`/hymns/${prev.number}`);
      } else if (e.key === 'ArrowRight' && next) {
        e.preventDefault();
        navigate(`/hymns/${next.number}`);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [controlsOpen, prev, next, navigate]);

  const displayBlocks = useMemo(() => {
    if (!hymn) return [];
    return buildHymnDisplayBlocks(hymn, readerSettings.repeatChorus);
  }, [hymn, readerSettings.repeatChorus]);

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    if (e.touches.length !== 1) return;
    touchStartRef.current = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY,
    };
  }, []);

  const handleTouchEnd = useCallback(
    (e: React.TouchEvent) => {
      const start = touchStartRef.current;
      touchStartRef.current = null;
      if (!start || e.changedTouches.length !== 1) return;

      const deltaX = e.changedTouches[0].clientX - start.x;
      const deltaY = e.changedTouches[0].clientY - start.y;

      // Require clear horizontal intent so vertical scrolling is never hijacked
      if (
        Math.abs(deltaX) < SWIPE_THRESHOLD_PX ||
        Math.abs(deltaX) < Math.abs(deltaY) * 1.5
      ) {
        return;
      }

      if (deltaX < 0 && next) {
        navigate(`/hymns/${next.number}`);
      } else if (deltaX > 0 && prev) {
        navigate(`/hymns/${prev.number}`);
      }
    },
    [next, prev, navigate]
  );

  const activePart =
    hymn && selectedPart?.hymnNumber === hymn.number
      ? selectedPart.part
      : (hymn?.parts?.[0] ?? null);

  const handleJumpToPart = (part: string) => {
    if (hymn) {
      setSelectedPart({ hymnNumber: hymn.number, part });
    }
    const el = document.getElementById(`part-${part}`);
    if (!el) return;
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
  };

  const handleShare = async () => {
    if (!hymn) return;
    const shareData = {
      title: `Hymn ${hymn.number}: ${hymn.title}`,
      text: `Hymn ${hymn.number}: ${hymn.title}`,
      url: window.location.href,
    };

    if (navigator.share) {
      try {
        await navigator.share(shareData);
        return;
      } catch {
        // User dismissed native share sheet
        return;
      }
    }

    const plainText = [
      `Hymn ${hymn.number}: ${hymn.title}`,
      '',
      ...hymn.verses.flatMap((block) =>
        block.type === 'chorus'
          ? ['Chorus:', ...block.lines, '']
          : [`${block.number}.`, ...block.lines, '']
      ),
    ].join('\n');

    try {
      await navigator.clipboard.writeText(plainText);
      toast('Hymn copied to clipboard', 'success');
    } catch {
      toast('Unable to share on this browser', 'error');
    }
  };

  const handleToggleFavourite = () => {
    if (!hymn) return;
    const nowActive = !isFavorite(storageId);
    toggleFavorite(storageId);
    toast(
      nowActive ? 'Added to Favourites' : 'Removed from Favourites',
      nowActive ? 'success' : 'info'
    );
  };

  const handleSubmitCorrection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hymn || !correctionMessage.trim()) return;
    setSubmittingCorrection(true);
    try {
      await correctionService.submit({
        hymnNumber: hymn.number,
        hymnTitle: hymn.title,
        type: 'lyrics',
        suggestedText: correctionSuggested,
        message: correctionMessage,
        submittedBy: correctionName || 'Worshipper',
      });
      toast('Correction submitted for admin review. Thank you!', 'success');
      setCorrectionMessage('');
      setCorrectionSuggested('');
      setCorrectionName('');
      setCorrectionOpen(false);
    } finally {
      setSubmittingCorrection(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-prose mx-auto py-4">
        <HymnReaderSkeleton />
      </div>
    );
  }

  if (error || !hymn) {
    return (
      <div className="max-w-prose mx-auto py-6">
        <EmptyState
          icon={BookOpen}
          title={error ? 'Could not load hymn' : 'Hymn not found'}
          description={
            error
              ? 'Please check your connection and try reloading.'
              : `We could not find Hymn "${id}". Valid hymn numbers are 1–366.`
          }
          actionLabel="Browse all hymns"
          actionTo="/hymns"
        />
      </div>
    );
  }

  const favorited = isFavorite(storageId);
  const textSizeClass = `hymn-size-${readerSettings.textSize}`;
  const lineSpacingClass =
    LINE_SPACING_CLASS[readerSettings.lineSpacing] ?? 'leading-relaxed';
  const chant = isChantHymn(hymn);

  const actionBtnClass =
    'min-h-11 min-w-11 rounded-xl border border-border bg-surface hover:bg-surface-secondary text-muted-foreground hover:text-foreground inline-flex items-center justify-center transition-colors focus-ring';

  return (
    <div
      className="max-w-prose mx-auto"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Top action bar */}
      <div className="flex items-center justify-between gap-2 mb-5">
        <Link
          to="/hymns"
          aria-label="Back to hymn list"
          className="inline-flex items-center gap-2 min-h-11 pr-3 pl-2 -ml-2 rounded-xl text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-surface-secondary transition-colors focus-ring"
        >
          <ArrowLeft size={18} aria-hidden />
          <span>Hymns</span>
        </Link>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setControlsOpen(true)}
            aria-label="Reading settings"
            title="Reading settings"
            className={`${actionBtnClass} px-3 gap-1.5`}
          >
            <SlidersHorizontal size={17} aria-hidden />
            <span className="text-xs font-semibold">Aa</span>
          </button>

          <button
            type="button"
            onClick={handleShare}
            aria-label="Share hymn"
            title="Share hymn"
            className={actionBtnClass}
          >
            <Share2 size={17} aria-hidden />
          </button>

          <button
            type="button"
            onClick={handleToggleFavourite}
            aria-label={favorited ? 'Remove from Favourites' : 'Add to Favourites'}
            aria-pressed={favorited}
            title={favorited ? 'Remove from Favourites' : 'Add to Favourites'}
            className={`${actionBtnClass} ${favorited ? 'text-danger' : ''}`}
          >
            <Heart
              size={18}
              className={favorited ? 'fill-current' : ''}
              aria-hidden
            />
          </button>
        </div>
      </div>

      {/* Hymn header: large number + title */}
      <header className="pb-6 border-b border-border">
        <div className="flex items-start justify-between gap-3">
          <HymnNumber number={hymn.number} size="hero" />
          {isAdmin && (
            <Link
              to={`/admin/hymns/${hymn.number}`}
              className="inline-flex items-center gap-1.5 min-h-11 px-3.5 rounded-xl bg-primary-soft text-primary border border-primary-soft-border text-xs font-semibold hover:bg-primary hover:text-primary-foreground transition-colors focus-ring shrink-0"
            >
              <Pencil size={14} aria-hidden />
              Edit Hymn
            </Link>
          )}
        </div>
        <h1 className="text-h1 text-foreground mt-3">{hymn.title}</h1>
      </header>

      {/* Parts switcher (Hymns 16, 96, 99) */}
      {hymn.parts && hymn.parts.length > 0 && (
        <nav
          aria-label="Hymn parts"
          className="mt-5 flex items-center gap-2"
        >
          <span className="text-xs font-semibold uppercase tracking-wider text-subtle-foreground mr-1">
            Parts
          </span>
          {hymn.parts.map((part) => {
            const isActive = activePart === part;
            return (
              <button
                key={part}
                type="button"
                onClick={() => handleJumpToPart(part)}
                className={`min-h-11 px-4 rounded-full text-sm font-semibold border transition-colors focus-ring ${
                  isActive
                    ? 'bg-primary text-primary-foreground border-primary'
                    : 'bg-surface text-muted-foreground border-border hover:text-foreground hover:border-border-strong'
                }`}
              >
                {part}
              </button>
            );
          })}
        </nav>
      )}

      {/* Hymn body */}
      <article className="py-6" aria-label={`Hymn ${hymn.number} lyrics`}>
        {chant ? (
          /* Hymn 366: 23 short prose lines rendered as numbered lines */
          <ol className="space-y-3" aria-label="Numbered chant lines">
            {hymn.verses.map((block, index) => {
              if (block.type !== 'verse') return null;
              return (
                <li
                  key={`chant-${block.number}-${index}`}
                  className="flex gap-3 sm:gap-4 items-baseline"
                >
                  <span className="shrink-0 w-7 font-mono text-sm font-bold text-accent text-right select-none tabular-nums">
                    {block.number}.
                  </span>
                  <p
                    className={`flex-1 min-w-0 text-foreground ${textSizeClass} ${lineSpacingClass} ${
                      readerSettings.serifLyrics ? 'font-serif' : 'font-sans'
                    }`}
                  >
                    {block.lines.join(' ')}
                  </p>
                </li>
              );
            })}
          </ol>
        ) : (
          displayBlocks.map((block) => {
            if (block.kind === 'part-heading') {
              return (
                <h2
                  key={block.key}
                  id={`part-${block.part}`}
                  className="text-h2 text-primary mt-8 first:mt-2 mb-4 pb-2 border-b border-border scroll-mt-24"
                >
                  {block.part}
                </h2>
              );
            }

            if (block.kind === 'verse') {
              return (
                <Verse
                  key={block.key}
                  verse={block.verse}
                  textSizeClass={textSizeClass}
                  lineSpacingClass={lineSpacingClass}
                  isSerif={readerSettings.serifLyrics}
                  showNumber={readerSettings.showVerseNumbers}
                />
              );
            }

            return (
              <Chorus
                key={block.key}
                lines={block.chorus.lines}
                textSizeClass={textSizeClass}
                lineSpacingClass={lineSpacingClass}
                isSerif={readerSettings.serifLyrics}
              />
            );
          })
        )}
      </article>

      {/* Suggest a correction (public — no sign-in required) */}
      <div className="pb-6 flex justify-start">
        <button
          type="button"
          onClick={() => setCorrectionOpen(true)}
          className="inline-flex items-center gap-2 min-h-11 px-3 -ml-3 rounded-xl text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-surface-secondary transition-colors focus-ring"
        >
          <Flag size={14} aria-hidden />
          <span>Spot a typo? Suggest a correction</span>
        </button>
      </div>

      {/* Bottom Previous / Next bar */}
      <nav
        aria-label="Previous and next hymn"
        className="pt-6 pb-2 border-t border-border mt-2"
      >
        <div className="grid grid-cols-2 gap-3">
          {prev ? (
            <Link
              to={`/hymns/${prev.number}`}
              aria-label={`Previous hymn: ${prev.number}, ${prev.title}`}
              className="group min-h-14 flex items-center gap-2.5 p-3 rounded-xl border border-border bg-surface hover:bg-surface-secondary hover:border-border-strong transition-colors text-left focus-ring"
            >
              <ArrowLeft
                size={18}
                className="text-subtle-foreground group-hover:text-primary transition-colors shrink-0"
                aria-hidden
              />
              <div className="min-w-0">
                <span className="block text-xs font-semibold text-subtle-foreground tabular-nums">
                  Prev · {formatHymnNumber(prev.number)}
                </span>
                <span className="block font-serif text-sm font-semibold text-foreground group-hover:text-primary truncate transition-colors">
                  {prev.title}
                </span>
              </div>
            </Link>
          ) : (
            <div />
          )}

          {next ? (
            <Link
              to={`/hymns/${next.number}`}
              aria-label={`Next hymn: ${next.number}, ${next.title}`}
              className="group min-h-14 flex items-center justify-end gap-2.5 p-3 rounded-xl border border-border bg-surface hover:bg-surface-secondary hover:border-border-strong transition-colors text-right focus-ring"
            >
              <div className="min-w-0">
                <span className="block text-xs font-semibold text-subtle-foreground tabular-nums">
                  Next · {formatHymnNumber(next.number)}
                </span>
                <span className="block font-serif text-sm font-semibold text-foreground group-hover:text-primary truncate transition-colors">
                  {next.title}
                </span>
              </div>
              <ArrowRight
                size={18}
                className="text-subtle-foreground group-hover:text-primary transition-colors shrink-0"
                aria-hidden
              />
            </Link>
          ) : (
            <div />
          )}
        </div>

        <p className="text-center text-xs text-subtle-foreground mt-3 sm:hidden">
          Swipe left or right to switch hymns
        </p>
      </nav>

      {/* Reading controls bottom sheet */}
      <ReaderControlsSheet
        open={controlsOpen}
        onClose={() => setControlsOpen(false)}
        wakeLockSupported={wakeLockSupported}
        wakeLockActive={wakeLockActive}
      />

      {/* Suggest a correction bottom sheet (no sign-in required) */}
      <Modal
        open={correctionOpen}
        onClose={() => setCorrectionOpen(false)}
        title={`Correction for Hymn ${hymn.number}`}
        description="No account needed. An administrator will review your suggestion."
        size="sm"
      >
        <form onSubmit={handleSubmitCorrection} className="space-y-4">
          <Textarea
            label="What needs to be fixed?"
            required
            rows={3}
            placeholder="e.g. Verse 2, line 3 — spelling or missing word…"
            value={correctionMessage}
            onChange={(e) => setCorrectionMessage(e.target.value)}
          />
          <Textarea
            label="Suggested wording (optional)"
            rows={2}
            placeholder="Paste or type the corrected line…"
            value={correctionSuggested}
            onChange={(e) => setCorrectionSuggested(e.target.value)}
          />
          <Input
            label="Your name (optional)"
            placeholder="Worshipper"
            value={correctionName}
            onChange={(e) => setCorrectionName(e.target.value)}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button
              variant="ghost"
              onClick={() => setCorrectionOpen(false)}
              className="min-h-11"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              loading={submittingCorrection}
              disabled={!correctionMessage.trim()}
              className="min-h-11"
            >
              Submit Correction
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
