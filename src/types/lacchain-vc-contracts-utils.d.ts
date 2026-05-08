declare module '@lacchain/vc-contracts-utils' {
  export const CLAIMS_VERIFIER_ABI: readonly unknown[];

  export function getRSV(signature: string): {
    v: number;
    r: string;
    s: string;
  };

  export function sha256(value: string): string;
}
