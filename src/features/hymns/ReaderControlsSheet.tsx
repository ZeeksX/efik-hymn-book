import React from 'react';
import { Monitor, Moon, Sun } from 'lucide-react';
import { Modal } from '../../components/ui';
import { useApp } from '../../context/AppContext';
import { useTheme } from '../../context/ThemeContext';
import type { LineSpacing, TextSize, ThemeMode } from '../../types/hymn';

const TEXT_SIZES: { id: TextSize; label: string }[] = [
  { id: 'sm', label: 'Small' },
  { id: 'md', label: 'Medium' },
  { id: 'lg', label: 'Large' },
  { id: 'xl', label: 'Extra large' },
];

const LINE_SPACINGS: { id: LineSpacing; label: string }[] = [
  { id: 'compact', label: 'Compact' },
  { id: 'normal', label: 'Normal' },
  { id: 'relaxed', label: 'Relaxed' },
];

const THEMES: { id: ThemeMode; label: string; icon: React.ElementType }[] = [
  { id: 'system', label: 'System', icon: Monitor },
  { id: 'light', label: 'Light', icon: Sun },
  { id: 'dark', label: 'Dark', icon: Moon },
];

interface ReaderControlsSheetProps {
  open: boolean;
  onClose: () => void;
  wakeLockSupported: boolean;
  wakeLockActive: boolean;
}

export const ReaderControlsSheet: React.FC<ReaderControlsSheetProps> = ({
  open,
  onClose,
  wakeLockSupported,
  wakeLockActive,
}) => {
  const { readerSettings, setTextSize, updateReaderSettings } = useApp();
  const { theme, setTheme } = useTheme();

  const sizeIndex = Math.max(
    0,
    TEXT_SIZES.findIndex((s) => s.id === readerSettings.textSize)
  );

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Reading settings"
      description="Saved automatically on this device"
      size="sm"
    >
      <div className="space-y-6">
        {/* Font size stepper (A− / A+, 4 steps) */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-semibold text-foreground">Text size</span>
            <span className="text-xs font-medium text-muted-foreground">
              {TEXT_SIZES[sizeIndex]?.label} ({sizeIndex + 1}/{TEXT_SIZES.length})
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2" role="group" aria-label="Text size">
            <button
              type="button"
              onClick={() => setTextSize(TEXT_SIZES[Math.max(0, sizeIndex - 1)].id)}
              disabled={sizeIndex === 0}
              aria-label="Decrease text size"
              className="min-h-12 rounded-xl border border-border bg-surface-secondary hover:bg-border text-foreground font-serif text-base font-bold transition-colors disabled:opacity-40 disabled:pointer-events-none focus-ring"
            >
              A−
            </button>
            <button
              type="button"
              onClick={() =>
                setTextSize(TEXT_SIZES[Math.min(TEXT_SIZES.length - 1, sizeIndex + 1)].id)
              }
              disabled={sizeIndex === TEXT_SIZES.length - 1}
              aria-label="Increase text size"
              className="min-h-12 rounded-xl border border-border bg-surface-secondary hover:bg-border text-foreground font-serif text-xl font-bold transition-colors disabled:opacity-40 disabled:pointer-events-none focus-ring"
            >
              A+
            </button>
          </div>
        </div>

        {/* Line spacing */}
        <div>
          <span className="block text-sm font-semibold text-foreground mb-2">
            Line spacing
          </span>
          <div
            className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-surface-secondary border border-border"
            role="group"
            aria-label="Line spacing"
          >
            {LINE_SPACINGS.map((opt) => {
              const active = readerSettings.lineSpacing === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => updateReaderSettings({ lineSpacing: opt.id })}
                  aria-pressed={active}
                  className={`min-h-11 px-3 rounded-lg text-sm font-semibold transition-colors focus-ring ${
                    active
                      ? 'bg-surface text-primary shadow-sm'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Theme */}
        <div>
          <span className="block text-sm font-semibold text-foreground mb-2">
            Theme
          </span>
          <div
            className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-surface-secondary border border-border"
            role="group"
            aria-label="Theme"
          >
            {THEMES.map((opt) => {
              const Icon = opt.icon;
              const active = theme === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setTheme(opt.id)}
                  aria-pressed={active}
                  className={`inline-flex items-center justify-center gap-1.5 min-h-11 px-2.5 rounded-lg text-sm font-semibold transition-colors focus-ring ${
                    active
                      ? 'bg-surface text-primary shadow-sm'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <Icon size={15} aria-hidden />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Toggles */}
        <div className="space-y-3 pt-2 border-t border-border">
          {/* Repeat chorus after every verse */}
          <div className="flex items-center justify-between gap-4 min-h-11">
            <div>
              <p className="text-sm font-semibold text-foreground">
                Repeat chorus after every verse
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">
                Show the chorus below each stanza when a hymn has one.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={readerSettings.repeatChorus}
              aria-label="Repeat chorus after every verse"
              onClick={() =>
                updateReaderSettings({ repeatChorus: !readerSettings.repeatChorus })
              }
              className="min-h-11 min-w-11 flex items-center justify-end shrink-0 focus-ring rounded-lg"
            >
              <span
                className={`relative w-12 h-7 rounded-full transition-colors ${
                  readerSettings.repeatChorus ? 'bg-primary' : 'bg-border-strong'
                }`}
              >
                <span
                  className={`absolute top-1 left-1 w-5 h-5 rounded-full bg-surface shadow-sm transition-transform ${
                    readerSettings.repeatChorus ? 'translate-x-5' : ''
                  }`}
                />
              </span>
            </button>
          </div>

          {/* Keep screen awake */}
          <div className="flex items-center justify-between gap-4 min-h-11">
            <div>
              <p className="text-sm font-semibold text-foreground">
                Keep screen awake
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">
                {wakeLockSupported
                  ? wakeLockActive
                    ? 'Screen will stay on while reading.'
                    : 'Prevent the screen from dimming during worship.'
                  : 'Not supported on this browser.'}
              </p>
            </div>
            <button
              type="button"
              role="switch"
              disabled={!wakeLockSupported}
              aria-checked={wakeLockSupported && readerSettings.keepScreenAwake}
              aria-label="Keep screen awake while reading"
              onClick={() =>
                updateReaderSettings({
                  keepScreenAwake: !readerSettings.keepScreenAwake,
                })
              }
              className="min-h-11 min-w-11 flex items-center justify-end shrink-0 focus-ring rounded-lg disabled:opacity-40 disabled:pointer-events-none"
            >
              <span
                className={`relative w-12 h-7 rounded-full transition-colors ${
                  wakeLockSupported && readerSettings.keepScreenAwake
                    ? 'bg-primary'
                    : 'bg-border-strong'
                }`}
              >
                <span
                  className={`absolute top-1 left-1 w-5 h-5 rounded-full bg-surface shadow-sm transition-transform ${
                    wakeLockSupported && readerSettings.keepScreenAwake
                      ? 'translate-x-5'
                      : ''
                  }`}
                />
              </span>
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
};
