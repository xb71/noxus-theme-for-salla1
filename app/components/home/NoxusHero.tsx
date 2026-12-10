import { lazy, memo, Suspense, useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { category } from '@salla.sa/twilight-theme-engine/api/category';
import { product } from '@salla.sa/twilight-theme-engine/api/product';
import { getCdnImageUrl } from '@salla.sa/twilight-theme-engine/utils/cdn-image';
import { Link } from '@salla.sa/twilight-theme-engine/common';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { useTheme } from '@salla.sa/twilight-theme-engine/hooks/useTheme';
import { readCampaign, setting } from '../../lib/noxus';
import { sectionCategories } from '../../lib/homeContent';
import { useHydrated } from '../../hooks/useHydrated';
import { HeroPicture } from '../noxus/HeroPicture';
import { LineLinks, type LineItem } from '../noxus/LineLinks';

// Loaded only in the winter campaign, once the page has loaded and is idle.
const Snowfall = lazy(() => import('../noxus/Snowfall').then((m) => ({ default: m.Snowfall })));

export interface NoxusHeroProps {
  data: {
    title?: string;
    subtitle?: string;
    cta_text?: string;
    cta_url?: string;
    secondary_text?: string;
    secondary_url?: string;
    /** Merchant photo that replaces the bundled mountain (their own licensed image). */
    image?: string | null;
    image_alt?: string;
    /** The store's product lines, along the foot of the hero. */
    lines?: LineItem[];
    position?: number;
    [key: string]: unknown;
  };
}

function text(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? value.trim() : undefined;
}

/** Most store sections the hero offers as quick links. */
const QUICK_LINKS_MAX = 6;

/**
 * True once the page has loaded and the browser is idle: the snow starts
 * then, so it never competes with the first paint or hydration on a slow
 * phone. On a fast device that is well under a second after load.
 */
function useLoadedAndIdle() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let cancelled = false;
    let idle: number | undefined;
    let timer: number | undefined;
    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    const go = () => {
      if (!cancelled) setReady(true);
    };
    const schedule = () => {
      if (win.requestIdleCallback) idle = win.requestIdleCallback(go, { timeout: 2500 });
      else timer = window.setTimeout(go, 500);
    };
    if (document.readyState === 'complete') schedule();
    else window.addEventListener('load', schedule, { once: true });
    return () => {
      cancelled = true;
      window.removeEventListener('load', schedule);
      if (idle !== undefined) win.cancelIdleCallback?.(idle);
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, []);
  return ready;
}

/**
 * The store's sections as quick links under the hero's buttons. Drawn only
 * once the page is interactive: the server and the browser can hold different
 * cached sections, and the row's space is kept, so waiting moves nothing.
 */
function useQuickLinks(enabled: boolean) {
  const hydrated = useHydrated();
  const { data } = useQuery({ ...category.queries.list(), enabled });
  return enabled && hydrated ? sectionCategories(data).slice(0, QUICK_LINKS_MAX) : [];
}

/** Most products the hero shows off beside its words. */
const SHOWCASE_MAX = 3;

/**
 * The store's newest products, as cards leaning beside the hero's words: the
 * first screen shows what the store sells, not only what it is called. Only
 * products with a picture; nothing while they load or when there are none.
 * Positioned over the photograph, so their arrival moves nothing.
 */
function HeroShowcase() {
  // Client-only, like the quick links: it sits over the photograph, so its
  // arrival after hydration moves nothing.
  const hydrated = useHydrated();
  const { data } = useQuery(product.queries.list({ source: 'latest', perPage: SHOWCASE_MAX }));
  if (!hydrated) return null;
  const items = (data?.items ?? [])
    .filter((p) => typeof p.image?.url === 'string' && p.image.url)
    .slice(0, SHOWCASE_MAX);
  if (!items.length) return null;
  return (
    // The same products are in the list under the hero, with their names,
    // prices and links for every reader: these are pictures only.
    <div className={`nx-hero__showcase nx-hero__showcase--${items.length}`} aria-hidden="true">
      {items.map((item, index) => (
        <span key={item.id} className="nx-showcase-card" data-index={index}>
          <img
            src={getCdnImageUrl(item.image.url, { width: 480 }) ?? item.image.url}
            alt=""
            width="480"
            height="360"
            decoding="async"
          />
        </span>
      ))}
    </div>
  );
}

