import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Plus, Trash2, ChevronUp, ChevronDown, Eye, Save } from 'lucide-react';
import { Input, Textarea, Button, HymnReaderSkeleton, useToast } from '../../components/ui';
import {
  parseHymnNumber,
  saveAdminHymn,
  useEfikHymns,
} from '../../features/hymns/efikHymnStore';
import type { EfikHymn, EfikHymnBlock, EfikVerseBlock } from '../../types/hymn';

export const HymnEditorPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { byNumber, hymns, loading } = useEfikHymns();
  const isNew = !id;

  const existing = useMemo(() => {
    if (isNew || !byNumber) return undefined;
    const num = parseHymnNumber(id);
    return num !== null ? byNumber.get(num) : undefined;
  }, [id, isNew, byNumber]);

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto py-6">
        <HymnReaderSkeleton />
      </div>
    );
  }

  const nextNumber = hymns.length > 0 ? hymns[hymns.length - 1].number + 1 : 1;

  return (
    <HymnEditorForm
      key={existing ? `edit-${existing.number}` : 'new'}
      existing={existing}
      defaultNumber={nextNumber}
      isNew={isNew}
    />
  );
};

interface HymnEditorFormProps {
  existing?: EfikHymn;
  defaultNumber: number;
  isNew: boolean;
}

