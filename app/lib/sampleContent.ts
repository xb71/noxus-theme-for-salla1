/**
 * Content Salla seeds into a new theme version's home blocks, which a store
 * must not show its customers as its own.
 *
 * A new version's "custom testimonials" block arrives filled with four sample
 * reviews (named people, five stars, Salla's default avatars). Shown on a live
 * store they read as real customer reviews, which they are not. The theme
 * leaves those four out; any review the merchant writes shows as always.
 */

/** The four sample reviews' texts, as Salla seeds them (letters only, see `letters`). */
const SAMPLE_REVIEW_TEXTS = [
  'وصلتني اليوم وطلعت جميلة متحمسة أجربها',
  'اشتريت من هنا لعيالي وصراحة شئ لا يعلى عليه',
  'رهيبين يفكون أزمة',
  'أحب هذا المتجر وتعاملهم الراقي مع العملاء',
].map(letters);

/** Letters and digits only, single-spaced: emoji, punctuation and spacing differences don't count. */
function letters(text: string): string {
  return text
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function textOf(value: unknown): string {
  if (typeof value === 'string') return value;
  if (value && typeof value === 'object') {
    return Object.values(value as Record<string, unknown>).find((v): v is string => typeof v === 'string') ?? '';
  }
  return '';
}

/** Whether a review is one of Salla's seeded samples. */
export function isSallaSampleReview(item: { text?: unknown } | null | undefined): boolean {
  const text = letters(textOf(item?.text));
  return Boolean(text) && SAMPLE_REVIEW_TEXTS.includes(text);
}

/** The merchant's own reviews: the list without Salla's seeded samples. */
export function withoutSampleReviews<T extends { text?: unknown }>(items: T[] | null | undefined): T[] {
  return (items ?? []).filter((item) => !isSallaSampleReview(item));
}
