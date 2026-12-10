import { isRegionKey, type RegionKey } from '../../lib/noxus';

/**
 * The region the shopper last picked, for this tab only (sessionStorage), so
 * a product page can warn when it is for another region. It holds a region
 * key and nothing else.
 */
const KEY = 'nx:region';

export function rememberRegion(region: RegionKey | null) {
  try {
    if (region) window.sessionStorage.setItem(KEY, region);
    else window.sessionStorage.removeItem(KEY);
  } catch {
    /* storage blocked */
  }
}

export function recallRegion(): RegionKey | null {
  try {
    const v = window.sessionStorage.getItem(KEY);
    return isRegionKey(v) ? v : null;
  } catch {
    return null;
  }
}
