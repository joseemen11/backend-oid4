import {
  hasProof,
  hasValidVcStructure,
  isCredentialExpired,
} from '../src/modules/verifier/utils/vc-validation.utils';

describe('vc-validation.utils', () => {
  it('validates minimal VC structure', () => {
    expect(
      hasValidVcStructure({
        '@context': 'https://www.w3.org/2018/credentials/v1',
        type: ['VerifiableCredential'],
        issuer: 'did:lac:main:0x1234567890123456789012345678901234567890',
        credentialSubject: { id: 'subject' },
      }),
    ).toBe(true);

    expect(hasValidVcStructure({ issuer: 'issuer' })).toBe(false);
  });

  it('detects object and array proof values', () => {
    expect(hasProof({ proof: { proofValue: '0xabc' } })).toBe(true);
    expect(hasProof({ proof: [{ proofValue: '0xabc' }] })).toBe(true);
    expect(hasProof({ proof: [] })).toBe(false);
    expect(hasProof({})).toBe(false);
  });

  it('treats missing expirationDate as not expired', () => {
    expect(isCredentialExpired()).toBe(false);
  });

  it('detects expired, future and invalid dates', () => {
    expect(isCredentialExpired('2000-01-01T00:00:00.000Z')).toBe(true);
    expect(isCredentialExpired('2999-01-01T00:00:00.000Z')).toBe(false);
    expect(isCredentialExpired('not-a-date')).toBe(true);
  });
});
