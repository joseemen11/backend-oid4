import { ClaimsVerifierService } from '../src/modules/claims-verifier/application/claims-verifier.service';
import { TrustRegistryService } from '../src/modules/trust-registry/application/trust-registry.service';
import { VerifierService } from '../src/modules/verifier/application/verifier.service';

describe('VerifierService', () => {
  const issuerAddress = '0x1234567890123456789012345678901234567890';
  const issuerDid = `did:lac:main:${issuerAddress}`;
  let claimsVerifierService: jest.Mocked<
    Pick<ClaimsVerifierService, 'verifyCredential' | 'getClaimsVerifierAddress'>
  >;
  let trustRegistryService: jest.Mocked<Pick<TrustRegistryService, 'getEntity'>>;
  let service: VerifierService;

  beforeEach(() => {
    claimsVerifierService = {
      verifyCredential: jest.fn(),
      getClaimsVerifierAddress: jest.fn(
        () => '0xFc3d037706f6342782b3361214Da75E51835443B',
      ),
    };
    trustRegistryService = {
      getEntity: jest.fn(),
    };
    service = new VerifierService(
      trustRegistryService as unknown as TrustRegistryService,
      claimsVerifierService as unknown as ClaimsVerifierService,
    );
  });

  it('returns valid when PoC checks pass', async () => {
    claimsVerifierService.verifyCredential.mockResolvedValue({
      credentialExists: true,
      isNotRevoked: true,
      issuerSignatureValid: true,
      additionalSigners: true,
      isNotExpired: true,
      proofDomainMatchesClaimsVerifier: true,
      checkedAt: '2026-05-07T21:24:05.544Z',
      claimsVerifierAddress: '0xFc3d037706f6342782b3361214Da75E51835443B',
    });
    trustRegistryService.getEntity.mockResolvedValue({
      address: issuerAddress,
      did: issuerDid,
      hash: '0xhash',
      expires: '32503680000',
      expiresAt: '3000-01-01T00:00:00.000Z',
      status: 1,
      statusLabel: 'ACTIVE',
      exists: true,
      isActive: true,
      isRevoked: false,
      isExpired: false,
      isTrusted: true,
    });

    const result = await service.verifyVc({
      '@context': 'https://www.w3.org/2018/credentials/v1',
      type: ['VerifiableCredential'],
      issuer: issuerDid,
      expirationDate: '2999-01-01T00:00:00.000Z',
      credentialSubject: { id: 'subject' },
      proof: { proofValue: '0xabc' },
    });

    expect(result.valid).toBe(true);
    expect(result.checks).toEqual({
      structureValid: true,
      issuerExtracted: true,
      issuerAddressValid: true,
      credentialNotExpired: true,
      proofPresent: true,
      proofDomainMatchesClaimsVerifier: true,
      credentialExists: true,
      isNotRevoked: true,
      issuerSignatureValid: true,
      claimsVerifierNotExpired: true,
      issuerTrusted: true,
    });
  });

  it('returns invalid without throwing for unsupported issuer DID', async () => {
    const result = await service.verifyVc({
      '@context': 'https://www.w3.org/2018/credentials/v1',
      type: ['VerifiableCredential'],
      issuer: 'did:example:issuer',
      credentialSubject: { id: 'subject' },
      proof: { proofValue: '0xabc' },
    });

    expect(result.valid).toBe(false);
    expect(result.checks.issuerExtracted).toBe(true);
    expect(result.checks.issuerAddressValid).toBe(false);
    expect(trustRegistryService.getEntity).not.toHaveBeenCalled();
    expect(claimsVerifierService.verifyCredential).not.toHaveBeenCalled();
  });

  it('returns invalid when structure is incomplete', async () => {
    const result = await service.verifyVc({ issuer: issuerDid });

    expect(result.valid).toBe(false);
    expect(result.checks.structureValid).toBe(false);
  });

  it('returns invalid when claims verifier passes but issuer is not trusted', async () => {
    claimsVerifierService.verifyCredential.mockResolvedValue({
      credentialExists: true,
      isNotRevoked: true,
      issuerSignatureValid: true,
      additionalSigners: true,
      isNotExpired: true,
      proofDomainMatchesClaimsVerifier: true,
      checkedAt: '2026-05-07T21:24:05.544Z',
      claimsVerifierAddress: '0xFc3d037706f6342782b3361214Da75E51835443B',
    });
    trustRegistryService.getEntity.mockResolvedValue({
      address: issuerAddress,
      did: issuerDid,
      hash: '0xhash',
      expires: '0',
      expiresAt: null,
      status: 0,
      statusLabel: 'UNREGISTERED',
      exists: false,
      isActive: false,
      isRevoked: false,
      isExpired: false,
      isTrusted: false,
    });

    const result = await service.verifyVc({
      '@context': 'https://www.w3.org/2018/credentials/v1',
      type: ['VerifiableCredential'],
      issuer: issuerDid,
      issuanceDate: '2026-05-07T21:24:05.544Z',
      expirationDate: '2027-05-07T21:24:05.544Z',
      credentialSubject: {
        id: 'did:lac:local:0xaeb24bb3a6c1024fbf384b005c32d739fb5c2bc8',
      },
      proof: [
        {
          domain: '0xFc3d037706f6342782b3361214Da75E51835443B',
          proofValue: '0xabc',
        },
      ],
    });

    expect(result.valid).toBe(false);
    expect(result.checks.issuerTrusted).toBe(false);
    expect(result.checks.credentialExists).toBe(true);
    expect(result.claimsVerifier?.issuerSignatureValid).toBe(true);
  });
});
