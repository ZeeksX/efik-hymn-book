import React from 'react';
import type { HymnVerse } from '../../types/hymn';

interface VerseProps {
  verse: HymnVerse;
  textSizeClass: string;
  lineSpacingClass?: string;
  isSerif?: boolean;
  showNumber?: boolean;
}

export const Verse: React.FC<VerseProps> = ({
  verse,
  textSizeClass,
  lineSpacingClass = 'leading-relaxed',
  isSerif = false,
  showNumber = true,
}) => {
  return (
    <div
      id={`verse-${verse.number}`}
      className="flex gap-3 sm:gap-5 items-start my-7 sm:my-8 scroll-mt-24"
    >
      {showNumber && (
        <span
          className="shrink-0 w-7 font-mono text-sm font-bold text-accent pt-1 text-right select-none tabular-nums"
          aria-label={`Verse ${verse.number}`}
        >
          {verse.number}.
        </span>
      )}

      <div
        className={`flex-1 min-w-0 text-foreground ${textSizeClass} ${
          isSerif ? 'font-serif' : 'font-sans'
        }`}
      >
        {verse.lines.map((line, idx) => (
          <p key={idx} className={lineSpacingClass}>
            {line}
          </p>
        ))}

        {verse.englishLines && verse.englishLines.length > 0 && (
          <div className="mt-3 pt-3 border-t border-border/60 text-muted-foreground font-serif italic text-sm leading-relaxed space-y-1">
            {verse.englishLines.map((line, idx) => (
              <p key={idx}>{line}</p>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
