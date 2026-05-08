import { Module } from '@nestjs/common';
import { ClaimsVerifierService } from './application/claims-verifier.service';
import { ClaimsVerifierContract } from './infrastructure/claims-verifier.contract';
import { ClaimsVerifierController } from './presentation/claims-verifier.controller';

@Module({
  controllers: [ClaimsVerifierController],
  providers: [ClaimsVerifierService, ClaimsVerifierContract],
  exports: [ClaimsVerifierService],
})
export class ClaimsVerifierModule {}
