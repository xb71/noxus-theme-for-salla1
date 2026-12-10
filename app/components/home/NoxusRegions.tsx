import { lazy, memo, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { useTheme } from '@salla.sa/twilight-theme-engine/hooks/useTheme';
import { useRouter } from '@tanstack/react-router';
import { useRouteLocation } from '../../hooks/useRouteLocation';
import { browsableRegions, isRegionKey, type RegionKey } from '../../lib/noxus';
import { RegionPicker } from '../noxus/RegionPicker';
import { useRegionCategories } from '../noxus/useRegionCategories';
import { rememberRegion } from '../noxus/lastRegion';

// The product list loads only once a region is picked.
const RegionResults = lazy(() => import('../noxus/RegionResults').then((m) => ({ default: m.RegionResults })));

export interface NoxusRegionsProps {
  data: {
    title?: string;
    subtitle?: string;
    position?: number;
    [key: string]: unknown;
  };
}

const RESULTS_ID = 'nx-region-results';

function text(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? value.trim() : undefined;
}

/**
 * Cards and codes by account region. Only products sold per region need this
 * choice, so it is its own block, not part of the hero. The region lives in
 * the URL (`?region=sa`): reload, Back and a shared link all keep it, and the
 * region's products list right under the picker.
 */
export const NoxusRegions = memo(function NoxusRegions({ data }: NoxusRegionsProps) {
  const { t } = useTranslation();
  const { settings } = useTheme();
  const location = useRouteLocation();
  const router = useRouter();

  const regions = useMemo(() => browsableRegions(settings), [settings]);
  const { resolved } = useRegionCategories(regions);

  const raw = location.param('region');
  const region: RegionKey | null = isRegionKey(raw) && regions.some((r) => r.key === raw) ? raw : null;

  // The pick shows at once; the URL (and the results) follow right after that
  // paint, so the click answers within one frame even on a slow phone.
  const [pending, setPending] = useState<{ value: RegionKey | null } | null>(null);
  useEffect(() => {
    if (pending && pending.value === region) setPending(null);
  }, [pending, region]);
  const shown = pending ? pending.value : region;

  const setRegion = useCallback(
    (next: RegionKey | null) => {
      setPending({ value: next });
      rememberRegion(next);
      const params = new URLSearchParams(location.searchStr);
      if (next) params.set('region', next);
      else params.delete('region');
      const qs = params.toString();
      // Picking the first region adds a history entry (Back clears it);
      // switching between regions replaces it.
      // The block sits below the hero, so the page keeps its scroll position.
      const href = `${location.pathname}${qs ? `?${qs}` : ''}`;
      const replace = region !== null && next !== null;
      requestAnimationFrame(() =>
        setTimeout(() => void router.navigate({ href, replace, resetScroll: false }), 0)
      );
    },
    [location.pathname, location.searchStr, router, region]
  );

  // A shared or reloaded ?region= link counts as the shopper's pick too.
  useEffect(() => {
    if (region) rememberRegion(region);
  }, [region]);

  if (!regions.length) {
    return import.meta.env.DEV ? (
      <div className="container">
        <p className="nx-dev-note" role="note">
          {t('nx.region.not_configured', 'Regions are not configured.')}
        </p>
      </div>
    ) : null;
  }

  const activeRegion = region ? resolved.get(region) : undefined;
  const headingId = `nx-regions-${data.position ?? 0}`;

  return (
    <section className="nx-regions" id="nx-regions" aria-labelledby={headingId}>
      <div className="container">
        <div className="nx-regions__head">
          <h2 className="nx-section-title" id={headingId}>
            {text(data.title) ?? t('nx.regions.title', 'Cards by account region')}
          </h2>
          <p className="nx-section-lead">
            {text(data.subtitle) ?? t('nx.region.help', 'Pick the region of the account you will redeem on.')}
          </p>
        </div>
        <RegionPicker
          regions={regions}
          value={shown}
          onChange={setRegion}
          controls={activeRegion ? RESULTS_ID : undefined}
          hideLegend
        />
      </div>
      {activeRegion && (
        <Suspense fallback={<div className="nx-results-placeholder" aria-hidden="true" />}>
          <RegionResults id={RESULTS_ID} region={activeRegion} onClear={() => setRegion(null)} />
        </Suspense>
      )}
    </section>
  );
});
