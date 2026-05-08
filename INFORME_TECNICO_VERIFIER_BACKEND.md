# INFORME TECNICO VERIFIER BACKEND

## 1. Resumen ejecutivo

El proyecto implementa un backend NestJS orientado a la verificacion de Credenciales Verificables (VC) dentro de una prueba de concepto. Su objetivo es recibir una VC por HTTP/JSON, validar su consistencia minima, ejecutar una verificacion on-chain de la credencial mediante `ClaimsVerifier` y, adicionalmente, comprobar si el issuer se encuentra registrado y confiable en un `TrustedList` o Trust Registry.

Este backend resuelve una necesidad transitoria de integracion: la wallet existente todavia no implementa OID4VP completo, por lo que la presentacion de la VC se realiza mediante un mecanismo equivalente temporal basado en HTTP/JSON. Aun asi, el backend ya cubre la mayor parte del flujo tecnico de verificacion backend:

- validacion estructural de la VC;
- extraccion del issuer DID;
- extraccion de address EVM desde DID LACChain;
- verificacion on-chain contra `ClaimsVerifier`;
- consulta de confianza del issuer contra `TrustedList`;
- consolidacion de un resultado final `valid`.

Actualmente no implementa OID4VP formal, Presentation Definition, sesiones de presentacion, QR de presentacion, persistencia ni autenticacion. La PoC se enfoca exclusivamente en el backend verifier y en llamadas read-only a blockchain.

## 2. Alcance de la implementacion

### Implementado

- Recepcion de VC por HTTP/JSON.
- Soporte para body con VC directa o envuelta en `{ "vc": ... }`.
- Validacion estructural minima de la credencial.
- Extraccion de issuer.
- Soporte para DID `did:lac:main:0x...` y `did:lac:local:0x...`.
- Extraccion de address EVM desde DID LACChain.
- Consulta a `TrustedList.entities(address)`.
- Evaluacion de confianza del issuer.
- Validacion con `ClaimsVerifier.verifyCredential`.
- Validacion de `proof.domain` contra `CLAIMS_VERIFIER_ADDRESS`.
- Diagnostico de RPC.
- Diagnostico de presencia de bytecode y metadatos de contratos.
- Documentacion Swagger.
- Tests unitarios base.
- Manejo centralizado de errores.

### No implementado todavia

- OID4VP formal.
- Presentation Definition.
- QR OID4VP.
- Session management de presentacion.
- Base de datos.
- Autenticacion.
- Transacciones de escritura.
- Registro de entidades desde este backend.
- Revocacion desde este backend.

## 3. Arquitectura general

La arquitectura sigue un esquema modular por responsabilidades y, dentro de cada modulo, una separacion en capas:

```txt
Controller
  -> Service
    -> Contract / Infrastructure
      -> Blockchain RPC
```

Los modulos principales son:

```txt
health
trust-registry
claims-verifier
verifier
config
common
```

Cada controller expone endpoints HTTP delgados. Cada service encapsula logica de negocio y normalizacion. La capa `infrastructure` contiene el acceso a contratos y providers `ethers v6`. El resultado es una estructura clara para evolucionar la PoC hacia integraciones posteriores.

### Diagrama textual del flujo principal

```txt
POST /verifier/verify-vc
  -> normaliza body
  -> valida estructura
  -> extrae issuer
  -> extrae subject
  -> valida proof
  -> valida proof.domain
  -> llama ClaimsVerifier.verifyCredential
  -> llama TrustedList.entities
  -> consolida resultado final
```

## 4. Variables de entorno

Las variables de entorno se validan con Joi desde el arranque de NestJS.

| Variable | Descripcion |
| --- | --- |
| `PORT` | Puerto HTTP del backend. |
| `NODE_ENV` | Entorno de ejecucion (`development`, `production`, `test`). |
| `BLOCKCHAIN_RPC_URL` | RPC general usado por `ClaimsVerifier`. |
| `TRUST_REGISTRY_RPC_URL` | RPC especifico del `TrustedList`. Si se desea, puede coincidir con `BLOCKCHAIN_RPC_URL`. |
| `TRUST_REGISTRY_CONTRACT_ADDRESS` | Address del contrato `TrustedList` actualmente usado por el backend. |
| `CLAIMS_VERIFIER_ADDRESS` | Address del contrato `ClaimsVerifier`. |
| `SWAGGER_ENABLED` | Habilita o deshabilita Swagger. |
| `SWAGGER_TITLE` | Titulo de la documentacion Swagger. |
| `SWAGGER_DESCRIPTION` | Descripcion funcional de la API. |
| `SWAGGER_VERSION` | Version expuesta por Swagger. |

### Ejemplo de `.env`

