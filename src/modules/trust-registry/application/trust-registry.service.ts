import {
  BadGatewayException,
  BadRequestException,
  Injectable,
  Logger,
  OnModuleInit,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { getAddress, isAddress } from 'ethers';
import { TrustEntity } from '../domain/trust-entity.interface';
import {
  getTrustStatusLabel,
  isActiveTrustStatus,
  isRevokedTrustStatus,
} from '../domain/trust-status.enum';
import {
  RawTrustEntity,
  RpcHealthCheckResult,
  TrustedListContract,
  TrustedListContractCodeResult,
  TrustedListContractInfo,
} from '../infrastructure/trusted-list.contract';

@Injectable()
export class TrustRegistryService implements OnModuleInit {
  private readonly logger = new Logger(TrustRegistryService.name);
  private readonly rpcUrl: string;
  private readonly contractAddress: string;

  constructor(
    private readonly trustedListContract: TrustedListContract,
    private readonly configService: ConfigService,
  ) {
    this.rpcUrl = this.configService.getOrThrow<string>(
      'blockchain.trustRegistryRpcUrl',
    );
    this.contractAddress = this.configService.getOrThrow<string>(
      'blockchain.trustRegistryContractAddress',
    );
  }

  onModuleInit(): void {
    this.logger.log(`Trust Registry RPC URL: ${this.rpcUrl}`);
    this.logger.log(`Trust Registry contract address: ${this.contractAddress}`);
    this.logger.log(
      `Trust Registry contract address valid: ${isAddress(this.contractAddress)}`,
    );
  }

  async getEntity(address: string): Promise<TrustEntity> {
    if (!isAddress(address)) {
      throw new BadRequestException('Invalid EVM address');
    }

    const normalizedAddress = getAddress(address);

    try {
      const rawEntity = await this.trustedListContract.getEntity(normalizedAddress);
      return this.normalizeEntity(normalizedAddress, rawEntity);
    } catch (error) {
      this.logger.error(
        `TrustedList entities(${normalizedAddress}) read failed: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
      const rpcHealth = await this.trustedListContract.checkRpcHealth();

      if (!rpcHealth.available) {
        throw new ServiceUnavailableException(
          'RPC endpoint is not responding as an Ethereum JSON-RPC node',
        );
      }

      throw new BadGatewayException(
        'RPC endpoint responded, but TrustedList contract did not respond as expected',
      );
    }
  }

  async isTrusted(
    address: string,
  ): Promise<{ address: string; trusted: boolean; reason: string }> {
    const entity = await this.getEntity(address);

    if (entity.isTrusted) {
      return {
        address: entity.address,
        trusted: true,
        reason: 'Entity is registered, active and not expired',
      };
    }

    if (!entity.exists) {
      return {
        address: entity.address,
        trusted: false,
        reason: 'Entity is not registered',
      };
    }

    if (entity.isExpired) {
      return {
        address: entity.address,
        trusted: false,
        reason: 'Entity registration is expired',
      };
    }

    return {
      address: entity.address,
      trusted: false,
      reason: `Entity status is ${entity.statusLabel}`,
    };
  }

  async checkRpcHealth(): Promise<RpcHealthCheckResult> {
    return this.trustedListContract.checkRpcHealth();
  }

  async getContractInfo(): Promise<TrustedListContractInfo> {
    const rpcHealth = await this.trustedListContract.checkRpcHealth();

    if (!rpcHealth.available) {
      throw new ServiceUnavailableException(
        'RPC endpoint is not responding as an Ethereum JSON-RPC node',
      );
    }

    try {
      return await this.trustedListContract.getContractInfo();
    } catch (error) {
      this.logger.error(
        `TrustedList contract info read failed: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
      throw new BadGatewayException(
        'RPC endpoint responded, but TrustedList contract did not respond as expected',
      );
    }
  }

  async getContractCode(): Promise<TrustedListContractCodeResult> {
    try {
      return await this.trustedListContract.getContractCode();
    } catch (error) {
      throw new BadGatewayException(
        `TrustedList contract code is not available: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }
  }

  private normalizeEntity(address: string, rawEntity: RawTrustEntity): TrustEntity {
    const expires = rawEntity.expires.toString();
    const expiresNumber = Number(rawEntity.expires);
    const status = Number(rawEntity.status);
    const nowUnix = Math.floor(Date.now() / 1000);
    const exists = status !== 0 && rawEntity.did.trim().length > 0;
    const isActive = isActiveTrustStatus(status);
    const isRevoked = isRevokedTrustStatus(status);
    const isExpired = expiresNumber > 0 && expiresNumber < nowUnix;
    const expiresAt =
      expiresNumber > 0 ? new Date(expiresNumber * 1000).toISOString() : null;

    return {
      address,
      did: rawEntity.did,
      hash: rawEntity.hash,
      expires,
      expiresAt,
      status,
      statusLabel: getTrustStatusLabel(status),
      exists,
      isActive,
      isRevoked,
      isExpired,
      isTrusted: exists && isActive && !isExpired,
    };
  }
}
