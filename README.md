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
│           ├── adapters/
│           ├── http/
│           └── config/
└── frontend/
    └── src/
        ├── app/
        ├── features/
        ├── components/
        └── utils/
```

## Requisitos Previos

- Node.js 22+
- npm 10+
- Docker y Docker Compose

## Variables de Entorno

1. Copia los archivos de ejemplo sin subir secretos al repositorio:
   ```bash
   cp backend/.env.example backend/.env
   cp frontend/.env.example frontend/.env
   ```
2. Completa `backend/.env` con tus credenciales `stagtest` del ambiente Sandbox UAT (`PAYMENT_PUBLIC_KEY`, `PAYMENT_PRIVATE_KEY`, `PAYMENT_INTEGRITY_SECRET`).

## Ejecución con Docker Compose

```bash
docker compose up -d --build
```

- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:3000/api`
- Swagger Docs: `http://localhost:3000/api/docs`

## Pruebas y Cobertura (> 80 %)

```bash
# Backend
cd backend
npm run test:cov

# Frontend
cd frontend
npm run test:cov
```
