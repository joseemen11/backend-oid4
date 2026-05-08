import {
  TrustStatus,
  getTrustStatusLabel,
  isActiveTrustStatus,
  isRevokedTrustStatus,
} from '../src/modules/trust-registry/domain/trust-status.enum';

describe('trust-status.enum', () => {
  it('maps trusted list status values correctly', () => {
    expect(TrustStatus.Unregistered).toBe(0);
    expect(TrustStatus.Active).toBe(1);
    expect(TrustStatus.Revoked).toBe(2);
  });

  it('returns the expected labels', () => {
    expect(getTrustStatusLabel(0)).toBe('UNREGISTERED');
    expect(getTrustStatusLabel(1)).toBe('ACTIVE');
    expect(getTrustStatusLabel(2)).toBe('REVOKED');
  });

  it('detects active and revoked states correctly', () => {
    expect(isActiveTrustStatus(1)).toBe(true);
    expect(isActiveTrustStatus(2)).toBe(false);
    expect(isRevokedTrustStatus(2)).toBe(true);
    expect(isRevokedTrustStatus(1)).toBe(false);
  });
});
