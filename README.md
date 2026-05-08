# Verifier Backend API

Backend NestJS para verificar Credenciales Verificables por HTTP/JSON en una PoC. La validación final combina dos capas on-chain:

- `ClaimsVerifier`: valida la credencial y su firma contra el contrato de credenciales.
- `TrustedList`: valida si el issuer está registrado, activo y no expirado en la lista de confianza.

## Que Resuelve

Este backend recibe una VC presentada por HTTP/JSON, valida su estructura mínima, ejecuta verificación on-chain con `ClaimsVerifier` y luego valida la confianza del issuer con `TrustedList`.

## Que No Implementa Todavia

- No implementa OID4VP.
- No hace transacciones on-chain.
- No guarda VCs en base de datos.
- No guarda private keys.
- No implementa autenticación.
- No implementa frontend.

## Arquitectura

```txt
src/
  config/
  common/
  modules/
    health/
    trust-registry/
    claims-verifier/
    verifier/
```

## Variables De Entorno

```env
PORT=3001
NODE_ENV=development

BLOCKCHAIN_RPC_URL=https://bcc6xd8m-8545.brs.devtunnels.ms/

TRUST_REGISTRY_RPC_URL=https://bcc6xd8m-8545.brs.devtunnels.ms/
TRUST_REGISTRY_CONTRACT_ADDRESS=0xb2A104EA700046C4780879C35c4FDF5C376FcEAC

CLAIMS_VERIFIER_ADDRESS=0xFc3d037706f6342782b3361214Da75E51835443B

SWAGGER_ENABLED=true
SWAGGER_TITLE=Verifier Backend API
SWAGGER_DESCRIPTION=Backend verifier for Verifiable Credentials, ClaimsVerifier and Trust Registry validation
SWAGGER_VERSION=1.0.0
```

## Instalacion

```bash
npm install
```

## Ejecucion

```bash
npm run start:dev
```

Swagger:

```txt
http://localhost:3001/docs
```

## ClaimsVerifier

Valida la VC contra el contrato de credenciales:

- `credentialExists`
- `isNotRevoked`
- `issuerSignatureValid`
- `additionalSigners`
- `isNotExpired`

Tambien valida:

- `proofDomainMatchesClaimsVerifier`

La data firmada se calcula exactamente asi:

```ts
const data = `0x${sha256(JSON.stringify(vc.credentialSubject))}`;
```

## TrustedList

Valida la confianza del issuer:

- issuer registrado
- `status === 1`
- issuer no expirado en la lista

Mapeo de status del contrato:

```txt
0 => UNREGISTERED
1 => ACTIVE
2 => REVOKED
```

Logica aplicada:

```txt
exists = status !== 0 && did no vacio
isActive = status === 1
isRevoked = status === 2
isExpired = expires > 0 && expires < nowUnix
isTrusted = exists && isActive && !isExpired
```

## Endpoints

- `GET /health`
- `GET /trust-registry/rpc-health`
- `GET /trust-registry/contract-code`
- `GET /trust-registry/contract-info`
- `GET /trust-registry/entities/:address`
- `GET /trust-registry/entities/:address/trusted`
- `GET /claims-verifier/contract-code`
- `GET /claims-verifier/contract-info`
- `POST /claims-verifier/verify-vc`
- `POST /verifier/verify-vc`

## Orden De Pruebas Recomendado

```txt
GET /health
GET /trust-registry/rpc-health
GET /trust-registry/contract-code
GET /trust-registry/contract-info
GET /trust-registry/entities/:address

GET /claims-verifier/contract-code
GET /claims-verifier/contract-info
POST /claims-verifier/verify-vc

POST /verifier/verify-vc
```

## Diagnostico

Primero probar:

```bash
curl http://localhost:3001/health
```

Luego:

```bash
curl http://localhost:3001/trust-registry/rpc-health
curl http://localhost:3001/trust-registry/contract-code
curl http://localhost:3001/trust-registry/contract-info
curl http://localhost:3001/trust-registry/entities/0x18878a41df67c46b5f9a732d78497f28797aacb5
```

Luego:

```bash
curl http://localhost:3001/claims-verifier/contract-code
curl http://localhost:3001/claims-verifier/contract-info
```

Luego validar solo `ClaimsVerifier`:

```bash
curl -X POST http://localhost:3001/claims-verifier/verify-vc \
  -H "Content-Type: application/json" \
  -d '{
    "vc": {
      "@context": "https://www.w3.org/2018/credentials/v1",
      "id": "73bde252-cb3e-44ab-94f9-eba6a8a2f28d",
      "type": "VerifiableCredential",
      "issuer": "did:lac:local:0x18878a41df67c46b5f9a732d78497f28797aacb5",
      "issuanceDate": "2026-05-07T21:24:05.544Z",
      "expirationDate": "2027-05-07T21:24:05.544Z",
      "credentialSubject": {
        "id": "did:lac:local:0xaeb24bb3a6c1024fbf384b005c32d739fb5c2bc8",
        "data": "anything"
      },
      "proof": [
        {
          "id": "did:lac:local:0x18878a41df67c46b5f9a732d78497f28797aacb5",
          "type": "EcdsaSecp256k1Signature2019",
          "proofPurpose": "assertionMethod",
          "verificationMethod": "did:lac:local:0x18878a41df67c46b5f9a732d78497f28797aacb5#vm-0",
          "domain": "0xFc3d037706f6342782b3361214Da75E51835443B",
          "proofValue": "0x24f67b93eb1e2c88bacdd88761abb086ac24bffcfa8bac446a9035f46d18f2bf3c4de8e2d9430bff52e7ebc5d33efeaaa355ba5e07b337deaa633701cee6157a1c"
        }
      ]
    }
  }'
```

Finalmente validar el flujo completo:

```bash
curl -X POST http://localhost:3001/verifier/verify-vc \
  -H "Content-Type: application/json" \
  -d '{
    "vc": {
      "@context": "https://www.w3.org/2018/credentials/v1",
      "id": "73bde252-cb3e-44ab-94f9-eba6a8a2f28d",
      "type": "VerifiableCredential",
      "issuer": "did:lac:local:0x18878a41df67c46b5f9a732d78497f28797aacb5",
      "issuanceDate": "2026-05-07T21:24:05.544Z",
      "expirationDate": "2027-05-07T21:24:05.544Z",
      "credentialSubject": {
        "id": "did:lac:local:0xaeb24bb3a6c1024fbf384b005c32d739fb5c2bc8",
        "data": "anything"
      },
      "proof": [
        {
          "id": "did:lac:local:0x18878a41df67c46b5f9a732d78497f28797aacb5",
          "type": "EcdsaSecp256k1Signature2019",
          "proofPurpose": "assertionMethod",
          "verificationMethod": "did:lac:local:0x18878a41df67c46b5f9a732d78497f28797aacb5#vm-0",
          "domain": "0xFc3d037706f6342782b3361214Da75E51835443B",
          "proofValue": "0x24f67b93eb1e2c88bacdd88761abb086ac24bffcfa8bac446a9035f46d18f2bf3c4de8e2d9430bff52e7ebc5d33efeaaa355ba5e07b337deaa633701cee6157a1c"
        }
      ]
    }
  }'
```

## Testing

```bash
npm test
```

## Notas Tecnicas

- El backend acepta una VC cruda o un body con forma `{ "vc": {} }`.
- Los DID soportados son `did:lac:main:0x...` y `did:lac:local:0x...`.
- `valid` solo es `true` cuando pasan los checks on-chain de `ClaimsVerifier` y la confianza del issuer en `TrustedList`.
