import { Module } from '@nestjs/common';
import { ClaimsVerifierModule } from '../claims-verifier/claims-verifier.module';
import { TrustRegistryModule } from '../trust-registry/trust-registry.module';
import { VerifierService } from './application/verifier.service';
import { VerifierController } from './presentation/verifier.controller';

@Module({
  imports: [TrustRegistryModule, ClaimsVerifierModule],
  controllers: [VerifierController],
  providers: [VerifierService],
})
export class VerifierModule {}
