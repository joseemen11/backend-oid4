import { registerAs } from '@nestjs/config';

export default registerAs('app', () => ({
  port: Number(process.env.PORT ?? 3001),
  nodeEnv: process.env.NODE_ENV ?? 'development',
}));

export const swaggerConfig = registerAs('swagger', () => ({
  enabled: process.env.SWAGGER_ENABLED !== 'false',
  title: process.env.SWAGGER_TITLE ?? 'Verifier Backend API',
  description:
    process.env.SWAGGER_DESCRIPTION ??
    'Backend verifier for Verifiable Credentials and Trust Registry validation',
  version: process.env.SWAGGER_VERSION ?? '1.0.0',
}));
