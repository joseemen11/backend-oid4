export interface ClaimsVerificationResult {
  credentialExists: boolean;
  isNotRevoked: boolean;
  issuerSignatureValid: boolean;
  additionalSigners: boolean;
  isNotExpired: boolean;
  proofDomainMatchesClaimsVerifier: boolean;
  checkedAt: string;
  claimsVerifierAddress: string;
  error?: string;
}
