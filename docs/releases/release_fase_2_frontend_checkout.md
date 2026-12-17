# Release Fase 2 — Frontend Checkout SPA (`feat/frontend-checkout`)

**Fecha**: 2026-12-17  
**Rama**: `feat/frontend-checkout`

## 1. Arquitectura y Alineación con Backend Core
- **Alias de importación**: `@app/*`, `@features/*`, `@components/*`, `@services/*` y `@utils/*` configurados en `frontend/tsconfig.json`, `frontend/vite.config.ts` y `frontend/jest.config.cjs`, con tipado estricto (cero `any` o `Promise<any>`).
- **Cliente API (`frontend/src/services/api.ts`)**: Alineado a los 5 endpoints de la Fase 1 usando template strings (`fetchProducts`, `fetchProductById`, `createTransaction`, `payTransaction`, `fetchTransactionById`) y manejo tipado `ApiHttpError`.
- **Utilidades puras**: consolidadas en `card.utils.ts` (Luhn, franquicia VISA/MasterCard, expiración, CVC, máscara) y `currency.utils.ts` (`COP`), eliminando utilidades obsoletas.

## 2. Estrategia de Resiliencia `F5` y Seguridad
- **Redux + `localStorage` (`frontend/src/app/storage.ts`, `store.ts`)**: persiste `step`, `selectedProduct`, `quantity`, `customer`, `delivery`, `cardMeta` y `transaction`, sin guardar jamás PAN completo ni CVC.
- **No duplicidad de transacciones**: `initiateCheckoutTransaction` reutiliza la transacción `PENDING` existente tras un `F5` si producto, cantidad y email coinciden.
- **Sincronización y fallback `5xx`**: al montar en Paso 3/4 se consulta `GET /api/transactions/:id`, y ante error `502`/`503` en `POST /api/transactions/:id/pay` se consulta `GET /api/transactions/:id` para mostrar el estado `ERROR` real con su `id` y `reference`.

## 3. UI/UX Mobile-First (375 × 667 px)
- Flujo de 5 pasos completamente en inglés (`"Pay with credit card"`, `"Summary"`, `"Pay"`, `"APPROVED"`, `"DECLINED"`, `"ERROR"`, `"Back to Store"`).
- Paso 3 implementado como componente **Material Backdrop** (capa trasera con orden/referencia y hoja frontal deslizable).
- Cero desbordamiento horizontal (`overflow-x: hidden`, Flexbox/Grid responsive).

## 4. Verificación
- `npm run build` (`tsc -b && vite build`)
- `npm run test:cov` (cobertura Jest > 80 % en `statements`, `branches`, `functions` y `lines`)
