import { Body, Controller, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { VerifierService } from '../application/verifier.service';
import { VerificationResult } from '../domain/verification-result.interface';
import { VerificationResultResponseDto } from './dto/verification-result-response.dto';
import { extractVerifiableCredentialFromPayload } from '../utils/vc-validation.utils';

@ApiTags('Verifier')
@Controller('verifier')
export class VerifierController {
  constructor(private readonly verifierService: VerifierService) {}

  @Post('verify-vc')
  @ApiBody({
    schema: {
      description:
        'Accepts either a raw Verifiable Credential object or an object with a `vc` property.',
      oneOf: [
        {
          type: 'object',
          properties: {
            '@context': { example: 'https://www.w3.org/2018/credentials/v1' },
            id: { example: '73bde252-cb3e-44ab-94f9-eba6a8a2f28d' },
            type: { example: 'VerifiableCredential' },
            issuer: {
              example: 'did:lac:local:0x18878a41df67c46b5f9a732d78497f28797aacb5',
            },
            issuanceDate: { example: '2026-05-07T21:24:05.544Z' },
            expirationDate: { example: '2027-05-07T21:24:05.544Z' },
            credentialSubject: {
              example: {
                id: 'did:lac:local:0xaeb24bb3a6c1024fbf384b005c32d739fb5c2bc8',
                data: 'anything',
              },
            },
            proof: {
              example: [
                {
                  id: 'did:lac:local:0x18878a41df67c46b5f9a732d78497f28797aacb5',
                  domain: '0xFc3d037706f6342782b3361214Da75E51835443B',
                  proofValue:
                    '0x24f67b93eb1e2c88bacdd88761abb086ac24bffcfa8bac446a9035f46d18f2bf3c4de8e2d9430bff52e7ebc5d33efeaaa355ba5e07b337deaa633701cee6157a1c',
                },
              ],
            },
          },
        },
        {
          type: 'object',
          properties: {
            vc: {
              type: 'object',
            },
          },
        },
      ],
    },
  })
  @ApiOkResponse({ type: VerificationResultResponseDto })
  verifyVc(@Body() body: unknown): Promise<VerificationResult> {
    return this.verifierService.verifyVc(
      extractVerifiableCredentialFromPayload(body),
    );
  }
}
