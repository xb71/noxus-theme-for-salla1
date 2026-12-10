import { useRouterState } from '@tanstack/react-router';

export interface RouteLocation {
  pathname: string;
  /** Raw query string, with its leading `?` when there is one. */
  searchStr: string;
  /** One query parameter as a string, or null (`?region=sa` → `param('region')`). */
  param: (name: string) => string | null;
}

/**
 * The router's current location, re-read on every navigation, including one
 * that only changes the query string. (The engine's `useLocation` keeps the
 * location it rendered with until the route changes, so a `?region=` change
 * would not reach the component.)
 */
export function useRouteLocation(): RouteLocation {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const searchStr = useRouterState({ select: (s) => s.location.searchStr ?? '' });
  const param = (name: string) => new URLSearchParams(searchStr).get(name);
  return { pathname, searchStr, param };
}
