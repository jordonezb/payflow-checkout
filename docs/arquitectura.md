# Arquitectura Técnica — PayFlow Checkout

## 1. Visión General

`payflow-checkout` es un monorepo compuesto por:
- **Backend (`backend/`)**: API REST en NestJS + TypeScript estricto siguiendo Arquitectura Hexagonal, Railway Oriented Programming (ROP) y persistencia con Prisma ORM sobre PostgreSQL 16.
- **Frontend (`frontend/`)**: SPA en React 18 + Vite + Redux Toolkit con diseño Mobile-First (375 × 667 px), validaciones de tarjeta en cliente y persistencia resiliente ante recarga (`F5`) en `localStorage`.

## 2. Flujo Unívoco y Alias en Backend

Las importaciones internas utilizan exclusivamente alias de TypeScript (`@domain/*`, `@application/*`, `@infrastructure/*`):

1. **HTTP Controller (`@infrastructure/http/controllers/`)**: Recibe la petición, delega validación al DTO (`class-validator`), invoca el caso de uso y traduce `Err(DomainError)` a excepciones HTTP mediante `mapDomainErrorToHttpException`.
2. **DTOs (`@infrastructure/http/dtos/`)**: Contratos fuertemente tipados sin uso de `any` ni `Promise<any>`.
3. **Use Cases (`@application/use-cases/`)**: Orquestan reglas de negocio y retornan `Promise<Result<Output, DomainError>>`.
   - `GetProductsUseCase`
   - `GetProductByIdUseCase`
   - `CreateCheckoutTransactionUseCase`
   - `ProcessPaymentUseCase`
   - `GetTransactionByIdUseCase`
4. **Domain (`@domain/`)**: Entidades (`Product`, `Customer`, `Transaction`, `Delivery`), validador puro (`isValidLuhn`, `detectCardBrand`), `Result`/`DomainError` y puertos (`PRODUCT_REPOSITORY_PORT`, `TRANSACTION_REPOSITORY_PORT`, `PAYMENT_GATEWAY_PORT`, `CHECKOUT_CONFIG_PORT`).
5. **Adapters (`@infrastructure/adapters/`)**:
   - `prisma/`: Consultas exclusivamente mediante `PrismaClient` tipado sobre tablas y columnas en `snake_case` (sin Raw SQL).
   - `payment/`: `SandboxPaymentAdapter` hacia el endpoint Sandbox UAT configurado en `.env` con polling corto de hasta 5 intentos.

## 3. Contratos y Releases por Fase

- Los contratos detallados de los endpoints se documentan en [`docs/api-contracts.md`](./api-contracts.md).
- Cada fase completada registra un único archivo de release en `docs/releases/release_fase_<N>_<nombre>.md`.
