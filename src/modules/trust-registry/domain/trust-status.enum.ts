export enum TrustStatus {
  Unregistered = 0,
  Active = 1,
  Revoked = 2,
}

export function getTrustStatusLabel(status: number): string {
  switch (status) {
    case TrustStatus.Unregistered:
      return 'UNREGISTERED';
    case TrustStatus.Active:
      return 'ACTIVE';
    case TrustStatus.Revoked:
      return 'REVOKED';
    default:
      return `UNMAPPED_${status}`;
  }
}

export function isActiveTrustStatus(status: number): boolean {
  return status === TrustStatus.Active;
}

export function isRevokedTrustStatus(status: number): boolean {
  return status === TrustStatus.Revoked;
}
