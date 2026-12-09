import React, { useMemo, useState } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import { Plus, Pencil, Eye, Search, Trash2 } from 'lucide-react';
import { AdminPageHeader } from '../../components/admin/AdminPageHeader';
import { DataTable } from '../../components/admin/DataTable';
import type { Column } from '../../components/admin/DataTable';
import {
  Badge,
  Button,
  ConfirmDialog,
  EmptyState,
  HymnListSkeleton,
  Pagination,
  useToast,
} from '../../components/ui';
import { deleteAdminHymn, useEfikHymns } from '../../features/hymns/efikHymnStore';
import { searchEfikHymns } from '../../features/hymns/hymnLogic';
import type { EfikHymn } from '../../types/hymn';
import { formatHymnNumber } from '../../utils/formatters';

const PAGE_SIZE = 20;

export const AdminHymnsPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { hymns, searchIndex, loading } = useEfikHymns();
  const [confirmDelete, setConfirmDelete] = useState<EfikHymn | null>(null);

  const query = searchParams.get('q') ?? '';
  const page = Math.max(1, parseInt(searchParams.get('page') ?? '1', 10) || 1);

  const setParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (!value) next.delete(key);
    else next.set(key, value);
    if (key !== 'page') next.delete('page');
    setSearchParams(next, { replace: true });
  };

  const filtered = useMemo(() => {
    if (!query.trim()) return hymns;
    return searchEfikHymns(searchIndex, query).map((m) => m.hymn);
  }, [hymns, searchIndex, query]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const rows = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const handleDelete = async (hymn: EfikHymn) => {
    const { syncedToBackend } = await deleteAdminHymn(hymn.number);
    toast(
      syncedToBackend
        ? `Hymn ${hymn.number} deleted`
        : `Hymn ${hymn.number} removed locally`,
      'info'
    );
    setConfirmDelete(null);
  };

  const columns: Column<EfikHymn>[] = [
    {
      key: 'number',
      header: '#',
      render: (h) => (
        <span className="font-mono text-xs font-bold text-accent tabular-nums">
          {formatHymnNumber(h.number)}
        </span>
      ),
    },
    {
      key: 'title',
      header: 'Title',
      render: (h) => (
        <div className="min-w-0 flex items-center gap-2">
          <p className="font-serif font-semibold text-foreground truncate">{h.title}</p>
          {h.hasChorus && <Badge tone="primary">Chorus</Badge>}
        </div>
      ),
    },
    {
      key: 'verses',
      header: 'Verses',
      hideOnMobile: true,
      render: (h) => (
        <span className="text-xs text-muted-foreground tabular-nums">
          {h.verses.filter((v) => v.type === 'verse').length}
        </span>
      ),
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (h) => (
        <div className="inline-flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
          <Link
            to={`/hymns/${h.number}`}
            aria-label={`View Hymn ${h.number}`}
            className="min-h-9 min-w-9 inline-flex items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-surface-secondary focus-ring"
          >
            <Eye size={15} />
          </Link>
          <Link
            to={`/admin/hymns/${h.number}`}
            aria-label={`Edit Hymn ${h.number}`}
            className="min-h-9 min-w-9 inline-flex items-center justify-center rounded-lg text-primary hover:bg-primary-soft focus-ring"
          >
            <Pencil size={15} />
          </Link>
          <button
            type="button"
            onClick={() => setConfirmDelete(h)}
            aria-label={`Delete Hymn ${h.number}`}
            className="min-h-9 min-w-9 inline-flex items-center justify-center rounded-lg text-muted-foreground hover:text-danger hover:bg-danger-soft focus-ring"
          >
            <Trash2 size={15} />
          </button>
        </div>
      ),
    },
  ];

  return (
    <>
      <AdminPageHeader
        title="Hymns"
        description={`${hymns.length} Efik hymns in the hymn book.`}
        actions={
          <Link
            to="/admin/hymns/new"
            className="inline-flex items-center gap-1.5 min-h-11 px-4 rounded-xl bg-primary text-primary-foreground hover:bg-primary-hover text-sm font-semibold transition-colors focus-ring"
          >
            <Plus size={16} aria-hidden />
            Add Hymn
          </Link>
        }
      />

      <div className="mb-4 relative max-w-md">
        <Search
          size={16}
          className="absolute left-3.5 top-1/2 -translate-y-1/2 text-subtle-foreground pointer-events-none"
          aria-hidden
        />
        <input
          type="search"
          value={query}
          onChange={(e) => setParam('q', e.target.value)}
          placeholder="Search number, title, or lyrics…"
          aria-label="Search hymns"
          className="w-full h-11 pl-10 pr-4 rounded-xl border border-border bg-surface text-sm text-foreground placeholder:text-subtle-foreground focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
        />
      </div>

      {loading ? (
        <HymnListSkeleton count={10} />
      ) : (
        <>
          <DataTable
            columns={columns}
            rows={rows}
            rowKey={(h) => String(h.number)}
            onRowClick={(h) => navigate(`/admin/hymns/${h.number}`)}
            emptyState={
              <EmptyState
                icon={Search}
                title="No hymns match"
                description="Try a different hymn number or Efik word."
                actionLabel="Clear search"
                onAction={() => setParam('q', '')}
                compact
              />
            }
          />

          <div className="flex items-center justify-between gap-3 mt-4">
            <Pagination
              page={currentPage}
              totalPages={totalPages}
              onChange={(p) => setParam('page', String(p))}
            />
            <span className="text-xs text-muted-foreground tabular-nums">
              Page {currentPage} of {totalPages}
            </span>
          </div>
        </>
      )}

      <ConfirmDialog
        open={Boolean(confirmDelete)}
        onClose={() => setConfirmDelete(null)}
        onConfirm={() => confirmDelete && handleDelete(confirmDelete)}
        title={`Delete Hymn ${confirmDelete?.number}?`}
        message={`This will remove "${confirmDelete?.title}" from the hymn book.`}
        confirmLabel="Delete Hymn"
        destructive
      />
    </>
  );
};
