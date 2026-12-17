# Release Fase 1 — Backend Core (`feat/backend-core`)

**Fecha**: 2026-12-17  
**Rama**: `feat/backend-core`

## 1. Arquitectura Aplicada
- **Arquitectura Hexagonal (Ports & Adapters)** con aislamiento estricto de `domain/` respecto a NestJS, Prisma y Axios.
- **Railway Oriented Programming (ROP)** mediante `Result<T, E>` (`Ok`, `Err`, `ok()`, `err()`) y `DomainError` con códigos `NOT_FOUND`, `OUT_OF_STOCK`, `INVALID_STATE`, `PAYMENT_FAILED`, `VALIDATION_ERROR`, `INTERNAL_ERROR`.
- **Tipado estricto y alias**: cero `any` / `Promise<any>` y uso de `@domain/*`, `@application/*`, `@infrastructure/*` configurados en `tsconfig.json` y Jest (`moduleNameMapper`).
- **Persistencia Prisma en `snake_case`**: tablas `products`, `customers` (`email` único para `upsert`), `transactions` y `deliveries`, exclusivamente mediante métodos tipados de `PrismaClient` (sin Raw SQL).

## 2. Archivos Creados / Actualizados
- **Configuración y entorno**: `backend/tsconfig.json`, `backend/package.json`, `backend/.env.example`, `backend/Dockerfile`, `backend/src/infrastructure/config/env-checkout-config.adapter.ts`.
- **Dominio (`backend/src/domain/`)**:
  - `common/result.ts`
  - `entities/product.entity.ts`, `customer.entity.ts`, `transaction.entity.ts`, `delivery.entity.ts`
  - `validators/card.validator.ts`
  - `ports/product.repository.port.ts`, `transaction.repository.port.ts`, `payment-gateway.port.ts`, `checkout-config.port.ts`
- **Aplicación (`backend/src/application/use-cases/`)**:
  - `get-products.use-case.ts`
  - `get-product-by-id.use-case.ts`
  - `create-checkout-transaction.use-case.ts`
  - `process-payment.use-case.ts`
  - `get-transaction-by-id.use-case.ts`
- **Infraestructura (`backend/prisma/` y `backend/src/infrastructure/`)**:
  - `prisma/schema.prisma`, `prisma/seed.ts` (4 productos en `COP`: 129.000 a 315.000 COP)
  - `adapters/prisma/prisma.service.ts`, `prisma-product.repository.ts`, `prisma-transaction.repository.ts` (`completeApprovedAtomically` con `prisma.$transaction`)
  - `adapters/payment/sandbox-payment.adapter.ts` (`chargeCard` con `acceptance_token`, tokenización, SHA-256 y polling hasta 5 intentos)
  - `http/dtos/create-transaction.dto.ts`, `process-payment.dto.ts`
  - `http/mappers/domain-error-to-http.mapper.ts`
  - `http/controllers/products.controller.ts`, `transactions.controller.ts`, `health.controller.ts`
  - `app.module.ts`, `main.ts` (`helmet`, CORS restringido, `ValidationPipe` estricto, Swagger `/api/docs`)
- **Pruebas Jest**: suites actualizadas para cubrir dominio, casos de uso, adaptadores, DTOs, mapper y controladores (> 80 %).
- **Documentación**: `docs/api-contracts.md`, `docs/arquitectura.md`.

## 3. Decisiones Técnicas Relevantes
- Separación del checkout en dos pasos: `POST /api/transactions` crea la transacción `PENDING` con `upsert` de cliente por email, y `POST /api/transactions/:id/pay` ejecuta `chargeCard()` tomando `customerEmail` desde la BD y consolida stock + delivery atómicamente solo si el estado es `APPROVED`.
- Soporte de runtime para alias TypeScript mediante `tsconfig-paths` en `start:prod` (`node -r tsconfig-paths/register dist/main`) y `prisma:seed`.

## 4. Verificación y Estado
- Eliminación de archivos obsoletos de la iteración previa y unificación del release de Fase 1 en este documento.
- Generación de Prisma Client (`npx prisma generate`), compilación TypeScript estricta (`npm run build`) y ejecución de pruebas Jest con cobertura > 80 % (`npm run test:cov`).
- Migración PostgreSQL (`npx prisma migrate dev --name init`) y seed (`npm run prisma:seed`) sujetos a disponibilidad del servicio PostgreSQL/Docker.