```env
PORT=3001
NODE_ENV=development

BLOCKCHAIN_RPC_URL=https://bcc6xd8m-8545.brs.devtunnels.ms/

TRUST_REGISTRY_RPC_URL=https://bcc6xd8m-8545.brs.devtunnels.ms/
TRUST_REGISTRY_CONTRACT_ADDRESS=0x38b41f09Fc3385A84a3154b43978EE91867AeD56
CLAIMS_VERIFIER_ADDRESS=0xFc3d037706f6342782b3361214Da75E51835443B

SWAGGER_ENABLED=true
SWAGGER_TITLE=Verifier Backend API
SWAGGER_DESCRIPTION=Backend verifier for Verifiable Credentials, ClaimsVerifier and Trust Registry validation
SWAGGER_VERSION=1.0.0
```

## 5. Endpoints implementados

### `GET /health`

- Proposito: validar disponibilidad basica de la API.
- Entrada: sin body.
- Salida esperada: objeto con `status` y `timestamp`.
- Ejemplo:

```http
GET /health
```

### `GET /trust-registry/rpc-health`

- Proposito: diagnosticar si el endpoint RPC responde como nodo Ethereum JSON-RPC.
- Entrada: sin body.
- Salida esperada: `available`, `rpcUrl`, `chainId`, `network`, o mensaje de error controlado.
- Ejemplo:

```http
GET /trust-registry/rpc-health
```

### `GET /trust-registry/contract-code`

- Proposito: verificar presencia de bytecode en el address del `TrustedList`.
- Entrada: sin body.
- Salida esperada: `contractAddress`, `rpcUrl`, `hasCode`, `codeLength`, `code`.
- Ejemplo:

```http
GET /trust-registry/contract-code
```

### `GET /trust-registry/contract-info`

- Proposito: leer metadatos del contrato `TrustedList`.
- Entrada: sin body.
- Salida esperada: `contractAddress`, `name`, `owner`, `parent`.
- Ejemplo:

```http
GET /trust-registry/contract-info
```

### `GET /trust-registry/entities/:address`

- Proposito: consultar el registro de una entidad dentro de `TrustedList`.
- Entrada: `:address` EVM valida.
- Salida esperada: DID, hash, expiracion, status y banderas derivadas (`exists`, `isActive`, `isRevoked`, `isExpired`, `isTrusted`).
- Ejemplo:

```http
GET /trust-registry/entities/0x18878a41df67c46b5f9a732d78497f28797aacb5
```

### `GET /trust-registry/entities/:address/trusted`

- Proposito: responder de forma resumida si una address es confiable o no.
- Entrada: `:address` EVM valida.
- Salida esperada: `trusted` y `reason`.
- Ejemplo:

```http
GET /trust-registry/entities/0x18878a41df67c46b5f9a732d78497f28797aacb5/trusted
```

### `GET /claims-verifier/contract-code`

- Proposito: verificar presencia de bytecode en el address de `ClaimsVerifier`.
- Entrada: sin body.
- Salida esperada: `contractAddress`, `rpcUrl`, `hasCode`, `codeLength`, `code`.
- Ejemplo:

```http
GET /claims-verifier/contract-code
```

### `GET /claims-verifier/contract-info`

- Proposito: exponer diagnostico resumido de `ClaimsVerifier`.
- Entrada: sin body.
- Salida esperada: `contractAddress`, `rpcUrl`, `hasCode`, `codeLength`.
- Ejemplo:

```http
GET /claims-verifier/contract-info
```

### `POST /claims-verifier/verify-vc`

- Proposito: ejecutar solamente la validacion on-chain de la credencial mediante `ClaimsVerifier`.
- Entrada: VC directa o body con `{ "vc": { ... } }`.
- Salida esperada: `credentialExists`, `isNotRevoked`, `issuerSignatureValid`, `additionalSigners`, `isNotExpired`, `proofDomainMatchesClaimsVerifier`, `claimsVerifierAddress`.
- Ejemplo:

```http
POST /claims-verifier/verify-vc
```

### `POST /verifier/verify-vc`

- Proposito: ejecutar el flujo completo de verificacion de la VC, combinando `ClaimsVerifier` y `TrustedList`.
- Entrada: VC directa o body con `{ "vc": { ... } }`.
- Salida esperada: `valid`, `message`, `checks`, `claimsVerifier`, `trustRegistry`, `metadata`.
- Ejemplo:

```http
POST /verifier/verify-vc
```

## 6. Flujo de verificacion completo

Cuando se invoca `POST /verifier/verify-vc`, el backend ejecuta la siguiente secuencia:

1. Recibe el body HTTP.
2. Normaliza el payload para aceptar una VC directa o un objeto con forma `{ vc: ... }`.
3. Valida estructura minima de la VC:
   - `@context`
   - `type`
   - `issuer`
   - `credentialSubject`
4. Extrae el `issuer DID`.
5. Extrae la address del issuer desde el DID soportado.
6. Extrae el `subject DID` desde `credentialSubject.id` para la verificacion on-chain.
7. Verifica si existe `proof`.
8. Selecciona la prueba principal:

