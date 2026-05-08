import { getAddress, isAddress } from 'ethers';

const LACCHAIN_DID_PATTERN = /^did:lac:(main|local):(0x[a-fA-F0-9]{40})$/;

export function isLacchainDid(did: string): boolean {
  return LACCHAIN_DID_PATTERN.test(did);
}

export function extractAddressFromDid(did: string): string | null {
  const match = did.match(LACCHAIN_DID_PATTERN);

  if (!match) {
    return null;
  }

  const address = match[2];
  return isAddress(address) ? getAddress(address) : null;
}

export function normalizeDidAddress(did: string): string {
  const address = extractAddressFromDid(did);

  if (!address) {
    throw new Error(
      'Unsupported DID format. Expected did:lac:main:0x... or did:lac:local:0x...',
    );
  }

  return address;
}
