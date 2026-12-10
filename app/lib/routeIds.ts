// Same path string as `createFileRoute(...)` in `app/routes/$slug.p$id.tsx`.
export const PRODUCT_ROUTE_ID = '/{-$locale}/$slug/p{$id}';

// Same path string as `createFileRoute(...)` in `app/routes/index.tsx`.
export const HOME_ROUTE_ID = '/{-$locale}/';

// Product listings the engine serves (no file in app/routes): the same path
// strings its generated route files pass to `createFileRoute`.
export const LISTING_ROUTE_IDS = [
  '/{-$locale}/$slug/c{$id}',
  '/{-$locale}/products',
  '/{-$locale}/search',
  '/{-$locale}/offers',
  '/{-$locale}/latest-products',
  '/{-$locale}/most-sales-products',
  '/{-$locale}/tags/$id',
  '/{-$locale}/$slug/tag-{$id}',
  '/{-$locale}/brands/$id',
  '/{-$locale}/$slug/brand-{$id}',
] as const;