```txt
const issuerProof = Array.isArray(vc.proof) ? vc.proof[0] : vc.proof;
```

9. Valida `proof.domain` contra `CLAIMS_VERIFIER_ADDRESS`.
10. Calcula el hash exacto del `credentialSubject` usando:

```ts
sha256(JSON.stringify(vc.credentialSubject))
```

11. Convierte `issuanceDate` y `expirationDate` a Unix timestamp en segundos.
12. Extrae `r`, `s`, `v` desde `proofValue` mediante `getRSV`.
13. Llama a `ClaimsVerifier.verifyCredential(...)` con:
   - `issuerAddress`
   - `subjectAddress`
   - `data`
   - `issuanceUnix`
   - `expirationUnix`
   - `v`
   - `r`
   - `s`
14. Mapea el resultado del contrato a:
   - `credentialExists`
   - `isNotRevoked`
   - `issuerSignatureValid`
   - `additionalSigners`
   - `isNotExpired`
15. Consulta `TrustedList.entities(issuerAddress)`.
16. Normaliza el estado del issuer:
   - `exists`
   - `isActive`
   - `isRevoked`
   - `isExpired`
   - `isTrusted`
17. Consolida el resultado final `valid`.

La regla final es estricta: `valid` solo es `true` cuando la credencial supera la verificacion criptografica/on-chain y, al mismo tiempo, el issuer se encuentra confiable en la lista de confianza.

## 7. Diferencia entre ClaimsVerifier y TrustedList

### ClaimsVerifier

`ClaimsVerifier` valida la credencial en si misma:

- si la credencial existe en contrato;
- si no fue revocada;
- si la firma del issuer es valida;
- si existe validacion de signers adicionales;
- si no esta expirada segun la logica contractual.

En otras palabras, `ClaimsVerifier` responde a la pregunta: la VC presentada coincide con un registro valido y firmado en el contrato de credenciales.

### TrustedList

`TrustedList` valida la confianza del issuer:

- si esta registrado;
- si esta activo;
- si no esta revocado;
- si no expiró dentro de la lista de confianza.

En otras palabras, `TrustedList` responde a la pregunta: el issuer que firmo la credencial es actualmente una entidad confiable dentro del registro.

Ambos son necesarios para un `valid=true`. Una credencial puede ser correcta a nivel contractual y, sin embargo, resultar no valida si el issuer no se encuentra confiable en `TrustedList`.

## 8. Explicacion archivo por archivo

### Raiz del proyecto

### `package.json`

Responsabilidad:
- Declara dependencias, scripts y configuracion base de Jest.

Funciones/clases principales:
- No aplica.

Como participa en el flujo:
- Define el stack del backend (`NestJS`, `ethers`, `Joi`, `Swagger`, `@lacchain/vc-contracts-utils`, `moment`) y scripts de build, test, ejecucion y formato.

Dependencias relevantes:
- `@nestjs/*`
- `ethers`
- `@lacchain/vc-contracts-utils`
- `class-validator`
- `joi`
- `jest`

### `.env.example`

Responsabilidad:
- Proporciona una plantilla de configuracion de entorno.

Funciones/clases principales:
- No aplica.

Como participa en el flujo:
- Documenta las variables necesarias para RPC, contratos, Swagger y puerto.

Dependencias relevantes:
- `src/config/env.validation.ts`

### `README.md`

Responsabilidad:
- Documentacion operativa de instalacion, diagnostico y prueba del backend.

Funciones/clases principales:
- No aplica.

Como participa en el flujo:
- Resume endpoints, variables, curl de prueba y orden de validacion recomendado.

Dependencias relevantes:
- Ninguna en runtime.

### `tsconfig.json`

Responsabilidad:
- Configuracion principal de TypeScript.

Funciones/clases principales:
- No aplica.

Como participa en el flujo:
- Habilita decoradores, metadata de NestJS, compilacion CommonJS y chequeo estricto.

Dependencias relevantes:
- `typescript`
- `NestJS`

### `nest-cli.json`

Responsabilidad:
- Configuracion del CLI de NestJS.

Funciones/clases principales:
- No aplica.

Como participa en el flujo:
- Define `sourceRoot` y coleccion de schematics.

Dependencias relevantes:
- `@nestjs/cli`

### `tsconfig.build.json`

Responsabilidad:
- Configuracion de compilacion para build final.

Funciones/clases principales:
- No aplica.

Como participa en el flujo:
- Excluye tests y artefactos innecesarios de la compilacion productiva.

Dependencias relevantes:
- `typescript`

### `package-lock.json`

Responsabilidad:
- Congelacion exacta de versiones instaladas.

Funciones/clases principales:
- No aplica.

Como participa en el flujo:
- Asegura reproducibilidad del entorno al instalar dependencias.

Dependencias relevantes:
- `npm`

### `src/main.ts`

