import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  CLAIMS_VERIFIER_ABI,
  getRSV,
  sha256,
} from '@lacchain/vc-contracts-utils';
import {
  Contract,
  InterfaceAbi,
  JsonRpcProvider,
  getAddress,
  isAddress,
} from 'ethers';

export interface ClaimsVerifyCredentialPayload {
  issuerAddress: string;
  subjectAddress: string;
  data: string;
  issuanceUnix: number;
  expirationUnix: number;
  proofValue: string;
}

export interface ClaimsVerifierContractCodeResult {
  contractAddress: string;
  rpcUrl: string;
  hasCode: boolean;
  codeLength: number;
  code: string;
}

export interface ClaimsVerifierContractInfo {
  contractAddress: string;
  rpcUrl: string;
  hasCode: boolean;
  codeLength: number;
}

@Injectable()
export class ClaimsVerifierContract {
  private readonly provider: JsonRpcProvider;
  private readonly contract: Contract;
  private readonly rpcUrl: string;
  private readonly contractAddress: string;

  constructor(private readonly configService: ConfigService) {
    this.rpcUrl = this.configService.getOrThrow<string>('blockchain.blockchainRpcUrl');
    this.contractAddress = this.configService.getOrThrow<string>(
      'blockchain.claimsVerifierAddress',
    );

    this.provider = new JsonRpcProvider(this.rpcUrl);
    this.contract = new Contract(
      this.contractAddress,
      CLAIMS_VERIFIER_ABI as InterfaceAbi,
      this.provider,
    );
  }

  async verifyCredential(
    payload: ClaimsVerifyCredentialPayload,
  ): Promise<[boolean, boolean, boolean, boolean, boolean]> {
    const rsv = getRSV(payload.proofValue);

    return (await this.contract.verifyCredential(
      [
        payload.issuerAddress,
        payload.subjectAddress,
        payload.data,
        payload.issuanceUnix,
        payload.expirationUnix,
      ],
      rsv.v,
      rsv.r,
      rsv.s,
    )) as [boolean, boolean, boolean, boolean, boolean];
  }

  async verifySigner(
    payload: ClaimsVerifyCredentialPayload,
  ): Promise<boolean | null> {
    const hasVerifySigner =
      typeof this.contract.verifySigner === 'function' &&
      this.contract.interface.hasFunction('verifySigner');

    if (!hasVerifySigner) {
      return null;
    }

    const rsv = getRSV(payload.proofValue);

    return (await this.contract.verifySigner(
      [
        payload.issuerAddress,
        payload.subjectAddress,
        payload.data,
        payload.issuanceUnix,
        payload.expirationUnix,
      ],
      rsv.v,
      rsv.r,
      rsv.s,
    )) as boolean;
  }

  async getContractCode(): Promise<ClaimsVerifierContractCodeResult> {
    const normalizedAddress = getAddress(this.contractAddress);
    const code = await this.provider.getCode(normalizedAddress);

    return {
      contractAddress: normalizedAddress,
      rpcUrl: this.rpcUrl,
      hasCode: code !== '0x',
      codeLength: code.length,
      code,
    };
  }

  async getContractInfo(): Promise<ClaimsVerifierContractInfo> {
    const codeInfo = await this.getContractCode();

    return {
      contractAddress: codeInfo.contractAddress,
      rpcUrl: codeInfo.rpcUrl,
      hasCode: codeInfo.hasCode,
      codeLength: codeInfo.codeLength,
    };
  }

  buildCredentialSubjectHash(credentialSubject: unknown): string {
    return `0x${sha256(JSON.stringify(credentialSubject))}`;
  }

  getRpcUrl(): string {
    return this.rpcUrl;
  }

  getContractAddress(): string {
    return getAddress(this.contractAddress);
  }

  isContractAddressValid(): boolean {
    return isAddress(this.contractAddress);
  }
}
