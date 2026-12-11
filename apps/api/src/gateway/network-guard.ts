import { lookup as dnsLookup, type LookupAddress } from 'dns';
import type { LookupFunction } from 'net';
import ipaddr from 'ipaddr.js';

export class BlockedDestinationError extends Error {
  constructor(host: string) {
    super(`Refusing to connect to non-public address ${host}`);
    this.name = 'BlockedDestinationError';
  }
}

export function isPublicAddress(ip: string): boolean {
  if (!ipaddr.isValid(ip)) return false;
  let parsed = ipaddr.parse(ip);
  if (parsed.kind() === 'ipv6' && (parsed as ipaddr.IPv6).isIPv4MappedAddress()) {
    parsed = (parsed as ipaddr.IPv6).toIPv4Address();
  }
  return parsed.range() === 'unicast';
}

export const publicOnlyLookup: LookupFunction = (hostname, options, callback) => {
  dnsLookup(hostname, { ...options, all: true }, (error, addresses: LookupAddress[]) => {
    if (error) return callback(error, '', 0);
    if (addresses.length === 0 || addresses.some(({ address }) => !isPublicAddress(address))) {
      return callback(new BlockedDestinationError(hostname), '', 0);
    }
    if (options.all) {
      return (callback as unknown as (err: null, addresses: LookupAddress[]) => void)(null, addresses);
    }
    callback(null, addresses[0].address, addresses[0].family);
  });
};
