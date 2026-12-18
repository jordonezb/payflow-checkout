import { INestApplication, ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { EnvCheckoutConfigAdapter } from '@infrastructure/config/env-checkout-config.adapter';

const SWAGGER_CDN_BASE = 'https://cdnjs.cloudflare.com/ajax/libs/swagger-ui/5.11.0';

/**
 * Configura middlewares OWASP, CORS, pipes globales y Swagger UI (CDN para Vercel Serverless).
 */
export function configureApp(app: INestApplication): INestApplication {
  const config = app.get(EnvCheckoutConfigAdapter);

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'", "'unsafe-inline'", 'https://cdnjs.cloudflare.com'],
          styleSrc: ["'self'", "'unsafe-inline'", 'https://cdnjs.cloudflare.com'],
          imgSrc: ["'self'", 'data:', 'https://validator.swagger.io'],
          fontSrc: ["'self'", 'data:', 'https://cdnjs.cloudflare.com'],
          connectSrc: ["'self'"],
        },
      },
    }),
  );

  app.enableCors({
    origin: config.getCorsOrigins(),
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });

  app.setGlobalPrefix('api');
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  const swaggerConfig = new DocumentBuilder()
    .setTitle('PayFlow Checkout API')
    .setDescription('API REST para catálogo, inventario y pagos con tarjeta en ambiente Sandbox')
    .setVersion('1.0.0')
    .addServer('https://payflow-api-tau.vercel.app', 'Production (Vercel)')
    .addServer('http://localhost:3000', 'Local Development')
    .build();
  const document = SwaggerModule.createDocument(app, swaggerConfig);

  const postmanButtonsCss = `
    .pf-postman-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      margin-top: 14px;
      align-items: center;
    }
    .pf-postman-btn {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 8px 14px;
      border-radius: 6px;
      font-size: 13px;
      font-weight: 600;
      text-decoration: none;
      cursor: pointer;
      border: none;
      transition: opacity 0.15s ease;
    }
    .pf-postman-btn:hover { opacity: 0.9; }
    .pf-postman-btn--primary {
      background: #ff6c37;
      color: #ffffff !important;
    }
    .pf-postman-btn--secondary {
      background: #2563eb;
      color: #ffffff;
    }
  `;

  const postmanButtonsJs = `
    (function () {
      function injectPostmanActions() {
        const infoNode = document.querySelector('.swagger-ui .info');
        if (!infoNode || document.getElementById('pf-postman-actions')) {
          return Boolean(infoNode);
        }

        const container = document.createElement('div');
        container.id = 'pf-postman-actions';
        container.className = 'pf-postman-actions';

        const downloadLink = document.createElement('a');
        downloadLink.href = '/api/docs/postman';
        downloadLink.download = 'payflow-checkout.postman_collection.json';
        downloadLink.className = 'pf-postman-btn pf-postman-btn--primary';
        downloadLink.textContent = 'Download Postman Collection (.json)';

        const copyBtn = document.createElement('button');
        copyBtn.type = 'button';
        copyBtn.className = 'pf-postman-btn pf-postman-btn--secondary';
        copyBtn.textContent = 'Copy OpenAPI URL for Postman Import';
        copyBtn.onclick = function () {
          const openApiUrl = window.location.origin + '/api/docs-json';
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(openApiUrl).then(function () {
              copyBtn.textContent = 'Copied! Paste in Postman -> Import';
              setTimeout(function () {
                copyBtn.textContent = 'Copy OpenAPI URL for Postman Import';
              }, 3000);
            });
          } else {
            window.prompt('Copy OpenAPI URL for Postman Import:', openApiUrl);
          }
        };

        container.appendChild(downloadLink);
        container.appendChild(copyBtn);
        infoNode.appendChild(container);
        return true;
      }

      if (!injectPostmanActions()) {
        const observer = new MutationObserver(function () {
          if (injectPostmanActions()) {
            observer.disconnect();
          }
        });
        observer.observe(document.body, { childList: true, subtree: true });
      }
    })();
  `;

  SwaggerModule.setup('api/docs', app, document, {
    customCssUrl: `${SWAGGER_CDN_BASE}/swagger-ui.min.css`,
    customJs: [
      `${SWAGGER_CDN_BASE}/swagger-ui-bundle.min.js`,
      `${SWAGGER_CDN_BASE}/swagger-ui-standalone-preset.min.js`,
    ],
    customCss: postmanButtonsCss,
    customJsStr: postmanButtonsJs,
  });

  return app;
}
