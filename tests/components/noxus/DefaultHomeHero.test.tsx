import React from 'react';
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { render, cleanup } from '@testing-library/react';
import ar from '../../../locales/ar.json';
import {
  DefaultHomeHero,
  hasHeroBlock,
  heroFromSettings,
} from '../../../app/components/noxus/DefaultHomeHero';

const state = vi.hoisted(() => ({
  settings: {} as Record<string, unknown>,
  match: undefined as undefined | { loaderData?: { components?: Array<{ path?: string }> } },
  categories: [] as Array<{ id: number; name: string; url: string }>,
  products: [] as Array<{ id: number; name: string; url: string; image?: { url?: string } }>,
}));

vi.mock('@tanstack/react-router', () => ({
  useMatch: () => state.match,
}));
// The hero lists the store's sections as quick links (a category query).
vi.mock('@tanstack/react-query', () => ({
  useQuery: (options: { enabled?: boolean; queryKey?: unknown[] }) => {
    if (options.enabled === false) return { data: undefined };
    return options.queryKey?.[0] === 'products' ? { data: { items: state.products } } : { data: state.categories };
  },
}));
vi.mock('@salla.sa/twilight-theme-engine/api/category', () => ({
  category: { queries: { list: () => ({ queryKey: ['categories'] }) } },
}));
// The hero shows the store's newest products beside its words (a product query).
vi.mock('@salla.sa/twilight-theme-engine/api/product', () => ({
  product: { queries: { list: () => ({ queryKey: ['products'] }) } },
}));
vi.mock('@salla.sa/twilight-theme-engine/hooks/useTheme', () => ({
  useTheme: () => ({ settings: state.settings }),
}));
vi.mock('@salla.sa/twilight-theme-engine/i18n', () => ({
  useTranslation: () => ({ t: (k: string, f?: string) => (ar as Record<string, string>)[k] ?? f ?? k }),
}));
vi.mock('@salla.sa/twilight-theme-engine/common', () => ({
  Link: ({ to, children, className }: { to: string; children: React.ReactNode; className?: string }) => (
    <a href={to} className={className}>
      {children}
    </a>
  ),
}));
// The snow canvas is lazy and client-only; it has no part in what is tested here.
vi.mock('../../../app/components/noxus/Snowfall', () => ({ Snowfall: () => null }));

beforeEach(() => {
  state.settings = {};
  state.match = { loaderData: { components: [] } };
  state.categories = [];
  state.products = [];
});
afterEach(cleanup);

describe('DefaultHomeHero', () => {
  it('shows the mountain hero on a store that never saved its theme settings', () => {
    const { container } = render(<DefaultHomeHero />);
    const section = container.querySelector('section.s-block--noxus-hero.nx-home-hero');
    expect(section).not.toBeNull();
    expect(container.querySelector('.nx-hero__photo')).not.toBeNull();
    expect(container.querySelector('.nx-hero__title')?.textContent).toBe(ar['nx.hero.title']);
    // Winter is the declared default campaign, so the hero is in its winter state.
    expect(container.querySelector('.nx-hero--winter')).not.toBeNull();
  });

  it('shows the hero above the latest products when the page has the store’s seeded blocks', () => {
    state.match = { loaderData: { components: [{ path: 'enhanced-slider' }, { path: 'main-links' }] } };
    const { container } = render(<DefaultHomeHero />);
    expect(container.querySelector('.nx-home-hero')).not.toBeNull();
  });

  it('steps aside when the merchant placed the NOXUS hero block', () => {
    state.match = { loaderData: { components: [{ path: 'noxus-hero' }] } };
    const { container } = render(<DefaultHomeHero />);
    expect(container.querySelector('.nx-home-hero')).toBeNull();
  });

  it('is off only when the merchant turned it off', () => {
    state.settings = { nx_home_hero: false };
    expect(render(<DefaultHomeHero />).container.querySelector('.nx-home-hero')).toBeNull();
    cleanup();
    state.settings = { nx_home_hero: true };
    expect(render(<DefaultHomeHero />).container.querySelector('.nx-home-hero')).not.toBeNull();
  });

  it('renders nothing outside the home page', () => {
    state.match = undefined;
    expect(render(<DefaultHomeHero />).container.innerHTML).toBe('');
  });

  it('uses the merchant’s own words, photo and buttons from the theme settings', () => {
    state.settings = {
      nx_hero_heading: '  عروض الشتاء  ',
      nx_hero_text: 'بطاقات واشتراكات',
      nx_hero_cta_text: 'تسوّق الآن',
      nx_hero_cta_url: '/c/cards',
      nx_hero_alt_text: 'مودات',
      nx_hero_alt_url: '/c/mods',
      nx_hero_image: 'https://cdn.example/photo.jpg',
      nx_hero_image_alt: 'جبل',
      nx_campaign: 'none',
    };
    const { container } = render(<DefaultHomeHero />);
    expect(container.querySelector('.nx-hero__title')?.textContent).toBe('عروض الشتاء');
    expect(container.querySelector('.nx-hero__subtitle')?.textContent).toBe('بطاقات واشتراكات');
    const links = [...container.querySelectorAll('.nx-hero__actions a')].map((a) => [a.textContent, a.getAttribute('href')]);
    expect(links).toEqual([
      ['تسوّق الآن', '/c/cards'],
      ['مودات', '/c/mods'],
    ]);
    const photo = container.querySelector('img.nx-hero__photo');
    expect(photo?.getAttribute('src')).toBe('https://cdn.example/photo.jpg');
    expect(photo?.getAttribute('alt')).toBe('جبل');
    expect(container.querySelector('.nx-hero--winter')).toBeNull();
  });

  it('shows the second button only with both its text and its link', () => {
    state.settings = { nx_hero_alt_text: 'مودات' };
    const { container } = render(<DefaultHomeHero />);
    expect(container.querySelectorAll('.nx-hero__actions a')).toHaveLength(1);
  });
});

