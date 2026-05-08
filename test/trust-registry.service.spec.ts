import {
  BadGatewayException,
  BadRequestException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TrustRegistryService } from '../src/modules/trust-registry/application/trust-registry.service';
import { TrustedListContract } from '../src/modules/trust-registry/infrastructure/trusted-list.contract';

describe('TrustRegistryService', () => {
  const address = '0x1234567890123456789012345678901234567890';
  let contract: jest.Mocked<
    Pick<
      TrustedListContract,
      'getEntity' | 'checkRpcHealth' | 'getContractInfo'
    >
  >;
  let service: TrustRegistryService;
  let configService: Pick<ConfigService, 'getOrThrow'>;

  beforeEach(() => {
    contract = {
      getEntity: jest.fn(),
      checkRpcHealth: jest.fn(),
      getContractInfo: jest.fn(),
    };
    configService = {
      getOrThrow: jest.fn((key: string) => {
        if (key === 'blockchain.trustRegistryRpcUrl') {
          return 'https://bcc6xd8m-8545.brs.devtunnels.ms/';
        }

        return '0xb2A104EA700046C4780879C35c4FDF5C376FcEAC';
      }),
    };
    service = new TrustRegistryService(
      contract as unknown as TrustedListContract,
      configService as ConfigService,
    );
  });

  it('normalizes a trusted active entity', async () => {
    contract.getEntity.mockResolvedValue({
      did: `did:lac:main:${address}`,
      hash: '0xhash',
      expires: BigInt(Math.floor(Date.now() / 1000) + 3600),
      status: 1,
    });

    await expect(service.getEntity(address)).resolves.toMatchObject({
      address,
      did: `did:lac:main:${address}`,
      hash: '0xhash',
      status: 1,
      statusLabel: 'ACTIVE',
      exists: true,
      isActive: true,
      isRevoked: false,
      isExpired: false,
      isTrusted: true,
    });
  });

  it('marks status 0 as unregistered and not trusted', async () => {
    contract.getEntity.mockResolvedValue({
      did: '',
      hash: '',
      expires: BigInt(0),
      status: 0,
    });

    await expect(service.getEntity(address)).resolves.toMatchObject({
      status: 0,
      statusLabel: 'UNREGISTERED',
      exists: false,
      isActive: false,
      isRevoked: false,
      isTrusted: false,
    });
  });

  it('marks status 2 as revoked and not trusted', async () => {
    contract.getEntity.mockResolvedValue({
      did: `did:lac:local:${address}`,
      hash: '0xhash',
      expires: BigInt(Math.floor(Date.now() / 1000) + 3600),
      status: 2,
    });

    await expect(service.getEntity(address)).resolves.toMatchObject({
      status: 2,
      statusLabel: 'REVOKED',
      exists: true,
      isActive: false,
      isRevoked: true,
      isTrusted: false,
    });
  });

  it('marks active but expired entity as not trusted', async () => {
    contract.getEntity.mockResolvedValue({
      did: `did:lac:main:${address}`,
      hash: '0xhash',
      expires: BigInt(Math.floor(Date.now() / 1000) - 60),
      status: 1,
    });

    await expect(service.getEntity(address)).resolves.toMatchObject({
      status: 1,
      exists: true,
      isActive: true,
      isExpired: true,
      isTrusted: false,
    });
  });

  it('rejects invalid EVM addresses', async () => {
    await expect(service.getEntity('invalid')).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('maps contract read failures to service unavailable when rpc is down', async () => {
    contract.getEntity.mockRejectedValue(new Error('RPC unavailable'));
    contract.checkRpcHealth.mockResolvedValue({
      available: false,
      rpcUrl: 'https://bcc6xd8m-8545.brs.devtunnels.ms/',
      message: 'RPC endpoint is not responding as an Ethereum JSON-RPC node',
    });

    await expect(service.getEntity(address)).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
  });

  it('maps contract read failures to bad gateway when rpc is healthy', async () => {
    contract.getEntity.mockRejectedValue(new Error('contract call failed'));
    contract.checkRpcHealth.mockResolvedValue({
      available: true,
      rpcUrl: 'https://bcc6xd8m-8545.brs.devtunnels.ms/',
      chainId: '0x539',
      network: { chainId: '1337', name: 'unknown' },
    });

    await expect(service.getEntity(address)).rejects.toBeInstanceOf(
      BadGatewayException,
    );
  });

  it('returns rpc health result without throwing', async () => {
    contract.checkRpcHealth.mockResolvedValue({
      available: false,
      rpcUrl: 'https://bcc6xd8m-8545.brs.devtunnels.ms/',
      message: 'RPC endpoint is not responding as an Ethereum JSON-RPC node',
    });

    await expect(service.checkRpcHealth()).resolves.toMatchObject({
      available: false,
    });
  });

  it('throws clear error when rpc is healthy but contract info fails', async () => {
    contract.checkRpcHealth.mockResolvedValue({
      available: true,
      rpcUrl: 'https://bcc6xd8m-8545.brs.devtunnels.ms/',
      chainId: '0x539',
      network: { chainId: '1337', name: 'unknown' },
    });
    contract.getContractInfo.mockRejectedValue(new Error('call revert'));

    await expect(service.getContractInfo()).rejects.toBeInstanceOf(
      BadGatewayException,
    );
  });
});
