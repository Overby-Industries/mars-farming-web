import type { NextConfig } from 'next';

// The game runs wholly in the browser, so the site is exported as plain files that any host can serve.
const nextConfig: NextConfig = {
  output: 'export',
  reactStrictMode: true,
  agentRules: false, // do not write AGENTS.md notes for AI tools into the repository while developing
};

export default nextConfig;
