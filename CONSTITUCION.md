# CONSTITUCION.md — PayFlow Checkout

## 1. Reglas No Negociables
- **Prohibido mencionar el nombre de la empresa evaluadora** en el nombre del repositorio, títulos de documentación, comentarios o nombres de paquetes.
- **Cero secretos en el código**: todas las llaves (`PAYMENT_GATEWAY_URL`, `PAYMENT_PUBLIC_KEY`, `PAYMENT_PRIVATE_KEY`, `PAYMENT_INTEGRITY_SECRET`, `DATABASE_URL`) van exclusivamente en `.env` (y `.env.example` sin valores reales).
- **Flujo Git obligatorio**: trabajar con ramas por funcionalidad (`chore/*`, `feat/*`, `test/*`) fusionadas sobre `develop` mediante commits atómicos, progresivos y descriptivos.
- **Frameworks permitidos**: exclusivamente **ReactJS + Redux (Redux Toolkit)** en frontend y **NestJS (TypeScript)** en backend.
- **Ambiente exclusivo Sandbox UAT**: las transacciones deben apuntar únicamente al endpoint Sandbox UAT configurado en `.env` usando las credenciales `stagtest` suministradas, sin dinero real y sin activar 2FA.
- **Límites de ejecución**: prohibido ejecutar comandos de terminal automáticamente por agentes; siempre indicar al usuario la instrucción manual correspondiente.
- **Documentación y Release**: todo cambio exige actualizar `docs/` y registrarse en un **único archivo de release por día** (`docs/releases/release_YYYY-MM-DD.md`), prohibido crear múltiples archivos de release para una misma fecha.

## 2. Arquitectura Backend (NestJS)
- **Arquitectura Hexagonal y Modular (Ports & Adapters)**:
  - `src/domain/`: Entidades, Value Objects, errores de dominio, interfaces/puertos aislados (`domain/ports/`) y tipo `Result<T, E>`. Cero dependencias de NestJS, Prisma o Axios.
  - `src/application/use-cases/`: Toda la lógica de negocio. Cada caso de uso retorna `Promise<Result<Output, DomainError>>`.
  - `src/infrastructure/`: Controladores REST delgados (`HTTP/Swagger`), DTOs fuertemente tipados con `class-validator`, adaptadores de PostgreSQL (Prisma) y adaptador HTTP de la pasarela Sandbox.
  - **Alias de importación**: preferir alias de TypeScript (`@domain/*`, `@application/*`, `@infrastructure/*` en backend; `@app/*`, `@features/*`, `@components/*`, `@utils/*` en frontend) evitando rutas relativas ascendentes largas (`../../../`).
- **Flujo Unívoco y SRP**: `Controller (HTTP/Swagger)` -> `DTO (class-validator)` -> `Use Case (Application/ROP)` -> `Port (Interface)` -> `Repository / Gateway Adapter (Prisma / HTTP)`. Prohibido colocar lógica de negocio o consultas en controladores.
- **Railway Oriented Programming (ROP)**: Prohibido lanzar excepciones de negocio (`throw new BadRequestException`) dentro de `domain/` o `application/`. Los errores se propagan como `err(DomainError)` y se traducen a HTTP únicamente en los controladores.
- **Tipado Estricto**: Prohibido usar `any` y `Promise<any>` en todo el proyecto; las interfaces de contratos y puertos deben permanecer aisladas en `domain/ports/`, `domain/entities/` o carpetas `/interfaces/`, y las entradas HTTP en DTOs fuertemente tipados.
- **Persistencia & ORM (Prisma)**: Consultas exclusivas vía métodos tipados de `PrismaClient` inyectado en los adaptadores de repositorio; **prohibido Raw SQL** (`$queryRaw`, `$executeRaw`, `$queryRawUnsafe`, `$executeRawUnsafe`).
- **Nomenclatura**: `PascalCase` para clases, DTOs e interfaces (`CreateCheckoutDto`), `camelCase` para variables, propiedades y funciones (`priceInCents`), `kebab-case` para nombres de archivos y rutas (`create-checkout-transaction.use-case.ts`), y `snake_case` en Base de Datos PostgreSQL (`@@map` / `@map`). Validación estricta de contratos de entrada (`whitelist: true`, `forbidNonWhitelisted: true`).
- **Seguridad OWASP**: `helmet()`, CORS restringido por variable de entorno, `ValidationPipe` global, nunca loguear PAN completo ni CVV.

## 3. Arquitectura Frontend (React + Redux Toolkit)
- **Organización Modular y Tipado Estricto**: Estructura dividida en `src/app/` (store y persistencia), `src/features/` (`products`, `checkout`), `src/components/` (`Modal`, `Backdrop`, `CardLogos`, `Status`), `src/services/` y `src/utils/`. Prohibido `any` y `Promise<any>`.
- **Consumo de API**: Construir las URLs HTTP exclusivamente mediante interpolación de template strings con backticks (ej. `` `${getApiBaseUrl()}/products` ``), prohibido concatenar con `+`.
- **Mobile-First**: Viewport mínimo de referencia **iPhone SE (375 x 667 px CSS / 750 x 1334 físicos)**. Cero scroll horizontal (*out-boundaries*).
- **Flujo de 5 pasos**:
  1. Product Page (catálogo/producto + stock + botón `"Pay with credit card"`)
  2. Modal de Tarjeta (validación Luhn + logos VISA/MasterCard) + Datos de Delivery
  3. Summary en componente Backdrop (Producto + Base Fee + Delivery Fee + botón `"Pay"`)
  4. Final Status (`APPROVED` / `DECLINED` / `ERROR` + número de transacción)
  5. Retorno a Product Page con stock actualizado desde el backend.
- **Resiliencia (`F5`)**: Persistir el progreso del checkout en `localStorage` sincronizado con Redux para recuperar el estado ante recargas. **Nunca** persistir el número completo de tarjeta (PAN) ni el CVV en texto plano en `localStorage`.

## 4. Calidad, Tests y Verificación
- **Cobertura mínima obligatoria**: **> 80%** en Backend y Frontend usando **Jest** (`statements`, `branches`, `functions`, `lines`) cubriendo los flujos críticos de negocio, validaciones y resiliencia.
- **Compilación limpia**: Validar compilación TypeScript estricta (`npm run build` / `npm run start:dev` en modo watch sin errores de tipos).
