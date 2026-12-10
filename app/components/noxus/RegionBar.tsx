import { useMemo } from 'react';
import { Link } from '@salla.sa/twilight-theme-engine/common';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { useTheme } from '@salla.sa/twilight-theme-engine/hooks/useTheme';
import { useRouteLocation } from '../../hooks/useRouteLocation';
import { browsableRegions, sameCategory } from '../../lib/noxus';
import { useRegionCategories } from './useRegionCategories';
import { CheckIcon, RegionIcon } from './RegionIcon';

/** Category id in a listing URL: `/slug/c123`. */
function categoryIdFromPath(pathname: string): string | null {
  const m = /\/c(\d+)\/?$/.exec(pathname);
  return m ? m[1] : null;
}

/**
 * Region switcher above a region category's listing (`product:list.start`).
 * It shows only on the region categories themselves: a mods, software or
 * accessories listing has nothing to do with account regions. Each region is
 * a link to its category, so Back, reload and sharing all work, and the
 * current one carries aria-current="page".
 */
export function RegionBar() {
  const { t } = useTranslation();
  const { settings } = useTheme();
  const { pathname } = useRouteLocation();
  const regions = useMemo(() => browsableRegions(settings), [settings]);
  const { resolved } = useRegionCategories(regions);
  if (!regions.length) return null;

  const currentId = categoryIdFromPath(decodeURIComponent(pathname));
  const current = regions.find((r) => {
    const cat = resolved.get(r.key)?.category;
    return currentId && (sameCategory(currentId, cat as never) || r.categoryId === currentId);
  });

  if (!current) return null;
  const links = regions
    .map((r) => ({ key: r.key, url: resolved.get(r.key)?.category?.url }))
    .filter((l): l is { key: typeof l.key; url: string } => Boolean(l.url));
  if (!links.length) return null;

  return (
    <nav className="nx-regionbar" aria-label={t('nx.region.legend', 'Account region')}>
      <span className="nx-regionbar__label">
        {t('nx.region.browsing', 'Browsing:')}
      </span>
      <ul className="nx-regionbar__list">
        {links.map((l) => {
          const active = current?.key === l.key;
          return (
            <li key={l.key}>
              <Link
                to={l.url}
                className={`nx-chip${active ? ' is-current' : ''}`}
                aria-current={active ? 'page' : undefined}
              >
                <RegionIcon region={l.key} className="nx-chip__flag" />
                <span>{t(`nx.region.${l.key}`, l.key)}</span>
                {active && <CheckIcon className="nx-chip__check" />}
              </Link>
            </li>
          );
        })}
        <li>
          <Link to="/products" className="nx-chip nx-chip--plain">
            {t('nx.region.all_products', 'All products')}
          </Link>
        </li>
      </ul>
    </nav>
  );
}