const LOCK_ICON = (
  <path d="M7 10V7a5 5 0 0 1 10 0v3M6 10h12a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-8a1 1 0 0 1 1-1z" />
);
const DIGITAL_ICON = <path d="M12 4v11m0 0-4-4m4 4 4-4M5 16v3a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-3" />;

/**
 * NOXUS home hero: a full-bleed photograph that runs behind the header, the
 * store's line and its calls to action, quick links to the store's sections
 * and two facts every order can rely on, so the first screen already works as
 * a shop front. The next section shows at the foot of the first screen.
 *
 * Winter snow runs while the merchant's campaign is winter (`nx_campaign`,
 * the theme's default) and the snow setting is on; visitors get no control.
 * It never runs for a visitor whose device asks for reduced motion.
 */
export const NoxusHero = memo(function NoxusHero({ data }: NoxusHeroProps) {
  const { t } = useTranslation();
  const { settings } = useTheme();
  const snowReady = useLoadedAndIdle();

  const winter = readCampaign(settings) === 'winter';
  const snow = winter && setting(settings, 'nx_snow_default') !== false;

  const title = text(data.title) ?? t('nx.hero.title', 'Your world, your rules.');
  const subtitle = text(data.subtitle) ?? t('nx.hero.subtitle', '');
  const ctaText = text(data.cta_text) ?? t('nx.hero.cta', 'Shop all products');
  const ctaUrl = text(data.cta_url) ?? '/products';
  const secondaryUrl = text(data.secondary_url);
  const secondaryText = text(data.secondary_text);
  const lines = data.lines ?? [];
  // A hero block with its own lines shows them along its foot; otherwise the
  // store's sections become quick links under the buttons.
  const quickLinks = useQuickLinks(lines.length === 0);

  return (
    <div className={`nx-hero${winter ? ' nx-hero--winter' : ''}${lines.length ? ' nx-hero--with-lines' : ''}`}>
      <HeroPicture src={text(data.image)} alt={text(data.image_alt) ?? ''} />
      <div className="nx-hero__scrim" aria-hidden="true" />
      {snow && snowReady && (
        <Suspense fallback={null}>
          <Snowfall running />
        </Suspense>
      )}

      <HeroShowcase />

      <div className="nx-hero__inner container">
        <div className="nx-hero__copy">
          {/* The header carries the page's <h1> (the store name), so the line is an h2. */}
          <h2 className="nx-hero__title">{title}</h2>
          {subtitle && <p className="nx-hero__subtitle">{subtitle}</p>}
          <div className="nx-hero__actions">
            <Link to={ctaUrl} className="nx-btn nx-btn--primary nx-btn--lg">
              {ctaText}
            </Link>
            {secondaryUrl && secondaryText && (
              <Link to={secondaryUrl} className="nx-btn nx-btn--ghost nx-btn--lg">
                {secondaryText}
              </Link>
            )}
          </div>

          {lines.length === 0 && (
            // Space kept while the sections load, so nothing moves when they arrive.
            <nav className="nx-hero__quick" aria-label={t('nx.hero.quick', 'Quick links')}>
              {quickLinks.length > 0 && (
                <ul className="nx-hero__quick-list">
                  {quickLinks.map((c) => (
                    <li key={String(c.id)}>
                      <Link to={c.url} className="nx-hero__quick-link">
                        {c.name.trim()}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </nav>
          )}

          <ul className="nx-hero__trust">
            <li>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                {LOCK_ICON}
              </svg>
              {t('nx.trust.payment', 'Pay on Salla’s secure page')}
            </li>
            <li>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                {DIGITAL_ICON}
              </svg>
              {t('nx.trust.digital', 'Digital products, no shipping')}
            </li>
          </ul>
        </div>
      </div>

      {lines.length > 0 && (
        <div className="nx-hero__lines">
          <div className="container">
            <LineLinks
              items={lines}
              variant="bar"
              label={t('nx.lines.label', 'Product lines')}
            />
          </div>
        </div>
      )}
    </div>
  );
});
