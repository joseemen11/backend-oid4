import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import appConfig, { swaggerConfig } from './config/app.config';
import blockchainConfig from './config/blockchain.config';
import { envValidationSchema } from './config/env.validation';
import { ClaimsVerifierModule } from './modules/claims-verifier/claims-verifier.module';
import { HealthModule } from './modules/health/health.module';
import { TrustRegistryModule } from './modules/trust-registry/trust-registry.module';
import { VerifierModule } from './modules/verifier/verifier.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [appConfig, swaggerConfig, blockchainConfig],
      validationSchema: envValidationSchema,
    }),
    ClaimsVerifierModule,
    HealthModule,
    TrustRegistryModule,
    VerifierModule,
  ],
})
export class AppModule {}
