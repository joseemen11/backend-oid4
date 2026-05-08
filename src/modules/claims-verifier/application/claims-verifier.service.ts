import {
  BadGatewayException,
  BadRequestException,
  Injectable,
  Logger,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { getAddress, isAddress } from 'ethers';
import { ClaimsVerificationResult } from '../domain/claims-verification-result.interface';
import { SignerVerificationResult } from '../domain/signer-verification-result.interface';
import {
  ClaimsVerifierContract,
  ClaimsVerifyCredentialPayload,
} from '../infrastructure/claims-verifier.contract';
import {
  CredentialProof,
  VerifiableCredential,
} from '../../verifier/domain/verifiable-credential.interface';
import { extractAddressFromDid } from '../../verifier/utils/did.utils';

@Injectable()
export class ClaimsVerifierService implements OnModuleInit {
  private readonly logger = new Logger(ClaimsVerifierService.name);
  private readonly rpcUrl: string;
  private readonly claimsVerifierAddress: string;

  constructor(
    private readonly claimsVerifierContract: ClaimsVerifierContract,
    private readonly configService: ConfigService,
  ) {
    this.rpcUrl = this.configService.getOrThrow<string>('blockchain.blockchainRpcUrl');
    this.claimsVerifierAddress = this.configService.getOrThrow<string>(
      'blockchain.claimsVerifierAddress',
    );
  }

  onModuleInit(): void {
    this.logger.log(`Claims Verifier RPC URL: ${this.rpcUrl}`);
    this.logger.log(`Claims Verifier contract address: ${this.claimsVerifierAddress}`);
    this.logger.log(
      `Claims Verifier contract address valid: ${isAddress(this.claimsVerifierAddress)}`,
    );
  }

  async verifyCredential(
    vc: VerifiableCredential,
  ): Promise<ClaimsVerificationResult> {
    const checkedAt = new Date().toISOString();
    const payload = this.buildVerifyPayload(vc);
    const proofDomainMatchesClaimsVerifier = this.matchesProofDomain(
      payload.proofDomain,
    );

    if (!proofDomainMatchesClaimsVerifier) {
      return {
        credentialExists: false,
        isNotRevoked: false,
        issuerSignatureValid: false,
        additionalSigners: false,
        isNotExpired: false,
        proofDomainMatchesClaimsVerifier,
        checkedAt,
        claimsVerifierAddress: this.claimsVerifierContract.getContractAddress(),
        error: 'Proof domain does not match ClaimsVerifier address',
      };
    }

    try {
      const result = await this.claimsVerifierContract.verifyCredential(payload);

      return {
        credentialExists: result[0],
        isNotRevoked: result[1],
        issuerSignatureValid: result[2],
        additionalSigners: result[3],
        isNotExpired: result[4],
        proofDomainMatchesClaimsVerifier,
        checkedAt,
        claimsVerifierAddress: this.claimsVerifierContract.getContractAddress(),
      };
    } catch (error) {
      this.logger.error(
        `ClaimsVerifier verifyCredential failed: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
      throw new BadGatewayException(
        'ClaimsVerifier contract did not respond as expected',
      );
    }
  }

  async verifyAdditionalSigners(
    vc: VerifiableCredential,
  ): Promise<SignerVerificationResult[]> {
    const proofs = this.getProofs(vc);

    if (proofs.length <= 1) {
      return [];
    }

    const payload = this.buildVerifyPayload(vc);

    return Promise.all(
      proofs.slice(1).map(async (proof) => {
        try {
          const verified = await this.claimsVerifierContract.verifySigner({
            ...payload,
            proofValue: String(proof.proofValue ?? ''),
          });

          return {
            signerDid: proof.id,
            signerAddress: proof.id ? extractAddressFromDid(proof.id) ?? undefined : undefined,
            verified: Boolean(verified),
          };
        } catch (error) {
          return {
            signerDid: proof.id,
            signerAddress: proof.id ? extractAddressFromDid(proof.id) ?? undefined : undefined,
            verified: false,
            error: error instanceof Error ? error.message : String(error),
          };
        }
      }),
    );
  }

  async getContractInfo(): Promise<unknown> {
    try {
      return await this.claimsVerifierContract.getContractInfo();
    } catch (error) {
      throw new BadGatewayException(
        `ClaimsVerifier contract info is not available: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }
  }

  async checkContractCode(): Promise<unknown> {
    try {
      return await this.claimsVerifierContract.getContractCode();
    } catch (error) {
      throw new BadGatewayException(
        `ClaimsVerifier contract code is not available: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }
  }

  getClaimsVerifierAddress(): string {
    return this.claimsVerifierContract.getContractAddress();
  }

  buildVerifyPayload(
    vc: VerifiableCredential,
  ): ClaimsVerifyCredentialPayload & { proofDomain?: string } {
    const issuerDid = this.getIssuerDid(vc);
    const subjectDid = this.getSubjectDid(vc);
    const issuerAddress = issuerDid ? extractAddressFromDid(issuerDid) : null;
    const subjectAddress = subjectDid ? extractAddressFromDid(subjectDid) : null;
    const issuerProof = this.getPrimaryProof(vc);
    const issuanceUnix = this.toUnixSeconds(vc.issuanceDate, 'issuanceDate');
    const expirationUnix = this.toUnixSeconds(
      vc.expirationDate,
      'expirationDate',
    );

    if (!issuerDid || !issuerAddress) {
      throw new BadRequestException('Credential issuer DID is missing or invalid');
    }

    if (!subjectDid || !subjectAddress) {
      throw new BadRequestException(
        'Credential subject DID is missing or invalid for ClaimsVerifier',
      );
    }

    if (!issuerProof || typeof issuerProof.proofValue !== 'string') {
      throw new BadRequestException(
        'Credential proof is missing or does not include proofValue',
      );
    }

    return {
      issuerAddress,
      subjectAddress,
      data: this.claimsVerifierContract.buildCredentialSubjectHash(
        vc.credentialSubject,
      ),
      issuanceUnix,
      expirationUnix,
      proofValue: issuerProof.proofValue,
      proofDomain:
        typeof issuerProof.domain === 'string' ? issuerProof.domain : undefined,
    };
  }

  matchesProofDomain(domain?: string): boolean {
    if (!domain || !isAddress(domain)) {
      return false;
    }

    return getAddress(domain) === this.claimsVerifierContract.getContractAddress();
  }

  getPrimaryProof(vc: VerifiableCredential): CredentialProof | null {
    if (!vc.proof) {
      return null;
    }

    if (Array.isArray(vc.proof)) {
      return (vc.proof[0] as CredentialProof | undefined) ?? null;
    }

    return vc.proof as CredentialProof;
  }

  private getProofs(vc: VerifiableCredential): CredentialProof[] {
    if (!vc.proof) {
      return [];
    }

    return Array.isArray(vc.proof)
      ? (vc.proof as CredentialProof[])
      : [vc.proof as CredentialProof];
  }

  private getIssuerDid(vc: VerifiableCredential): string | null {
    if (typeof vc.issuer === 'string') {
      return vc.issuer;
    }

    if (vc.issuer && typeof vc.issuer === 'object' && typeof vc.issuer.id === 'string') {
      return vc.issuer.id;
    }

    return null;
  }

  private getSubjectDid(vc: VerifiableCredential): string | null {
    if (
      vc.credentialSubject &&
      !Array.isArray(vc.credentialSubject) &&
      typeof vc.credentialSubject.id === 'string'
    ) {
      return vc.credentialSubject.id;
    }

    return null;
  }

  private toUnixSeconds(value: string | undefined, field: string): number {
    if (!value) {
      throw new BadRequestException(`Credential ${field} is required`);
    }

    const time = new Date(value).getTime();

    if (Number.isNaN(time)) {
      throw new BadRequestException(`Credential ${field} is invalid`);
    }

    return Math.round(time / 1000);
  }
}
