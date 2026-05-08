import { registerAs } from '@nestjs/config';

export default registerAs('blockchain', () => ({
  blockchainRpcUrl: process.env.BLOCKCHAIN_RPC_URL,
  trustRegistryRpcUrl:
    process.env.TRUST_REGISTRY_RPC_URL ?? process.env.BLOCKCHAIN_RPC_URL,
  trustRegistryContractAddress: process.env.TRUST_REGISTRY_CONTRACT_ADDRESS,
  claimsVerifierAddress: process.env.CLAIMS_VERIFIER_ADDRESS,
}));
