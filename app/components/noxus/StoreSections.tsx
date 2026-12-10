import { useQuery } from '@tanstack/react-query';
import { category } from '@salla.sa/twilight-theme-engine/api/category';
import { Link } from '@salla.sa/twilight-theme-engine/common';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { getCdnImageUrl } from '@salla.sa/twilight-theme-engine/utils/cdn-image';
import { sectionCategories } from '../../lib/homeContent';

/**
 * The store's sections (its categories, from Salla) as tiles. Shown only with
 * two or more: a single section is already the hero's line and the menu, and
 * a lone tile would read as an unfinished page. A category picture, when the
 * merchant set one, fills its tile; without one the tile is typographic.
 */
export function StoreSections({ id }: { id: string }) {
  const { t } = useTranslation();
  const { data } = useQuery(category.queries.list());
  const sections = sectionCategories(data);
  if (sections.length < 2) return null;

  const headingId = `${id}-title`;
  return (
    <section className="nx-sections" aria-labelledby={headingId}>
      <div className="container">
        <h2 id={headingId} className="nx-section-title">
          {t('nx.sections.title', 'Shop by section')}
        </h2>
        <ul className="nx-sections__list" style={{ ['--nx-count' as string]: Math.min(sections.length, 4) }}>
          {sections.map((c) => {
            return (
              <li key={String(c.id)}>
                <Link to={c.url} className={`nx-section-tile${c.image ? ' nx-section-tile--image' : ''}`}>
                  {c.image && (
                    <img
                      className="nx-section-tile__image"
                      src={getCdnImageUrl(c.image, { width: 640 }) ?? c.image}
                      alt=""
                      width="640"
                      height="400"
                      loading="lazy"
                      decoding="async"
                    />
                  )}
                  <span className="nx-section-tile__name">{c.name.trim()}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
