import { ApiProperty } from '@nestjs/swagger';
import { ClaimsVerificationResponseDto } from '../../../claims-verifier/presentation/dto/claims-verification-response.dto';
import { TrustEntityResponseDto } from '../../../trust-registry/presentation/dto/trust-entity-response.dto';

class VerificationChecksResponseDto {
  @ApiProperty({ example: true })
  structureValid: boolean;

  @ApiProperty({ example: true })
  issuerExtracted: boolean;

  @ApiProperty({ example: true })
  issuerAddressValid: boolean;

  @ApiProperty({ example: true })
  credentialNotExpired: boolean;

  @ApiProperty({ example: true })
  proofPresent: boolean;

  @ApiProperty({ example: true })
  proofDomainMatchesClaimsVerifier: boolean;

  @ApiProperty({ example: true })
  credentialExists: boolean;

  @ApiProperty({ example: true })
  isNotRevoked: boolean;

  @ApiProperty({ example: true })
  issuerSignatureValid: boolean;

  @ApiProperty({ example: true })
  claimsVerifierNotExpired: boolean;

  @ApiProperty({ example: true })
  issuerTrusted: boolean;
}

class IssuerResponseDto {
  @ApiProperty({ example: 'did:lac:main:0x1234567890123456789012345678901234567890' })
  did: string;

  @ApiProperty({ example: '0x1234567890123456789012345678901234567890' })
  address: string;
}

class VerificationMetadataResponseDto {
  @ApiProperty({ example: '2026-01-01T00:00:00.000Z' })
  verifiedAt: string;

  @ApiProperty({ example: 'HTTP_JSON_PRESENTATION_POC' })
  mode: string;

  @ApiProperty({ example: false })
  oid4vpImplemented: boolean;
}

export class VerificationResultResponseDto {
  @ApiProperty({ example: true })
  valid: boolean;

  @ApiProperty({ example: 'Credential processed. Some checks failed.' })
  message: string;

  @ApiProperty({ type: VerificationChecksResponseDto })
  checks: VerificationChecksResponseDto;

  @ApiProperty({
    example: [
      'ClaimsVerifier validation failed: ClaimsVerifier contract did not respond as expected',
    ],
  })
  warnings: string[];

  @ApiProperty({ type: IssuerResponseDto, required: false })
  issuer?: IssuerResponseDto;

  @ApiProperty({ type: ClaimsVerificationResponseDto, required: false })
  claimsVerifier?: ClaimsVerificationResponseDto;

  @ApiProperty({ type: TrustEntityResponseDto, required: false })
  trustRegistry?: TrustEntityResponseDto;

  @ApiProperty({ type: VerificationMetadataResponseDto })
  metadata: VerificationMetadataResponseDto;
}
