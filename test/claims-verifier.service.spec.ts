import { ConfigService } from '@nestjs/config';
import { ClaimsVerifierService } from '../src/modules/claims-verifier/application/claims-verifier.service';
import { ClaimsVerifierContract } from '../src/modules/claims-verifier/infrastructure/claims-verifier.contract';

describe('ClaimsVerifierService', () => {
  const claimsVerifierAddress = '0xFc3d037706f6342782b3361214Da75E51835443B';
  let contract: jest.Mocked<
    Pick<
      ClaimsVerifierContract,
      | 'verifyCredential'
      | 'verifySigner'
      | 'getContractCode'
      | 'getContractInfo'
      | 'buildCredentialSubjectHash'
      | 'getContractAddress'
    >
  >;
  let service: ClaimsVerifierService;
  let configService: Pick<ConfigService, 'getOrThrow'>;

  const vc = {
    '@context': 'https://www.w3.org/2018/credentials/v1',
    id: '73bde252-cb3e-44ab-94f9-eba6a8a2f28d',
    type: 'VerifiableCredential',
    issuer: 'did:lac:local:0x18878a41df67c46b5f9a732d78497f28797aacb5',
    issuanceDate: '2026-05-07T21:24:05.544Z',
    expirationDate: '2027-05-07T21:24:05.544Z',
    credentialSubject: {
      id: 'did:lac:local:0xaeb24bb3a6c1024fbf384b005c32d739fb5c2bc8',
      data: 'anything',
    },
    proof: [
      {
        id: 'did:lac:local:0x18878a41df67c46b5f9a732d78497f28797aacb5',
        domain: claimsVerifierAddress,
        proofValue:
          '0x24f67b93eb1e2c88bacdd88761abb086ac24bffcfa8bac446a9035f46d18f2bf3c4de8e2d9430bff52e7ebc5d33efeaaa355ba5e07b337deaa633701cee6157a1c',
      },
    ],
  } as const;

  beforeEach(() => {
    contract = {
      verifyCredential: jest.fn(),
      verifySigner: jest.fn(),
      getContractCode: jest.fn(),
      getContractInfo: jest.fn(),
      buildCredentialSubjectHash: jest.fn(() => '0xhashed'),
      getContractAddress: jest.fn(() => claimsVerifierAddress),
    };
    configService = {
      getOrThrow: jest.fn((key: string) => {
        if (key === 'blockchain.blockchainRpcUrl') {
          return 'https://bcc6xd8m-8545.brs.devtunnels.ms/';
        }

        return claimsVerifierAddress;
      }),
    };
    service = new ClaimsVerifierService(
      contract as unknown as ClaimsVerifierContract,
      configService as ConfigService,
    );
  });

  it('extracts issuer and subject local dids into the verify payload', () => {
    const payload = service.buildVerifyPayload(vc);

    expect(payload.issuerAddress.toLowerCase()).toBe(
      '0x18878a41df67c46b5f9a732d78497f28797aacb5',
    );
    expect(payload.subjectAddress.toLowerCase()).toBe(
      '0xaeb24bb3a6c1024fbf384b005c32d739fb5c2bc8',
    );
    expect(payload.data).toBe('0xhashed');
  });

  it('selects proof[0] as the issuer proof', () => {
    const proof = service.getPrimaryProof(vc);

    expect(proof?.proofValue).toBe(vc.proof[0].proofValue);
  });

  it('validates proof domain against claims verifier address', () => {
    expect(service.matchesProofDomain(claimsVerifierAddress)).toBe(true);
    expect(
      service.matchesProofDomain('0x0000000000000000000000000000000000000001'),
    ).toBe(false);
  });

  it('builds the expected verifyCredential payload', () => {
    const payload = service.buildVerifyPayload(vc);

    expect(payload).toMatchObject({
      data: '0xhashed',
      proofDomain: claimsVerifierAddress,
    });
    expect(payload.issuerAddress.toLowerCase()).toBe(
      '0x18878a41df67c46b5f9a732d78497f28797aacb5',
    );
    expect(payload.subjectAddress.toLowerCase()).toBe(
      '0xaeb24bb3a6c1024fbf384b005c32d739fb5c2bc8',
    );
    expect(payload.issuanceUnix).toBe(
      Math.round(new Date(vc.issuanceDate).getTime() / 1000),
    );
    expect(payload.expirationUnix).toBe(
      Math.round(new Date(vc.expirationDate).getTime() / 1000),
    );
  });

  it('maps the claims verifier contract tuple result', async () => {
    contract.verifyCredential.mockResolvedValue([true, true, true, true, true]);

    await expect(service.verifyCredential(vc)).resolves.toMatchObject({
      credentialExists: true,
      isNotRevoked: true,
      issuerSignatureValid: true,
      additionalSigners: true,
      isNotExpired: true,
      proofDomainMatchesClaimsVerifier: true,
      claimsVerifierAddress,
    });
  });
});
