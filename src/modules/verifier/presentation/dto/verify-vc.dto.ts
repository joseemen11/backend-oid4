import { ApiProperty } from '@nestjs/swagger';
import { IsObject, IsNotEmpty } from 'class-validator';

export class VerifyVcDto {
  @ApiProperty({
    description:
      'Accepts either a raw Verifiable Credential object or an object with a `vc` property.',
    example: {
      '@context': 'https://www.w3.org/2018/credentials/v1',
      id: 'credential-id',
      type: ['VerifiableCredential'],
      issuer: 'did:lac:main:0x1234567890123456789012345678901234567890',
      issuanceDate: '2026-01-01T00:00:00.000Z',
      expirationDate: '2027-01-01T00:00:00.000Z',
      credentialSubject: {
        id: 'did:lac:main:0x0000000000000000000000000000000000000001',
      },
      proof: {
        type: 'EcdsaSecp256k1Signature2019',
        proofPurpose: 'assertionMethod',
        verificationMethod:
          'did:lac:main:0x1234567890123456789012345678901234567890#vm-0',
        proofValue: '0xabc',
      },
    },
  })
  @IsNotEmpty()
  @IsObject()
  vc?: Record<string, unknown>;
}
