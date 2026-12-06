'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { JOB_TYPES } from '@/domain/job';

export function CreateJobForm() {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitting(true);
    setMessage(null);

    const fd = new FormData(e.currentTarget);
    const val = (k: string) => {
      const s = String(fd.get(k) ?? '').trim();
      return s.length > 0 ? s : null;
    };

    try {
      const res = await fetch('/api/v1/admin/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: val('title'),
          companyName: val('companyName'),
          location: val('location'),
          district: val('district'),
          jobType: val('jobType'),
          deadline: val('deadline'),
          applicationUrl: val('applicationUrl'),
          sourceName: val('sourceName'),
          sourceUrl: val('sourceUrl'),
          description: val('description'),
          publishNow: fd.get('publishNow') === 'on',
        }),
      });
      const body = (await res.json().catch(() => null)) as {
        data?: { slug?: string; status?: string };
        error?: { message?: string };
      } | null;

      if (!res.ok) {
        throw new Error(body?.error?.message ?? `Request failed (${res.status})`);
      }

      e.currentTarget.reset();
      setMessage({
        type: 'ok',
        text: `Saved as ${body?.data?.status ?? 'PENDING'} (/jobs/${body?.data?.slug ?? ''})`,
      });
      router.refresh();
    } catch (err) {
      setMessage({ type: 'err', text: err instanceof Error ? err.message : 'Failed to save job' });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="mt-4 grid gap-4 sm:grid-cols-2">
      <div>
        <label htmlFor="cj-title" className="block text-xs font-medium text-slate-700">
          Job Title *
        </label>
        <input
          id="cj-title"
          name="title"
          required
          minLength={3}
          placeholder="e.g. Software Engineer"
          className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
        />
      </div>

      <div>
        <label htmlFor="cj-company" className="block text-xs font-medium text-slate-700">
          Employer / Company
        </label>
        <input
          id="cj-company"
          name="companyName"
          placeholder="Leave blank if not provided"
          className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
        />
      </div>

      <div>
        <label htmlFor="cj-district" className="block text-xs font-medium text-slate-700">
          District
        </label>
        <input
          id="cj-district"
          name="district"
          placeholder="e.g. Colombo, Kandy, Galle"
          className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
        />
      </div>

      <div>
        <label htmlFor="cj-location" className="block text-xs font-medium text-slate-700">
          Location
        </label>
        <input
          id="cj-location"
          name="location"
          placeholder="e.g. Colombo 03"
          className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
        />
      </div>

      <div>
        <label htmlFor="cj-type" className="block text-xs font-medium text-slate-700">
          Job Type
        </label>
        <select
          id="cj-type"
          name="jobType"
          className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
        >
          <option value="">Not specified</option>
          {JOB_TYPES.map((t) => (
            <option key={t} value={t}>
              {t.replace('_', ' ')}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="cj-deadline" className="block text-xs font-medium text-slate-700">
          Deadline (YYYY-MM-DD)
        </label>
        <input
          id="cj-deadline"
          name="deadline"
          type="date"
          className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
        />
      </div>

      <div>
        <label htmlFor="cj-source-name" className="block text-xs font-medium text-slate-700">
          Source Name *
        </label>
        <input
          id="cj-source-name"
          name="sourceName"
          required
          placeholder="e.g. Official Company Careers"
          className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
        />
      </div>

      <div>
        <label htmlFor="cj-source-url" className="block text-xs font-medium text-slate-700">
          Original Source URL *
        </label>
        <input
          id="cj-source-url"
          name="sourceUrl"
          type="url"
          required
          placeholder="https://..."
          className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
        />
      </div>

      <div className="sm:col-span-2">
        <label htmlFor="cj-apply-url" className="block text-xs font-medium text-slate-700">
          Employer Application URL
        </label>
        <input
          id="cj-apply-url"
          name="applicationUrl"
          type="url"
          placeholder="https://... (defaults to source URL if omitted)"
          className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
        />
      </div>

      <div className="sm:col-span-2">
        <label htmlFor="cj-desc" className="block text-xs font-medium text-slate-700">
          Reviewed Vacancy Summary *
        </label>
        <textarea
          id="cj-desc"
          name="description"
          required
          minLength={10}
          rows={4}
          placeholder="Faithful summary based strictly on the original announcement."
          className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 sm:col-span-2">
        <label className="flex items-center gap-2 text-xs text-slate-700">
          <input type="checkbox" name="publishNow" className="rounded border-slate-300" />
          Publish immediately (requires ADMIN role)
        </label>
        <button
          type="submit"
          disabled={submitting}
          className="rounded-md bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
        >
          {submitting ? 'Saving…' : 'Save Vacancy'}
        </button>
      </div>

      {message ? (
        <p
          className={`text-xs sm:col-span-2 ${message.type === 'ok' ? 'text-emerald-700' : 'text-red-600'}`}
        >
          {message.text}
        </p>
      ) : null}
    </form>
  );
}
