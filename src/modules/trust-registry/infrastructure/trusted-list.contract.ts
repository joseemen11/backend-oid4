import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Contract, JsonRpcProvider, Network, getAddress } from 'ethers';
import { TRUSTED_LIST_ABI } from './abi/trusted-list.abi';

export interface RawTrustEntity {
  did: string;
  hash: string;
  expires: bigint;
  status: bigint | number;
}

export interface RpcHealthCheckResult {
  available: boolean;
  rpcUrl: string;
  chainId?: string;
  network?: {
    chainId: string;
    name: string;
  };
  message?: string;
  details?: string;
}

export interface TrustedListContractInfo {
  contractAddress: string;
  name: string;
  owner: string;
  parent: string;
}

export interface TrustedListContractCodeResult {
  contractAddress: string;
  rpcUrl: string;
  hasCode: boolean;
  codeLength: number;
  code: string;
}

@Injectable()
export class TrustedListContract {
  private readonly provider: JsonRpcProvider;
  private readonly contract: Contract;
  private readonly rpcUrl: string;
  private readonly contractAddress: string;

  constructor(private readonly configService: ConfigService) {
    this.rpcUrl = this.configService.getOrThrow<string>(
      'blockchain.trustRegistryRpcUrl',
    );
    this.contractAddress = this.configService.getOrThrow<string>(
      'blockchain.trustRegistryContractAddress',
    );

    this.provider = new JsonRpcProvider(this.rpcUrl);
    this.contract = new Contract(
      this.contractAddress,
      TRUSTED_LIST_ABI,
      this.provider,
    );
  }

  async getEntity(address: string): Promise<RawTrustEntity> {
    const entity = (await this.contract.entities(address)) as RawTrustEntity;

    return {
      did: entity.did,
      hash: entity.hash,
      expires: entity.expires,
      status: entity.status,
    };
  }

  async checkRpcHealth(): Promise<RpcHealthCheckResult> {
    try {
      const chainId = (await this.provider.send('eth_chainId', [])) as string;
      const network = await this.provider.getNetwork();

      return {
        available: true,
        rpcUrl: this.rpcUrl,
        chainId,
        network: this.normalizeNetwork(network),
      };
    } catch (error) {
      return {
        available: false,
        rpcUrl: this.rpcUrl,
        message: 'RPC endpoint is not responding as an Ethereum JSON-RPC node',
        details: error instanceof Error ? error.message : String(error),
      };
    }
  }

  async getContractInfo(): Promise<TrustedListContractInfo> {
    const [name, owner, parent] = (await Promise.all([
      this.contract.name(),
      this.contract.owner(),
      this.contract.parent(),
    ])) as [string, string, string];

    return {
      contractAddress: getAddress(this.contractAddress),
      name,
      owner: getAddress(owner),
      parent: getAddress(parent),
    };
  }

  async getContractCode(): Promise<TrustedListContractCodeResult> {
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

  getRpcUrl(): string {
    return this.rpcUrl;
  }

  getContractAddress(): string {
    return this.contractAddress;
  }

  private normalizeNetwork(network: Network): { chainId: string; name: string } {
    return {
      chainId: network.chainId.toString(),
      name: network.name,
    };
  }
}
