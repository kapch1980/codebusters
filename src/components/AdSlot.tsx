import { useEffect, useRef } from 'react';
import { ADS } from '../config';

declare global {
  interface Window { adsbygoogle?: unknown[] & { requestNonPersonalizedAds?: number } }
}

/** Renders nothing until ADS.enabled is turned on in config.ts. */
export function AdSlot({ slot = 'banner' }: { slot?: keyof typeof ADS.slots }) {
  const ref = useRef<HTMLModElement>(null);
  useEffect(() => {
    if (!ADS.enabled || !ref.current) return;
    try {
      window.adsbygoogle = window.adsbygoogle || ([] as unknown as Window['adsbygoogle']);
      window.adsbygoogle!.requestNonPersonalizedAds = 1; // kids' site: never personalized
      window.adsbygoogle!.push({});
    } catch { /* ad blockers etc. */ }
  }, []);
  if (!ADS.enabled) return ADS.showPlaceholders ? <div className="ad-ph no-print">Ad space</div> : null;
  return (
    <div className="ad no-print">
      <ins
        ref={ref}
        className="adsbygoogle"
        style={{ display: 'block' }}
        data-ad-client={ADS.client}
        data-ad-slot={ADS.slots[slot]}
        data-ad-format="auto"
        data-full-width-responsive="true"
        data-tag-for-child-directed-treatment="1"
      />
    </div>
  );
}
