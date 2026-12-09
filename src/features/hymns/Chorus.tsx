import React from 'react';

interface ChorusProps {
  lines: string[];
  englishLines?: string[];
  textSizeClass: string;
  lineSpacingClass?: string;
  isSerif?: boolean;
}

export const Chorus: React.FC<ChorusProps> = ({
  lines,
  englishLines,
  textSizeClass,
  lineSpacingClass = 'leading-relaxed',
  isSerif = false,
}) => {
  return (
    <aside
      aria-label="Chorus"
      className="my-7 sm:my-8 ml-4 sm:ml-10 pl-4 sm:pl-5 pr-4 py-3.5 sm:py-4 border-l-4 border-accent bg-accent-muted rounded-r-xl scroll-mt-24"
    >
      <span className="block font-sans text-xs font-bold tracking-widest uppercase text-accent mb-2 select-none">
        Chorus
      </span>
      <div
        className={`text-foreground ${textSizeClass} ${
          isSerif ? 'font-serif' : 'font-sans'
        }`}
      >
        {lines.map((line, idx) => (
          <p key={idx} className={lineSpacingClass}>
            {line}
          </p>
        ))}

        {englishLines && englishLines.length > 0 && (
          <div className="mt-3 pt-3 border-t border-border/60 text-muted-foreground font-serif italic text-sm leading-relaxed space-y-1">
            {englishLines.map((line, idx) => (
              <p key={idx}>{line}</p>
            ))}
          </div>
        )}
      </div>
    </aside>
  );
};
