import * as Joi from 'joi';

export const envValidationSchema = Joi.object({
  PORT: Joi.number().port().default(3001),
  NODE_ENV: Joi.string()
    .valid('development', 'production', 'test')
    .default('development'),
  BLOCKCHAIN_RPC_URL: Joi.string().uri().required(),
  TRUST_REGISTRY_RPC_URL: Joi.string().uri().required(),
  TRUST_REGISTRY_CONTRACT_ADDRESS: Joi.string()
    .pattern(/^0x[a-fA-F0-9]{40}$/)
    .required(),
  CLAIMS_VERIFIER_ADDRESS: Joi.string()
    .pattern(/^0x[a-fA-F0-9]{40}$/)
    .required(),
  SWAGGER_ENABLED: Joi.boolean().truthy('true').falsy('false').default(true),
  SWAGGER_TITLE: Joi.string().default('Verifier Backend API'),
  SWAGGER_DESCRIPTION: Joi.string().default(
    'Backend verifier for Verifiable Credentials, ClaimsVerifier and Trust Registry validation',
  ),
  SWAGGER_VERSION: Joi.string().default('1.0.0'),
});
