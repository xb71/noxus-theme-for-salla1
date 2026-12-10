import { describe, it, expect } from 'vitest';
import { isBetaProduct, saysBeta } from '../../app/lib/productStatus';
import { isSallaSampleReview, withoutSampleReviews } from '../../app/lib/sampleContent';
import { demoteDescriptionH1 } from '../../app/lib/descriptionVideos';
import {
  categoryMenuItems,
  CATEGORY_MENU_MAX,
  deliveryKinds,
  productsLayout,
  resolveSource,
  sectionCategories,
  STORE_SECTIONS_MAX,
} from '../../app/lib/homeContent';
import type { Category, Product } from '@salla.sa/twilight-theme-engine/types';

describe('productsLayout: the layout follows how many products there are', () => {
  it('has no section without products, a feature for one, a row for a few, a rail for many', () => {
    expect(productsLayout(0)).toBe('none');
    expect(productsLayout(1)).toBe('spotlight');
    expect(productsLayout(2)).toBe('grid');
    expect(productsLayout(4)).toBe('grid');
    expect(productsLayout(5)).toBe('rail');
    expect(productsLayout(300)).toBe('rail');
  });
});

describe('beta status', () => {
  it('comes from a beta tag or a badge that says so, never from the name', () => {
    expect(isBetaProduct({ tags: [{ name: 'beta' }] })).toBe(true);
    expect(isBetaProduct({ tags: ['BETA'] })).toBe(true);
    expect(isBetaProduct({ tags: [{ name: 'تجريبي' }] })).toBe(true);
    expect(isBetaProduct({ promotion_title: 'إصدار تجريبي' })).toBe(true);
    expect(isBetaProduct({ tags: [{ name: 'beamng mods' }, { name: 'off-road' }] })).toBe(false);
    expect(isBetaProduct({ tags: [{ name: 'alphabet' }] })).toBe(false);
    expect(isBetaProduct({ promotion_title: 'خصم 20%' })).toBe(false);
    expect(isBetaProduct(null)).toBe(false);
  });

  it('reads beta as a word, not inside another word', () => {
    expect(saysBeta('Beta')).toBe(true);
    expect(saysBeta('open beta')).toBe(true);
    expect(saysBeta('betamax')).toBe(false);
    expect(saysBeta(undefined)).toBe(false);
  });
});

describe('Salla’s seeded sample reviews', () => {
  const seeded = [
    { name: 'ندى الحسيني', text: 'وصلتني اليوم  وطلعت جميلة متحمسة أجربها ❤️', stars: 5 },
    { name: 'خالد الأحمد', text: 'اشتريت من هنا لعيالي وصراحة شئ لا يعلى عليه 👏', stars: 5 },
    { name: 'خالد المسعودي', text: { ar: 'رهيبين يفكون أزمة. 👌' }, stars: 5 },
    { name: 'عبدالعزيز اليامي', text: 'أحب هذا المتجر وتعاملهم الراقي مع العملاء ❤️', stars: 5 },
  ];

  it('are recognised by their text, whatever the emoji or spacing', () => {
    for (const item of seeded) expect(isSallaSampleReview(item)).toBe(true);
  });

  it('are left out; the merchant’s own reviews stay, in order', () => {
    const own = { name: 'عميل', text: 'وصل الكود بسرعة', stars: 5 };
    expect(withoutSampleReviews([seeded[0], own, seeded[2]])).toEqual([own]);
    expect(withoutSampleReviews(undefined)).toEqual([]);
    expect(isSallaSampleReview({ text: '' })).toBe(false);
  });
});

describe('demoteDescriptionH1', () => {
  it('turns the description’s h1 into h2, keeping attributes, so the page has one h1', () => {
    expect(demoteDescriptionH1('<h1>NOXUS Desert Pack | BETA</h1><p>x</p>')).toBe('<h2>NOXUS Desert Pack | BETA</h2><p>x</p>');
    expect(demoteDescriptionH1('<H1 class="a">t</H1>')).toBe('<h2 class="a">t</h2>');
    expect(demoteDescriptionH1('<h2>keep</h2><header>x</header>')).toBe('<h2>keep</h2><header>x</header>');
  });
});

describe('categoryMenuItems: the header menu of a store without one', () => {
  const cat = (id: number, name: string): Category => ({ id, name, url: `https://noxus1.store/c${id}` });

  it('lists the store’s categories, then all products', () => {
    const items = categoryMenuItems([cat(1, 'مودات BeamNG.drive')], 'كل المنتجات');
    expect(items.map((i) => [i.title, i.url])).toEqual([
      ['مودات BeamNG.drive', 'https://noxus1.store/c1'],
      ['كل المنتجات', '/products'],
    ]);
  });

  it('shows nothing for a store with no categories, and caps a long list', () => {
    expect(categoryMenuItems([], 'x')).toEqual([]);
    expect(categoryMenuItems(undefined, 'x')).toEqual([]);
    const many = Array.from({ length: 30 }, (_, i) => cat(i + 1, `قسم ${i + 1}`));
    expect(categoryMenuItems(many, 'x')).toHaveLength(CATEGORY_MENU_MAX + 1);
  });

  it('skips categories without a name or a page', () => {
    const items = categoryMenuItems([{ id: 1, name: '  ', url: '/c1' }, { id: 2, name: 'أ', url: '' }, cat(3, 'ب')], 'x');
    expect(items.map((i) => i.title)).toEqual(['ب', 'x']);
  });
});

describe('sectionCategories', () => {
  it('keeps named categories with a page, up to the cap', () => {
    const list = Array.from({ length: 20 }, (_, i) => ({ id: i, name: `c${i}`, url: `/c${i}` }));
    expect(sectionCategories(list)).toHaveLength(STORE_SECTIONS_MAX);
    expect(sectionCategories([{ id: 1, name: '', url: '/c1' }])).toEqual([]);
  });
});

describe('resolveSource: the products block’s "products from" choice', () => {
  it('defaults to the newest products', () => {
    expect(resolveSource({})).toMatchObject({ source: 'latest', displayAllUrl: '/products' });
  });

  it('maps each choice to the engine’s list source', () => {
    expect(resolveSource({ source: [{ value: 'most_sales' }] })?.source).toBe('best_selling');
    expect(resolveSource({ source: 'offers' })).toMatchObject({ source: 'offers', displayAllUrl: '/offers' });
    expect(resolveSource({ source: 'category', category: [{ value: 389748738 }] })).toMatchObject({
      source: 'categories',
      sourceValue: '389748738',
    });
    expect(resolveSource({ source: 'chosen_products', chosen_products: [{ value: 5 }, '7', 'x'] })).toMatchObject({
      source: 'selected',
      sourceValue: [5, 7],
    });
  });

  it('shows nothing until a category or products are picked', () => {
    expect(resolveSource({ source: 'category' })).toBeNull();
    expect(resolveSource({ source: 'chosen_products', chosen_products: [] })).toBeNull();
  });
});

describe('deliveryKinds', () => {
  it('names the kinds the products on the page are', () => {
    const p = (type: string) => ({ type }) as unknown as Product;
    expect([...deliveryKinds([p('digital'), p('digital')])]).toEqual(['file']);
    expect([...deliveryKinds([p('codes'), p('product')])].sort()).toEqual(['code', 'physical']);
  });
});
