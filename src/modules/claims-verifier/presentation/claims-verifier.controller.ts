import { Body, Controller, Get, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { ClaimsVerifierService } from '../application/claims-verifier.service';
import { ClaimsVerificationResult } from '../domain/claims-verification-result.interface';
import { ClaimsVerificationResponseDto } from './dto/claims-verification-response.dto';
import { extractVerifiableCredentialFromPayload } from '../../verifier/utils/vc-validation.utils';

@ApiTags('Claims Verifier')
@Controller('claims-verifier')
export class ClaimsVerifierController {
  constructor(
    private readonly claimsVerifierService: ClaimsVerifierService,
  ) {}

  @Get('contract-code')
  @ApiOkResponse({
    schema: {
      example: {
        contractAddress: '0xFc3d037706f6342782b3361214Da75E51835443B',
        rpcUrl: 'https://bcc6xd8m-8545.brs.devtunnels.ms/',
        hasCode: true,
        codeLength: 1234,
        code: '0x60806040...',
      },
    },
  })
  getContractCode(): Promise<unknown> {
    return this.claimsVerifierService.checkContractCode();
  }

  @Get('contract-info')
  @ApiOkResponse({
    schema: {
      example: {
        contractAddress: '0xFc3d037706f6342782b3361214Da75E51835443B',
        rpcUrl: 'https://bcc6xd8m-8545.brs.devtunnels.ms/',
        hasCode: true,
        codeLength: 1234,
      },
    },
  })
  getContractInfo(): Promise<unknown> {
    return this.claimsVerifierService.getContractInfo();
  }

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
  @ApiOkResponse({ type: ClaimsVerificationResponseDto })
  verifyVc(@Body() body: unknown): Promise<ClaimsVerificationResult> {
    return this.claimsVerifierService.verifyCredential(
      extractVerifiableCredentialFromPayload(body),
    );
  }
}
