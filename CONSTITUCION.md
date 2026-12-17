# CONSTITUCION.md — PayFlow Checkout

## 1. Reglas No Negociables
- **Prohibido mencionar el nombre de la empresa evaluadora** en el nombre del repositorio, títulos de documentación, comentarios o nombres de paquetes.
- **Cero secretos en el código**: todas las llaves (`PAYMENT_GATEWAY_URL`, `PAYMENT_PUBLIC_KEY`, `PAYMENT_PRIVATE_KEY`, `PAYMENT_INTEGRITY_SECRET`, `DATABASE_URL`) van exclusivamente en `.env` (y `.env.example` sin valores reales).
- **Flujo Git obligatorio**: trabajar con ramas por funcionalidad (`chore/*`, `feat/*`, `test/*`) fusionadas sobre `develop` mediante commits atómicos, progresivos y descriptivos.
- **Frameworks permitidos**: exclusivamente **ReactJS + Redux (Redux Toolkit)** en frontend y **NestJS (TypeScript)** en backend.
- **Ambiente exclusivo Sandbox UAT**: las transacciones deben apuntar únicamente al endpoint Sandbox UAT configurado en `.env` usando las credenciales `stagtest` suministradas, sin dinero real y sin activar 2FA.

## 2. Arquitectura Backend (NestJS)
- **Arquitectura Hexagonal (Ports & Adapters)**:
  - `domain/`: Entidades, Value Objects, Puertos (interfaces) y tipo `Result<T, E>`. Cero dependencias de NestJS, Prisma o Axios.
  - `application/use-cases/`: Toda la lógica de negocio. Cada caso de uso retorna `Promise<Result<Output, DomainError>>`.
  - `infrastructure/`: Controladores REST delgados, DTOs con `class-validator`, adaptadores de PostgreSQL y adaptador HTTP de la pasarela Sandbox.
- **Railway Oriented Programming (ROP)**: Prohibido lanzar excepciones de negocio (`throw new BadRequestException`) dentro de `domain/` o `application/`. Los errores se propagan como `err(DomainError)` y se traducen a HTTP únicamente en los controladores.
- **Seguridad OWASP**: `helmet()`, CORS restringido por variable de entorno, `ValidationPipe({ whitelist: true, forbidNonWhitelisted: true })`, nunca loguear PAN completo ni CVV.

## 3. Arquitectura Frontend (React + Redux Toolkit)
- **Mobile-First**: Viewport mínimo de referencia **iPhone SE (375 x 667 px CSS / 750 x 1334 físicos)**. Cero scroll horizontal (*out-boundaries*).
- **Flujo de 5 pasos**:
  1. Product Page (catálogo/producto + stock + botón `"Pay with credit card"`)
  2. Modal de Tarjeta (validación Luhn + logos VISA/MasterCard) + Datos de Delivery
  3. Summary en componente Backdrop (Producto + Base Fee + Delivery Fee + botón `"Pay"`)
  4. Final Status (`APPROVED` / `DECLINED` / `ERROR` + número de transacción)
  5. Retorno a Product Page con stock actualizado desde el backend.
- **Resiliencia (`F5`)**: Persistir el progreso del checkout en `localStorage` sincronizado con Redux para recuperar el estado ante recargas. **Nunca** persistir el número completo de tarjeta (PAN) ni el CVV en texto plano en `localStorage`.

## 4. Calidad y Pruebas
- **Cobertura mínima obligatoria**: **> 80%** en Backend y Frontend usando **Jest** (`statements`, `branches`, `functions`, `lines`).
