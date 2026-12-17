# Arquitectura Técnica — PayFlow Checkout

## 1. Visión General

`payflow-checkout` es un monorepo compuesto por:
- **Backend (`backend/`)**: API REST en NestJS + TypeScript estricto siguiendo Arquitectura Hexagonal, Railway Oriented Programming (ROP) y persistencia con Prisma ORM sobre PostgreSQL 16.
- **Frontend (`frontend/`)**: SPA en React 18 + Vite + Redux Toolkit con diseño Mobile-First (375 × 667 px), validaciones de tarjeta en cliente (Luhn y franquicia) y persistencia resiliente ante recarga (`F5`) en `localStorage`.

## 2. Flujo Unívoco de Capas en Backend

1. **HTTP Controller (`infrastructure/http/controllers/`)**: Recibe la petición, delega validación al DTO (`class-validator`), invoca el caso de uso y traduce `Err(DomainError)` a excepciones HTTP mediante `mapDomainErrorToHttpException`.
2. **DTOs (`infrastructure/http/dtos/`)**: Contratos fuertemente tipados sin uso de `any`.
3. **Use Cases (`application/use-cases/`)**: Orquestan reglas de negocio y retornan `Promise<Result<Output, DomainError>>`.
4. **Domain (`domain/`)**: Entidades, validadores puros (`isValidLuhn`, `detectCardBrand`), errores de dominio y puertos (`PRODUCT_REPOSITORY_PORT`, `TRANSACTION_REPOSITORY_PORT`, `PAYMENT_GATEWAY_PORT`, `CHECKOUT_CONFIG_PORT`).
5. **Adapters (`infrastructure/adapters/`)**:
   - `prisma/`: Consultas exclusivamente mediante `PrismaClient` tipado (sin Raw SQL).
   - `payment/`: Cliente HTTP Axios hacia el endpoint Sandbox UAT configurado en `.env`.

## 3. Flujo de 5 Pasos en Frontend

1. **Product Page**: Catálogo con stock actualizado, selector de cantidad y botón `"Pay with credit card"`.
2. **Card & Delivery Modal**: Validación Luhn en tiempo real, logos VISA/MasterCard y datos de entrega.
3. **Summary Backdrop**: Desglose de producto, `Base Fee` (`3.500 COP`) y `Delivery Fee` (`12.000 COP`), más botón `"Pay"`.
4. **Final Status**: Resultado `APPROVED`, `DECLINED` o `ERROR` con ID y referencia de transacción.
5. **Return to Store**: Limpieza del checkout en Redux/`localStorage` y recarga de catálogo actualizado desde PostgreSQL.
