'use client';

import { useState } from 'react';
import { trackEvent } from '@/lib/analytics/track';

interface ShareButtonsProps {
  jobId: string;
  title: string;
  companyName: string | null;
  location: string | null;
  deadline: string | null;
  canonicalUrl: string;
}

export function ShareButtons({
  jobId,
  title,
  companyName,
  location,
  deadline,
  canonicalUrl,
}: ShareButtonsProps) {
  const [copied, setCopied] = useState(false);

  const lines = [
    companyName ? `${title} – ${companyName}` : title,
    [location, deadline ? `Apply by ${deadline}` : null].filter(Boolean).join(' | '),
    `Details & apply: ${canonicalUrl}?utm_source=whatsapp&utm_medium=social_share&utm_campaign=job_share`,
    'via JobCity.com.lk',
  ].filter(Boolean);

  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(lines.join('\n'))}`;
  const facebookUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(`${canonicalUrl}?utm_source=facebook&utm_medium=social_share&utm_campaign=job_share`)}`;
  const linkedinUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(`${canonicalUrl}?utm_source=linkedin&utm_medium=social_share&utm_campaign=job_share`)}`;

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(canonicalUrl);
      setCopied(true);
      trackEvent('share_job', { job_id: jobId, method: 'copy' });
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <a
        href={whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => trackEvent('share_job', { job_id: jobId, method: 'whatsapp' })}
        className="rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
      >
        WhatsApp
      </a>
      <a
        href={facebookUrl}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => trackEvent('share_job', { job_id: jobId, method: 'facebook' })}
        className="rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
      >
        Facebook
      </a>
      <a
        href={linkedinUrl}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => trackEvent('share_job', { job_id: jobId, method: 'linkedin' })}
        className="rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
      >
        LinkedIn
      </a>
      <button
        type="button"
        onClick={copyLink}
        className="rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
      >
        {copied ? 'Link Copied' : 'Copy Link'}
      </button>
    </div>
  );
}