describe('NoxusHero for customers', () => {
  it('gives visitors no snow control: the merchant’s campaign decides', () => {
    const { container } = render(<DefaultHomeHero />);
    expect(container.querySelector('.nx-snow-toggle')).toBeNull();
    expect(container.querySelector('button')).toBeNull();
  });

  it('links the store’s sections under the buttons, and says how payment and delivery work', () => {
    state.categories = [
      { id: 1, name: 'مودات BeamNG.drive', url: 'https://noxus1.store/c1' },
      { id: 2, name: '  ', url: '/c2' },
    ];
    const { container } = render(<DefaultHomeHero />);
    const quick = [...container.querySelectorAll('.nx-hero__quick-link')].map((a) => [a.textContent, a.getAttribute('href')]);
    expect(quick).toEqual([['مودات BeamNG.drive', 'https://noxus1.store/c1']]);
    const trust = container.querySelector('.nx-hero__trust')?.textContent ?? '';
    expect(trust).toContain(ar['nx.trust.payment']);
    expect(trust).toContain(ar['nx.trust.digital']);
  });

  it('keeps the quick-links row (empty) while the sections load, so nothing moves', () => {
    const { container } = render(<DefaultHomeHero />);
    expect(container.querySelector('.nx-hero__quick')).not.toBeNull();
    expect(container.querySelector('.nx-hero__quick-list')).toBeNull();
  });
});

describe('the hero showcase', () => {
  it('shows the newest products’ pictures beside the words, as decoration only', () => {
    state.products = [
      { id: 1, name: 'NOXUS Desert Pack', url: '/p1', image: { url: 'https://cdn.example/p1.webp' } },
      { id: 2, name: 'بلا صورة', url: '/p2' },
    ];
    const { container } = render(<DefaultHomeHero />);
    const showcase = container.querySelector('.nx-hero__showcase');
    expect(showcase?.getAttribute('aria-hidden')).toBe('true');
    expect(showcase?.classList.contains('nx-hero__showcase--1')).toBe(true);
    const imgs = [...container.querySelectorAll('.nx-showcase-card img')];
    expect(imgs).toHaveLength(1);
    expect(imgs[0].getAttribute('alt')).toBe('');
    expect(container.querySelector('.nx-hero__showcase a')).toBeNull();
  });

  it('shows nothing for a store without product pictures', () => {
    expect(render(<DefaultHomeHero />).container.querySelector('.nx-hero__showcase')).toBeNull();
  });
});

describe('hasHeroBlock', () => {
  it('finds the block by its path, with or without the home. prefix', () => {
    expect(hasHeroBlock([{ path: 'noxus-hero' }])).toBe(true);
    expect(hasHeroBlock([{ path: 'home.noxus-hero' }])).toBe(true);
    expect(hasHeroBlock([{ path: 'noxus-lines' }])).toBe(false);
    expect(hasHeroBlock(undefined)).toBe(false);
  });
});

describe('heroFromSettings', () => {
  it('leaves empty fields empty, so the hero falls back to the theme’s own copy', () => {
    expect(heroFromSettings({ nx_hero_heading: '   ', nx_hero_image: '' })).toMatchObject({
      title: undefined,
      image: null,
    });
  });
});
