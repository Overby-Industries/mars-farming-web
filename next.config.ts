import type { NextConfig } from 'next';

// A portal build (NEXT_PUBLIC_PORTAL=gamepix, made by scripts/package-gamepix.mjs) is uploaded as a ZIP and served from a folder
// of the portal's choosing, so it must load its own files by relative paths.
const portal = process.env.NEXT_PUBLIC_PORTAL === 'gamepix';

// The game runs wholly in the browser, so the site is exported as plain files that any host can serve.
const nextConfig: NextConfig = {
  output: 'export',
  reactStrictMode: true,
  agentRules: false, // do not write AGENTS.md notes for AI tools into the repository while developing
  ...(portal ? { assetPrefix: './' } : {}),
};

export default nextConfig;