Responsabilidad:
- Punto de arranque de la aplicacion.

Funciones/clases principales:
- `bootstrap()`

Como participa en el flujo:
- Crea la aplicacion Nest.
- Habilita CORS.
- Configura `ValidationPipe` global.
- Registra `AllExceptionsFilter`.
- Publica Swagger en `/docs`.
- Escucha el puerto configurado.

Dependencias relevantes:
- `NestFactory`
- `ConfigService`
- `SwaggerModule`
- `AllExceptionsFilter`

### `src/app.module.ts`

Responsabilidad:
- Modulo raiz que compone toda la aplicacion.

Funciones/clases principales:
- `AppModule`

Como participa en el flujo:
- Registra `ConfigModule` como global.
- Carga configuracion de `app`, `swagger` y `blockchain`.
- Importa `ClaimsVerifierModule`, `HealthModule`, `TrustRegistryModule` y `VerifierModule`.

Dependencias relevantes:
- `ConfigModule`
- modulos funcionales del proyecto

### Config

### `src/config/app.config.ts`

Responsabilidad:
- Exponer configuracion de aplicacion y Swagger mediante `registerAs`.

Funciones/clases principales:
- configuracion `app`
- configuracion `swagger`

Como participa en el flujo:
- Centraliza valores por defecto de `PORT`, `NODE_ENV` y metadata Swagger.

Dependencias relevantes:
- `@nestjs/config`

### `src/config/blockchain.config.ts`

Responsabilidad:
- Exponer configuracion de RPC y addresses de contratos.

Funciones/clases principales:
- configuracion `blockchain`

Como participa en el flujo:
- Proporciona `blockchainRpcUrl`, `trustRegistryRpcUrl`, `trustRegistryContractAddress`, `claimsVerifierAddress`.

Dependencias relevantes:
- `@nestjs/config`

### `src/config/env.validation.ts`

Responsabilidad:
- Validar variables de entorno con Joi.

Funciones/clases principales:
- `envValidationSchema`

Como participa en el flujo:
- Evita arranques con RPCs o addresses mal configuradas.

Dependencias relevantes:
- `joi`

### Common

### `src/common/filters/all-exceptions.filter.ts`

Responsabilidad:
- Manejo global y uniforme de excepciones HTTP y errores no controlados.

Funciones/clases principales:
- `AllExceptionsFilter`
- `catch()`

Como participa en el flujo:
- Traduce excepciones a una respuesta JSON consistente.
- Oculta stack traces en produccion.
- Registra errores de servidor en logs.

Dependencias relevantes:
- `ConfigService`
- `Logger`
- `HttpException`

No existen actualmente `pipes`, `interceptors` ni utilidades compartidas adicionales dentro de `src/common`.

### Health

### `src/modules/health/health.module.ts`

Responsabilidad:
- Declarar el modulo de salud.

Funciones/clases principales:
- `HealthModule`

Como participa en el flujo:
- Expone el `HealthController`.

Dependencias relevantes:
- NestJS `Module`

### `src/modules/health/health.controller.ts`

Responsabilidad:
- Exponer un endpoint basico de disponibilidad.

Funciones/clases principales:
- `getHealth()`

Como participa en el flujo:
- Permite comprobar rapidamente que la API esta levantada antes de probar integraciones blockchain.

Dependencias relevantes:
- Swagger decorators

### Trust Registry

### `src/modules/trust-registry/trust-registry.module.ts`

Responsabilidad:
- Declarar el modulo del Trust Registry.

Funciones/clases principales:
- `TrustRegistryModule`

Como participa en el flujo:
- Registra controller, service y wrapper de contrato.
- Exporta `TrustRegistryService` para el modulo `verifier`.

Dependencias relevantes:
- `TrustRegistryService`
- `TrustedListContract`

### `src/modules/trust-registry/domain/trust-entity.interface.ts`

Responsabilidad:
- Definir la forma normalizada de una entidad del `TrustedList`.

Funciones/clases principales:
- `TrustEntity`

Como participa en el flujo:
- Sirve como contrato interno para responses de negocio y DTOs del modulo.

Dependencias relevantes:
- Ninguna

### `src/modules/trust-registry/domain/trust-status.enum.ts`

Responsabilidad:
- Centralizar el mapeo de status del contrato `TrustedList`.

Funciones/clases principales:
- `TrustStatus`
- `getTrustStatusLabel()`
- `isActiveTrustStatus()`
- `isRevokedTrustStatus()`

Como participa en el flujo:
- Permite traducir `0`, `1`, `2` a estados legibles y reutilizar la logica en el service.

Dependencias relevantes:
- Ninguna

### `src/modules/trust-registry/infrastructure/abi/trusted-list.abi.ts`

Responsabilidad:
- Declarar el ABI local del contrato `TrustedList`.

Funciones/clases principales:
- `TRUSTED_LIST_ABI`

