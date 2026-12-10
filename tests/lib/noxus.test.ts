import { describe, expect, it } from 'vitest';
import {
  browsableRegions,
  isRegionKey,
  productKind,
  productRegions,
  readCampaign,
  regionStatus,
  regionTypes,
  settingValues,
  readRegions,
  sameCategory,
  settingList,
  settingScalar,
  settingUrl,
} from '../../app/lib/noxus';
import { fmt } from '../../app/lib/fmt';

describe('settingScalar', () => {
  it('reads every shape Salla sends a dropdown in', () => {
    expect(settingScalar('123')).toBe('123');
    expect(settingScalar(123)).toBe('123');
    expect(settingScalar({ value: 'abc' })).toBe('abc');
    expect(settingScalar({ id: 9 })).toBe('9');
    expect(settingScalar([{ value: 'x', label: 'X' }])).toBe('x');
  });

  it('treats empty and missing as unset', () => {
    expect(settingScalar(undefined)).toBeNull();
    expect(settingScalar(null)).toBeNull();
    expect(settingScalar('  ')).toBeNull();
    expect(settingScalar([])).toBeNull();
    expect(settingScalar(true)).toBeNull();
  });
});

describe('settingList', () => {
  it('splits on Latin and Arabic commas, trims and lower-cases', () => {
    expect(settingList('KSA, سعودي،  Saudi ')).toEqual(['ksa', 'سعودي', 'saudi']);
    expect(settingList('')).toEqual([]);
    expect(settingList(undefined)).toEqual([]);
  });
});

describe('regions', () => {
  const settings = {
    nx_region_sa_category: [{ value: '708738657' }],
    nx_region_sa_tags: 'ksa, سعودي',
    nx_region_us_category: '',
    nx_region_us_tags: 'usa',
    nx_region_global_category: { value: 'QlayPG' },
  };

  it('reads all three regions, in order', () => {
    expect(readRegions(settings).map((r) => r.key)).toEqual(['sa', 'us', 'global']);
  });

  it('offers only regions mapped to a category for browsing', () => {
    expect(browsableRegions(settings).map((r) => r.key)).toEqual(['sa', 'global']);
    expect(browsableRegions({})).toEqual([]);
    expect(browsableRegions(undefined)).toEqual([]);
  });

  it('matches a category by its numeric or hashed id', () => {
    expect(sameCategory('708738657', { id: 'mgjZqj', id_: 708738657 })).toBe(true);
    expect(sameCategory('mgjZqj', { id: 'mgjZqj', id_: 708738657 })).toBe(true);
    expect(sameCategory('1', { id: 'mgjZqj', id_: 708738657 })).toBe(false);
    expect(sameCategory(null, { id: 'x' })).toBe(false);
  });

  it('marks a product only from its category or tags, never by guessing', () => {
    const regions = readRegions(settings);
    expect(productRegions({ category: { id_: 708738657 } }, regions)).toEqual(['sa']);
    expect(productRegions({ tags: [{ name: 'USA' }] }, regions)).toEqual(['us']);
    expect(productRegions({ tags: ['سعودي'] }, regions)).toEqual(['sa']);
    expect(productRegions({ category: { id: 'QlayPG' } }, regions)).toEqual(['global']);
    // A product name that mentions a region is not a region mark.
    expect(productRegions({ tags: [], category: { name: null } } as never, regions)).toEqual([]);
    expect(productRegions({}, regions)).toEqual([]);
  });

  it('lists every region a product is marked for', () => {
    const regions = readRegions(settings);
    expect(productRegions({ tags: ['ksa', 'usa'] }, regions)).toEqual(['sa', 'us']);
  });

  it('accepts only known region keys from the URL', () => {
    expect(isRegionKey('sa')).toBe(true);
    expect(isRegionKey('global')).toBe(true);
    expect(isRegionKey('eu')).toBe(false);
    expect(isRegionKey(['sa'])).toBe(false);
  });
});

