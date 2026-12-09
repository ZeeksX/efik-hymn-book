import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, FileEdit, CheckCircle2, Music } from 'lucide-react';
import { AdminPageHeader } from '../../components/admin/AdminPageHeader';
import { MetricCard } from '../../components/admin/MetricCard';
import { Badge } from '../../components/ui';
import { useEfikHymns } from '../../features/hymns/efikHymnStore';
import {
  correctionService,
  type SubmittedCorrection,
} from '../../services/correctionService';
import { formatHymnNumber } from '../../utils/formatters';

export const AdminDashboardPage: React.FC = () => {
  const { hymns } = useEfikHymns();
  const [corrections, setCorrections] = useState<SubmittedCorrection[]>([]);

  useEffect(() => {
    let cancelled = false;
    correctionService
      .listAll()
      .then((list) => {
        if (!cancelled) setCorrections(list);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const pendingCorrections = corrections.filter((c) => c.status === 'pending');
  const chorusCount = hymns.filter((h) => h.hasChorus).length;
  const partsCount = hymns.filter((h) => h.parts && h.parts.length > 0).length;

  return (
    <>
      <AdminPageHeader
        title="Admin Dashboard"
        description="Manage the 366 Efik hymns and review worshipper corrections."
        actions={
          <Link
            to="/admin/hymns/new"
            className="inline-flex items-center min-h-11 px-4 rounded-xl bg-primary text-primary-foreground hover:bg-primary-hover text-sm font-semibold transition-colors focus-ring"
          >
            Add Hymn
          </Link>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard label="Total Efik Hymns" value={hymns.length} icon={<BookOpen />} />
        <MetricCard label="With Chorus" value={chorusCount} icon={<Music />} />
        <MetricCard label="Multi-Part Hymns" value={partsCount} icon={<CheckCircle2 />} />
        <MetricCard
          label="Pending Corrections"
          value={pendingCorrections.length}
          icon={<FileEdit />}
          emphasis={pendingCorrections.length > 0}
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 mt-8">
        <section aria-labelledby="dash-corrections">
          <div className="flex items-center justify-between mb-3">
            <h2 id="dash-corrections" className="text-h3 font-serif text-foreground">
              Pending Corrections
            </h2>
            <Link
              to="/admin/corrections"
              className="text-xs font-semibold text-primary hover:underline focus-ring rounded-sm"
            >
              Review all
            </Link>
          </div>
          <div className="rounded-xl border border-border bg-surface divide-y divide-border">
            {pendingCorrections.length > 0 ? (
              pendingCorrections.slice(0, 5).map((c) => (
                <Link
                  key={c.id}
                  to="/admin/corrections"
                  className="block px-4 sm:px-5 py-3.5 hover:bg-surface-secondary/50 transition-colors"
                >
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm font-semibold text-foreground truncate">
                      {c.hymnNumber ? (
                        <span className="font-mono text-accent">
                          Hymn {formatHymnNumber(c.hymnNumber)}
                        </span>
                      ) : (
                        <span className="text-accent">General</span>
                      )}
                      {c.hymnTitle ? ` · ${c.hymnTitle}` : ''}
                    </p>
                    <Badge tone="warning" dot>
                      Pending
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground line-clamp-2">
                    {c.message}
                  </p>
                  <p className="mt-1 text-xs text-subtle-foreground">
                    {c.submittedBy} · {new Date(c.submittedAt).toLocaleDateString()}
                  </p>
                </Link>
              ))
            ) : (
              <div className="px-5 py-8 text-center">
                <CheckCircle2 size={22} className="mx-auto text-success mb-2" />
                <p className="text-sm text-muted-foreground">
                  No pending corrections right now.
                </p>
              </div>
            )}
          </div>
        </section>

        <section aria-labelledby="dash-quick-hymns">
          <div className="flex items-center justify-between mb-3">
            <h2 id="dash-quick-hymns" className="text-h3 font-serif text-foreground">
              Efik Hymn Book
            </h2>
            <Link
              to="/admin/hymns"
              className="text-xs font-semibold text-primary hover:underline focus-ring rounded-sm"
            >
              Manage all {hymns.length}
            </Link>
          </div>
          <div className="rounded-xl border border-border bg-surface divide-y divide-border">
            {hymns.slice(0, 6).map((h) => (
              <Link
                key={h.number}
                to={`/admin/hymns/${h.number}`}
                className="flex items-center justify-between gap-4 px-4 sm:px-5 py-3 hover:bg-surface-secondary/50 transition-colors focus-ring"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="font-mono text-xs font-bold text-accent tabular-nums shrink-0">
                    {formatHymnNumber(h.number)}
                  </span>
                  <span className="font-serif text-sm font-medium text-foreground truncate">
                    {h.title}
                  </span>
                </div>
                <span className="text-xs text-primary font-semibold shrink-0">Edit</span>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </>
  );
};