Como participa en el flujo:
- Permite construir el `Contract` de `ethers` para consultar `entities`, `name`, `owner`, `parent` y conservar otras funciones del contrato real como `register`, `update` y `revoke`.

Dependencias relevantes:
- `ethers`

### `src/modules/trust-registry/infrastructure/trusted-list.contract.ts`

Responsabilidad:
- Encapsular el acceso read-only al contrato `TrustedList`.

Funciones/clases principales:
- `getEntity()`
- `checkRpcHealth()`
- `getContractInfo()`
- `getContractCode()`

Como participa en el flujo:
- Crea `JsonRpcProvider`.
- Construye el `Contract` con `TRUSTED_LIST_ABI`.
- Llama `entities(address)`.
- Diagnostica RPC con `eth_chainId` y `getNetwork()`.
- Diagnostica bytecode con `provider.getCode(...)`.

Dependencias relevantes:
- `ConfigService`
- `ethers`
- `TRUSTED_LIST_ABI`

### `src/modules/trust-registry/application/trust-registry.service.ts`

Responsabilidad:
- Aplicar logica de negocio sobre el resultado del contrato `TrustedList`.

Funciones/clases principales:
- `onModuleInit()`
- `getEntity()`
- `isTrusted()`
- `checkRpcHealth()`
- `getContractInfo()`
- `getContractCode()`
- `normalizeEntity()`

Como participa en el flujo:
- Registra logs de arranque con RPC y address configuradas.
- Valida addresses EVM de entrada.
- Distingue entre error de RPC y error de contrato.
- Convierte la respuesta raw en un objeto rico con banderas derivadas.

Dependencias relevantes:
- `TrustedListContract`
- `ConfigService`
- `ethers`
- `trust-status.enum.ts`

### `src/modules/trust-registry/presentation/dto/trust-entity-response.dto.ts`

Responsabilidad:
- Documentar en Swagger la respuesta del endpoint de entidad.

Funciones/clases principales:
- `TrustEntityResponseDto`

Como participa en el flujo:
- Tipa y documenta la salida de `GET /trust-registry/entities/:address`.

Dependencias relevantes:
- `@nestjs/swagger`

### `src/modules/trust-registry/presentation/trust-registry.controller.ts`

Responsabilidad:
- Exponer endpoints HTTP del modulo Trust Registry.

Funciones/clases principales:
- `checkRpcHealth()`
- `getContractInfo()`
- `getContractCode()`
- `getEntity()`
- `isTrusted()`

Como participa en el flujo:
- Publica los endpoints de diagnostico y consulta de confianza.

Dependencias relevantes:
- `TrustRegistryService`
- Swagger decorators

### Claims Verifier

### `src/modules/claims-verifier/claims-verifier.module.ts`

Responsabilidad:
- Declarar el modulo de validacion de credenciales.

Funciones/clases principales:
- `ClaimsVerifierModule`

Como participa en el flujo:
- Registra controller, service y wrapper del contrato.
- Exporta `ClaimsVerifierService` para `VerifierModule`.

Dependencias relevantes:
- `ClaimsVerifierService`
- `ClaimsVerifierContract`

### `src/modules/claims-verifier/domain/claims-verification-result.interface.ts`

Responsabilidad:
- Definir el resultado normalizado de una verificacion contra `ClaimsVerifier`.

Funciones/clases principales:
- `ClaimsVerificationResult`

Como participa en el flujo:
- Estandariza la informacion devuelta al controller especifico y al `verifier` consolidado.

Dependencias relevantes:
- Ninguna

### `src/modules/claims-verifier/domain/signer-verification-result.interface.ts`

Responsabilidad:
- Representar el resultado de verificacion de signers adicionales.

Funciones/clases principales:
- `SignerVerificationResult`

Como participa en el flujo:
- Da soporte a la funcionalidad `verifyAdditionalSigners`.

Dependencias relevantes:
- Ninguna

### `src/modules/claims-verifier/infrastructure/claims-verifier.contract.ts`

Responsabilidad:
- Encapsular el acceso read-only a `ClaimsVerifier` y el uso de utilidades de LACChain.

Funciones/clases principales:
- `verifyCredential()`
- `verifySigner()`
- `getContractCode()`
- `getContractInfo()`
- `buildCredentialSubjectHash()`
- `getContractAddress()`
- `isContractAddressValid()`

Como participa en el flujo:
- Crea `JsonRpcProvider`.
- Construye el contrato con `CLAIMS_VERIFIER_ABI`.
- Usa `getRSV` para descomponer la firma.
- Usa `sha256` para calcular el hash del `credentialSubject`.
- Ejecuta `verifyCredential(...)`.
- Diagnostica bytecode con `provider.getCode(...)`.

Dependencias relevantes:
- `@lacchain/vc-contracts-utils`
- `ethers`
- `ConfigService`

### `src/modules/claims-verifier/application/claims-verifier.service.ts`

