import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Delete, CornerDownLeft } from 'lucide-react';
import { Modal, Button, Badge } from './ui';
import { useApp } from '../context/AppContext';
import { useEfikHymns } from '../features/hymns/efikHymnStore';

export const GoToHymnDialog: React.FC = () => {
  const { isGoToHymnOpen, closeGoToHymn } = useApp();

  // Mount a fresh inner form on every open so the input starts empty
  // without resetting state inside an effect.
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
      setErrorMessage('Please enter a valid hymn number (1–366).');
      return;
    }
    if (byNumber && !byNumber.has(parsedNumber)) {
      setErrorMessage(`Hymn ${parsedNumber} was not found (1–366).`);
      return;
    }
    onClose();
    navigate(`/hymns/${parsedNumber}`);
  };

  const press = (digit: string) => {
    setErrorMessage('');
    setHymnNumberInput((prev) => (prev + digit).slice(0, 3));
  };

  const keypadBtn =
    'min-h-12 rounded-xl text-lg font-mono font-semibold bg-surface-secondary hover:bg-border text-foreground transition-colors active:bg-border-strong focus-ring';

  return (
    <Modal
      open={true}
      onClose={onClose}
      title="Go to number"
      description="Enter a hymn number (1–366)"
      size="sm"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} className="min-h-11">
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={!hymnNumberInput.trim() || loading}
            className="min-h-11 min-w-32"
          >
            <span>Open Hymn</span>
            <CornerDownLeft size={16} aria-hidden />
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit}>
        <label htmlFor="hymn-number-input" className="sr-only">
          Hymn number
        </label>
        <input
          id="hymn-number-input"
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete="off"
          autoFocus
          placeholder="000"
          aria-invalid={Boolean(errorMessage)}
          value={hymnNumberInput}
          onChange={(e) => {
            setHymnNumberInput(e.target.value.replace(/[^0-9]/g, '').slice(0, 3));
            setErrorMessage('');
          }}
          className="w-full text-center text-3xl font-mono font-bold tracking-widest h-14 rounded-xl border-2 border-border-strong bg-input-bg text-foreground placeholder:text-border-strong focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 transition-colors"
        />

        {/* Live match preview */}
        <div className="min-h-11 mt-3 flex items-center" aria-live="polite">
          {previewHymn ? (
            <button
              type="button"
              onClick={() => handleSubmit()}
              className="w-full min-h-11 flex items-center justify-between gap-3 px-3 py-2 rounded-lg bg-primary-soft border border-primary-soft-border text-left hover:opacity-90 transition-opacity focus-ring"
            >
              <span className="text-sm font-semibold text-primary truncate">
                {previewHymn.title}
              </span>
              {previewHymn.hasChorus && (
                <Badge tone="primary" className="shrink-0">
                  Chorus
                </Badge>
              )}
            </button>
          ) : errorMessage ? (
            <p className="text-xs text-danger px-1" role="alert">
              {errorMessage}
            </p>
          ) : (
            <p className="text-xs text-muted-foreground px-1">
              {loading ? 'Loading hymn index…' : 'Type or tap digits below to jump directly.'}
            </p>
          )}
        </div>

        {/* Touch-friendly numeric keypad (48px+ targets) */}
        <div className="mt-3 grid grid-cols-3 gap-2" aria-label="Numeric keypad">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
            <button
              key={digit}
              type="button"
              onClick={() => press(digit)}
              className={keypadBtn}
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
            className={`${keypadBtn} text-xs font-sans uppercase tracking-wider`}
          >
            Clear
          </button>
          <button type="button" onClick={() => press('0')} className={keypadBtn}>
            0
          </button>
          <button
            type="button"
            onClick={() => {
              setErrorMessage('');
              setHymnNumberInput((prev) => prev.slice(0, -1));
            }}
            className={keypadBtn}
            aria-label="Backspace"
          >
            <Delete size={18} className="mx-auto" aria-hidden />
          </button>
        </div>
      </form>
    </Modal>
  );
};
