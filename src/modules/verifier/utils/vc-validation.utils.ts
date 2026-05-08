import { VerifiableCredential } from '../domain/verifiable-credential.interface';

export function hasValidVcStructure(vc: unknown): vc is VerifiableCredential {
  if (!vc || typeof vc !== 'object') {
    return false;
  }

  const credential = vc as VerifiableCredential;

  return Boolean(
    credential['@context'] &&
      credential.type &&
      credential.issuer &&
      credential.credentialSubject,
  );
}

export function hasProof(vc: VerifiableCredential): boolean {
  if (!vc.proof) {
    return false;
  }

  if (Array.isArray(vc.proof)) {
    return vc.proof.length > 0;
  }

  return typeof vc.proof === 'object';
}

export function isCredentialExpired(expirationDate?: string): boolean {
  if (!expirationDate) {
    return false;
  }

  const expirationTime = Date.parse(expirationDate);

  if (Number.isNaN(expirationTime)) {
    return true;
  }

  return expirationTime <= Date.now();
}

export function extractVerifiableCredentialFromPayload(
  payload: unknown,
): VerifiableCredential {
  if (!payload || typeof payload !== 'object') {
    return payload as VerifiableCredential;
  }

  const payloadRecord = payload as Record<string, unknown>;

  if (
    'vc' in payloadRecord &&
    payloadRecord.vc &&
    typeof payloadRecord.vc === 'object'
  ) {
    return payloadRecord.vc as VerifiableCredential;
  }

  return payload as VerifiableCredential;
}
