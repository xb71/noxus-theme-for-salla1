import { useTwilight } from '@salla.sa/twilight-theme-engine/providers';
import { useHeaderMenu } from './useHeaderMenu';

/**
 * Whether the nav drawer (`HeaderNav`) has anything to show: the store's header
 * menu, or one of its footer switchers (language, branch, currency). Its triggers
 * hide when it would open empty. True until the menu loads, so they don't flash
 * out and back in on stores that have one.
 */
export function useNavHasContent(): boolean {
  const { store } = useTwilight();
  const { items, isSuccess } = useHeaderMenu();
  const hasSwitchers = Boolean(
    store?.settings?.is_multilingual || store?.scope || store?.settings?.currencies_enabled
  );
  return !isSuccess || hasSwitchers || items.length > 0;
}
