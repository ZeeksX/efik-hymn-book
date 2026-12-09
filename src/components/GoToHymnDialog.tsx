import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Delete } from 'lucide-react';
import { Modal } from './ui';
import { useApp } from '../context/AppContext';
import { useEfikHymns } from '../features/hymns/efikHymnStore';

export const GoToHymnDialog: React.FC = () => {
  const { isGoToHymnOpen, closeGoToHymn } = useApp();

  if (!isGoToHymnOpen) return null;
  return <GoToHymnDialogInner onClose={closeGoToHymn} />;
};

const GoToHymnDialogInner: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const [hymnNumberInput, setHymnNumberInput] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const navigate = useNavigate();
  const { byNumber, loading } = useEfikHymns();

  const parsedNumber = parseInt(hymnNumberInput, 10);

  const previewHymn = useMemo(() => {
    if (isNaN(parsedNumber) || !byNumber) return undefined;
    return byNumber.get(parsedNumber);
  }, [parsedNumber, byNumber]);

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (isNaN(parsedNumber) || parsedNumber <= 0) {
      setErrorMessage('Enter a hymn number between 1 and 366.');
      return;
    }
    if (byNumber && !byNumber.has(parsedNumber)) {
      setErrorMessage(`Hymn ${parsedNumber} is not in this edition (1–366).`);
      return;
    }
    onClose();
    navigate(`/hymns/${parsedNumber}`);
  };

  const press = (digit: string) => {
    setErrorMessage('');
    setHymnNumberInput((prev) => (prev + digit).slice(0, 3));
  };

  const digitBtn =
    'h-12 w-12 mx-auto rounded-full text-xl font-sans font-medium text-foreground hover:bg-surface-secondary active:bg-primary-soft active:text-primary transition-colors flex items-center justify-center focus-ring select-none';

  return (
    <Modal
      open={true}
      onClose={onClose}
      title="Go to Hymn"
      description="Hymns 1 – 366"
      size="sm"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Clean typographic number display — not a calculator LCD box */}
        <div className="pt-1 pb-2 text-center">
          <label htmlFor="hymn-number-input" className="sr-only">
            Hymn number
          </label>
          <div className="inline-flex items-baseline justify-center border-b-2 border-border-strong focus-within:border-gold transition-colors px-4 pb-1.5 min-w-36">
            <span
              className="font-serif text-xl font-semibold text-accent mr-1.5 select-none"
              aria-hidden
            >
              #
            </span>
            <input
              id="hymn-number-input"
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              autoComplete="off"
              autoFocus
              placeholder="—"
              aria-invalid={Boolean(errorMessage)}
              value={hymnNumberInput}
              onChange={(e) => {
                setHymnNumberInput(e.target.value.replace(/[^0-9]/g, '').slice(0, 3));
                setErrorMessage('');
              }}
              className="w-24 text-center text-4xl font-serif font-bold tracking-wide bg-transparent text-foreground placeholder:text-border-strong focus:outline-none tabular-nums"
            />
          </div>

          {/* Live hymn match preview */}
          <div className="min-h-11 mt-3 flex items-center justify-center" aria-live="polite">
            {previewHymn ? (
              <button
                type="button"
                onClick={() => handleSubmit()}
                className="w-full min-h-11 flex items-center justify-between gap-3 px-3.5 py-2 rounded-xl bg-primary-soft border border-primary-soft-border text-left hover:opacity-95 transition-opacity focus-ring"
              >
                <span className="font-serif text-sm font-semibold text-primary truncate">
                  {previewHymn.title}
                </span>
                <ArrowRight size={15} className="text-primary shrink-0" aria-hidden />
              </button>
            ) : errorMessage ? (
              <p className="text-xs text-danger" role="alert">
                {errorMessage}
              </p>
            ) : (
              <p className="text-xs text-subtle-foreground">
                {loading ? 'Loading hymns…' : 'Type or tap a hymn number'}
              </p>
            )}
          </div>
        </div>

        {/* Airy circular dial pad (touch-friendly, 48px targets) */}
        <div
          className="grid grid-cols-3 gap-y-2 gap-x-4 max-w-64 mx-auto py-1"
          aria-label="Numeric keypad"
        >
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
            <button
              key={digit}
              type="button"
              onClick={() => press(digit)}
              className={digitBtn}
            >
              {digit}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              setErrorMessage('');
              setHymnNumberInput('');
            }}
            disabled={!hymnNumberInput}
            className="h-12 w-12 mx-auto rounded-full text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-surface-secondary disabled:opacity-30 transition-colors flex items-center justify-center focus-ring"
          >
            Clear
          </button>
          <button type="button" onClick={() => press('0')} className={digitBtn}>
            0
          </button>
          <button
            type="button"
            onClick={() => {
              setErrorMessage('');
              setHymnNumberInput((prev) => prev.slice(0, -1));
            }}
            disabled={!hymnNumberInput}
            aria-label="Backspace"
            className="h-12 w-12 mx-auto rounded-full text-muted-foreground hover:text-foreground hover:bg-surface-secondary disabled:opacity-30 transition-colors flex items-center justify-center focus-ring"
          >
            <Delete size={19} aria-hidden />
          </button>
        </div>

        {/* Primary CTA */}
        <button
          type="submit"
          disabled={!hymnNumberInput.trim() || loading}
          className="w-full min-h-12 rounded-xl bg-gold text-on-gold hover:bg-gold-strong text-sm font-semibold transition-colors flex items-center justify-center gap-2 disabled:opacity-40 disabled:pointer-events-none focus-ring"
        >
          <span>{previewHymn ? `Open Hymn ${previewHymn.number}` : 'Open Hymn'}</span>
          <ArrowRight size={16} aria-hidden />
        </button>
      </form>
    </Modal>
  );
};
