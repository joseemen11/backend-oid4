import { ApiProperty } from '@nestjs/swagger';

export class ClaimsVerificationResponseDto {
  @ApiProperty({ example: true })
  credentialExists: boolean;

  @ApiProperty({ example: true })
  isNotRevoked: boolean;

  @ApiProperty({ example: true })
  issuerSignatureValid: boolean;

  @ApiProperty({ example: true })
  additionalSigners: boolean;

  @ApiProperty({ example: true })
  isNotExpired: boolean;

  @ApiProperty({ example: true })
  proofDomainMatchesClaimsVerifier: boolean;

  @ApiProperty({ example: '2026-05-07T21:24:05.544Z' })
  checkedAt: string;

  @ApiProperty({ example: '0xFc3d037706f6342782b3361214Da75E51835443B' })
  claimsVerifierAddress: string;

  @ApiProperty({ example: 'Proof domain does not match ClaimsVerifier address', required: false })
  error?: string;
}
