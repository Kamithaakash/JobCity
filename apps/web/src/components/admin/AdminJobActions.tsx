'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

interface AdminJobActionsProps {
  jobId: string;
  mode: 'pending' | 'published';
}

export function AdminJobActions({ jobId, mode }: AdminJobActionsProps) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function run(action: 'publish' | 'reject' | 'expire') {
    setBusy(action);
    setError(null);
    try {
      const res = await fetch(`/api/v1/admin/jobs/${jobId}/${action}`, { method: 'POST' });
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as { error?: { message?: string } } | null;
        throw new Error(body?.error?.message ?? `Failed (${res.status})`);
      }
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Action failed');
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex items-center gap-2">
        {mode === 'pending' ? (
          <>
            <button
              type="button"
              disabled={busy !== null}
              onClick={() => run('publish')}
              className="rounded-md bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
            >
              {busy === 'publish' ? 'Publishing…' : 'Approve & Publish'}
            </button>
            <button
              type="button"
              disabled={busy !== null}
              onClick={() => run('reject')}
              className="rounded-md bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-100 disabled:opacity-50"
            >
              {busy === 'reject' ? 'Rejecting…' : 'Reject'}
            </button>
          </>
        ) : (
          <button
            type="button"
            disabled={busy !== null}
            onClick={() => run('expire')}
            className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            {busy === 'expire' ? 'Expiring…' : 'Mark Expired'}
          </button>
        )}
      </div>
      {error ? <span className="text-[11px] text-red-600">{error}</span> : null}
    </div>
  );
}
