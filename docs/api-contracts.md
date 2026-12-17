# Contratos de API REST — PayFlow Checkout (`Backend Core`)

Base URL local: `http://localhost:3000/api`  
Swagger UI: `http://localhost:3000/api/docs`

---

## 1. `GET /api/products`
Lista todos los productos del catálogo ordenados por precio con su stock actual y tarifas vigentes en `COP`.

**Respuesta `200 OK`**:
```json
{
  "products": [
    {
      "id": "11111111-1111-4111-8111-111111111101",
      "name": "Studio ANC Wireless Headphones",
      "description": "Active noise cancelling over-ear headphones...",
      "priceInCents": 18900000,
      "currency": "COP",
      "stock": 12,
      "imageUrl": "/images/headphones.svg"
    }
  ],
  "fees": {
    "baseFeeInCents": 350000,
    "deliveryFeeInCents": 1200000,
    "currency": "COP"
  }
}
```

---

## 2. `GET /api/products/:id`
Retorna un producto por UUID o error `404 Not Found` (`NOT_FOUND`).

---

## 3. `POST /api/transactions`
Valida existencia de producto y stock suficiente, calcula tarifas, realiza `upsert` del cliente por `email` y crea la transacción en estado `PENDING`.

**Request Body**:
```json
{
  "productId": "11111111-1111-4111-8111-111111111101",
  "quantity": 1,
  "customer": {
    "fullName": "Jane Doe",
    "email": "jane.doe@example.com",
    "phone": "3001234567"
  }
}
```

**Respuestas**:
- `201 Created`: Transacción creada en estado `PENDING` con `reference` (`PF-...`), `amountInCents`, `baseFeeInCents`, `deliveryFeeInCents`, `totalInCents` y `customer`.
- `404 Not Found` (`NOT_FOUND`): Producto inexistente.
- `409 Conflict` (`OUT_OF_STOCK`): Stock insuficiente.

---

## 4. `POST /api/transactions/:id/pay`
Valida que la transacción exista y esté en estado `PENDING`, valida Luhn y stock vigente, ejecuta el cobro en la pasarela Sandbox usando el `customer.email` registrado en BD, y:
- Si es `APPROVED`: actualiza a `APPROVED`, crea el registro en `deliveries` y descuenta `stock` atómicamente en `prisma.$transaction`.
- Si es `DECLINED`, `VOIDED` o `ERROR`: actualiza el estado y retorna `201` con la transacción actualizada.
- Si falla la comunicación con la pasarela: marca `ERROR` y responde `503 Service Unavailable` (`PAYMENT_FAILED`).

**Request Body**:
```json
{
  "card": {
    "number": "4242424242424242",
    "cvc": "123",
    "expMonth": "12",
    "expYear": "29",
    "cardHolder": "JANE DOE",
    "installments": 1
  },
  "delivery": {
    "address": "Calle 100 # 15-20",
    "city": "Bogota",
    "postalCode": "110111",
    "notes": "Entregar en portería"
  }
}
```

---

## 5. `GET /api/transactions/:id`
Consulta una transacción por UUID (incluyendo `customer` y `delivery`) para recuperación de estado y resiliencia en frontend. Responde `404 Not Found` (`NOT_FOUND`) si no existe.
