import { memo } from 'react';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { TestimonialsCarousel, type TestimonialItem } from '../common';
import { withoutSampleReviews } from '../../lib/sampleContent';

export interface CustomTestimonialsProps {
  data: {
    items: TestimonialItem[];
    title?: string;
    description?: string;
    position?: number;
    [key: string]: unknown;
  };
}

/**
 * `custom-testimonials` home block — merchant-authored reviews in the shared
 * {@link TestimonialsCarousel} (gray band via `.s-block--custom-testimonials`,
 * three cards per view, prev/next beside the title when they don't all fit).
 *
 * NOXUS: Salla's four seeded sample reviews never show (lib/sampleContent):
 * a new theme version arrives with them, and they are not the store's customers.
 */
export const CustomTestimonials = memo(function CustomTestimonials({
  data,
}: CustomTestimonialsProps) {
  const { t } = useTranslation();
  const { title, description } = data;
  const items = withoutSampleReviews(data.items);

  if (!items.length) return null;

  return (
    <TestimonialsCarousel
      items={items}
      title={title || t('blocks.home.testimonials', 'Customer reviews')}
      description={description}
    />
  );
});
