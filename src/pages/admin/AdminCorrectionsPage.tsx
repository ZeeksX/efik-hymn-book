import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, X, FileEdit, Pencil } from 'lucide-react';
import { AdminPageHeader } from '../../components/admin/AdminPageHeader';
import { DataTable } from '../../components/admin/DataTable';
import type { Column } from '../../components/admin/DataTable';
import { Drawer, Button, StatusBadge, EmptyState, useToast } from '../../components/ui';
import {
  correctionService,
  type CorrectionStatus,
  type SubmittedCorrection,
} from '../../services/correctionService';
import { formatHymnNumber } from '../../utils/formatters';

const FILTERS: { id: CorrectionStatus | 'all'; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'pending', label: 'Pending' },
  { id: 'reviewing', label: 'Reviewing' },
  { id: 'accepted', label: 'Accepted' },
  { id: 'rejected', label: 'Rejected' },
];

export const AdminCorrectionsPage: React.FC = () => {
  const { toast } = useToast();
  const [filter, setFilter] = useState<CorrectionStatus | 'all'>('all');
  const [corrections, setCorrections] = useState<SubmittedCorrection[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<SubmittedCorrection | null>(null);

  useEffect(() => {
    let cancelled = false;
    correctionService
      .listAll()
      .then((list) => {
        if (!cancelled) {
          setCorrections(list);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const filtered = useMemo(
    () =>
      filter === 'all'
        ? corrections
        : corrections.filter((c) => c.status === filter),
    [corrections, filter]
  );

  const handleStatusChange = async (
    id: string,
    status: CorrectionStatus,
    message: string
  ) => {
    const updated = await correctionService.updateStatus(id, status);
    setCorrections(updated);
    setSelected((prev) => (prev && prev.id === id ? { ...prev, status } : prev));
    toast(message, status === 'accepted' ? 'success' : 'info');
  };

  const columns: Column<SubmittedCorrection>[] = [
    {
      key: 'hymn',
      header: 'Hymn',
      render: (c) => (
        <div className="min-w-0">
          <p className="font-mono text-xs font-bold text-accent tabular-nums">
            {c.hymnNumber ? `Hymn ${formatHymnNumber(c.hymnNumber)}` : 'General'}
          </p>
          <p className="font-serif text-sm font-semibold text-foreground truncate">
            {c.hymnTitle || c.message}
          </p>
        </div>
      ),
    },
    {
      key: 'type',
      header: 'Type',
      hideOnMobile: true,
      render: (c) => <span className="text-xs text-muted-foreground capitalize">{c.type}</span>,
    },
    {
      key: 'submittedBy',
      header: 'Submitted By',
      hideOnMobile: true,
      render: (c) => <span className="text-sm text-foreground">{c.submittedBy}</span>,
    },
    {
      key: 'submittedAt',
      header: 'Date',
      hideOnMobile: true,
      render: (c) => (
        <span className="text-xs text-subtle-foreground">
          {new Date(c.submittedAt).toLocaleDateString(undefined, {
            month: 'short',
            day: 'numeric',
          })}
        </span>
      ),
    },
    { key: 'status', header: 'Status', render: (c) => <StatusBadge status={c.status} /> },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (c) => (
        <Button variant="ghost" size="sm" onClick={() => setSelected(c)}>
          Review
        </Button>
      ),
    },
  ];

  return (
    <>
      <AdminPageHeader
        title="Submitted Corrections"
        description="Review hymn corrections submitted by worshippers."
      />

      <div
        className="flex items-center gap-2 flex-wrap mb-4"
        role="group"
        aria-label="Filter by status"
      >
        {FILTERS.map((f) => {
          const count =
            f.id === 'all'
              ? corrections.length
              : corrections.filter((c) => c.status === f.id).length;
          const isActive = filter === f.id;
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              aria-pressed={isActive}
              className={`min-h-9 px-3.5 rounded-full text-xs font-semibold border transition-colors focus-ring ${
                isActive
                  ? 'bg-primary text-primary-foreground border-primary'
                  : 'bg-surface text-muted-foreground border-border hover:text-foreground hover:border-border-strong'
              }`}
            >
              {f.label} <span className="opacity-70 tabular-nums">({count})</span>
            </button>
          );
        })}
      </div>

      {!loading && (
        <DataTable
          columns={columns}
          rows={filtered}
          rowKey={(c) => c.id}
          onRowClick={setSelected}
          emptyState={
            <EmptyState
              icon={FileEdit}
              title="No corrections yet"
              description={
                filter === 'all'
                  ? 'Corrections submitted by worshippers from any hymn page or the About page will appear here.'
                  : `No ${filter} corrections.`
              }
              compact
            />
          }
        />
      )}

      <Drawer
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={
          selected?.hymnNumber
            ? `Correction · Hymn ${formatHymnNumber(selected.hymnNumber)}`
            : 'Correction Details'
        }
        footer={
          selected && (
            <div className="flex flex-wrap items-center gap-2">
              {selected.hymnNumber && (
                <Link
                  to={`/admin/hymns/${selected.hymnNumber}`}
                  className="inline-flex items-center gap-1.5 min-h-9 px-3 rounded-lg bg-surface-secondary text-foreground text-xs font-semibold hover:bg-border transition-colors focus-ring mr-auto"
                >
                  <Pencil size={13} aria-hidden />
                  Edit Hymn
                </Link>
              )}
              <Button
                variant="secondary"
                size="sm"
                onClick={() =>
                  handleStatusChange(selected.id, 'rejected', 'Correction marked rejected')
                }
              >
                <X size={14} aria-hidden />
                Reject
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() =>
                  handleStatusChange(selected.id, 'accepted', 'Correction accepted')
                }
              >
                <Check size={14} aria-hidden />
                Accept
              </Button>
            </div>
          )
        }
      >
        {selected && (
          <div className="space-y-4 w-80 sm:w-96 max-w-full">
            <div className="flex items-center justify-between gap-2">
              <StatusBadge status={selected.status} />
              <span className="text-xs text-subtle-foreground capitalize">
                {selected.type}
              </span>
            </div>

            {selected.hymnTitle && (
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-subtle-foreground">
                  Hymn
                </p>
                <p className="mt-1 font-serif text-base font-bold text-foreground">
                  {selected.hymnTitle}
                </p>
              </div>
            )}

            {selected.currentText && (
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-subtle-foreground">
                  Current text
                </p>
                <p className="mt-1 p-3 rounded-lg bg-danger-soft text-danger text-sm">
                  {selected.currentText}
                </p>
              </div>
            )}

            {selected.suggestedText && (
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-subtle-foreground">
                  Suggested fix
                </p>
                <p className="mt-1 p-3 rounded-lg bg-success-soft text-success text-sm">
                  {selected.suggestedText}
                </p>
              </div>
            )}

            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-subtle-foreground">
                Note
              </p>
              <p className="mt-1 text-sm text-foreground leading-relaxed whitespace-pre-wrap">
                {selected.message}
              </p>
            </div>

            <div className="pt-3 border-t border-border text-xs text-muted-foreground">
              Submitted by <strong className="text-foreground">{selected.submittedBy}</strong>{' '}
              on {new Date(selected.submittedAt).toLocaleString()}
            </div>
          </div>
        )}
      </Drawer>
    </>
  );
};
