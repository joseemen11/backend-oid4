export interface CredentialSubject {
  id?: string;
  [key: string]: unknown;
}

export interface CredentialProof {
  id?: string;
  type?: string;
  proofPurpose?: string;
  verificationMethod?: string;
  domain?: string;
  proofValue?: string;
  [key: string]: unknown;
}

export interface VerifiableCredential {
  '@context'?: string | string[] | Record<string, unknown> | Array<string | Record<string, unknown>>;
  id?: string;
  type?: string | string[];
  issuer?: string | { id?: string; [key: string]: unknown };
  issuanceDate?: string;
  expirationDate?: string;
  credentialSubject?: CredentialSubject | CredentialSubject[];
  proof?: CredentialProof | CredentialProof[];
  [key: string]: unknown;
}
