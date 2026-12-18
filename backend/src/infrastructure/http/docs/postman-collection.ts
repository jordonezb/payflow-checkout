export interface PostmanVariable {
  key: string;
  value: string;
  type: 'string';
}

export interface PostmanHeader {
  key: string;
  value: string;
  type?: 'text';
}

export interface PostmanEvent {
  listen: 'test';
  script: {
    type: 'text/javascript';
    exec: string[];
  };
}

export interface PostmanRequestItem {
  name: string;
  event?: PostmanEvent[];
  request: {
    method: 'GET' | 'POST';
    header: PostmanHeader[];
    body?: {
      mode: 'raw';
      raw: string;
      options: {
        raw: {
          language: 'json';
        };
      };
    };
    url: {
      raw: string;
      host: string[];
      path: string[];
    };
    description: string;
  };
}

export interface PostmanCollection {
  info: {
    name: string;
    description: string;
    schema: string;
  };
  variable: PostmanVariable[];
  item: PostmanRequestItem[];
}

/**
 * Construye la colección Postman v2.1 preconfigurada para PayFlow Checkout API.
 */
export function buildPostmanCollection(
  baseUrl = 'https://payflow-api-tau.vercel.app',
): PostmanCollection {
  return {
    info: {
      name: 'PayFlow Checkout API',
      description:
        'Colección oficial para probar el flujo completo de checkout (productos, transacción PENDING, pago Sandbox y consulta de estado).',
      schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json',
    },
    variable: [
      { key: 'baseUrl', value: baseUrl, type: 'string' },
      {
        key: 'productId',
        value: '11111111-1111-4111-8111-111111111101',
        type: 'string',
      },
      { key: 'transactionId', value: '', type: 'string' },
    ],
    item: [
      {
        name: '0. Health Check',
        request: {
          method: 'GET',
          header: [],
          url: {
            raw: '{{baseUrl}}/api/health',
            host: ['{{baseUrl}}'],
            path: ['api', 'health'],
          },
          description: 'Verifica que el servicio backend se encuentra activo.',
        },
      },
      {
        name: '1. List Products',
        event: [
          {
            listen: 'test',
            script: {
              type: 'text/javascript',
              exec: [
                'const body = pm.response.json();',
                'if (Array.isArray(body.products)) {',
                '  const available = body.products.find((p) => p.stock > 0);',
                '  if (available) {',
                '    pm.collectionVariables.set("productId", available.id);',
                '  }',
                '}',
              ],
            },
          },
        ],
        request: {
          method: 'GET',
          header: [],
          url: {
            raw: '{{baseUrl}}/api/products',
            host: ['{{baseUrl}}'],
            path: ['api', 'products'],
          },
          description: 'Lista productos con stock actual y tarifas configuradas en COP.',
        },
      },
      {
        name: '2. Get Product By ID',
        request: {
          method: 'GET',
          header: [],
          url: {
            raw: '{{baseUrl}}/api/products/{{productId}}',
            host: ['{{baseUrl}}'],
            path: ['api', 'products', '{{productId}}'],
          },
          description: 'Obtiene el detalle de un producto por UUID.',
        },
      },
      {
        name: '3. Create Pending Transaction',
        event: [
          {
            listen: 'test',
            script: {
              type: 'text/javascript',
              exec: [
                'const body = pm.response.json();',
                'if (body && body.id) {',
                '  pm.collectionVariables.set("transactionId", body.id);',
                '}',
              ],
            },
          },
        ],
        request: {
          method: 'POST',
          header: [{ key: 'Content-Type', value: 'application/json', type: 'text' }],
          body: {
            mode: 'raw',
            raw: JSON.stringify(
              {
                productId: '{{productId}}',
                quantity: 1,
                customer: {
                  fullName: 'Jane Doe',
                  email: 'jane.doe@example.com',
                  phone: '3001234567',
                },
              },
              null,
              2,
            ),
            options: { raw: { language: 'json' } },
          },
          url: {
            raw: '{{baseUrl}}/api/transactions',
            host: ['{{baseUrl}}'],
            path: ['api', 'transactions'],
          },
          description:
            'Crea una transacción PENDING y guarda automáticamente transactionId en la colección.',
        },
      },
      {
        name: '4. Process Payment',
        request: {
          method: 'POST',
          header: [{ key: 'Content-Type', value: 'application/json', type: 'text' }],
          body: {
            mode: 'raw',
            raw: JSON.stringify(
              {
                card: {
                  number: '4242424242424242',
                  cvc: '123',
                  expMonth: '12',
                  expYear: '29',
                  cardHolder: 'JANE DOE',
                  installments: 1,
                },
                delivery: {
                  address: 'Calle 100 # 15-20',
                  city: 'Bogota',
                  postalCode: '110111',
                  notes: 'Leave with concierge',
                },
              },
              null,
              2,
            ),
            options: { raw: { language: 'json' } },
          },
          url: {
            raw: '{{baseUrl}}/api/transactions/{{transactionId}}/pay',
            host: ['{{baseUrl}}'],
            path: ['api', 'transactions', '{{transactionId}}', 'pay'],
          },
          description:
            'Procesa el pago en ambiente Sandbox, registra entrega y descuenta stock si es APPROVED.',
        },
      },
      {
        name: '5. Get Transaction Status',
        request: {
          method: 'GET',
          header: [],
          url: {
            raw: '{{baseUrl}}/api/transactions/{{transactionId}}',
            host: ['{{baseUrl}}'],
            path: ['api', 'transactions', '{{transactionId}}'],
          },
          description: 'Consulta el estado actual de la transacción por UUID.',
        },
      },
    ],
  };
}
