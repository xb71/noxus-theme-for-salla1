import { useMatch } from '@tanstack/react-router';
import { useTheme } from '@salla.sa/twilight-theme-engine/hooks/useTheme';
import type { HomeLoaderData } from '@salla.sa/twilight-theme-engine/routes/home';
import { NoxusHero, type NoxusHeroProps } from '../home/NoxusHero';
import { HOME_ROUTE_ID } from '../../lib/routeIds';
import { isSwitchOff, setting, settingText } from '../../lib/noxus';

/** The home block that replaces this hero when the merchant adds it to the page. */
export const HERO_BLOCK_PATH = 'noxus-hero';

type Settings = Parameters<typeof setting>[0];

/** The hero's content from the theme settings (`nx_hero_*`); empty fields fall back to the theme's own copy. */
export function heroFromSettings(settings: Settings): NoxusHeroProps['data'] {
  return {
    title: settingText(settings, 'nx_hero_heading'),
    subtitle: settingText(settings, 'nx_hero_text'),
    cta_text: settingText(settings, 'nx_hero_cta_text'),
    cta_url: settingText(settings, 'nx_hero_cta_url'),
    secondary_text: settingText(settings, 'nx_hero_alt_text'),
    secondary_url: settingText(settings, 'nx_hero_alt_url'),
    image: settingText(settings, 'nx_hero_image') ?? null,
    image_alt: settingText(settings, 'nx_hero_image_alt'),
  };
}

/** Whether the page already has the hero as a block (the block then wins). */
export function hasHeroBlock(blocks: ReadonlyArray<{ path?: string | null }> | undefined): boolean {
  return Boolean(blocks?.some((block) => block.path === HERO_BLOCK_PATH || block.path === `home.${HERO_BLOCK_PATH}`));
}

/**
 * The NOXUS mountain hero at the top of the home page, from the theme
 * settings, with no home block to add first. It renders in the engine's
 * `home:start` slot, so the store's own blocks (and the editor's live
 * editing of them) are left as they are.
 *
 * It steps aside when the merchant turns it off (`nx_home_hero`) or puts the
 * "NOXUS: Hero" block on the page: on the server from the page's block list,
 * and in the editor's live view by CSS (`.nx-home-hero:has(~ .s-block--noxus-hero)`),
 * since a block added there is not in the loader data until the page reloads.
 */
export function DefaultHomeHero() {
  const { settings } = useTheme();
  const home = useMatch({ from: HOME_ROUTE_ID, shouldThrow: false });

  if (!home) return null;
  if (isSwitchOff(setting(settings, 'nx_home_hero'))) return null;
  if (hasHeroBlock((home.loaderData as HomeLoaderData | undefined)?.components)) return null;

  return (
    <section className="s-block s-block--noxus-hero nx-home-hero" data-nx-hero="settings">
      <NoxusHero data={heroFromSettings(settings)} />
    </section>
  );
}
