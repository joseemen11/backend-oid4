export interface TrustEntity {
  address: string;
  did: string;
  hash: string;
  expires: string;
  expiresAt: string | null;
  status: number;
  statusLabel: string;
  exists: boolean;
  isActive: boolean;
  isRevoked: boolean;
  isExpired: boolean;
  isTrusted: boolean;
}
