# Release Fase 3 — Despliegue Cloud (Vercel + Neon), OWASP y README Final (`chore/deploy-and-docs`)

**Fecha**: 2026-12-17  
**Rama**: `chore/deploy-and-docs`

## 1. Adaptación Serverless en Backend (Vercel + Neon)
- [`backend/prisma/schema.prisma`](../../backend/prisma/schema.prisma): agregado `binaryTargets = ["native", "rhel-openssl-3.0.x"]` en `generator client`.
- [`backend/src/bootstrap.ts`](../../backend/src/bootstrap.ts) y [`backend/src/main.ts`](../../backend/src/main.ts): extraída la función reutilizable `configureApp(app)` con `helmet()` (CSP compatible con Swagger UI desde `cdnjs.cloudflare.com`), CORS por `CORS_ORIGIN`, `ValidationPipe` estricto, prefijo `api` y Swagger en `/api/docs`.
- [`backend/api/index.ts`](../../backend/api/index.ts): entrypoint serverless con `ExpressAdapter`, caché de instancia en caliente, registro de alias TypeScript (`@domain/*`, `@application/*`, `@infrastructure/*`) y carga posterior mediante `require(...)` para evitar hoisting antes de resolver alias en Vercel.
- [`backend/vercel.json`](../../backend/vercel.json): configuración `@vercel/node` empaquetando `prisma/**` y `node_modules/.prisma/client/**`.
- [`backend/package.json`](../../backend/package.json): scripts `build` y `vercel-build` ejecutando `prisma generate && nest build`.

## 2. Frontend Vercel y Cabeceras OWASP
- [`frontend/vercel.json`](../../frontend/vercel.json): rewrite SPA (`/(.*) -> /index.html`) y cabeceras OWASP (`Strict-Transport-Security`, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, `Content-Security-Policy` con `connect-src 'self' https://*.vercel.app http://localhost:3000`).

## 3. Documentación Final
- [`README.md`](../../README.md): actualizado con Live Demo placeholders, diagrama Mermaid de Arquitectura, diagrama Mermaid ERD, tablas de cobertura Jest reales, resumen OWASP y guía de ejecución local + despliegue en Vercel/Neon.
- [`docs/arquitectura.md`](../arquitectura.md): enlazado el release de Fase 3.
