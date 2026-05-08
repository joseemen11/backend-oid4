import { Module } from '@nestjs/common';
import { TrustRegistryService } from './application/trust-registry.service';
import { TrustedListContract } from './infrastructure/trusted-list.contract';
import { TrustRegistryController } from './presentation/trust-registry.controller';

@Module({
  controllers: [TrustRegistryController],
  providers: [TrustRegistryService, TrustedListContract],
  exports: [TrustRegistryService],
})
export class TrustRegistryModule {}
