# Plan de Implementación — PayFlow Checkout

## Descripción del Objetivo

Construir desde cero el monorepo **`payflow-checkout`** siguiendo estrictamente las reglas de `CONSTITUCION.md` y las restricciones de evaluación: una plataforma de comercio electrónico y checkout con tarjeta de crédito compuesta por:
- **Infraestructura local** con Docker Compose (`postgres:16-alpine`, `backend` y `frontend`).
- **Backend** exclusivamente en **NestJS + TypeScript** con **Arquitectura Hexagonal (Ports & Adapters)**, **Railway Oriented Programming (ROP)**, **Prisma ORM + PostgreSQL**, seguridad **OWASP** y adaptador HTTP apuntando exclusivamente al **Ambiente Sandbox UAT**.
- **Frontend** exclusivamente en **ReactJS + Vite + TypeScript + Redux Toolkit**, enfoque **Mobile-First (375 × 667 px)**, flujo resiliente de **5 pasos** con recuperación ante recarga (`F5`) desde Redux/`localStorage` (sin guardar jamás PAN completo ni CVV en texto plano).
- **Calidad y pruebas** con **Jest** superando el **80 % de cobertura** (`statements`, `branches`, `functions`, `lines`) en ambos proyectos.

---

## Reglas Eliminatorias y Lineamientos Clave

1. **Prohibición de marca en repositorio, títulos y paquetes**: Queda estrictamente prohibido usar el nombre de la empresa evaluadora en el nombre del repositorio público, títulos de documentación, comentarios o nombres de paquetes (`package.json`). En código y documentación se usan nombres genéricos (`PaymentGatewayPort`, `HttpPaymentGatewayAdapter`), manteniendo la URL Sandbox UAT únicamente como configuración de entorno (`PAYMENT_GATEWAY_URL`).
2. **Historial de Git obligatorio**: Todo el desarrollo se ejecuta en ramas por funcionalidad (`chore/*`, `feat/*`, `test/*`) con commits atómicos, descriptivos y progresivos fusionados sobre `develop`.
3. **Frameworks permitidos únicamente**: Solo **ReactJS + Redux (Redux Toolkit)** en frontend y **NestJS (TypeScript)** en backend.
4. **Ambiente exclusivo Sandbox UAT**: Todas las transacciones apuntan al endpoint Sandbox UAT configurado exclusivamente en `backend/.env` (`PAYMENT_GATEWAY_URL`) usando las llaves `stagtest` suministradas, sin dinero real y sin activar 2FA.
5. **Resiliencia en Frontend (`F5`)**: Al recargar la página en medio del flujo, la aplicación recupera el progreso desde Redux/`localStorage` sin perder el estado, **sin guardar nunca el CVV ni el PAN completo en texto plano**.
6. **Moneda y tarifas en `COP`**: Pesos colombianos en centavos con `BASE_FEE_IN_CENTS=350000` (3.500 COP) y `DELIVERY_FEE_IN_CENTS=1200000` (12.000 COP), configurables por variables de entorno, y textos de UI en inglés (`"Pay with credit card"`, `"Summary"`, `"APPROVED"`, `"DECLINED"`, `"ERROR"`).

---

## Arquitectura General

```mermaid
flowchart LR
    subgraph FE["Frontend (ReactJS + Vite + Redux Toolkit)"]
        UI["Flujo 5 Pasos (Mobile 375x667)"]
        Store["Redux Store + localStorage (Resiliente F5, sin PAN/CVV)"]
        UI <--> Store
    end

    subgraph BE["Backend NestJS (Hexagonal + ROP)"]
        Ctrl["HTTP Controllers + DTOs (class-validator)"]
        UC["Application Use Cases (Promise<Result<T, DomainError>>)"]
        Dom["Domain (Entidades, Value Objects, Puertos, Result)"]
        PrisAdp["Prisma DB Adapter"]
        PayAdp["HttpPaymentGatewayAdapter"]
        Ctrl --> UC
        UC --> Dom
        PrisAdp -.implements.-> Dom
        PayAdp -.implements.-> Dom
    end

    DB[("PostgreSQL 16")]
    PG["Sandbox UAT API (v1)"]

    UI -- "REST API (HTTPS/HTTP + Helmet + CORS)" --> Ctrl
    PrisAdp --> DB
    PayAdp --> PG
```

---

## Fases de Implementación

