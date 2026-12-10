/**
 * NOXUS theme helpers: merchant settings (twilight.json `nx_*` ids) and the
 * account-region model.
 *
 * A region is never guessed. A product belongs to a region only when the
 * merchant said so, in one of two native Salla ways:
 *  - the region's category (picked in the theme settings), or
 *  - one of the region's product tags (comma-separated names in the settings).
 * Anything else has no region, and the UI says so instead of inventing one.
 */

export type RegionKey = 'sa' | 'us' | 'global';

export const REGION_KEYS: readonly RegionKey[] = ['sa', 'us', 'global'];

export interface RegionConfig {
  key: RegionKey;
  /** Category id as the merchant picked it (hashed or numeric, as a string), or null. */
  categoryId: string | null;
  /** Lower-cased tag names that mark a product as this region. */
  tags: string[];
}

type Settings = object | undefined | null;

/** One value out of the theme settings object (the engine's type lists none of ours). */
export function setting(settings: Settings, id: string): unknown {
  return (settings as Record<string, unknown> | null | undefined)?.[id];
}

/**
 * First scalar out of a setting value. Salla sends dropdowns as a string, a
 * number, `{ value }`, `{ id }` or an array of those; this accepts all of them.
 */
export function settingScalar(raw: unknown): string | null {
  const first = Array.isArray(raw) ? raw[0] : raw;
  if (first === null || first === undefined) return null;
  if (typeof first === 'string') return first.trim() || null;
  if (typeof first === 'number') return String(first);
  if (typeof first === 'object') {
    const obj = first as { value?: unknown; id?: unknown };
    return settingScalar(obj.value ?? obj.id ?? null);
  }
  return null;
}

/** A text setting split on commas (Arabic or Latin) into trimmed, lower-cased names. */
export function settingList(raw: unknown): string[] {
  if (typeof raw !== 'string') return [];
  return raw
    .split(/[,،]/)
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
}

export function readRegions(settings: Settings): RegionConfig[] {
  return REGION_KEYS.map((key) => ({
    key,
    categoryId: settingScalar(setting(settings, `nx_region_${key}_category`)),
    tags: settingList(setting(settings, `nx_region_${key}_tags`)),
  }));
}

/** Regions the customer can browse: the ones mapped to a category. */
export function browsableRegions(settings: Settings): RegionConfig[] {
  return readRegions(settings).filter((r) => r.categoryId);
}

export function isRegionKey(value: unknown): value is RegionKey {
  return typeof value === 'string' && (REGION_KEYS as readonly string[]).includes(value);
}

/** Same category? The API mixes a hashed id ("xzjvNQ") and a numeric one (`id_`). */
export function sameCategory(
  configured: string | null,
  candidate: { id?: unknown; id_?: unknown } | null | undefined
): boolean {
  if (!configured || !candidate) return false;
  return [candidate.id, candidate.id_].some(
    (v) => v !== undefined && v !== null && String(v) === configured
  );
}

interface RegionProductLike {
  category?: { id?: unknown; id_?: unknown } | null;
  tags?: Array<{ name?: string | null } | string> | null;
}

/**
 * The regions a product is marked for. Usually one; more than one means the
 * merchant tagged it for several, which the card then lists. Empty when the
 * product carries no region mark at all.
 */
export function productRegions(product: RegionProductLike, regions: RegionConfig[]): RegionKey[] {
  const tagNames = (product.tags ?? [])
    .map((t) => (typeof t === 'string' ? t : t?.name ?? ''))
    .map((n) => n.trim().toLowerCase())
    .filter(Boolean);
  const found = regions.filter(
    (r) =>
      sameCategory(r.categoryId, product.category ?? null) ||
      r.tags.some((tag) => tagNames.includes(tag))
  );
  return found.map((r) => r.key);
}

/* ---------- What kind of product, and does it need an account region? ----------
 *
 * NOXUS sells several lines (game cards, mods, software, subscriptions,
 * accessories). The kind comes from Salla's own product `type`, never from
 * names: `codes` (cards and codes delivered as a code), `digital` (a file to
 * download), `product` (shipped), `service`/`booking`, `group_products`.
 */

export type ProductKind = 'code' | 'file' | 'physical' | 'service' | 'bundle' | 'other';

export function productKind(type: unknown): ProductKind {
  switch (type) {
    case 'codes':
      return 'code';
    case 'digital':
      return 'file';
    case 'product':
      return 'physical';
    case 'service':
    case 'booking':
      return 'service';
    case 'group_products':
      return 'bundle';
    default:
      return 'other';
  }
}

