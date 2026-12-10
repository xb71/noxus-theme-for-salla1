import { lazy, memo, Suspense, useCallback, useEffect, useState } from 'react';
import { Link } from '@salla.sa/twilight-theme-engine/common';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { useTheme } from '@salla.sa/twilight-theme-engine/hooks/useTheme';
import { readCampaign, setting } from '../../lib/noxus';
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

const SNOW_KEY = 'nx:snow';

function text(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? value.trim() : undefined;
}

/** The visitor's own snow choice survives reloads; it holds only "on" or "off". */
function useSnowPreference(defaultOn: boolean) {
  const [on, setOn] = useState(defaultOn);
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(SNOW_KEY);
      if (saved === 'on' || saved === 'off') setOn(saved === 'on');
    } catch {
      /* storage blocked: keep the default */
    }
  }, []);
  const toggle = useCallback(() => {
    setOn((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(SNOW_KEY, next ? 'on' : 'off');
      } catch {
        /* ignore */
      }
      return next;
    });
  }, []);
  return [on, toggle] as const;
}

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
 * NOXUS home hero: a full-bleed photograph that runs behind the header, the
 * store's line and its calls to action, and the product lines along the foot,
 * so the first screen already says NOXUS sells more than one thing.
 *
 * Winter snow runs while the merchant's campaign is winter (`nx_campaign`,
 * the theme's default) and each visitor can pause it; it never runs for a
 * visitor who asked their device for reduced motion.
 */
export const NoxusHero = memo(function NoxusHero({ data }: NoxusHeroProps) {
  const { t } = useTranslation();
  const { settings } = useTheme();
  const snowReady = useLoadedAndIdle();

  const winter = readCampaign(settings) === 'winter';
  const [snowOn, toggleSnow] = useSnowPreference(setting(settings, 'nx_snow_default') !== false);

  const title = text(data.title) ?? t('nx.hero.title', 'Your world, your rules.');
  const subtitle = text(data.subtitle) ?? t('nx.hero.subtitle', '');
  const ctaText = text(data.cta_text) ?? t('nx.hero.cta', 'Shop all products');
  const ctaUrl = text(data.cta_url) ?? '/products';
  const secondaryUrl = text(data.secondary_url);
  const secondaryText = text(data.secondary_text);
  const lines = data.lines ?? [];

  return (
    <div className={`nx-hero${winter ? ' nx-hero--winter' : ''}${lines.length ? ' nx-hero--with-lines' : ''}`}>
      <HeroPicture src={text(data.image)} alt={text(data.image_alt) ?? ''} />
      <div className="nx-hero__scrim" aria-hidden="true" />
      {winter && snowReady && (
        <Suspense fallback={null}>
          <Snowfall running={snowOn} />
        </Suspense>
      )}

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

      {winter && (
        <button type="button" className="nx-snow-toggle" onClick={toggleSnow}>
          <span className="nx-snow-toggle__icon" aria-hidden="true">
            {snowOn ? (
              <svg viewBox="0 0 16 16" width="14" height="14">
                <rect x="3" y="2" width="3.5" height="12" rx="1" fill="currentColor" />
                <rect x="9.5" y="2" width="3.5" height="12" rx="1" fill="currentColor" />
              </svg>
            ) : (
              <svg viewBox="0 0 16 16" width="14" height="14">
                <path d="M4 2.5v11l9.5-5.5z" fill="currentColor" />
              </svg>
            )}
          </span>
          {snowOn ? t('nx.snow.pause', 'Pause snow') : t('nx.snow.play', 'Play snow')}
        </button>
      )}
    </div>
  );
});