Responsabilidad:
- Aplicar logica de negocio sobre `ClaimsVerifier`.

Funciones/clases principales:
- `onModuleInit()`
- `verifyCredential()`
- `verifyAdditionalSigners()`
- `getContractInfo()`
- `checkContractCode()`
- `getClaimsVerifierAddress()`
- `buildVerifyPayload()`
- `matchesProofDomain()`
- `getPrimaryProof()`

Como participa en el flujo:
- Registra logs de arranque con RPC y address del contrato.
- Extrae issuer y subject DID.
- Convierte fechas a Unix seconds.
- Calcula el payload exacto esperado por el contrato.
- Valida `proof.domain`.
- Llama `ClaimsVerifierContract.verifyCredential(...)`.

Dependencias relevantes:
- `ClaimsVerifierContract`
- `ConfigService`
- `extractAddressFromDid()`
- `ethers`

### `src/modules/claims-verifier/presentation/dto/claims-verification-response.dto.ts`

Responsabilidad:
- Documentar en Swagger la respuesta del endpoint especifico de `ClaimsVerifier`.

Funciones/clases principales:
- `ClaimsVerificationResponseDto`

Como participa en el flujo:
- Define el shape de la respuesta HTTP del endpoint `POST /claims-verifier/verify-vc`.

Dependencias relevantes:
- `@nestjs/swagger`

### `src/modules/claims-verifier/presentation/claims-verifier.controller.ts`

Responsabilidad:
- Exponer endpoints HTTP de `ClaimsVerifier`.

Funciones/clases principales:
- `getContractCode()`
- `getContractInfo()`
- `verifyVc()`

Como participa en el flujo:
- Permite diagnosticar el contrato y validar una VC exclusivamente contra `ClaimsVerifier`.

Dependencias relevantes:
- `ClaimsVerifierService`
- `extractVerifiableCredentialFromPayload()`

### `src/types/lacchain-vc-contracts-utils.d.ts`

Responsabilidad:
- Declarar tipos minimos para el paquete `@lacchain/vc-contracts-utils`.

Funciones/clases principales:
- `CLAIMS_VERIFIER_ABI`
- `getRSV()`
- `sha256()`

Como participa en el flujo:
- Evita problemas de tipado en TypeScript al consumir la libreria externa.

Dependencias relevantes:
- `@lacchain/vc-contracts-utils`

### Verifier

### `src/modules/verifier/verifier.module.ts`

Responsabilidad:
- Declarar el modulo principal del flujo de verificacion consolidado.

Funciones/clases principales:
- `VerifierModule`

Como participa en el flujo:
- Importa `TrustRegistryModule` y `ClaimsVerifierModule`.
- Registra `VerifierService` y `VerifierController`.

Dependencias relevantes:
- `ClaimsVerifierModule`
- `TrustRegistryModule`

### `src/modules/verifier/domain/verifiable-credential.interface.ts`

Responsabilidad:
- Modelar la estructura de una Credencial Verificable y sus subtipos usados internamente.

Funciones/clases principales:
- `CredentialSubject`
- `CredentialProof`
- `VerifiableCredential`

Como participa en el flujo:
- Tipa la entrada que recorre los services de verificacion.

Dependencias relevantes:
- Ninguna

### `src/modules/verifier/domain/verification-checks.interface.ts`

Responsabilidad:
- Definir la coleccion de checks tecnicos del proceso de verificacion.

Funciones/clases principales:
- `VerificationChecks`

Como participa en el flujo:
- Estandariza la salida interna y HTTP del endpoint principal.

Dependencias relevantes:
- Ninguna

### `src/modules/verifier/domain/verification-result.interface.ts`

Responsabilidad:
- Definir la respuesta consolidada del verifier.

Funciones/clases principales:
- `VerificationResult`

Como participa en el flujo:
- Reune `checks`, `claimsVerifier`, `trustRegistry`, `warnings` y `metadata`.

Dependencias relevantes:
- `ClaimsVerificationResult`
- `TrustEntity`

### `src/modules/verifier/utils/did.utils.ts`

Responsabilidad:
- Proveer utilidades para validacion y normalizacion de DID LACChain.

Funciones/clases principales:
- `isLacchainDid()`
- `extractAddressFromDid()`
- `normalizeDidAddress()`

Como participa en el flujo:
- Permite soportar `did:lac:main` y `did:lac:local`.
- Extrae addresses EVM validas y checksummed.

Dependencias relevantes:
- `ethers`

### `src/modules/verifier/utils/vc-validation.utils.ts`

Responsabilidad:
- Concentrar validaciones basicas de VC y normalizacion de payload.

Funciones/clases principales:
- `hasValidVcStructure()`
- `hasProof()`
- `isCredentialExpired()`
- `extractVerifiableCredentialFromPayload()`

Como participa en el flujo:
- Se usa tanto en el endpoint principal como en el endpoint especifico de `ClaimsVerifier`.

