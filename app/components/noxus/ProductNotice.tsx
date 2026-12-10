import { useEffect, useMemo, useState } from 'react';
import { Link } from '@salla.sa/twilight-theme-engine/common';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { useTheme } from '@salla.sa/twilight-theme-engine/hooks/useTheme';
import type { Product } from '@salla.sa/twilight-theme-engine/types';
import { fmt } from '../../lib/fmt';
import {
  deliveryLine,
  productKind,
  readRegions,
  regionStatus,
  regionTypes,
  settingUrl,
  type RegionKey,
} from '../../lib/noxus';
import { recallRegion } from './lastRegion';
import { RegionIcon } from './RegionIcon';

/**
 * What to know before buying, above the add-to-cart form. Two parts, each
 * shown only when it applies:
 *  - the account region, for products sold per region (Salla type in
 *    `nx_region_types`, or marked by the merchant), with a warning when the
 *    shopper picked another region earlier in the visit;
 *  - how the product is received, by its Salla type.
 * A product with neither (an accessory, say) gets no notice at all.
 */
export function ProductNotice({ product }: { product: Product }) {
  const { t } = useTranslation();
  const { settings } = useTheme();
  const regions = useMemo(() => readRegions(settings), [settings]);
  const types = useMemo(() => regionTypes(settings), [settings]);
  const status = useMemo(() => regionStatus(product as never, regions, types), [product, regions, types]);
  const kind = productKind((product as { type?: unknown }).type);
  const delivery = deliveryLine(kind, settings, t(`nx.delivery.${kind}`, ''));

  const [chosen, setChosen] = useState<RegionKey | null>(null);
  useEffect(() => setChosen(recallRegion()), []);

  if (status.state === 'off' && !delivery) return null;

  const howUrl = settingUrl(settings, 'nx_region_help_url');
  const returnsUrl = settingUrl(settings, 'nx_returns_url');
  const name = (k: RegionKey) => t(`nx.region.${k}.name`, k);
  const found = status.state === 'known' ? status.regions : [];
  const single = found.length === 1 ? found[0] : null;
  const differs = Boolean(chosen && found.length > 0 && !found.includes(chosen) && !found.includes('global'));
  const regional = status.state !== 'off';

  let statement = '';
  if (status.state === 'missing') statement = t('nx.notice.unknown', '');
  else if (single === 'global') statement = t('nx.notice.region_global', '');
  else if (found.length) statement = fmt(t('nx.notice.region', '{region}'), { region: found.map(name).join('، ') });

  return (
    <aside
      className={`nx-notice${status.state === 'missing' ? ' nx-notice--unknown' : ''}${differs ? ' nx-notice--warn' : ''}${regional ? '' : ' nx-notice--plain'}`}
      aria-labelledby="nx-notice-title"
      data-kind={kind}
    >
      <div className="nx-notice__head">
        {regional ? (
          single ? (
            <RegionIcon region={single} className="nx-notice__flag" />
          ) : (
            <svg className="nx-notice__flag" viewBox="0 0 20 20" aria-hidden="true">
              <circle cx="10" cy="10" r="8.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
              <path d="M10 5.5v6M10 13.6v.9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          )
        ) : (
          <svg className="nx-notice__flag" viewBox="0 0 20 20" aria-hidden="true">
            <path
              d="M10 2.75v9.5m0 0-3.5-3.5M10 12.25l3.5-3.5M3.75 13.5v2.25c0 .83.67 1.5 1.5 1.5h9.5c.83 0 1.5-.67 1.5-1.5V13.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        )}
        <h2 className="nx-notice__title" id="nx-notice-title">
          {regional
            ? t('nx.notice.title', 'Before you buy: check your account region')
            : t('nx.notice.delivery_title', 'How you receive it')}
        </h2>
      </div>
      {regional && <p className="nx-notice__statement">{statement}</p>}
      {differs && chosen && (
        <p className="nx-notice__differs" role="note">
          {fmt(t('nx.notice.chosen_differs', ''), { chosen: name(chosen), region: found.map(name).join('، ') })}
        </p>
      )}
      {regional && <p className="nx-notice__rule">{t('nx.notice.mismatch', '')}</p>}
      {delivery && (
        <p className="nx-notice__delivery">
          {regional && <strong>{t('nx.notice.delivery_title', 'How you receive it')}: </strong>}
          {delivery}
        </p>
      )}
      {regional && (howUrl || returnsUrl) && (
        <p className="nx-notice__links">
          {howUrl && <Link to={howUrl}>{t('nx.notice.how_to_check', 'How do I find my account region?')}</Link>}
          {returnsUrl && <Link to={returnsUrl}>{t('nx.notice.returns', 'Returns policy')}</Link>}
        </p>
      )}
    </aside>
  );
}
