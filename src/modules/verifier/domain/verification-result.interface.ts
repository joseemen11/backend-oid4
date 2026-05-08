import { ClaimsVerificationResult } from '../../claims-verifier/domain/claims-verification-result.interface';
import { TrustEntity } from '../../trust-registry/domain/trust-entity.interface';
import { VerificationChecks } from './verification-checks.interface';

export interface VerificationResult {
  valid: boolean;
  message: string;
  checks: VerificationChecks;
  warnings: string[];
  issuer?: {
    did: string;
    address: string;
  };
  claimsVerifier?: ClaimsVerificationResult;
  trustRegistry?: TrustEntity;
  metadata: {
    verifiedAt: string;
    mode: 'HTTP_JSON_PRESENTATION_POC';
    oid4vpImplemented: false;
  };
}
