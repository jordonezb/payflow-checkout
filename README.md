# PayFlow Checkout

Plataforma full-stack de comercio electrónico y checkout con tarjeta de crédito construida como monorepo con **NestJS** (Arquitectura Hexagonal + Railway Oriented Programming + Prisma/PostgreSQL) y **React + Vite + Redux Toolkit** (enfoque Mobile-First 375 × 667 px y resiliencia ante recarga `F5`).

## Arquitectura del Monorepo

```text
payflow-checkout/
├── CONSTITUCION.md
├── README.md
├── docker-compose.yml
├── backend/
│   └── src/
│       ├── domain/
│       │   ├── common/result.ts
│       │   ├── entities/
│       │   ├── errors/
│       │   └── ports/
│       ├── application/
│       │   └── use-cases/
│       └── infrastructure/
│           ├── adapters/       # Prisma PostgreSQL + Payment Gateway HTTP
│           ├── http/           # Controladores REST + DTOs + Mapper HTTP
│           └── config/
└── frontend/
    └── src/
        ├── app/                # Redux store + persistencia segura localStorage
        ├── features/
        │   ├── products/
        │   └── checkout/
        ├── components/         # Modal, Backdrop, CardLogos, Status
        └── utils/              # Luhn, detector de marca, formateadores COP
```

## Requisitos Previos

- Node.js 22+
- npm 10+
- Docker y Docker Compose

## Configuración de Variables de Entorno

1. Copia los archivos de ejemplo (nunca subas `.env` con secretos al repositorio):
   ```bash
   cp backend/.env.example backend/.env
   cp frontend/.env.example frontend/.env
   ```
2. En `backend/.env`, configura tus credenciales `stagtest` del ambiente Sandbox UAT:
   - `PAYMENT_GATEWAY_URL`: endpoint base del ambiente Sandbox UAT.
   - `PAYMENT_PUBLIC_KEY`: llave pública `stagtest`.
   - `PAYMENT_PRIVATE_KEY`: llave privada `stagtest`.
   - `PAYMENT_INTEGRITY_SECRET`: secreto de integridad `stagtest`.
   - `BASE_FEE_IN_CENTS=350000` (3.500 COP).
   - `DELIVERY_FEE_IN_CENTS=1200000` (12.000 COP).

## Ejecución con Docker Compose

```bash
docker compose up -d --build
```

El contenedor de backend aplica automáticamente el esquema Prisma (`prisma db push`) y siembra el catálogo inicial de 4 productos en `COP` (`prisma:seed`).

- **Frontend**: `http://localhost:5173`
- **Backend API**: `http://localhost:3000/api`
- **Documentación Swagger**: `http://localhost:3000/api/docs`

## Endpoints Principales

- `GET /api/health`: estado de salud del servicio.
- `GET /api/products`: lista el catálogo con stock actualizado y tarifas vigentes en `COP`.
- `GET /api/products/:id`: detalle de un producto por UUID.
- `POST /api/transactions`: valida tarjeta (Luhn), tokeniza en pasarela Sandbox UAT, firma con SHA-256, registra pago y descuenta stock atómicamente si es `APPROVED`.
- `GET /api/transactions/:id`: consulta el estado de una transacción.

## Seguridad y Resiliencia

- **Backend OWASP**: `helmet()`, CORS restringido por `CORS_ORIGIN`, `ValidationPipe({ whitelist: true, forbidNonWhitelisted: true })`, y cero logs de PAN completo o CVV.
- **Frontend (`F5`)**: Redux Toolkit sincronizado con `localStorage` restaura el paso actual, datos de entrega, tarjeta enmascarada y resultado de transacción tras recargar (`F5`), **sin almacenar jamás el número completo de tarjeta ni el CVV**.

## Pruebas y Cobertura (> 80 %)

```bash
# Backend (NestJS + Jest)
cd backend
npm run build
npm run test:cov

# Frontend (React + Jest + Testing Library)
cd frontend
npm run build
npm run test:cov
```