Dependencias relevantes:
- `VerifiableCredential`

### `src/modules/verifier/presentation/dto/verify-vc.dto.ts`

Responsabilidad:
- Documentar la entrada esperada para verificacion en Swagger.

Funciones/clases principales:
- `VerifyVcDto`

Como participa en el flujo:
- Expone ejemplos de VC y el soporte para body con propiedad `vc`.

Dependencias relevantes:
- `class-validator`
- `@nestjs/swagger`

### `src/modules/verifier/presentation/dto/verification-result-response.dto.ts`

Responsabilidad:
- Documentar la respuesta consolidada del endpoint principal.

Funciones/clases principales:
- `VerificationChecksResponseDto`
- `IssuerResponseDto`
- `VerificationMetadataResponseDto`
- `VerificationResultResponseDto`

Como participa en el flujo:
- Describe en Swagger los checks tecnicos y la salida final del verifier.

Dependencias relevantes:
- `ClaimsVerificationResponseDto`
- `TrustEntityResponseDto`

### `src/modules/verifier/presentation/verifier.controller.ts`

Responsabilidad:
- Exponer el endpoint principal del backend verifier.

Funciones/clases principales:
- `verifyVc()`

Como participa en el flujo:
- Recibe el body, normaliza el payload y delega toda la verificacion al `VerifierService`.

Dependencias relevantes:
- `VerifierService`
- `extractVerifiableCredentialFromPayload()`

### `src/modules/verifier/application/verifier.service.ts`

Responsabilidad:
- Orquestar la verificacion completa y consolidar el resultado final.

Funciones/clases principales:
- `verifyVc()`
- `runClaimsVerifierChecks()`
- `getIssuerDid()`
- `buildResult()`

Como participa en el flujo:
- Ejecuta validacion estructural.
- Extrae issuer.
- Invoca `ClaimsVerifierService`.
- Invoca `TrustRegistryService`.
- Construye `checks`.
- Decide `valid`.

Dependencias relevantes:
- `ClaimsVerifierService`
- `TrustRegistryService`
- utilidades DID y VC

### Test

### `test/did.utils.spec.ts`

Responsabilidad:
- Verificar soporte de DID `main` y `local`.

Funciones/clases principales:
- tests sobre `isLacchainDid`, `extractAddressFromDid`, `normalizeDidAddress`

Como participa en el flujo:
- Garantiza que la extraccion de address desde DID funcione para los dos formatos soportados.

Dependencias relevantes:
- `did.utils.ts`

### `test/vc-validation.utils.spec.ts`

Responsabilidad:
- Verificar validaciones basicas de VC.

Funciones/clases principales:
- tests sobre estructura minima, deteccion de `proof` y expiracion por fecha

Como participa en el flujo:
- Asegura la calidad de las validaciones previas al acceso on-chain.

Dependencias relevantes:
- `vc-validation.utils.ts`

### `test/trust-status.enum.spec.ts`

Responsabilidad:
- Verificar el mapeo de status del `TrustedList`.

Funciones/clases principales:
- tests sobre `TrustStatus`, labels y helpers de estado

Como participa en el flujo:
- Asegura consistencia en la interpretacion de `UNREGISTERED`, `ACTIVE` y `REVOKED`.

Dependencias relevantes:
- `trust-status.enum.ts`

### `test/trust-registry.service.spec.ts`

Responsabilidad:
- Probar la logica de normalizacion y manejo de errores del modulo Trust Registry.

Funciones/clases principales:
- tests sobre entidad activa, no registrada, revocada, expirada y errores de RPC/contrato

Como participa en el flujo:
- Verifica la evaluacion `isTrusted` y el comportamiento ante errores de infraestructura.

Dependencias relevantes:
- `TrustRegistryService`

### `test/claims-verifier.service.spec.ts`

Responsabilidad:
- Probar el armado del payload de `ClaimsVerifier`.

Funciones/clases principales:
- tests sobre extraccion de issuer y subject DID local
- seleccion de `proof[0]`
- validacion de `proof.domain`
- conversion de fechas
- mapeo del tuple de respuesta del contrato

Como participa en el flujo:
- Protege la parte mas sensible de la verificacion on-chain: el payload contractual.

Dependencias relevantes:
- `ClaimsVerifierService`
- `ClaimsVerifierContract`

### `test/verifier.service.spec.ts`

Responsabilidad:
- Probar la orquestacion completa del verifier a nivel de servicio.

Funciones/clases principales:
- tests sobre camino exitoso
- issuer DID no soportado
- estructura incompleta
- `ClaimsVerifier` valido pero issuer no confiable

Como participa en el flujo:
- Garantiza que el resultado final `valid` dependa de ambas capas: credencial e issuer.

Dependencias relevantes:
- `VerifierService`
- `ClaimsVerifierService`
- `TrustRegistryService`

## 9. Evidencia funcional

