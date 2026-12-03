/** Static export for GitHub Pages. NEXT_PUBLIC_BASE_PATH is set by the deploy workflow (e.g. "/my-repo"). */
const base = process.env.NEXT_PUBLIC_BASE_PATH || '';
module.exports = {
  output: 'export',
  basePath: base,
  assetPrefix: base || undefined,
  images: { unoptimized: true },
  trailingSlash: true,
  reactStrictMode: false,
  webpack: (c) => { c.resolve.alias.canvas = false; c.resolve.alias.encoding = false; return c; },
};
