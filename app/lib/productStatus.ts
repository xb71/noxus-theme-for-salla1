/**
 * Product status the merchant declares in Salla, read without guessing:
 * a beta release is a product tagged "beta" (or "تجريبي"), or one whose badge
 * (Salla's promotion title) already says so. A product name alone never makes
 * a product beta.
 */

const BETA = /(^|[^a-z])beta([^a-z]|$)|تجريبي|بيتا/i;

/** Whether a text (a tag name, a badge) says "beta". */
export function saysBeta(text: unknown): boolean {
  return typeof text === 'string' && BETA.test(text.trim());
}

interface StatusProductLike {
  tags?: Array<{ name?: string | null } | string> | null;
  promotion_title?: string | null;
}

/** A product tagged as a beta release, or whose badge says it is one. */
export function isBetaProduct(product: StatusProductLike | null | undefined): boolean {
  if (!product) return false;
  if (saysBeta(product.promotion_title)) return true;
  return (product.tags ?? []).some((tag) => saysBeta(typeof tag === 'string' ? tag : tag?.name));
}
