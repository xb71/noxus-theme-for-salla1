import { Link } from '@salla.sa/twilight-theme-engine/common';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { useTheme } from '@salla.sa/twilight-theme-engine/hooks/useTheme';
import { useNavigate } from '@salla.sa/twilight-theme-engine/providers';
import { settingUrl } from '../../lib/noxus';

/** 404 help (`notfound:content`): a search form and, when set, the support page. */
export function NotFoundHelp() {
  const { t } = useTranslation();
  const { settings } = useTheme();
  const navigate = useNavigate();
  const support = settingUrl(settings, 'nx_support_url');
  return (
    <div className="nx-404">
      <p className="nx-404__hint">{t('nx.notfound.hint', '')}</p>
      <form
        className="nx-404__search"
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          const q = new FormData(e.currentTarget).get('q');
          const term = typeof q === 'string' ? q.trim() : '';
          if (term) navigate(`/search?q=${encodeURIComponent(term)}`);
        }}
      >
        <label className="sr-only" htmlFor="nx-404-q">
          {t('nx.notfound.search', 'Search the store')}
        </label>
        <input id="nx-404-q" name="q" type="search" placeholder={t('nx.notfound.search', 'Search the store')} />
        <button type="submit" className="nx-btn nx-btn--primary">
          {t('nx.notfound.search', 'Search the store')}
        </button>
      </form>
      {support && (
        <Link to={support} className="nx-404__support">
          {t('nx.guide.contact', 'Contact us')}
        </Link>
      )}
    </div>
  );
}
