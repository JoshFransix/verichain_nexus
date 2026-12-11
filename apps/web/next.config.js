//@ts-check

const { composePlugins, withNx } = require('@nx/next');

/**
 * @type {import('@nx/next/plugins/with-nx').WithNxOptions}
 **/
const nextConfig = {
  nx: {},
  transpilePackages: ['@verichain-nexus/contracts', '@verichain-nexus/types'],
};

module.exports = composePlugins(withNx)(nextConfig);
