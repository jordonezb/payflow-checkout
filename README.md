# PayFlow Checkout

Plataforma full-stack de comercio electrónico y checkout con tarjeta de crédito construida como monorepo con **NestJS** (Arquitectura Hexagonal + Railway Oriented Programming + Prisma ORM / PostgreSQL) y **React 18 + Vite + Redux Toolkit** (enfoque Mobile-First `375 × 667 px` y resiliencia ante recarga `F5`).

---

## Live Demo & API Docs

| Servicio | URL | Descripción |
| :--- | :--- | :--- |
| **Frontend SPA (Vercel)** | https://payflow-store-chi.vercel.app | Flujo de checkout de 5 pasos Mobile-First |
| **Backend API (Vercel)** | https://payflow-api-tau.vercel.app/api | API REST Hexagonal + ROP |
| **Swagger OpenAPI** | https://payflow-api-tau.vercel.app/api/docs | Documentación interactiva con botones de exportación Postman |
| **OpenAPI JSON (Postman Import)** | https://payflow-api-tau.vercel.app/api/docs-json | Esquema OpenAPI 3.0.0 importable por URL en Postman |
| **Postman Collection (v2.1)** | https://payflow-api-tau.vercel.app/api/docs/postman | Descarga directa JSON ([copia en repo](docs/payflow-checkout.postman_collection.json)) |

---

## Arquitectura del Sistema

- **Backend (Arquitectura Hexagonal + ROP)**:
  - `domain/`: Entidades puras (`Product`, `Customer`, `Transaction`, `Delivery`), validador Luhn/franquicia, puertos e implementación `Result<T, E>` (`Ok`/`Err` + `DomainError`) sin dependencias de NestJS, Prisma ni Axios.
  - `application/use-cases/`: Lógica de negocio desacoplada retornando `Promise<Result<Output, DomainError>>` (`GetProductsUseCase`, `GetProductByIdUseCase`, `CreateCheckoutTransactionUseCase`, `ProcessPaymentUseCase`, `GetTransactionByIdUseCase`).
  - `infrastructure/`: Controladores REST delgados, DTOs con `class-validator`, `PrismaProductRepository` y `PrismaTransactionRepository` (sin Raw SQL), y `SandboxPaymentAdapter` con tokenización, firma `SHA-256` y polling acotado.
- **Frontend (React + Redux Toolkit + Resiliencia `F5`)**:
  - Flujo de 5 pasos en inglés (`Product Page` → `Card & Delivery Modal` → `Summary Material Backdrop` → `Final Status` → `Back to Store`).
  - Sincronización con `localStorage` para recuperar progreso tras `F5` y sincronizar contra `GET /api/transactions/:id`, sin almacenar jamás el PAN completo ni el CVC.

```mermaid
flowchart LR
    subgraph FE["Frontend SPA (React 18 + Redux Toolkit)"]
        UI["Flujo 5 Pasos (Mobile 375x667)"]
        LS["localStorage (Sin PAN/CVC, Resiliente F5)"]
        UI <--> LS
    end

    subgraph BE["Backend NestJS Serverless (Hexagonal + ROP)"]
        CTRL["REST Controllers + Swagger\n(/api/products, /api/transactions)"]
        UC["Use Cases\n(Promise<Result<T, DomainError>>)"]
        DOM["Domain\n(Entities, Validators, Ports, Result)"]
        PRISMA["Prisma Repositories\n(ORM Tipado, snake_case)"]
        GW["SandboxPaymentAdapter\n(Axios + SHA-256 + Polling x5)"]
        CTRL --> UC
        UC --> DOM
        PRISMA -.implements.-> DOM
        GW -.implements.-> DOM
    end

    DB[("PostgreSQL / Neon")]
    EXT["Sandbox Payment Gateway"]

    UI -- "HTTPS + OWASP Headers" --> CTRL
    PRISMA --> DB
    GW --> EXT
```

---

## Modelo de Datos (ERD)

