//@ts-check

const { composePlugins, withNx } = require('@nx/next');

/**
 * @type {import('@nx/next/plugins/with-nx').WithNxOptions}
 **/
const apiOrigin = process.env.API_PROXY_URL ?? 'http://localhost:3333';

const nextConfig = {
  nx: {},
  transpilePackages: ['@verichain-nexus/contracts', '@verichain-nexus/types'],
  async rewrites() {
    return [{ source: '/api/:path*', destination: `${apiOrigin}/api/:path*` }];
  },
};

module.exports = composePlugins(withNx)(nextConfig);
