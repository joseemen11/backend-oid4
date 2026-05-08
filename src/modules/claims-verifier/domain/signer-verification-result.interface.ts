export interface SignerVerificationResult {
  signerDid?: string;
  signerAddress?: string;
  verified: boolean;
  error?: string;
}
