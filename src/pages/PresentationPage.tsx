import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Maximize2, Minimize2, X, ChevronLeft, ChevronRight, BookOpen } from 'lucide-react';
import { formatHymnNumber } from '../utils/formatters';
import { parseHymnNumber, useEfikHymns } from '../features/hymns/efikHymnStore';
import { buildHymnDisplayBlocks } from '../features/hymns/hymnLogic';

interface SlideItem {
  type: 'title' | 'verse' | 'chorus';
  label: string;
  lines: string[];
}

export const PresentationPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { byNumber, loading } = useEfikHymns();

  const hymnNumber = useMemo(() => parseHymnNumber(id), [id]);
  const hymn = useMemo(
    () => (hymnNumber !== null && byNumber ? byNumber.get(hymnNumber) : undefined),
    [hymnNumber, byNumber]
  );

  const [currentSlideIndex, setCurrentSlideIndex] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);
  const hideTimer = useRef<number | null>(null);

  const slides: SlideItem[] = useMemo(() => {
    if (!hymn) return [];
    const list: SlideItem[] = [
      {
        type: 'title',
        label: `HYMN ${formatHymnNumber(hymn.number)}`,
        lines: [hymn.title],
      },
    ];
    const blocks = buildHymnDisplayBlocks(hymn, true);
    for (const block of blocks) {
      if (block.kind === 'verse') {
        list.push({
          type: 'verse',
          label: block.verse.part
            ? `${block.verse.part} · Verse ${block.verse.number}`
            : `Verse ${block.verse.number}`,
          lines: block.verse.lines,
        });
      } else if (block.kind === 'chorus') {
        list.push({
          type: 'chorus',
          label: 'Chorus',
          lines: block.chorus.lines,
        });
      }
    }
    return list;
  }, [hymn]);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {
      // Fullscreen unsupported / denied
    }
  };

  useEffect(() => {
    const handleFullscreenChange = () =>
      setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') {
        e.preventDefault();
        setCurrentSlideIndex((prev) => Math.min(prev + 1, slides.length - 1));
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        setCurrentSlideIndex((prev) => Math.max(prev - 1, 0));
      } else if (e.key === 'Escape') {
        if (document.fullscreenElement) {
          document.exitFullscreen().catch(() => {});
        } else if (hymn) {
          navigate(`/hymns/${hymn.number}`);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [slides.length, hymn, navigate]);

  const armHideTimer = () => {
    if (hideTimer.current) window.clearTimeout(hideTimer.current);
    setControlsVisible(true);
    hideTimer.current = window.setTimeout(() => setControlsVisible(false), 2600);
  };

  useEffect(() => {
    if (hideTimer.current) window.clearTimeout(hideTimer.current);
    hideTimer.current = window.setTimeout(() => setControlsVisible(false), 2600);
    return () => {
      if (hideTimer.current) window.clearTimeout(hideTimer.current);
    };
  }, [currentSlideIndex]);

  if (loading) {
    return <div className="min-h-screen bg-background" />;
  }

  if (!hymn) {
    return (
      <div className="min-h-screen bg-background text-foreground flex flex-col items-center justify-center p-6 text-center">
        <BookOpen size={36} className="text-subtle-foreground mb-3" />
        <h1 className="text-h2">Hymn not found</h1>
        <Link
          to="/hymns"
          className="mt-4 inline-flex items-center min-h-11 px-4 rounded-xl bg-primary text-primary-foreground text-sm font-semibold focus-ring"
        >
          Back to Hymns
        </Link>
      </div>
    );
  }

  const safeIndex = Math.min(currentSlideIndex, Math.max(0, slides.length - 1));
  const slide = slides[safeIndex];

  return (
    <div
      className="min-h-screen bg-background text-foreground flex flex-col justify-between select-none"
      onMouseMove={armHideTimer}
      onClick={armHideTimer}
    >
      <header
        className={`flex items-center justify-between px-6 py-4 transition-opacity duration-200 ${
          controlsVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      >
        <Link
          to={`/hymns/${hymn.number}`}
          aria-label="Exit presentation mode"
          className="inline-flex items-center gap-2 min-h-11 px-3 rounded-xl bg-surface border border-border text-sm font-medium text-foreground hover:bg-surface-secondary focus-ring"
        >
          <X size={18} aria-hidden />
          <span>Exit</span>
        </Link>

        <span className="text-xs font-mono font-semibold text-muted-foreground tabular-nums">
          {safeIndex + 1} / {slides.length}
        </span>

        <button
          type="button"
          onClick={toggleFullscreen}
          aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
          className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-xl bg-surface border border-border text-foreground hover:bg-surface-secondary focus-ring"
        >
          {isFullscreen ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
        </button>
      </header>

      <main className="flex-1 flex flex-col items-center justify-center px-6 sm:px-12 text-center max-w-4xl mx-auto">
        {slide && (
          <>
            <p className="text-sm font-bold uppercase tracking-widest text-accent mb-6">
              {slide.label}
            </p>
            <div className="space-y-3">
              {slide.lines.map((line, i) => (
                <p
                  key={i}
                  className="font-serif hymn-size-present font-semibold text-foreground"
                >
                  {line}
                </p>
              ))}
            </div>
          </>
        )}
      </main>

      <footer
        className={`flex items-center justify-center gap-4 px-6 py-5 transition-opacity duration-200 ${
          controlsVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      >
        <button
          type="button"
          onClick={() => setCurrentSlideIndex((p) => Math.max(0, p - 1))}
          disabled={safeIndex === 0}
          aria-label="Previous slide"
          className="min-h-12 px-5 inline-flex items-center gap-2 rounded-xl bg-surface border border-border text-sm font-semibold text-foreground hover:bg-surface-secondary disabled:opacity-40 focus-ring"
        >
          <ChevronLeft size={18} aria-hidden />
          Prev
        </button>
        <button
          type="button"
          onClick={() =>
            setCurrentSlideIndex((p) => Math.min(slides.length - 1, p + 1))
          }
          disabled={safeIndex === slides.length - 1}
          aria-label="Next slide"
          className="min-h-12 px-5 inline-flex items-center gap-2 rounded-xl bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary-hover disabled:opacity-40 focus-ring"
        >
          Next
          <ChevronRight size={18} aria-hidden />
        </button>
      </footer>
    </div>
  );
};