### Fase 1: Scaffold del Monorepo, Constitución, Docker y Git (`chore/scaffold`)
- Inicialización en `main` (`chore: initial monorepo scaffold (nestjs + react redux)`) y creación de `develop`.
- Creación de `CONSTITUCION.md`, `README.md`, `.gitignore`, `docker-compose.yml` (`postgres`, `backend`, `frontend` + volumen `pgdata`), `backend/Dockerfile`, `frontend/Dockerfile`, `backend/.env.example` y `frontend/.env.example`.
- Configuración de NestJS 11 + TypeScript estricto + Jest + Prisma 6 en `backend/` y React 18 + Vite 6 + Redux Toolkit + Jest en `frontend/`.

### Fase 2: Backend NestJS (`feat/backend-core`)
- **`backend/src/domain/`**: `result.ts` (ROP: `Ok`, `Err`, `ok`, `err`, `map`, `andThen`, `mapErr`, `match`), `domain.error.ts`, `card-validator.ts`, entidades (`Product`, `Transaction`, `DeliveryData`) y puertos (`ProductRepositoryPort`, `TransactionRepositoryPort`, `PaymentGatewayPort`, `CheckoutConfigPort`).
- **`backend/src/application/use-cases/`**: `GetProductsUseCase`, `GetProductByIdUseCase`, `CreateCheckoutTransactionUseCase` (validación Luhn y stock, cálculo en centavos `COP`, `acceptance_token`, tokenización, firma `SHA-256`, polling acotado si `PENDING`, descuento atómico de stock si `APPROVED`) y `GetTransactionStatusUseCase`.
- **`backend/prisma/`**: `schema.prisma` (`Product`, `Customer`, `Transaction`, `Delivery`) y `seed.ts` con productos en `COP` (`89.000` a `329.000 COP`).
- **`backend/src/infrastructure/`**: `PrismaProductRepository`, `PrismaTransactionRepository` (exclusivamente vía métodos ORM de `PrismaClient`, sin Raw SQL), `HttpPaymentGatewayAdapter` (sin loguear PAN ni CVV), DTOs con `class-validator`, controladores REST delgados (`HealthController`, `ProductsController`, `TransactionsController`), `domain-error-http.mapper.ts`, `helmet()`, CORS restringido y Swagger en `/api/docs`.

### Fase 3: Frontend React + Redux (`feat/frontend-checkout`)
- **`frontend/src/utils/`**: `luhn.ts`, `cardBrand.ts`, `formatters.ts`.
- **`frontend/src/app/`**: `store.ts` y `storage.ts` con hidratación inicial y persistencia en `localStorage` resiliente ante `F5` (sin almacenar jamás PAN completo ni CVV).
- **`frontend/src/components/` y `frontend/src/features/`**: flujo de 5 pasos Mobile-First (375 × 667 px sin scroll horizontal):
  1. `ProductPage` (catálogo + stock + botón `"Pay with credit card"`).
  2. `PaymentDeliveryModal` (validación Luhn + `CardLogos` VISA/MasterCard + datos de entrega).
  3. `CheckoutSummaryBackdrop` (`Summary` con subtotal + `Base Fee` + `Delivery Fee` + botón `"Pay"` + recuperación segura tras `F5`).
  4. `TransactionStatusView` (`Status` con `APPROVED` / `DECLINED` / `ERROR` + ID de transacción).
  5. Retorno a `ProductPage` (`"Back to store"`) con refetch de stock actualizado.

### Fase 4: Pruebas Unitarias e Integración con Jest (`test/unit-coverage`)
- Umbral global configurado en **> 80 %** (`statements`, `branches`, `functions`, `lines`) en ambos proyectos.
- Pruebas en backend de dominio, casos de uso, adaptadores Prisma, adaptador HTTP con Axios mockeado, DTOs, mapper HTTP y controladores.
- Pruebas en frontend de utilidades, persistencia segura `localStorage` (`F5`), slices Redux e integración UI del flujo de 5 pasos con React Testing Library.

### Fase 5: Docker, Documentación y Release por Fases (`chore/docker-docs`)
- Entrypoint de `backend/Dockerfile` ejecutando `prisma generate`, `prisma db push`, `prisma:seed` y `start:dev`.
- Documentación técnica en `README.md`, `docs/arquitectura.md` y registro de releases por fase en `docs/releases/release_fase_<N>_<nombre>.md`.

---

## Verificación Manual Recomendada

1. **Backend**: `cd backend && npm run build && npm run test:cov`
2. **Frontend**: `cd frontend && npm run build && npm run test:cov`
3. **Docker Compose**: configurar credenciales `stagtest` en `backend/.env` y ejecutar `docker compose up -d --build`.
4. **Mobile-First y Resiliencia**: validar en viewport **iPhone SE (375 × 667 px)** que no exista scroll horizontal, probar recarga `F5` en medio del flujo y verificar en DevTools (`Local Storage`) que no se persisten PAN completo ni CVV.