```mermaid
erDiagram
    PRODUCTS ||--o{ TRANSACTIONS : "has"
    CUSTOMERS ||--o{ TRANSACTIONS : "places"
    TRANSACTIONS ||--o| DELIVERIES : "ships_with"

    PRODUCTS {
        uuid id PK
        string name
        string description
        int price_in_cents
        string currency
        int stock
        string image_url
        datetime created_at
        datetime updated_at
    }

    CUSTOMERS {
        uuid id PK
        string full_name
        string email UK
        string phone
        datetime created_at
        datetime updated_at
    }

    TRANSACTIONS {
        uuid id PK
        string reference UK
        uuid product_id FK
        uuid customer_id FK
        int quantity
        int amount_in_cents
        int base_fee_in_cents
        int delivery_fee_in_cents
        int total_in_cents
        string currency
        enum status
        string external_transaction_id
        string status_message
        enum card_brand
        string card_last_four
        datetime created_at
        datetime updated_at
    }

    DELIVERIES {
        uuid id PK
        uuid transaction_id FK
        string address
        string city
        string postal_code
        string notes
        datetime created_at
    }
```

---

## Cobertura de Pruebas Unitarias (Jest)

Ambas aplicaciones superan el umbral mínimo obligatorio del **80 %** en todas las métricas:

| Proyecto | Suites / Tests | Statements | Branches | Functions | Lines |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Backend (NestJS)** | 9 suites / 26 tests | **99.8 %** | **92.94 %** | **100 %** | **99.78 %** |
| **Frontend (React)** | 8 suites / 19 tests | **96.9 %** | **87.1 %** | **92.66 %** | **97.05 %** |

---

## Seguridad OWASP Implementada

- **Transporte y Cabeceras HTTP**: HTTPS obligatorio en Vercel + `Strict-Transport-Security` (HSTS), `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy` y `Content-Security-Policy` en [`frontend/vercel.json`](frontend/vercel.json), además de `helmet()` con política CSP dedicada en [`backend/src/bootstrap.ts`](backend/src/bootstrap.ts).
- **CORS y Validación Estricta**: CORS restringido por `CORS_ORIGIN` y `ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true })`.
- **Protección de Datos Sensibles (PCI-Aware)**: Validación Luhn en cliente y dominio, firma de integridad `SHA-256` en backend, cero registro de PAN completo o CVC en logs, y exclusión absoluta de PAN/CVC en `localStorage`.
- **Prevención de SQL Injection**: Consultas exclusivas mediante métodos tipados de `PrismaClient` (prohibido Raw SQL).

---

## Guía de Ejecución Local y Despliegue Cloud

### 1. Variables de Entorno
Copia los archivos de ejemplo sin subir credenciales reales al repositorio:
```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```
Configura en `backend/.env` tu `DATABASE_URL` (PostgreSQL local o Neon), `PAYMENT_GATEWAY_URL`, `PAYMENT_PUBLIC_KEY`, `PAYMENT_PRIVATE_KEY` y `PAYMENT_INTEGRITY_SECRET` (`stagtest`), junto con `BASE_FEE_IN_CENTS=350000` y `DELIVERY_FEE_IN_CENTS=1200000`.

### 2. Ejecución Local con Docker Compose
```bash
docker compose up --build
```
- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:3000/api`
- Swagger Docs: `http://localhost:3000/api/docs`

### 3. Ejecución Manual y Pruebas
```bash
# Backend
cd backend
npx prisma generate
npx prisma migrate dev --name init
npm run prisma:seed
npm run build
npm run test:cov

# Frontend
cd ../frontend
npm run build
npm run test:cov
```

### 4. Despliegue en Vercel + Neon PostgreSQL
1. Crea una base de datos PostgreSQL en **Neon** y ejecuta las migraciones y seed desde `backend/`:
   ```bash
   npx prisma migrate deploy
   npm run prisma:seed
   ```
2. Crea dos proyectos en **Vercel** apuntando al repositorio (`Root Directory: backend` y `Root Directory: frontend`):
   - **Backend**: configura `DATABASE_URL`, `CORS_ORIGIN`, `BASE_FEE_IN_CENTS`, `DELIVERY_FEE_IN_CENTS`, `PAYMENT_GATEWAY_URL`, `PAYMENT_PUBLIC_KEY`, `PAYMENT_PRIVATE_KEY`, `PAYMENT_INTEGRITY_SECRET`.
   - **Frontend**: configura `VITE_API_URL=https://<tu-backend>.vercel.app/api`.
3. Actualiza las URLs de producción en la tabla **Live Demo & API Docs** al inicio de este `README.md`.