### Prueba Trust Registry

Request:

```http
GET /trust-registry/entities/0x18878a41df67c46b5f9a732d78497f28797aacb5
```

Resultado observado:

```json
{
  "address": "0x18878a41Df67c46b5f9a732d78497F28797aacb5",
  "did": "did:lac:local:0x18878a41df67c46b5f9a732d78497f28797aacb5",
  "hash": "f43gwqf973v4y",
  "expires": "1788235200",
  "expiresAt": "2026-09-01T04:00:00.000Z",
  "status": 1,
  "statusLabel": "ACTIVE",
  "exists": true,
  "isActive": true,
  "isRevoked": false,
  "isExpired": false,
  "isTrusted": true
}
```

Resultado resumido:

```txt
status = 1
statusLabel = ACTIVE
exists = true
isTrusted = true
```

### Prueba Verifier completo

Request:

```http
POST /verifier/verify-vc
```

Resultado resumido:

```txt
valid = true
credentialExists = true
isNotRevoked = true
issuerSignatureValid = true
claimsVerifierNotExpired = true
issuerTrusted = true
```

Conforme a la evidencia funcional disponible, la VC de prueba supera tanto la validacion contractual como la validacion de confianza del issuer.

## 10. Manejo de errores

El backend responde de forma controlada y diferenciada segun el tipo de problema:

- RPC invalido:
  `TrustRegistryService` y `ClaimsVerifierService` traducen el problema a errores controlados de disponibilidad o bad gateway.
- Contrato sin bytecode:
  los endpoints `contract-code` permiten detectarlo mediante `hasCode` y `codeLength`.
- ABI incompatible:
  se manifiesta como fallo en la llamada contractual y es traducido a `BadGatewayException`.
- address invalida:
  el modulo `trust-registry` responde con `BadRequestException`.
- VC sin issuer:
  el `VerifierService` responde con `valid: false`.
- DID no soportado:
  el resultado se marca invalido y se evita la llamada on-chain.
- proof faltante:
  `ClaimsVerifierService` lanza `BadRequestException` o el `VerifierService` deja el check `proofPresent` en falso.
- issuer no registrado:
  `exists = false`, `isTrusted = false`, `valid = false`.
- issuer revocado:
  `status = 2`, `isRevoked = true`, `isTrusted = false`.
- credencial expirada:
  afecta tanto el check de fecha local como el check `isNotExpired` de `ClaimsVerifier`.
- firma invalida:
  `issuerSignatureValid = false`, lo cual impide `valid = true`.

El filtro global de excepciones asegura respuestas con:

```json
{
  "statusCode": 500,
  "message": "...",
  "timestamp": "...",
  "path": "..."
}
```

## 11. Seguridad y buenas practicas

- No se guardan private keys.
- No se realizan transacciones on-chain.
- Todas las llamadas blockchain son read-only.
- No se guarda la VC en base de datos.
- CORS esta habilitado para facilitar integracion con frontend.
- La configuracion se maneja por variables de entorno.
- El input se valida mediante `ValidationPipe` y utilidades de negocio.
- Existe manejo centralizado de errores.
- Swagger habilita pruebas controladas y trazables del backend.
- Los contratos y RPC se validan y diagnostican desde endpoints especificos.

## 12. Limitaciones actuales

- No hay OID4VP formal.
- No hay QR de presentacion.
- No hay base de datos.
- No hay autenticacion.
- No hay persistencia de auditoria.
- No hay gestion de sesiones de presentacion.
- La confianza depende de los datos registrados en `TrustedList`.
- La validacion criptografica depende de `ClaimsVerifier` y de que la VC haya sido registrada previamente.

## 13. Proximos pasos recomendados

1. Implementar un frontend verifier para consumo operativo del backend.
2. Agregar QR OID4VP o mecanismo de sesion de presentacion.
3. Integrar la wallet con el endpoint del verifier.
4. Incorporar auditoria o trazabilidad de verificaciones.
5. Agregar autenticacion para endpoints administrativos o de diagnostico.
6. Mejorar validacion de esquemas de VC mas alla de la estructura minima.
7. Documentar un ADR tecnico sobre la estrategia de verificacion.
8. Automatizar pruebas end-to-end contra RPC y contratos reales.
9. Incorporar pipeline CI para lint, build y tests.

## 14. Conclusion

El backend verifier se encuentra funcional para la prueba de concepto definida. La VC de prueba pudo ser verificada exitosamente a traves del flujo backend completo. `ClaimsVerifier` valido la credencial a nivel contractual y `TrustedList` confirmo que el issuer se encuentra activo y confiable dentro del registro.

El resultado final `valid=true` confirma que la solucion implementada cubre correctamente la verificacion de la credencial y la verificacion de confianza del issuer. Con esta base, el proyecto queda listo para integrarse con un frontend verifier y para evolucionar posteriormente hacia un flujo OID4VP formal.