/** Every scalar out of a (multichoice) setting value. */
export function settingValues(raw: unknown): string[] {
  const list = Array.isArray(raw) ? raw : raw === undefined || raw === null ? [] : [raw];
  return list.map((v) => settingScalar(v)).filter((v): v is string => Boolean(v));
}

/** Salla product types that need an account region, by default cards and codes only. */
export const DEFAULT_REGION_TYPES: readonly string[] = ['codes'];

/**
 * `nx_region_types`: which Salla product types are sold per account region.
 * Unset means the default; an empty list (the merchant cleared it) means none.
 */
export function regionTypes(settings: Settings): string[] {
  const raw = setting(settings, 'nx_region_types');
  if (raw === undefined || raw === null) return [...DEFAULT_REGION_TYPES];
  return settingValues(raw);
}

export type RegionStatus =
  /** Not a region product: no region line, no region notice. */
  | { state: 'off' }
  /** The merchant marked its region (category, tag, or the listing it sits in). */
  | { state: 'known'; regions: RegionKey[] }
  /** A region type with no mark yet: say so instead of guessing. */
  | { state: 'missing' };

interface KindProductLike extends RegionProductLike {
  type?: unknown;
}

/**
 * Whether, and how, to show an account region for a product. A product shows
 * a region only when the merchant marked one, or when its type is sold per
 * region (then the missing mark is stated). Mods, software and accessories
 * stay free of region text unless the merchant marks them.
 */
export function regionStatus(
  product: KindProductLike,
  regions: RegionConfig[],
  types: readonly string[],
  hint?: RegionKey | null
): RegionStatus {
  const configured = regions.some((r) => r.categoryId || r.tags.length);
  if (!configured) return { state: 'off' };
  const marked = hint ? [hint] : productRegions(product, regions);
  if (marked.length) return { state: 'known', regions: marked };
  return typeof product.type === 'string' && types.includes(product.type)
    ? { state: 'missing' }
    : { state: 'off' };
}

export type Campaign = 'winter' | 'none';

/** The campaign twilight.json selects by default (`nx_campaign`). */
export const DEFAULT_CAMPAIGN: Campaign = 'winter';

/**
 * `nx_campaign`. Missing means the twilight.json default, winter: a store that
 * never saved its theme settings sends no value. Only an explicit "none" (or a
 * campaign this theme does not know) turns the seasonal effect off.
 */
export function readCampaign(settings: Settings): Campaign {
  const value = settingScalar(setting(settings, 'nx_campaign'));
  if (value === null) return DEFAULT_CAMPAIGN;
  return value === 'winter' ? 'winter' : 'none';
}

/**
 * A switch the merchant turned off. Salla sends `false`; a value saved through
 * an older form can arrive as the string "false" or "0". A missing value is
 * NOT off: the store never saved its settings and the declared default applies.
 */
export function isSwitchOff(value: unknown): boolean {
  return value === false || value === 'false' || value === 0 || value === '0';
}

/** A text setting, trimmed, or undefined when empty or not text. */
export function settingText(settings: Settings, id: string): string | undefined {
  const v = setting(settings, id);
  return typeof v === 'string' && v.trim() ? v.trim() : undefined;
}

/** A URL setting, or undefined when empty. */
export function settingUrl(settings: Settings, id: string): string | undefined {
  const v = setting(settings, id);
  return typeof v === 'string' && v.trim() ? v.trim() : undefined;
}

/* ---------- orders ---------- */

interface OrderItemLike {
  type?: unknown;
  product?: { type?: unknown } | null;
}

/**
 * The NOXUS kinds in an order, in a fixed order (codes, files, shipped,
 * services, bundles), from each line's Salla product type. Lines without a
 * type (the engine's preview sample, older orders) add nothing.
 */
export function orderKinds(items: OrderItemLike[] | null | undefined): ProductKind[] {
  const found = new Set<ProductKind>();
  for (const item of items ?? []) {
    const kind = productKind(item.product?.type ?? item.type);
    if (kind !== 'other') found.add(kind);
  }
  return (['code', 'file', 'physical', 'service', 'bundle'] as const).filter((k) => found.has(k));
}

/** Kinds with a default delivery line (Salla's help centre: codes and files
 *  reach the customer once the purchase is complete). */
export const DEFAULT_DELIVERY_KINDS: readonly ProductKind[] = ['code', 'file'];

/**
 * The delivery line for a kind: the merchant's own text (`nx_delivery_<kind>`)
 * when set, else the default line for codes and files, else nothing.
 */
export function deliveryLine(kind: ProductKind, settings: Settings, fallback: string): string | null {
  const own = setting(settings, `nx_delivery_${kind}`);
  if (typeof own === 'string' && own.trim()) return own.trim();
  return DEFAULT_DELIVERY_KINDS.includes(kind) && fallback ? fallback : null;
}
