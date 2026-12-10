import { useQuery } from '@tanstack/react-query';
import { product } from '@salla.sa/twilight-theme-engine/api/product';
import { Link } from '@salla.sa/twilight-theme-engine/common';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { ProductCard } from '../product';
import { fmt } from '../../lib/fmt';
import type { RegionKey } from '../../lib/noxus';
import type { ResolvedRegion } from './useRegionCategories';
import { RegionIcon } from './RegionIcon';

const PER_PAGE = 8;

export interface RegionResultsProps {
  id: string;
  region: ResolvedRegion;
  onClear: () => void;
}

/**
 * Products of the chosen region's category, straight from the store API (no
 * client-side guessing). States: loading, error with retry, empty, results.
 * The heading and the count sit in a polite live region so a screen-reader
 * user hears what the filter did.
 */
export function RegionResults({ id, region, onClear }: RegionResultsProps) {
  const { t } = useTranslation();
  const sourceValue = region.numericId ?? region.categoryId;
  const query = useQuery({
    ...product.queries.list({
      source: 'categories',
      sourceValue: sourceValue as number,
      perPage: PER_PAGE,
    }),
    enabled: sourceValue !== null,
  });

  const items = query.data?.items ?? [];
  const hasMore = Boolean(query.data?.next);
  const key: RegionKey = region.key;
  const allUrl = region.category?.url;

  let status: string;
  if (query.isLoading) status = t('nx.region.loading', 'Loading region products');
  else if (query.isError) status = t('nx.region.error', 'Region products could not load.');
  else if (!items.length) status = t('nx.region.empty', 'No cards are available for this region right now.');
  else
    status = fmt(
      hasMore
        ? t('nx.region.results_count_more', 'First {count} products, more on the region page')
        : t('nx.region.results_count', '{count} products shown'),
      { count: items.length }
    );

  return (
    <section id={id} className="nx-results container" aria-labelledby={`${id}-title`}>
      <div className="nx-results__head">
        <div className="nx-results__title-wrap" aria-live="polite">
          <h2 className="nx-results__title" id={`${id}-title`}>
            <RegionIcon region={key} className="nx-results__flag" />
            {t(`nx.region.${key}.title`, '')}
          </h2>
          <p className="nx-results__status">{status}</p>
        </div>
        <div className="nx-results__actions">
          {allUrl && items.length > 0 && (
            <Link to={allUrl} className="nx-btn nx-btn--ghost">
              {t('nx.region.view_all', 'All products for this region')}
            </Link>
          )}
          <button type="button" className="nx-btn nx-btn--quiet" onClick={onClear}>
            {t('nx.region.clear', 'Clear region')}
          </button>
        </div>
      </div>

      {query.isLoading && (
        <div className="nx-results__grid" aria-hidden="true">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="nx-skeleton-card" />
          ))}
        </div>
      )}

      {query.isError && (
        <div className="nx-empty">
          <button type="button" className="nx-btn nx-btn--primary" onClick={() => query.refetch()}>
            {t('nx.region.retry', 'Try again')}
          </button>
        </div>
      )}

      {!query.isLoading && !query.isError && items.length === 0 && (
        <div className="nx-empty">
          <p>{t('nx.region.empty_hint', 'Try another region or browse every product.')}</p>
          <button type="button" className="nx-btn nx-btn--ghost" onClick={onClear}>
            {t('nx.region.all', 'All regions')}
          </button>
        </div>
      )}

      {items.length > 0 && (
        <div className="nx-results__grid">
          {items.map((p, index) => (
            <ProductCard key={p.id} product={p} index={index} nxRegion={key} />
          ))}
        </div>
      )}
    </section>
  );
}
