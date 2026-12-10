// Tailwind for critical-listing.scss: the theme's setup, scanning only a product listing's first-screen components.
const fs = require('fs');
const path = require('path');
const base = require('../../tailwind.config.cjs');

// Engine sources: live in the monorepo, else the copy its package ships.
const engineSrc = path.join(__dirname, '../../../theme-engine/src');
const engine = fs.existsSync(engineSrc)
  ? engineSrc
  : path.join(__dirname, '../../node_modules/@salla.sa/twilight-theme-engine/tailwind');

module.exports = {
  ...base,
  content: [
    './app/routes/__root.tsx',
    './app/components/layout/**/*.{ts,tsx}',
    './app/components/product/{ProductCard,ProductListPage,ProductListSkeleton,BrandHeader,WishlistHeartButton,PriceAmount}.tsx',
    './app/components/noxus/**/*.{ts,tsx}',
    // The header's logo: its light/dark swap must be in the first paint.
    './app/components/common/StoreLogo.tsx',
    `${engine}/components/layout/**/*`,
    `${engine}/components/product/ProductCard.*`,
    `${engine}/components/common/{BreadcrumbTrail,NoContent,Image,Link}.*`,
    `${engine}/routes/product-listing/**/*`,
    // The SDK's server skeletons, which stand in for its components until they load.
    './node_modules/@salla.sa/twilight-components-react/dist/skeletons/**/*.js',
  ],
};
