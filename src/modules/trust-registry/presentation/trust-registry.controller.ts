import { Controller, Get, Param } from '@nestjs/common';
import { ApiOkResponse, ApiParam, ApiTags } from '@nestjs/swagger';
import { TrustRegistryService } from '../application/trust-registry.service';
import { TrustEntity } from '../domain/trust-entity.interface';
import { TrustEntityResponseDto } from './dto/trust-entity-response.dto';

@ApiTags('Trust Registry')
@Controller('trust-registry')
export class TrustRegistryController {
  constructor(private readonly trustRegistryService: TrustRegistryService) {}

  @Get('rpc-health')
  @ApiOkResponse({
    schema: {
      example: {
        available: false,
        rpcUrl: 'https://bcc6xd8m-8545.brs.devtunnels.ms/',
        message: 'RPC endpoint is not responding as an Ethereum JSON-RPC node',
        details: 'server response 404 Not Found',
      },
    },
  })
  checkRpcHealth(): Promise<unknown> {
    return this.trustRegistryService.checkRpcHealth();
  }

  @Get('contract-info')
  @ApiOkResponse({
    schema: {
      example: {
        contractAddress: '0xb2A104EA700046C4780879C35c4FDF5C376FcEAC',
        name: 'TrustedList',
        owner: '0x1234567890123456789012345678901234567890',
        parent: '0x1234567890123456789012345678901234567890',
      },
    },
  })
  getContractInfo(): Promise<unknown> {
    return this.trustRegistryService.getContractInfo();
  }

  @Get('contract-code')
  @ApiOkResponse({
    schema: {
      example: {
        contractAddress: '0xb2A104EA700046C4780879C35c4FDF5C376FcEAC',
        rpcUrl: 'https://bcc6xd8m-8545.brs.devtunnels.ms/',
        hasCode: true,
        codeLength: 1234,
        code: '0x60806040...',
      },
    },
  })
  getContractCode(): Promise<unknown> {
    return this.trustRegistryService.getContractCode();
  }

  @Get('entities/:address')
  @ApiParam({
    name: 'address',
    example: '0x1234567890123456789012345678901234567890',
  })
  @ApiOkResponse({ type: TrustEntityResponseDto })
  getEntity(@Param('address') address: string): Promise<TrustEntity> {
    return this.trustRegistryService.getEntity(address);
  }

  @Get('entities/:address/trusted')
  @ApiParam({
    name: 'address',
    example: '0x1234567890123456789012345678901234567890',
  })
  @ApiOkResponse({
    schema: {
      example: {
        address: '0x1234567890123456789012345678901234567890',
        trusted: true,
        reason: 'Entity is registered, active and not expired',
      },
    },
  })
  async isTrusted(
    @Param('address') address: string,
  ): Promise<{ address: string; trusted: boolean; reason: string }> {
    return this.trustRegistryService.isTrusted(address);
  }
}