describe('campaign', () => {
  it('runs the declared default (winter) until the merchant picks another', () => {
    expect(readCampaign({})).toBe('winter');
    expect(readCampaign({ nx_campaign: null })).toBe('winter');
    expect(readCampaign({ nx_campaign: 'none' })).toBe('none');
    expect(readCampaign({ nx_campaign: [{ value: 'none' }] })).toBe('none');
    expect(readCampaign({ nx_campaign: 'ramadan' })).toBe('none');
    expect(readCampaign({ nx_campaign: [{ value: 'winter' }] })).toBe('winter');
    expect(readCampaign({ nx_campaign: 'winter' })).toBe('winter');
  });
});

describe('settingUrl and fmt', () => {
  it('returns a trimmed URL or undefined', () => {
    expect(settingUrl({ u: ' /p/faq ' }, 'u')).toBe('/p/faq');
    expect(settingUrl({ u: '' }, 'u')).toBeUndefined();
    expect(settingUrl({}, 'u')).toBeUndefined();
  });

  it('fills named placeholders and leaves unknown ones', () => {
    expect(fmt('{count} منتجات', { count: 3 })).toBe('3 منتجات');
    expect(fmt('{a} {b}', { a: 'x' })).toBe('x {b}');
  });
});

describe('productKind', () => {
  it('maps every Salla product type to a NOXUS kind', () => {
    expect(productKind('codes')).toBe('code');
    expect(productKind('digital')).toBe('file');
    expect(productKind('product')).toBe('physical');
    expect(productKind('service')).toBe('service');
    expect(productKind('booking')).toBe('service');
    expect(productKind('group_products')).toBe('bundle');
    expect(productKind('donating')).toBe('other');
    expect(productKind(undefined)).toBe('other');
  });
});

describe('settingValues and regionTypes', () => {
  it('reads multichoice values in every shape', () => {
    expect(settingValues([{ value: 'codes' }, 'digital', { id: 3 }])).toEqual(['codes', 'digital', '3']);
    expect(settingValues('codes')).toEqual(['codes']);
    expect(settingValues(undefined)).toEqual([]);
  });

  it('defaults to cards and codes, and respects a cleared choice', () => {
    expect(regionTypes({})).toEqual(['codes']);
    expect(regionTypes({ nx_region_types: [] })).toEqual([]);
    expect(regionTypes({ nx_region_types: [{ value: 'codes' }, { value: 'service' }] })).toEqual(['codes', 'service']);
  });
});

describe('regionStatus', () => {
  const regions = readRegions({ nx_region_sa_category: '111', nx_region_us_tags: 'us' });
  const types = ['codes'];

  it('is off until the merchant maps regions', () => {
    expect(regionStatus({ type: 'codes' }, readRegions({}), types)).toEqual({ state: 'off' });
  });

  it('knows the region the merchant marked, whatever the type', () => {
    expect(regionStatus({ type: 'digital', tags: ['US'] }, regions, types)).toEqual({ state: 'known', regions: ['us'] });
    expect(regionStatus({ type: 'codes', category: { id_: 111 } }, regions, types)).toEqual({
      state: 'known',
      regions: ['sa'],
    });
  });

  it('takes the listing hint as the merchant mark', () => {
    expect(regionStatus({ type: 'codes' }, regions, types, 'sa')).toEqual({ state: 'known', regions: ['sa'] });
  });

  it('flags a card with no mark, and leaves mods and accessories alone', () => {
    expect(regionStatus({ type: 'codes' }, regions, types)).toEqual({ state: 'missing' });
    expect(regionStatus({ type: 'digital' }, regions, types)).toEqual({ state: 'off' });
    expect(regionStatus({ type: 'product' }, regions, types)).toEqual({ state: 'off' });
    expect(regionStatus({}, regions, types)).toEqual({ state: 'off' });
  });
});
