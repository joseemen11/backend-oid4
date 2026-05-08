export interface VerificationChecks {
  structureValid: boolean;
  issuerExtracted: boolean;
  issuerAddressValid: boolean;
  credentialNotExpired: boolean;
  proofPresent: boolean;
  proofDomainMatchesClaimsVerifier: boolean;
  credentialExists: boolean;
  isNotRevoked: boolean;
  issuerSignatureValid: boolean;
  claimsVerifierNotExpired: boolean;
  issuerTrusted: boolean;
}
