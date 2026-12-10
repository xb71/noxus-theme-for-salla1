import { useId } from 'react';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import type { RegionConfig, RegionKey } from '../../lib/noxus';
import { CheckIcon, RegionIcon } from './RegionIcon';

export interface RegionPickerProps {
  regions: RegionConfig[];
  value: RegionKey | null;
  onChange: (region: RegionKey | null) => void;
  /** id of the element whose content this control filters (aria-controls). */
  controls?: string;
  /** The block's own heading says it; keep the legend for screen readers only. */
  hideLegend?: boolean;
}

/**
 * The account-region control: native radio buttons in a fieldset, so arrow
 * keys, Tab, screen-reader roles and form semantics come from the browser.
 * The selected option is marked three ways (border, check icon, the word
 * "المختارة"), never by colour alone.
 */
export function RegionPicker({ regions, value, onChange, controls, hideLegend }: RegionPickerProps) {
  const { t } = useTranslation();
  const name = useId();

  return (
    <fieldset className="nx-region" aria-controls={controls} aria-describedby={`${name}-help`}>
      <legend className={hideLegend ? 'sr-only' : 'nx-region__legend'}>
        {t('nx.region.legend', 'Your account region')}
      </legend>
      <p className={hideLegend ? 'sr-only' : 'nx-region__help'} id={`${name}-help`}>
        {t('nx.region.help', 'Pick the region of the account you will redeem on.')}
      </p>

      <div className="nx-region__options">
        {regions.map((region) => {
          const checked = value === region.key;
          return (
            <label
              key={region.key}
              className={`nx-region__option${checked ? ' is-checked' : ''}`}
              data-region={region.key}
            >
              <input
                type="radio"
                className="nx-region__input"
                name={name}
                value={region.key}
                checked={checked}
                aria-describedby={`${name}-${region.key}-desc`}
                onChange={() => onChange(region.key)}
              />
              <span className="nx-region__mark">
                <RegionIcon region={region.key} className="nx-region__flag" />
              </span>
              <span className="nx-region__text">
                <span className="nx-region__label">{t(`nx.region.${region.key}`, region.key)}</span>
                <span className="nx-region__desc" id={`${name}-${region.key}-desc`}>
                  {t(`nx.region.${region.key}.desc`, '')}
                </span>
              </span>
              <span className="nx-region__state" aria-hidden="true">
                {checked && (
                  <>
                    <CheckIcon className="nx-region__check" />
                    <span>{t('nx.region.selected', 'Selected')}</span>
                  </>
                )}
              </span>
            </label>
          );
        })}
      </div>

      {value && (
        // Phones hide each tile's description; the chosen one is repeated here.
        <p className="nx-region__chosen-desc" aria-hidden="true">
          {t(`nx.region.${value}.desc`, '')}
        </p>
      )}

      {value && (
        <button type="button" className="nx-region__clear" onClick={() => onChange(null)}>
          {t('nx.region.clear', 'Clear region')}
        </button>
      )}
    </fieldset>
  );
}
