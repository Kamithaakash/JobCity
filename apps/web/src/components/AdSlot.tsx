'use client';

interface AdSlotProps {
  slotKey: 'home_mid' | 'list_sidebar' | 'list_inline' | 'job_bottom' | 'article_incontent';
  variant: 'banner' | 'sidebar' | 'in-article';
}

const SIZE_CLASSES: Record<AdSlotProps['variant'], string> = {
  banner: 'min-h-[96px] max-w-[728px]',
  sidebar: 'min-h-[250px] max-w-[300px]',
  'in-article': 'min-h-[120px] max-w-[640px]',
};

/**
 * AdSense-safe ad container (google-adsense skill).
 * - Fixed reserved height prevents CLS.
 * - Distinct dashed neutral styling + visible "Advertisement" label (never mimics buttons/cards).
 * - Renders placeholder in development or whenever NEXT_PUBLIC_ADSENSE_ENABLED !== 'true'.
 */
export function AdSlot({ slotKey, variant }: AdSlotProps) {
  const enabled =
    process.env.NODE_ENV === 'production' &&
    process.env.NEXT_PUBLIC_ADSENSE_ENABLED === 'true' &&
    Boolean(process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID) &&
    !process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID?.includes('XXXX');

  return (
    <div
      role="region"
      aria-label="Advertisement"
      data-ad-slot={slotKey}
      className={`mx-auto flex w-full flex-col items-center justify-center rounded-md border border-dashed border-slate-400 bg-slate-100 px-4 py-3 text-center ${SIZE_CLASSES[variant]}`}
    >
      <span className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
        Advertisement
      </span>
      {enabled ? (
        <ins
          className="adsbygoogle mt-1 block w-full"
          style={{ display: 'block' }}
          data-ad-client={process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID}
          data-ad-format="auto"
          data-full-width-responsive="true"
        />
      ) : (
        <span className="mt-1 text-xs text-slate-400">
          Reserved ad space ({slotKey.replace(/_/g, ' ')}) — inactive until AdSense approval
        </span>
      )}
    </div>
  );
}
