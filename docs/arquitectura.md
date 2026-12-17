# Arquitectura Técnica — PayFlow Checkout

## 1. Visión General

`payflow-checkout` es un monorepo compuesto por:
- **Backend (`backend/`)**: API REST en NestJS + TypeScript estricto siguiendo Arquitectura Hexagonal, Railway Oriented Programming (ROP) y persistencia con Prisma ORM sobre PostgreSQL 16.
- **Frontend (`frontend/`)**: SPA en React 18 + Vite + Redux Toolkit con diseño Mobile-First (375 × 667 px), validaciones de tarjeta en cliente y persistencia resiliente ante recarga (`F5`) en `localStorage`.

## 2. Flujo Unívoco y Alias en Backend

Las importaciones internas utilizan alias de TypeScript (`@domain/*`, `@application/*`, `@infrastructure/*`):

1. **HTTP Controller (`@infrastructure/http/controllers/`)**: Recibe la petición, delega validación al DTO (`class-validator`), invoca el caso de uso y traduce `Err(DomainError)` a excepciones HTTP mediante `mapDomainErrorToHttpException`.
2. **DTOs (`@infrastructure/http/dtos/`)**: Contratos fuertemente tipados sin uso de `any` ni `Promise<any>`.
3. **Use Cases (`@application/use-cases/`)**: `GetProductsUseCase`, `GetProductByIdUseCase`, `CreateCheckoutTransactionUseCase`, `ProcessPaymentUseCase` y `GetTransactionByIdUseCase`.
4. **Domain (`@domain/`)**: Entidades (`Product`, `Customer`, `Transaction`, `Delivery`), validador puro (`isValidLuhn`, `detectCardBrand`), `Result`/`DomainError` y puertos.
5. **Adapters (`@infrastructure/adapters/`)**: Prisma (`snake_case`, sin Raw SQL) y `SandboxPaymentAdapter` con polling corto de hasta 5 intentos.

## 3. Arquitectura Frontend, Alias y Resiliencia `F5`

Las importaciones internas utilizan alias (`@app/*`, `@features/*`, `@components/*`, `@services/*`, `@utils/*`) configurados en `tsconfig.json`, `vite.config.ts` y `jest.config.cjs`, consumiendo URLs exclusivamente con template strings:

1. **Product Page (`GET /api/products`)**: Catálogo Mobile-First, stock en tiempo real, selector de cantidad y botón `"Pay with credit card"`.
2. **Card & Delivery Modal (`POST /api/transactions`)**: Validación Luhn en tiempo real, detección visual VISA/MasterCard, cuotas y datos de cliente/entrega; al confirmar crea la transacción `PENDING` en PostgreSQL y obtiene los totales oficiales.
3. **Summary Material Backdrop (`POST /api/transactions/:id/pay`)**: Capa trasera contextual y hoja deslizable con `Product amount`, `Base fee`, `Delivery fee`, `Total` y botón `"Pay"`. Ante error `5xx` de pasarela (`502`/`503`), consulta `GET /api/transactions/:id` para sincronizar el estado `ERROR` real.
4. **Final Status**: Muestra `APPROVED`, `DECLINED` o `ERROR` con `id` y `reference`.
5. **Back to Store**: Limpia el estado en Redux/`localStorage` y recarga el catálogo con stock actualizado.

- **Seguridad `localStorage` (`F5`)**: Se persiste únicamente `step`, `selectedProduct`, `quantity`, `customer`, `delivery`, `cardMeta` (`brand`, `lastFour`, `cardHolder`, `expMonth`, `expYear`, `installments`) y `transaction`. **Nunca** se persiste PAN completo ni CVC; tras un `F5` en Paso 3/4 se sincroniza el estado vía `GET /api/transactions/:id` y, si falta la tarjeta en memoria, se permite reingresarla sin duplicar la transacción `PENDING`.

## 4. Releases por Fase

- `docs/releases/release_fase_1_backend_core.md`
- `docs/releases/release_fase_2_frontend_checkout.md`
- `docs/releases/release_fase_3_deploy_and_docs.md`
