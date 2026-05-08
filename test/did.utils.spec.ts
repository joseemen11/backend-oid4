import {
  extractAddressFromDid,
  isLacchainDid,
  normalizeDidAddress,
} from '../src/modules/verifier/utils/did.utils';

describe('did.utils', () => {
  const address = '0x1234567890123456789012345678901234567890';
  const mainDid = `did:lac:main:${address}`;
  const localDid = `did:lac:local:${address}`;
  const realLocalDid =
    'did:lac:local:0x18878a41df67c46b5f9a732d78497f28797aacb5';

  it('detects supported LACChain main and local DID formats', () => {
    expect(isLacchainDid(mainDid)).toBe(true);
    expect(isLacchainDid(localDid)).toBe(true);
    expect(isLacchainDid(`did:ethr:main:${address}`)).toBe(false);
  });

  it('extracts and normalizes an EVM address from main DID', () => {
    expect(extractAddressFromDid(mainDid)).toBe(address);
  });

  it('extracts and normalizes an EVM address from local DID', () => {
    expect(extractAddressFromDid(localDid)).toBe(address);
    expect(extractAddressFromDid(realLocalDid)).toBe(
      '0x18878A41Df67c46B5F9A732D78497f28797Aacb5',
    );
  });

  it('returns null for unsupported DID format', () => {
    expect(extractAddressFromDid('did:lac:test:0xabc')).toBeNull();
  });

  it('throws when DID cannot be normalized', () => {
    expect(() => normalizeDidAddress('did:example:123')).toThrow(
      'Unsupported DID format',
    );
  });
});
