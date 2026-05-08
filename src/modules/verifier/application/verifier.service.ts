import { Injectable, Logger } from '@nestjs/common';
import { ClaimsVerifierService } from '../../claims-verifier/application/claims-verifier.service';
import { ClaimsVerificationResult } from '../../claims-verifier/domain/claims-verification-result.interface';
import { TrustRegistryService } from '../../trust-registry/application/trust-registry.service';
import { VerifiableCredential } from '../domain/verifiable-credential.interface';
import { VerificationChecks } from '../domain/verification-checks.interface';
import { VerificationResult } from '../domain/verification-result.interface';
import { extractAddressFromDid } from '../utils/did.utils';
import {
  hasProof,
  hasValidVcStructure,
  isCredentialExpired,
} from '../utils/vc-validation.utils';

@Injectable()
export class VerifierService {
  private readonly logger = new Logger(VerifierService.name);

  constructor(
    private readonly trustRegistryService: TrustRegistryService,
    private readonly claimsVerifierService: ClaimsVerifierService,
  ) {}

  async verifyVc(vc: unknown): Promise<VerificationResult> {
    const warnings: string[] = [];

    const checks: VerificationChecks = {
      structureValid: hasValidVcStructure(vc),
      issuerExtracted: false,
      issuerAddressValid: false,
      credentialNotExpired: false,
      proofPresent: false,
      proofDomainMatchesClaimsVerifier: false,
      credentialExists: false,
      isNotRevoked: false,
      issuerSignatureValid: false,
      claimsVerifierNotExpired: false,
      issuerTrusted: false,
    };

    const resultBase = (): Omit<VerificationResult, 'valid' | 'message'> => ({
      checks,
      warnings,
      metadata: {
        verifiedAt: new Date().toISOString(),
        mode: 'HTTP_JSON_PRESENTATION_POC',
        oid4vpImplemented: false,
      },
    });

    if (!checks.structureValid) {
      return this.buildResult(false, 'Credential structure is invalid', resultBase());
    }

    const credential = vc as VerifiableCredential;
    const issuerDid = this.getIssuerDid(credential);
    checks.issuerExtracted = Boolean(issuerDid);
    checks.credentialNotExpired = !isCredentialExpired(credential.expirationDate);
    checks.proofPresent = hasProof(credential);

    if (!credential.expirationDate) {
      warnings.push(
        'Credential does not include expirationDate. Treated as not expired for PoC checks.',
      );
    }

    if (!issuerDid) {
      return this.buildResult(false, 'Credential issuer was not found', resultBase());
    }

    const issuerAddress = extractAddressFromDid(issuerDid);
    checks.issuerAddressValid = Boolean(issuerAddress);

    if (!issuerAddress) {
      return this.buildResult(false, 'Credential issuer DID format is not supported', {
        ...resultBase(),
        issuer: { did: issuerDid, address: '' },
      });
    }

    const claimsVerifierResult = await this.runClaimsVerifierChecks(
      credential,
      warnings,
    );
    checks.proofDomainMatchesClaimsVerifier =
      claimsVerifierResult.proofDomainMatchesClaimsVerifier;
    checks.credentialExists = claimsVerifierResult.credentialExists;
    checks.isNotRevoked = claimsVerifierResult.isNotRevoked;
    checks.issuerSignatureValid = claimsVerifierResult.issuerSignatureValid;
    checks.claimsVerifierNotExpired = claimsVerifierResult.isNotExpired;

    const trustEntity = await this.trustRegistryService.getEntity(issuerAddress);
    checks.issuerTrusted = trustEntity.isTrusted;

    const valid =
      checks.structureValid &&
      checks.issuerAddressValid &&
      checks.proofPresent &&
      checks.proofDomainMatchesClaimsVerifier &&
      checks.credentialExists &&
      checks.isNotRevoked &&
      checks.issuerSignatureValid &&
      checks.claimsVerifierNotExpired &&
      checks.issuerTrusted;
    const message = valid
      ? 'Credential verified successfully.'
      : 'Credential processed. Some checks failed.';

    if (!valid) {
      this.logger.warn(
        `VC verification failed for issuer ${issuerAddress}. Checks: ${JSON.stringify(checks)}`,
      );
    }

    return this.buildResult(valid, message, {
      ...resultBase(),
      issuer: { did: issuerDid, address: issuerAddress },
      claimsVerifier: claimsVerifierResult,
      trustRegistry: trustEntity,
    });
  }

  private async runClaimsVerifierChecks(
    credential: VerifiableCredential,
    warnings: string[],
  ): Promise<ClaimsVerificationResult> {
    try {
      const result = await this.claimsVerifierService.verifyCredential(credential);

      if (result.error) {
        warnings.push(result.error);
      }

      return result;
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'ClaimsVerifier validation failed';
      warnings.push(`ClaimsVerifier validation failed: ${message}`);

      return {
        credentialExists: false,
        isNotRevoked: false,
        issuerSignatureValid: false,
        additionalSigners: false,
        isNotExpired: false,
        proofDomainMatchesClaimsVerifier: false,
        checkedAt: new Date().toISOString(),
        claimsVerifierAddress:
          this.claimsVerifierService.getClaimsVerifierAddress(),
        error: message,
      };
    }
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

  private buildResult(
    valid: boolean,
    message: string,
    data: Omit<VerificationResult, 'valid' | 'message'>,
  ): VerificationResult {
    return {
      valid,
      message,
      ...data,
    };
  }
}