const HymnEditorForm: React.FC<HymnEditorFormProps> = ({
  existing,
  defaultNumber,
  isNew,
}) => {
  const navigate = useNavigate();
  const { toast } = useToast();

  const initialVerses: EfikVerseBlock[] = existing
    ? existing.verses.filter((b): b is EfikVerseBlock => b.type === 'verse')
    : [{ type: 'verse', number: 1, lines: [''] }];

  const initialChorus = existing?.verses.find((b) => b.type === 'chorus');

  const [number, setNumber] = useState<number>(existing?.number ?? defaultNumber);
  const [title, setTitle] = useState<string>(existing?.title ?? '');
  const [verses, setVerses] = useState<EfikVerseBlock[]>(
    initialVerses.length > 0 ? initialVerses : [{ type: 'verse', number: 1, lines: [''] }]
  );
  const [hasChorus, setHasChorus] = useState<boolean>(Boolean(initialChorus));
  const [chorusText, setChorusText] = useState<string>(
    initialChorus ? initialChorus.lines.join('\n') : ''
  );
  const [saving, setSaving] = useState(false);

  const updateVerseLines = (idx: number, text: string) => {
    setVerses((prev) =>
      prev.map((v, i) => (i === idx ? { ...v, lines: text.split('\n') } : v))
    );
  };

  const updateVersePart = (idx: number, part: string) => {
    setVerses((prev) =>
      prev.map((v, i) => (i === idx ? { ...v, part: part.trim() || undefined } : v))
    );
  };

  const addVerse = () => {
    setVerses((prev) => [
      ...prev,
      { type: 'verse', number: prev.length + 1, lines: [''] },
    ]);
  };

  const removeVerse = (idx: number) => {
    setVerses((prev) =>
      prev
        .filter((_, i) => i !== idx)
        .map((v, i) => ({ ...v, number: i + 1 }))
    );
  };

  const moveVerse = (idx: number, dir: -1 | 1) => {
    setVerses((prev) => {
      const target = idx + dir;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      [copy[idx], copy[target]] = [copy[target], copy[idx]];
      return copy.map((v, i) => ({ ...v, number: i + 1 }));
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!number || number <= 0) {
      toast('Enter a valid hymn number.', 'error');
      return;
    }
    if (!title.trim()) {
      toast('Enter the hymn title.', 'error');
      return;
    }

    const cleanedVerses: EfikVerseBlock[] = verses.map((v, idx) => ({
      type: 'verse',
      number: idx + 1,
      lines: v.lines.map((l) => l.trimEnd()).filter((l) => l.length > 0),
      ...(v.part ? { part: v.part } : {}),
    }));

    const chorusLines = chorusText
      .split('\n')
      .map((l) => l.trimEnd())
      .filter((l) => l.length > 0);

    const blocks: EfikHymnBlock[] = [];
    cleanedVerses.forEach((v, idx) => {
      blocks.push(v);
      if (hasChorus && chorusLines.length > 0 && idx === 0) {
        blocks.push({ type: 'chorus', lines: chorusLines });
      }
    });

    const uniqueParts = Array.from(
      new Set(cleanedVerses.map((v) => v.part).filter((p): p is string => Boolean(p)))
    );

    const updatedHymn: EfikHymn = {
      number,
      title: title.trim(),
      hasChorus: hasChorus && chorusLines.length > 0,
      parts: uniqueParts.length > 0 ? uniqueParts : null,
      verses: blocks,
    };

    setSaving(true);
    try {
      const { syncedToBackend } = await saveAdminHymn(updatedHymn, isNew);
      toast(
        syncedToBackend
          ? `Hymn ${updatedHymn.number} saved to server`
          : `Hymn ${updatedHymn.number} saved locally (offline)`,
        'success'
      );
      navigate(`/admin/hymns/${updatedHymn.number}`, { replace: true });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="max-w-3xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            to="/admin/hymns"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground focus-ring rounded-md"
          >
            <ArrowLeft size={16} aria-hidden />
            Hymns
          </Link>
          <span className="text-border-strong">/</span>
          <h1 className="text-h2 text-foreground">
            {isNew ? 'Add New Hymn' : `Edit Hymn ${existing?.number ?? number}`}
          </h1>
        </div>

        <div className="flex items-center gap-2">
          {!isNew && (
            <Link
              to={`/hymns/${number}`}
              className="inline-flex items-center gap-1.5 min-h-10 px-3.5 rounded-xl border border-border bg-surface text-sm font-medium text-foreground hover:bg-surface-secondary focus-ring"
            >
              <Eye size={15} aria-hidden />
              View
            </Link>
          )}
          <Button type="submit" loading={saving} className="min-h-10">
            <Save size={15} aria-hidden />
            Save Changes
          </Button>
        </div>
      </div>

      {/* Metadata */}
      <section className="p-5 rounded-xl border border-border bg-surface space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <Input
            label="Hymn number"
            type="number"
            min={1}
            value={String(number)}
            disabled={!isNew}
            onChange={(e) => setNumber(parseInt(e.target.value, 10) || 0)}
          />
          <div className="sm:col-span-3">
            <Input
              label="Title (first line)"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Se obong etie k’ubong"
            />
          </div>
        </div>
      </section>

      {/* Chorus */}
      <section className="p-5 rounded-xl border border-border bg-surface space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-h3 font-serif text-foreground">Chorus</h2>
            <p className="text-xs text-muted-foreground">
              Toggle on if this hymn has a chorus.
            </p>
          </div>
          <Button
            type="button"
            variant={hasChorus ? 'secondary' : 'primary'}
            size="sm"
            onClick={() => setHasChorus((prev) => !prev)}
          >
            {hasChorus ? 'Remove Chorus' : 'Add Chorus'}
          </Button>
        </div>

        {hasChorus && (
          <Textarea
            label="Chorus lines (one line per row)"
            rows={4}
            value={chorusText}
            onChange={(e) => setChorusText(e.target.value)}
            placeholder="Enter chorus lines..."
          />
        )}
      </section>

      {/* Verses */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-h3 font-serif text-foreground">
            Verses ({verses.length})
          </h2>
          <Button type="button" variant="secondary" size="sm" onClick={addVerse}>
            <Plus size={14} aria-hidden />
            Add Verse
          </Button>
        </div>

        {verses.map((verse, idx) => (
          <div
            key={idx}
            className="p-5 rounded-xl border border-border bg-surface space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-sm font-bold text-accent">
                Verse {idx + 1}
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => moveVerse(idx, -1)}
                  disabled={idx === 0}
                  aria-label={`Move verse ${idx + 1} up`}
                  className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-surface-secondary disabled:opacity-30 focus-ring"
                >
                  <ChevronUp size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => moveVerse(idx, 1)}
                  disabled={idx === verses.length - 1}
                  aria-label={`Move verse ${idx + 1} down`}
                  className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-surface-secondary disabled:opacity-30 focus-ring"
                >
                  <ChevronDown size={15} />
                </button>
                {verses.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeVerse(idx)}
                    aria-label={`Delete verse ${idx + 1}`}
                    className="p-1.5 rounded-lg text-muted-foreground hover:text-danger hover:bg-danger-soft focus-ring"
                  >
                    <Trash2 size={15} />
                  </button>
                )}
              </div>
            </div>

            <Textarea
              label="Lines (one per row)"
              rows={4}
              value={verse.lines.join('\n')}
              onChange={(e) => updateVerseLines(idx, e.target.value)}
            />

            <Input
              label="Part heading (optional, e.g. Akpa or Udiana)"
              value={verse.part ?? ''}
              onChange={(e) => updateVersePart(idx, e.target.value)}
              placeholder="Leave blank unless multi-part hymn"
            />
          </div>
        ))}
      </section>
    </form>
  );
};
